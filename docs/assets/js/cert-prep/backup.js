/*
 * Cert Prep — backup, restore and reset of everything under "certprep:".
 *
 * Markup:  <div class="cp-backup"></div>
 * File format (JSON):
 *   { "app": "cert-prep", "version": 1, "exported": "<ISO date>",
 *     "data": { "<key without prefix>": <value>, ... } }
 */
(function () {
  "use strict";
  var CP = window.CertPrep;
  var h = CP.h;

  var LABELS = {
    quiz: "Quiz answers", notes: "Chapter notes", hl: "Highlights", chapters: "Chapters marked done",
    srs: "Flashcard schedule", missed: "Missed-question cards", subnet: "Subnetting stats",
    drills: "Drill stats", labs: "Lab checklists", exam: "Practice exam history", plan: "Study plan",
    meta: "Backup info"
  };

  function snapshot() {
    var data = {};
    CP.store.keys().forEach(function (k) { data[k] = CP.store.get(k, null); });
    return data;
  }

  function exportJson() {
    var payload = { app: "cert-prep", version: 1, exported: new Date().toISOString(), data: snapshot() };
    delete payload.data.meta;
    CP.download("cert-prep-backup-" + CP.today() + ".json", JSON.stringify(payload, null, 2));
    markExported();
  }

  function markExported() {
    CP.store.update("meta", {}, function (m) { m.lastExport = CP.today(); return m; });
  }

  function validate(obj) {
    if (!obj || typeof obj !== "object") return "The file is not a JSON object.";
    if (obj.app !== "cert-prep") return "This is not a Cert Prep backup (missing \"app\": \"cert-prep\").";
    if (!obj.data || typeof obj.data !== "object" || Array.isArray(obj.data)) return "The backup has no data section.";
    var bad = Object.keys(obj.data).filter(function (k) { return !/^[a-z0-9_-]+$/i.test(k); });
    if (bad.length) return "Unexpected keys in backup: " + bad.join(", ");
    return null;
  }

  function summary(el) {
    el.innerHTML = "";
    var keys = CP.store.keys();
    if (!keys.length) {
      el.appendChild(h("p", { class: "cp-muted", text: "Nothing stored yet in this browser." }));
      return;
    }
    var tbody = h("tbody");
    keys.forEach(function (k) {
      var v = CP.store.get(k, null), n;
      if (Array.isArray(v)) n = v.length + " items";
      else if (v && typeof v === "object") n = Object.keys(v).length + " entries";
      else n = String(v);
      tbody.appendChild(h("tr", null, h("td", { text: LABELS[k] || k }), h("td", null, h("code", { text: CP.PREFIX + k })), h("td", { text: n })));
    });
    el.appendChild(h("table", null, h("thead", null, h("tr", null, h("th", { text: "What" }), h("th", { text: "Key" }), h("th", { text: "Size" }))), tbody));
    el.appendChild(h("p", { class: "cp-muted", text: "About " + Math.ceil(CP.store.rawSize() * 2 / 1024) + " KB used." }));
  }

  /* ------------------------------------------------ Markdown / Obsidian */

  var BAD_NAME = /[\\/:*?"<>|#^\[\]]/g;

  function yaml(v) {
    if (Array.isArray(v)) return "[" + v.map(yaml).join(", ") + "]";
    if (typeof v === "number" || typeof v === "boolean") return String(v);
    return JSON.stringify(String(v));
  }

  function frontmatter(obj) {
    return "---\n" + Object.keys(obj).filter(function (k) { return obj[k] !== undefined && obj[k] !== null; })
      .map(function (k) { return k + ": " + yaml(obj[k]); }).join("\n") + "\n---\n";
  }

  function quote(text) {
    return String(text).split(/\r?\n/).map(function (l) { return "> " + l; }).join("\n");
  }

  /** Collect one entry per chapter that has notes or highlights. */
  function noteEntries(chaptersJson) {
    var notes = CP.store.get("notes", {}), hl = CP.store.get("hl", {}), done = CP.store.get("chapters", {});
    var meta = {};
    ((chaptersJson && chaptersJson.parts) || []).forEach(function (p) {
      p.chapters.forEach(function (c) { meta[c.id] = { chapter: c, part: p }; });
    });
    var ids = Object.keys(notes).concat(Object.keys(hl)).filter(function (id, i, a) {
      return a.indexOf(id) === i && ((notes[id] && notes[id].text && notes[id].text.trim()) || (hl[id] && hl[id].length));
    });
    ids.sort(function (a, b) {
      var x = a.split(".").map(Number), y = b.split(".").map(Number);
      return (x[0] - y[0]) || ((x[1] || 0) - (y[1] || 0)) || (a < b ? -1 : a > b ? 1 : 0);
    });
    return ids.map(function (id) {
      var m = meta[id];
      return {
        id: id,
        title: m ? id + " " + m.chapter.title : id,
        part: m ? m.part : null,
        chapter: m ? m.chapter : null,
        note: notes[id] || null,
        highlights: (hl[id] || []).slice().sort(function (a, b) { return String(a.created || "").localeCompare(String(b.created || "")); }),
        done: !!done[id]
      };
    });
  }

  function absUrl(path) {
    try { return new URL(CP.url("cert-prep/" + path), location.href).href; } catch (e) { return path; }
  }

  function entryBody(e, level) {
    var hd = new Array(level + 1).join("#");
    var out = [];
    if (e.note && e.note.text && e.note.text.trim()) out.push(hd + " Notes\n\n" + e.note.text.trim() + "\n");
    if (e.highlights.length) {
      out.push(hd + " Highlights\n");
      e.highlights.forEach(function (x) {
        out.push(quote(x.text) + (x.note ? "\n>\n> **Note:** " + String(x.note).replace(/\r?\n/g, " ") : "") + "\n");
      });
    }
    return out.join("\n");
  }

  function chapterNote(e) {
    var fm = {
      title: e.title,
      chapter: e.id,
      part: e.part ? Number(e.part.id) : undefined,
      part_title: e.part ? e.part.title : undefined,
      source: e.chapter ? absUrl(e.chapter.path) : undefined,
      jit_days: e.chapter && e.chapter.days ? e.chapter.days : undefined,
      status: e.done ? "done" : "in-progress",
      notes_updated: e.note && e.note.updated ? e.note.updated : undefined,
      highlights: e.highlights.length,
      exported: CP.today(),
      tags: ["cert-prep"].concat(e.part ? ["cert-prep/part-" + e.part.id] : [])
    };
    return frontmatter(fm) + "\n# " + e.title + "\n\n" + entryBody(e, 2);
  }

  function combinedMarkdown(entries) {
    var fm = frontmatter({
      title: "Cert Prep notes and highlights",
      exported: CP.today(),
      chapters: entries.length,
      highlights: entries.reduce(function (n, e) { return n + e.highlights.length; }, 0),
      tags: ["cert-prep"]
    });
    return fm + "\n# Cert Prep notes and highlights\n\n" + entries.map(function (e) {
      return "## " + e.title + "\n\n" + (e.chapter ? "Source: " + absUrl(e.chapter.path) + "\n\n" : "") + entryBody(e, 3);
    }).join("\n");
  }

  function fileName(e) { return e.title.replace(BAD_NAME, "-").replace(/\s+/g, " ").trim() + ".md"; }

  function indexNote(entries) {
    return frontmatter({ title: "Cert Prep index", exported: CP.today(), tags: ["cert-prep"] }) +
      "\n# Cert Prep index\n\n" + entries.map(function (e) {
        return "- [[" + fileName(e).replace(/\.md$/, "") + "]]" + (e.done ? " ✓" : "") +
          (e.highlights.length ? " · " + e.highlights.length + " highlight" + (e.highlights.length === 1 ? "" : "s") : "");
      }).join("\n") + "\n";
  }

  /* Minimal ZIP writer (stored, no compression), enough for a folder of notes. */
  var CRC_TABLE = (function () {
    var t = [], c;
    for (var n = 0; n < 256; n++) {
      c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0;
    var d = new Date();
    var dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    var dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    function u16(v) { return [v & 0xFF, (v >>> 8) & 0xFF]; }
    function u32(v) { return [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF]; }
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = enc.encode(f.text), crc = crc32(data);
      var common = [].concat(u16(20), u16(0x0800), u16(0), u16(dosTime), u16(dosDate), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
      var local = new Uint8Array([].concat(u32(0x04034b50), common));
      parts.push(local, name, data);
      central.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), common, u16(0), u16(0), u16(0), u32(0), u32(offset))), name);
      offset += local.length + name.length + data.length;
    });
    var cdSize = central.reduce(function (n, a) { return n + a.length; }, 0);
    var end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cdSize), u32(offset), u16(0)));
    return new Blob(parts.concat(central, [end]), { type: "application/zip" });
  }

  function downloadBlob(filename, blob) {
    var url = URL.createObjectURL(blob);
    var a = h("a", { href: url, download: filename, style: "display:none" });
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
  }

  function markMdExported() {
    CP.store.update("meta", {}, function (m) { m.lastMarkdownExport = CP.today(); return m; });
  }

  function exportMarkdown() {
    return CP.data("chapters.json").catch(function () { return null; }).then(function (ch) {
      var entries = noteEntries(ch);
      if (!entries.length) return 0;
      CP.download("cert-prep-notes-" + CP.today() + ".md", combinedMarkdown(entries), "text/markdown");
      markMdExported();
      return entries.length;
    });
  }

  function exportObsidian() {
    return CP.data("chapters.json").catch(function () { return null; }).then(function (ch) {
      var entries = noteEntries(ch);
      if (!entries.length) return 0;
      var dir = "Cert Prep/";
      var files = [{ name: dir + "Cert Prep index.md", text: indexNote(entries) }].concat(entries.map(function (e) {
        return { name: dir + fileName(e), text: chapterNote(e) };
      }));
      downloadBlob("cert-prep-obsidian-" + CP.today() + ".zip", zip(files));
      markMdExported();
      return entries.length;
    });
  }

  /* ------------------------------------------------ "last exported" banner */

  var STALE_DAYS = 7;

  function hasData() {
    return CP.store.keys().some(function (k) { return k !== "meta"; });
  }

  function exportAge() {
    var m = CP.store.get("meta", {});
    return m.lastExport ? CP.daysBetween(m.lastExport, CP.today()) : null;
  }

  function ageText(days) {
    if (days === null) return "never";
    if (days <= 0) return "today";
    if (days === 1) return "yesterday";
    return days + " days ago";
  }

  function renderBanner() {
    document.querySelectorAll(".cp-export-banner").forEach(function (b) { b.remove(); });
    if (!/\/cert-prep\//.test(location.pathname)) return;
    if (document.querySelector(".cp-backup")) return; // the backup page shows its own status line
    if (!hasData()) return;
    var days = exportAge(), m = CP.store.get("meta", {});
    if (days !== null && days < STALE_DAYS) return;
    if (m.bannerSnoozed === CP.today()) return;
    var article = document.querySelector("article.md-content__inner") || document.querySelector(".md-content");
    if (!article) return;
    var banner = h("div", { class: "cp-export-banner cp-ui", role: "status", "data-cp-banner": "" },
      h("span", { class: "cp-export-banner__text", text: days === null
        ? "Your Cert Prep progress exists only in this browser and has never been exported."
        : "Last exported " + ageText(days) + ". Your Cert Prep progress exists only in this browser." }),
      h("span", { class: "cp-export-banner__actions" },
        h("button", { type: "button", class: "cp-btn cp-btn--primary", "data-cp-act": "banner-export", text: "Export now", onclick: function () {
          exportJson();
          banner.remove();
        } }),
        h("a", { class: "cp-btn", href: CP.url("cert-prep/backup/"), text: "Your data" }),
        h("button", { type: "button", class: "cp-btn", "data-cp-act": "banner-snooze", text: "Remind me tomorrow", onclick: function () {
          CP.store.update("meta", {}, function (x) { x.bannerSnoozed = CP.today(); return x; });
          banner.remove();
        } })));
    article.insertBefore(banner, article.firstChild);
  }

  CP.backup = {
    snapshot: snapshot, markExported: markExported, labels: LABELS,
    noteEntries: noteEntries, chapterNote: chapterNote, combinedMarkdown: combinedMarkdown,
    zip: zip, crc32: crc32, exportAge: exportAge, ageText: ageText, renderBanner: renderBanner, STALE_DAYS: STALE_DAYS
  };

  var repaintStatus = null;
  CP.on("change", function (e) { if (e && e.key === "meta" && repaintStatus) repaintStatus(); });

  CP.onPage("export-banner", renderBanner);

  CP.onPage("backup", function () {
    CP.fresh(".cp-backup", "backup").forEach(function (el) {
      el.classList.add("cp-ui");
      el.innerHTML = "";
      var msg = h("p", { class: "cp-backup__msg", "aria-live": "polite" });
      var table = h("div", { class: "cp-backup__summary" });
      var file = h("input", { type: "file", accept: "application/json,.json", hidden: true, "data-cp-import": "" });
      var mode = "merge";

      function say(text, ok) {
        msg.textContent = text;
        msg.className = "cp-backup__msg " + (ok ? "cp-ok" : "cp-err");
      }

      file.addEventListener("change", function () {
        var f = file.files && file.files[0];
        if (!f) return;
        f.text().then(function (txt) {
          var obj;
          try { obj = JSON.parse(txt); } catch (e) { say("That file is not valid JSON.", false); return; }
          var err = validate(obj);
          if (err) { say(err, false); return; }
          if (mode === "replace") CP.store.keys().forEach(function (k) { if (k !== "meta") CP.store.remove(k); });
          var n = 0;
          Object.keys(obj.data).forEach(function (k) {
            if (k === "meta") return;
            var incoming = obj.data[k], current = CP.store.get(k, undefined);
            if (mode === "merge" && current && incoming && typeof current === "object" && typeof incoming === "object" && !Array.isArray(current) && !Array.isArray(incoming)) {
              Object.keys(incoming).forEach(function (sub) { current[sub] = incoming[sub]; });
              CP.store.set(k, current);
            } else if (mode === "merge" && Array.isArray(current) && Array.isArray(incoming)) {
              var ids = {};
              current.forEach(function (x) { if (x && x.id) ids[x.id] = 1; });
              CP.store.set(k, current.concat(incoming.filter(function (x) { return !(x && x.id && ids[x.id]); })));
            } else {
              CP.store.set(k, incoming);
            }
            n++;
          });
          say("Imported " + n + " sections from " + f.name + " (" + mode + ").", true);
          file.value = "";
          summary(table);
        });
      });

      el.appendChild(h("div", { class: "cp-backup__actions" },
        h("button", { type: "button", class: "cp-btn cp-btn--primary", "data-cp-act": "export-json", text: "Export JSON backup", onclick: function () {
          exportJson();
          say("Backup downloaded.", true);
          summary(table);
        } }),
        h("button", { type: "button", class: "cp-btn", "data-cp-act": "import-merge", text: "Import (merge)", onclick: function () { mode = "merge"; file.click(); } }),
        h("button", { type: "button", class: "cp-btn", "data-cp-act": "import-replace", text: "Import (replace all)", onclick: function () { mode = "replace"; file.click(); } }),
        CP.confirmButton("Clear all Cert Prep data", "Click again to erase everything", function () {
          CP.store.keys().forEach(function (k) { CP.store.remove(k); });
          say("All Cert Prep data was removed from this browser.", true);
          summary(table);
        }),
        file));
      var mdMsg = function (n, what) {
        if (n) say(what + " downloaded: " + n + " chapter" + (n === 1 ? "" : "s") + " with notes or highlights.", true);
        else say("No notes or highlights yet. Write a note or highlight a passage in a chapter first.", false);
        paintStatus();
      };
      el.appendChild(h("div", { class: "cp-backup__actions" },
        h("button", { type: "button", class: "cp-btn", "data-cp-act": "export-md", text: "Export notes as Markdown", onclick: function () {
          exportMarkdown().then(function (n) { mdMsg(n, "Markdown file"); });
        } }),
        h("button", { type: "button", class: "cp-btn", "data-cp-act": "export-obsidian", text: "Export for Obsidian (.zip)", onclick: function () {
          exportObsidian().then(function (n) { mdMsg(n, "Obsidian notes"); });
        } })));
      var status = h("p", { class: "cp-backup__status", "data-cp-export-status": "" });
      function paintStatus() {
        var days = exportAge(), m = CP.store.get("meta", {});
        status.className = "cp-backup__status " + (hasData() && (days === null || days >= STALE_DAYS) ? "cp-err" : "cp-muted");
        status.textContent = "Last JSON backup: " + ageText(days) + (m.lastExport ? " (" + m.lastExport + ")" : "") +
          ". Last Markdown export: " + (m.lastMarkdownExport || "never") + ".";
      }
      paintStatus();
      repaintStatus = function () { if (status.isConnected) paintStatus(); };
      el.appendChild(status);
      el.appendChild(msg);
      el.appendChild(h("h3", { text: "Stored in this browser" }));
      el.appendChild(table);
      summary(table);
    });
  });
})();
