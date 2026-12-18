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

  CP.backup = { snapshot: snapshot, markExported: markExported, labels: LABELS };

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
      el.appendChild(msg);
      el.appendChild(h("h3", { text: "Stored in this browser" }));
      el.appendChild(table);
      summary(table);
    });
  });
})();
