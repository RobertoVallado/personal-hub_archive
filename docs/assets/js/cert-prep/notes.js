/*
 * Cert Prep — end-of-chapter panel: "done" toggle, notes, highlight list.
 *
 * Markup:  <div class="cp-chapter-end" data-chapter="1.1"></div>
 * Storage: certprep:chapters { "1.1": { done: true, at } }
 *          certprep:notes    { "1.1": { text, updated } }
 * Highlights are owned by highlight.js (certprep:hl); this panel lists them.
 */
(function () {
  "use strict";
  var CP = window.CertPrep;
  var h = CP.h;

  function renderHighlights(list, chapter) {
    list.innerHTML = "";
    var items = (CP.store.get("hl", {})[chapter] || []);
    if (!items.length) {
      list.appendChild(h("p", { class: "cp-muted", text: "Select text in the chapter and choose Highlight. Your highlights appear here." }));
      return;
    }
    var ul = h("ul", { class: "cp-hl-list" });
    items.forEach(function (it) {
      var found = !!document.querySelector('mark.cp-hl[data-hl="' + it.id + '"]');
      ul.appendChild(h("li", null,
        h("button", {
          type: "button", class: "cp-link", title: found ? "Jump to highlight" : "This text is no longer on the page",
          onclick: function () { if (CP.hl) CP.hl.focus(it.id); }
        }, h("mark", { class: "cp-hl-swatch", text: "“" + (it.text.length > 140 ? it.text.slice(0, 140) + "…" : it.text) + "”" })),
        it.note ? h("div", { class: "cp-hl-note", text: it.note }) : null,
        found ? null : h("div", { class: "cp-muted", text: "Not found on this page (the text may have changed)." }),
        h("button", {
          type: "button", class: "cp-btn cp-btn--small", text: "Remove",
          onclick: function () { if (CP.hl) CP.hl.remove(chapter, it.id); }
        })));
    });
    list.appendChild(ul);
  }

  CP.onPage("notes", function () {
    CP.fresh(".cp-chapter-end[data-chapter]", "notes").forEach(function (el) {
      var chapter = el.getAttribute("data-chapter");
      el.classList.add("cp-ui");
      el.innerHTML = "";

      // Done toggle
      var doneBtn = h("button", { type: "button", class: "cp-btn cp-btn--primary cp-done" });
      function paintDone() {
        var c = CP.store.get("chapters", {})[chapter];
        var done = !!(c && c.done);
        doneBtn.textContent = done ? "✓ Chapter done (click to undo)" : "Mark chapter as done";
        doneBtn.classList.toggle("cp-done--on", done);
        doneBtn.setAttribute("aria-pressed", String(done));
      }
      doneBtn.addEventListener("click", function () {
        CP.store.update("chapters", {}, function (all) {
          var c = all[chapter] || {};
          all[chapter] = c.done ? { done: false } : { done: true, at: CP.today() };
          return all;
        });
        paintDone();
      });
      paintDone();

      // Notes
      var saved = (CP.store.get("notes", {})[chapter] || {});
      var status = h("span", { class: "cp-muted cp-notes__status", "aria-live": "polite" });
      var ta = h("textarea", {
        class: "cp-notes__text", rows: "6", "aria-label": "Notes for chapter " + chapter,
        placeholder: "Your notes for this chapter. Saved in this browser as you type."
      });
      ta.value = saved.text || "";
      if (saved.updated) status.textContent = "Saved " + saved.updated;
      var t;
      ta.addEventListener("input", function () {
        status.textContent = "Saving…";
        clearTimeout(t);
        t = setTimeout(function () {
          CP.store.update("notes", {}, function (all) {
            if (ta.value.trim()) all[chapter] = { text: ta.value, updated: CP.today() };
            else delete all[chapter];
            return all;
          });
          status.textContent = "Saved " + CP.today();
        }, 400);
      });

      var hlList = h("div", { class: "cp-hl-wrap" });

      el.appendChild(h("div", { class: "cp-chapter-end__row" }, doneBtn));
      el.appendChild(h("h3", { text: "Your notes" }));
      el.appendChild(ta);
      el.appendChild(status);
      el.appendChild(h("h3", { text: "Your highlights" }));
      el.appendChild(hlList);

      // Highlights are applied by highlight.js on the same document$ tick;
      // render after it has run, and again whenever they change.
      setTimeout(function () { renderHighlights(hlList, chapter); }, 0);
      el._cpRenderHl = function () { renderHighlights(hlList, chapter); };
    });
  });

  CP.on("change", function (d) {
    if (!d || d.key !== "hl") return;
    var el = document.querySelector(".cp-chapter-end[data-chapter]");
    if (el && el._cpRenderHl) setTimeout(el._cpRenderHl, 0);
  });
})();
