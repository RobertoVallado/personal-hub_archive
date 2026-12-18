/*
 * Cert Prep — text highlighting on chapter pages.
 *
 * Enabled on pages that contain  <div class="cp-chapter-end" data-chapter>.
 * A highlight is stored as its text plus ~32 characters of context either
 * side, so it can be found again after re-renders and small edits:
 *   certprep:hl { "1.1": [ { id, text, prefix, suffix, note, created } ] }
 *
 * Text inside Cert Prep widgets (.cp-ui) is never highlightable.
 */
(function () {
  "use strict";
  var CP = window.CertPrep;
  var h = CP.h;
  var CTX = 32;
  var SKIP_PARENTS = /^(TABLE|TBODY|THEAD|TFOOT|TR|UL|OL|DL|SELECT)$/;

  function article() {
    return document.querySelector("article.md-content__inner");
  }
  function chapterId() {
    var el = document.querySelector(".cp-chapter-end[data-chapter]");
    return el ? el.getAttribute("data-chapter") : null;
  }
  function excluded(node, root) {
    for (var n = node.parentNode; n && n !== root; n = n.parentNode) {
      if (n.nodeType !== 1) continue;
      if (n.classList.contains("cp-ui") || n.classList.contains("headerlink") ||
          n.tagName === "SCRIPT" || n.tagName === "STYLE" || n.tagName === "BUTTON" ||
          n.tagName === "TEXTAREA") return true;
    }
    return false;
  }
  function textNodes(root) {
    var out = [];
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        return excluded(n, root) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    var n;
    while ((n = w.nextNode())) out.push(n);
    return out;
  }
  function index(root) {
    var nodes = textNodes(root), starts = [], pos = 0, text = "";
    nodes.forEach(function (n) { starts.push(pos); pos += n.data.length; text += n.data; });
    return { nodes: nodes, starts: starts, text: text };
  }

  /** Convert a DOM boundary point to an offset in the concatenated text. */
  function pointToOffset(idx, node, offset) {
    if (node.nodeType === 3) {
      var i = idx.nodes.indexOf(node);
      if (i >= 0) return idx.starts[i] + offset;
    }
    var r = document.createRange();
    try { r.setStart(node, offset); } catch (e) { return -1; }
    r.collapse(true);
    for (var j = 0; j < idx.nodes.length; j++) {
      if (r.comparePoint(idx.nodes[j], 0) >= 0) return idx.starts[j];
    }
    return idx.text.length;
  }

  function commonSuffixLen(a, b) {
    var n = 0;
    while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++;
    return n;
  }
  function commonPrefixLen(a, b) {
    var n = 0;
    while (n < a.length && n < b.length && a[n] === b[n]) n++;
    return n;
  }

  /** Find the best position of a stored highlight in the page text. */
  function locate(idx, hl) {
    var best = -1, bestScore = -1, from = 0, at;
    while ((at = idx.text.indexOf(hl.text, from)) !== -1) {
      var score = commonSuffixLen(idx.text.slice(Math.max(0, at - CTX), at), hl.prefix || "") +
        commonPrefixLen(idx.text.slice(at + hl.text.length, at + hl.text.length + CTX), hl.suffix || "");
      if (score > bestScore) { bestScore = score; best = at; }
      from = at + 1;
    }
    return best;
  }

  function wrap(root, start, end, id) {
    var idx = index(root);
    var made = [];
    for (var i = 0; i < idx.nodes.length; i++) {
      var node = idx.nodes[i], s = idx.starts[i], e = s + node.data.length;
      if (e <= start || s >= end) continue;
      if (!node.data.trim() || SKIP_PARENTS.test(node.parentNode.tagName)) continue;
      var a = Math.max(start, s) - s, b = Math.min(end, e) - s;
      var target = node;
      if (b < target.data.length) target.splitText(b);
      if (a > 0) target = target.splitText(a);
      var mark = h("mark", { class: "cp-hl", "data-hl": id, tabindex: "0" });
      target.parentNode.insertBefore(mark, target);
      mark.appendChild(target);
      made.push(mark);
    }
    if (made.length) made[0].classList.add("cp-hl--first");
    return made;
  }

  function unwrap(id) {
    document.querySelectorAll('mark.cp-hl[data-hl="' + id + '"]').forEach(function (m) {
      var p = m.parentNode;
      while (m.firstChild) p.insertBefore(m.firstChild, m);
      p.removeChild(m);
      p.normalize();
    });
  }

  function paintNotes(chapter) {
    var items = CP.store.get("hl", {})[chapter] || [];
    items.forEach(function (it) {
      document.querySelectorAll('mark.cp-hl[data-hl="' + it.id + '"]').forEach(function (m) {
        m.classList.toggle("cp-hl--note", !!it.note);
        if (it.note) m.setAttribute("title", it.note); else m.removeAttribute("title");
      });
    });
  }

  function applyAll() {
    var root = article(), chapter = chapterId();
    if (!root || !chapter) return;
    if (root.querySelector("mark.cp-hl")) return; // already applied to this DOM
    (CP.store.get("hl", {})[chapter] || []).forEach(function (it) {
      var idx = index(root);
      var at = locate(idx, it);
      if (at >= 0) wrap(root, at, at + it.text.length, it.id);
    });
    paintNotes(chapter);
  }

  /* ------------------------------------------------ selection toolbar */
  var toolbar, popover;

  function hideToolbar() { if (toolbar) toolbar.hidden = true; }
  function hidePopover() { if (popover) { popover.remove(); popover = null; } }

  function currentSelection() {
    var root = article(), chapter = chapterId();
    if (!root || !chapter) return null;
    var sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    var range = sel.getRangeAt(0);
    if (!root.contains(range.commonAncestorContainer)) return null;
    var anc = range.commonAncestorContainer.nodeType === 1 ? range.commonAncestorContainer : range.commonAncestorContainer.parentNode;
    if (anc.closest && anc.closest(".cp-ui")) return null;
    var idx = index(root);
    var s = pointToOffset(idx, range.startContainer, range.startOffset);
    var e = pointToOffset(idx, range.endContainer, range.endOffset);
    if (s < 0 || e <= s) return null;
    // trim surrounding whitespace
    while (s < e && /\s/.test(idx.text[s])) s++;
    while (e > s && /\s/.test(idx.text[e - 1])) e--;
    if (e - s < 2) return null;
    return { root: root, chapter: chapter, start: s, end: e, idx: idx, rect: range.getBoundingClientRect() };
  }

  function create(withNote) {
    var cur = currentSelection();
    if (!cur) return;
    var it = {
      id: "h" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      text: cur.idx.text.slice(cur.start, cur.end),
      prefix: cur.idx.text.slice(Math.max(0, cur.start - CTX), cur.start),
      suffix: cur.idx.text.slice(cur.end, cur.end + CTX),
      note: "",
      created: CP.today()
    };
    window.getSelection().removeAllRanges();
    hideToolbar();
    var marks = wrap(cur.root, cur.start, cur.end, it.id);
    if (!marks.length) return;
    CP.store.update("hl", {}, function (all) {
      (all[cur.chapter] = all[cur.chapter] || []).push(it);
      return all;
    });
    if (withNote) openPopover(marks[0]);
  }

  function ensureToolbar() {
    if (toolbar && document.body.contains(toolbar)) return toolbar;
    toolbar = h("div", { class: "cp-ui cp-hl-toolbar", hidden: true, role: "toolbar", "aria-label": "Highlight selection" },
      h("button", { type: "button", class: "cp-btn cp-btn--small", "data-act": "hl", text: "Highlight" }),
      h("button", { type: "button", class: "cp-btn cp-btn--small", "data-act": "note", text: "Highlight + note" }));
    // mousedown would collapse the selection before click fires
    toolbar.addEventListener("mousedown", function (e) { e.preventDefault(); });
    toolbar.addEventListener("click", function (e) {
      var act = e.target.getAttribute("data-act");
      if (act) create(act === "note");
    });
    document.body.appendChild(toolbar);
    return toolbar;
  }

  function maybeShowToolbar() {
    var cur = currentSelection();
    if (!cur) { hideToolbar(); return; }
    var tb = ensureToolbar();
    tb.hidden = false;
    var top = window.scrollY + cur.rect.top - tb.offsetHeight - 8;
    if (top < window.scrollY + 4) top = window.scrollY + cur.rect.bottom + 8;
    var left = window.scrollX + cur.rect.left + cur.rect.width / 2 - tb.offsetWidth / 2;
    left = Math.max(8, Math.min(left, document.documentElement.clientWidth - tb.offsetWidth - 8));
    tb.style.top = top + "px";
    tb.style.left = left + "px";
  }

  function find(chapter, id) {
    return (CP.store.get("hl", {})[chapter] || []).filter(function (x) { return x.id === id; })[0];
  }

  function openPopover(mark) {
    hidePopover();
    var chapter = chapterId(), id = mark.getAttribute("data-hl");
    var it = find(chapter, id);
    if (!it) return;
    var ta = h("textarea", { class: "cp-notes__text", rows: "3", placeholder: "Add a note to this highlight", "aria-label": "Highlight note" });
    ta.value = it.note || "";
    popover = h("div", { class: "cp-ui cp-hl-popover", role: "dialog", "aria-label": "Highlight" },
      ta,
      h("div", { class: "cp-q__actions" },
        h("button", { type: "button", class: "cp-btn cp-btn--primary cp-btn--small", text: "Save note", onclick: function () {
          CP.store.update("hl", {}, function (all) {
            (all[chapter] || []).forEach(function (x) { if (x.id === id) x.note = ta.value.trim(); });
            return all;
          });
          paintNotes(chapter);
          hidePopover();
        } }),
        h("button", { type: "button", class: "cp-btn cp-btn--small", text: "Remove highlight", onclick: function () {
          remove(chapter, id);
          hidePopover();
        } }),
        h("button", { type: "button", class: "cp-btn cp-btn--small", text: "Close", onclick: hidePopover })));
    document.body.appendChild(popover);
    var r = mark.getBoundingClientRect();
    popover.style.top = (window.scrollY + r.bottom + 6) + "px";
    popover.style.left = Math.max(8, Math.min(window.scrollX + r.left, document.documentElement.clientWidth - popover.offsetWidth - 8)) + "px";
    ta.focus();
  }

  function remove(chapter, id) {
    unwrap(id);
    CP.store.update("hl", {}, function (all) {
      all[chapter] = (all[chapter] || []).filter(function (x) { return x.id !== id; });
      if (!all[chapter].length) delete all[chapter];
      return all;
    });
  }

  function focus(id) {
    var m = document.querySelector('mark.cp-hl[data-hl="' + id + '"]');
    if (!m) return;
    m.scrollIntoView({ behavior: "smooth", block: "center" });
    m.classList.add("cp-hl--flash");
    setTimeout(function () { m.classList.remove("cp-hl--flash"); }, 1200);
  }

  // Document-level listeners survive instant navigation: register once.
  if (!window.__cpHighlightBound) {
    window.__cpHighlightBound = true;
    document.addEventListener("mouseup", function (e) {
      if (e.target.closest && e.target.closest(".cp-hl-toolbar, .cp-hl-popover")) return;
      setTimeout(maybeShowToolbar, 0);
    });
    document.addEventListener("keyup", function (e) {
      if (e.shiftKey || e.key === "Shift") setTimeout(maybeShowToolbar, 0);
    });
    document.addEventListener("touchend", function () { setTimeout(maybeShowToolbar, 300); });
    document.addEventListener("selectionchange", function () {
      var s = window.getSelection();
      if (!s || s.isCollapsed) hideToolbar();
    });
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest(".cp-hl-toolbar")) return;
      var m = e.target.closest && e.target.closest("mark.cp-hl");
      if (m && window.getSelection().isCollapsed) { openPopover(m); return; }
      if (popover && !(e.target.closest && e.target.closest(".cp-hl-popover"))) hidePopover();
    });
    document.addEventListener("keydown", function (e) {
      var m = e.target.closest && e.target.closest("mark.cp-hl");
      if (m && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openPopover(m); }
      if (e.key === "Escape") { hidePopover(); hideToolbar(); }
    });
  }

  CP.hl = { focus: focus, remove: remove, apply: applyAll };

  CP.onPage("highlight", function () {
    hideToolbar();
    hidePopover();
    applyAll();
  });
})();
