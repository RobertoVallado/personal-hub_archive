/*
 * Cert Prep — spaced-repetition flashcards (Leitner boxes).
 *
 * Decks:    cert-prep/data/cards.json  { decks: [ { id, title, chapter?, cards: [ { id, front, back } ] } ] }
 *           plus the "missed" deck built from certprep:missed (quiz/exam misses).
 * Schedule: certprep:srs       { "<deck>:<card>": { box, due, reps, lapses, last } }
 *           certprep:srsDay    { date, newSeen }       new cards introduced today
 *           certprep:srsConfig { newPerDay, decks: { id: false } }   deck on/off
 *
 * Boxes 1..5 have intervals of 1, 3, 7, 14 and 30 days.
 *   Again -> box 1, seen again this session and due tomorrow
 *   Good  -> next box
 *   Easy  -> skip a box
 *
 * Markup:  <div class="cp-flashcards"></div>      full review UI
 *          <span class="cp-due-count"></span>      "N" cards due today (anywhere)
 */
(function () {
  "use strict";
  var CP = window.CertPrep;
  var h = CP.h;
  var INTERVALS = [0, 1, 3, 7, 14, 30];
  var MAX_BOX = 5;

  function config() {
    var c = CP.store.get("srsConfig", {});
    if (typeof c.newPerDay !== "number") c.newPerDay = 15;
    c.decks = c.decks || {};
    return c;
  }

  function newSeenToday() {
    var d = CP.store.get("srsDay", {});
    return d.date === CP.today() ? d.newSeen || 0 : 0;
  }

  /** All decks: static ones plus the missed-question deck. */
  function loadDecks() {
    return CP.data("cards.json").then(function (data) {
      var decks = (data.decks || []).map(function (d) {
        return {
          id: d.id, title: d.title, chapter: d.chapter || null,
          cards: d.cards.map(function (c) { return { id: d.id + ":" + c.id, front: c.front, back: c.back, deck: d.id, deckTitle: d.title }; })
        };
      });
      var missed = CP.store.get("missed", []);
      decks.push({
        id: "missed", title: "Missed questions", chapter: null, missed: true,
        cards: missed.map(function (m) { return { id: "missed:" + m.id, front: m.front, back: m.back, deck: "missed", source: m.source }; })
      });
      return decks;
    });
  }

  /** Split cards into due (scheduled, due today or earlier) and new. */
  function classify(decks, cfg) {
    var srs = CP.store.get("srs", {}), today = CP.today();
    var due = [], fresh = [], missedNew = [], learned = 0;
    decks.forEach(function (d) {
      if (cfg.decks[d.id] === false) return;
      d.cards.forEach(function (c) {
        var s = srs[c.id];
        if (!s) { (d.missed ? missedNew : fresh).push(c); return; }
        if (s.due <= today) due.push(c); else learned++;
      });
    });
    due.sort(function (a, b) { return srs[a.id].due < srs[b.id].due ? -1 : 1; });
    var allowance = Math.max(0, cfg.newPerDay - newSeenToday());
    return { due: due, fresh: fresh, missedNew: missedNew, allowance: allowance, learned: learned };
  }

  function dueCount() {
    return loadDecks().then(function (decks) {
      var c = classify(decks, config());
      return c.due.length + c.missedNew.length + Math.min(c.allowance, c.fresh.length);
    });
  }

  function grade(card, g) {
    var today = CP.today();
    CP.store.update("srs", {}, function (all) {
      var s = all[card.id];
      var isNew = !s;
      s = s || { box: 0, reps: 0, lapses: 0 };
      var lapsedToday = s.lapsedOn === today;
      if (g === "again") { if (!isNew) s.lapses++; s.box = 1; s.lapsedOn = today; }
      // A card failed earlier today restarts from box 1 instead of jumping ahead.
      else if (g === "good") s.box = lapsedToday ? 1 : Math.min(MAX_BOX, s.box + 1);
      else if (g === "easy") s.box = lapsedToday ? 2 : Math.min(MAX_BOX, s.box + 2);
      s.reps++;
      s.last = today;
      s.due = CP.addDays(today, INTERVALS[s.box]);
      all[card.id] = s;
      return all;
    });
  }

  function markNewSeen() {
    CP.store.update("srsDay", {}, function (d) {
      if (d.date !== CP.today()) d = { date: CP.today(), newSeen: 0 };
      d.newSeen++;
      return d;
    });
  }

  /* ---------------------------------------------------------- review UI */
  function renderReview(root) {
    root.innerHTML = "";
    root.classList.add("cp-ui");
    var head = h("div", { class: "cp-fc__decks" });
    var stage = h("div", { class: "cp-fc__stage" });
    root.appendChild(head);
    root.appendChild(stage);

    loadDecks().then(function (decks) {
      var cfg = config();
      var srs = CP.store.get("srs", {}), today = CP.today();

      // deck table
      var tbody = h("tbody");
      decks.forEach(function (d) {
        if (d.missed && !d.cards.length) return;
        var n = { due: 0, fresh: 0, later: 0 };
        d.cards.forEach(function (c) {
          var s = srs[c.id];
          if (!s) n.fresh++; else if (s.due <= today) n.due++; else n.later++;
        });
        var cb = h("input", { type: "checkbox", "data-deck": d.id });
        cb.checked = cfg.decks[d.id] !== false;
        cb.addEventListener("change", function () {
          CP.store.update("srsConfig", {}, function (c) { c.decks = c.decks || {}; if (cb.checked) delete c.decks[d.id]; else c.decks[d.id] = false; return c; });
          renderReview(root);
        });
        tbody.appendChild(h("tr", null,
          h("td", null, h("label", null, cb, " " + d.title)),
          h("td", { text: String(n.due) }), h("td", { text: String(n.fresh) }), h("td", { text: String(n.later) })));
      });
      head.appendChild(h("table", { class: "cp-fc__table" },
        h("thead", null, h("tr", null, h("th", { text: "Deck" }), h("th", { text: "Due" }), h("th", { text: "New" }), h("th", { text: "Learning" }))),
        tbody));

      var newInput = h("input", { type: "number", min: "0", max: "200", class: "cp-input cp-input--num", value: String(cfg.newPerDay), "aria-label": "New cards per day" });
      newInput.addEventListener("change", function () {
        var v = Math.max(0, Math.min(200, parseInt(newInput.value, 10) || 0));
        CP.store.update("srsConfig", {}, function (c) { c.newPerDay = v; return c; });
        renderReview(root);
      });

      var cls = classify(decks, cfg);
      var newToday = cls.fresh.slice(0, cls.allowance);
      var queue = cls.due.concat(cls.missedNew, newToday);
      var summary = h("p", { class: "cp-fc__summary" },
        h("strong", { text: queue.length + " card" + (queue.length === 1 ? "" : "s") + " to review" }),
        " · " + cls.due.length + " due, " + cls.missedNew.length + " missed, " + newToday.length + " new (" + newSeenToday() + " new already seen today)");
      head.appendChild(summary);
      head.appendChild(h("p", { class: "cp-muted" }, "New cards per day: ", newInput));

      if (!queue.length) {
        stage.appendChild(h("div", { class: "cp-fc__done" },
          h("p", { html: "<strong>Nothing due right now.</strong> Come back tomorrow, or raise the new-card limit." })));
        return;
      }
      var start = h("button", { type: "button", class: "cp-btn cp-btn--primary", "data-cp-act": "start", text: "Start review" });
      start.addEventListener("click", function () { head.hidden = true; session(stage, queue, function () { head.hidden = false; renderReview(root); }); });
      stage.appendChild(start);
    }).catch(function (e) {
      stage.textContent = "Could not load flashcards (" + e.message + ").";
    });
  }

  function session(stage, queue, onEnd) {
    var q = queue.slice(), total = q.length, done = 0, tally = { again: 0, good: 0, easy: 0 };
    var srsAtStart = CP.store.get("srs", {});
    var seenNew = {};

    function next() {
      stage.innerHTML = "";
      if (!q.length) return finish();
      var card = q.shift(), flipped = false;
      var bar = h("div", { class: "cp-fc__bar" }, h("span", { style: "width:" + Math.round(100 * done / total) + "%" }));
      var front = h("div", { class: "cp-fc__front", html: card.front });
      var back = h("div", { class: "cp-fc__back", html: card.back, hidden: true });
      var show = h("button", { type: "button", class: "cp-btn cp-btn--primary", "data-cp-act": "show", text: "Show answer (Space)" });
      var grades = h("div", { class: "cp-fc__grades", hidden: true },
        gradeBtn("again", "Again (1)"), gradeBtn("good", "Good (2)"), gradeBtn("easy", "Easy (3)"));
      var deckLabel = card.deck === "missed" ? "Missed · " + (card.source || "question") : (card.deckTitle || card.deck);
      var el = h("div", { class: "cp-fc__card", tabindex: "-1" },
        h("div", { class: "cp-fc__meta" }, h("span", { text: deckLabel }), h("span", { text: (done + 1) + " / " + total })),
        front, h("hr"), back, show, grades);
      stage.appendChild(bar);
      stage.appendChild(el);
      back.previousSibling.hidden = true;

      function flip() {
        if (flipped) return;
        flipped = true;
        back.hidden = false;
        back.previousSibling.hidden = false;
        show.hidden = true;
        grades.hidden = false;
      }
      function gradeBtn(g, label) {
        return h("button", { type: "button", class: "cp-btn cp-fc__g cp-fc__g--" + g, "data-grade": g, text: label, onclick: function () { answer(g); } });
      }
      function answer(g) {
        if (!flipped) return;
        if (!srsAtStart[card.id] && card.deck !== "missed" && !seenNew[card.id]) { markNewSeen(); seenNew[card.id] = 1; }
        grade(card, g);
        tally[g]++;
        if (g === "again") {
          // see it again later in this session
          q.splice(Math.min(3, q.length), 0, card);
          total++;
        }
        done++;
        next();
      }
      show.addEventListener("click", flip);
      stage._cpKeys = function (e) {
        if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
        if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); }
        else if (flipped && (e.key === "1" || e.key === "2" || e.key === "3")) answer(["again", "good", "easy"][+e.key - 1]);
      };
      el.focus({ preventScroll: true });
    }

    function finish() {
      stage._cpKeys = null;
      stage.appendChild(h("div", { class: "cp-fc__done" },
        h("p", null, h("strong", { text: "Session complete." })),
        h("p", { text: "Again " + tally.again + " · Good " + tally.good + " · Easy " + tally.easy }),
        h("button", { type: "button", class: "cp-btn", text: "Back to decks", onclick: onEnd })));
    }
    next();
  }

  // One keyboard listener for the whole site; it forwards to the active session.
  if (!window.__cpFlashKeys) {
    window.__cpFlashKeys = true;
    document.addEventListener("keydown", function (e) {
      var stage = document.querySelector(".cp-fc__stage");
      if (stage && stage._cpKeys) stage._cpKeys(e);
    });
  }

  CP.srs = { loadDecks: loadDecks, dueCount: dueCount, grade: grade, intervals: INTERVALS };

  CP.onPage("flashcards", function () {
    CP.fresh(".cp-flashcards", "flashcards").forEach(renderReview);
    var counters = CP.fresh(".cp-due-count", "due");
    if (counters.length) {
      dueCount().then(function (n) {
        counters.forEach(function (c) { c.textContent = String(n); });
      }).catch(function () { counters.forEach(function (c) { c.textContent = "?"; }); });
    }
  });
})();
