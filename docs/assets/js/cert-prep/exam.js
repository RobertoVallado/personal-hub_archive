/*
 * Cert Prep — timed, domain-weighted practice exam.
 *
 * Markup:  <div class="cp-exam"></div>
 * Data:    cert-prep/data/exam-bank.json  { questions: [ { id, domain, topic, type, prompt, options, answer, explain } ] }
 *          cert-prep/data/chapters.json   (domain titles and weights)
 * Storage: certprep:examActive  the exam in progress (survives navigation and reload)
 *          certprep:exam        { history: [ { date, n, right, minutes, used, strict, domains: { "1": [right, total] } } ] }
 * Missed questions are queued for the flashcards (certprep:missed).
 */
(function () {
  "use strict";
  var CP = window.CertPrep;
  var h = CP.h;
  var SECONDS_PER_Q = 72; // 120 minutes for roughly 100 questions

  /** Number of questions per domain for an exam of n questions. */
  function allocate(n, parts, available) {
    var alloc = {}, rema = [], total = 0;
    parts.forEach(function (p) {
      var exact = n * p.weight / 100;
      alloc[p.id] = Math.min(Math.floor(exact), available[p.id] || 0);
      rema.push({ id: p.id, frac: exact - Math.floor(exact) });
      total += alloc[p.id];
    });
    rema.sort(function (a, b) { return b.frac - a.frac; });
    // hand out the remainder by largest fraction, then wherever questions remain
    for (var pass = 0; pass < 2 && total < n; pass++) {
      for (var i = 0; i < rema.length && total < n; i++) {
        var id = rema[i].id;
        if (alloc[id] < (available[id] || 0) && (pass === 1 || rema[i].frac > 0)) { alloc[id]++; total++; }
      }
    }
    while (total < n) {
      var grew = false;
      parts.forEach(function (p) { if (total < n && alloc[p.id] < (available[p.id] || 0)) { alloc[p.id]++; total++; grew = true; } });
      if (!grew) break;
    }
    return alloc;
  }

  function build(bank, parts, n, strict) {
    var byDomain = {};
    bank.forEach(function (q) { (byDomain[q.domain] = byDomain[q.domain] || []).push(q); });
    var available = {};
    Object.keys(byDomain).forEach(function (d) { available[d] = byDomain[d].length; });
    var alloc = allocate(n, parts, available), ids = [];
    parts.forEach(function (p) {
      CP.shuffle(byDomain[p.id] || []).slice(0, alloc[p.id]).forEach(function (q) { ids.push(q.id); });
    });
    ids = CP.shuffle(ids);
    return {
      ids: ids, answers: {}, flags: {}, pos: 0, strict: !!strict,
      started: Date.now(), seconds: ids.length * SECONDS_PER_Q, alloc: alloc
    };
  }

  function score(state, byId) {
    var right = 0, domains = {}, missed = [];
    state.ids.forEach(function (id) {
      var q = byId[id], a = state.answers[id];
      var ok = a !== undefined && a !== null && CP.quizIsCorrect(q, a);
      var d = domains[q.domain] = domains[q.domain] || [0, 0];
      d[1]++;
      if (ok) { d[0]++; right++; } else missed.push(q);
    });
    return { right: right, n: state.ids.length, domains: domains, missed: missed };
  }

  function fmt(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function render(root, bank, parts) {
    var byId = {};
    bank.forEach(function (q) { byId[q.id] = q; });
    var partTitle = {};
    parts.forEach(function (p) { partTitle[p.id] = p.title; });
    var tick = null;
    function stopTick() { if (tick) { clearInterval(tick); tick = null; } }

    function setup() {
      stopTick();
      root.innerHTML = "";
      var counts = {};
      bank.forEach(function (q) { counts[q.domain] = (counts[q.domain] || 0) + 1; });
      var lenSel = h("select", { class: "cp-select", "aria-label": "Number of questions", "data-cp-exam-len": "" });
      [10, 20, 40, 60, bank.length].filter(function (v, i, a) { return v <= bank.length && a.indexOf(v) === i; }).forEach(function (n) {
        lenSel.appendChild(h("option", { value: String(n), text: n + " questions · " + Math.round(n * SECONDS_PER_Q / 60) + " min" + (n === bank.length ? " (whole bank)" : "") }));
      });
      lenSel.value = String(Math.min(40, bank.length));
      var strict = h("input", { type: "checkbox", "data-cp-exam-strict": "" });
      var tb = h("tbody");
      parts.forEach(function (p) {
        tb.appendChild(h("tr", null, h("td", { text: p.id + ".0 " + p.title }), h("td", { text: p.weight + "%" }), h("td", { text: String(counts[p.id] || 0) })));
      });
      root.appendChild(h("div", { class: "cp-panel" },
        h("p", null, h("label", null, "Length ", lenSel)),
        h("p", null, h("label", null, strict, " Strict mode: no going back and no flags, like the real exam")),
        h("button", { type: "button", class: "cp-btn cp-btn--primary", "data-cp-act": "start-exam", text: "Start practice exam", onclick: function () {
          var st = build(bank, parts, +lenSel.value, strict.checked);
          CP.store.set("examActive", st);
          run();
        } }),
        h("table", { class: "cp-exam__weights" }, h("thead", null, h("tr", null, h("th", { text: "Domain (v2.0)" }), h("th", { text: "Weight" }), h("th", { text: "Questions in bank" }))), tb)));
      history();
    }

    function history() {
      var hist = (CP.store.get("exam", {}).history || []).slice(-8).reverse();
      if (!hist.length) return;
      var tb = h("tbody");
      hist.forEach(function (e) {
        var cells = [h("td", { text: e.date }), h("td", { text: e.right + " / " + e.n }), h("td", { text: Math.round(100 * e.right / e.n) + "%" })];
        parts.forEach(function (p) {
          var d = e.domains[p.id];
          cells.push(h("td", { text: d ? Math.round(100 * d[0] / d[1]) + "%" : "–" }));
        });
        tb.appendChild(h("tr", null, cells));
      });
      var head = [h("th", { text: "Date" }), h("th", { text: "Score" }), h("th", { text: "%" })];
      parts.forEach(function (p) { head.push(h("th", { text: "D" + p.id })); });
      root.appendChild(h("h3", { text: "Recent attempts" }));
      root.appendChild(h("table", { class: "cp-exam__history" }, h("thead", null, h("tr", null, head)), tb));
    }

    function run() {
      stopTick();
      var st = CP.store.get("examActive", null);
      if (!st) { setup(); return; }
      st.ids = st.ids.filter(function (id) { return byId[id]; });
      root.innerHTML = "";
      var timer = h("span", { class: "cp-exam__timer", "aria-live": "off" });
      var palette = h("div", { class: "cp-exam__palette", "aria-label": "Questions" });
      var stage = h("div", { class: "cp-exam__stage" });
      var bar = h("div", { class: "cp-exam__bar" },
        h("strong", { text: "Practice exam" }), timer,
        CP.confirmButton("Submit exam", "Click again to submit", finish, "cp-btn--small"));
      root.appendChild(bar);
      if (!st.strict) root.appendChild(palette);
      root.appendChild(stage);

      function save() { CP.store.set("examActive", st); }
      function remaining() { return st.seconds - (Date.now() - st.started) / 1000; }
      function paintTimer() {
        var r = remaining();
        timer.textContent = "⏱ " + fmt(r);
        timer.classList.toggle("cp-exam__timer--low", r < 300);
        if (r <= 0) finish();
      }
      function paintPalette() {
        palette.innerHTML = "";
        st.ids.forEach(function (id, i) {
          var cls = "cp-exam__pal" + (st.answers[id] !== undefined ? " cp-exam__pal--done" : "") + (st.flags[id] ? " cp-exam__pal--flag" : "") + (i === st.pos ? " cp-exam__pal--cur" : "");
          palette.appendChild(h("button", { type: "button", class: cls, "data-pos": String(i), text: String(i + 1), title: st.flags[id] ? "Flagged for review" : "",
            onclick: function () { st.pos = i; save(); show(); } }));
        });
      }
      function show() {
        stage.innerHTML = "";
        var id = st.ids[st.pos], q = byId[id], a = st.answers[id];
        var inputs = [];
        var body;
        if (q.type === "text") {
          var inp = h("input", { type: "text", class: "cp-input", spellcheck: "false", autocomplete: "off", "aria-label": "Answer" });
          if (a !== undefined) inp.value = a;
          inp.addEventListener("input", function () { if (inp.value.trim()) st.answers[id] = inp.value; else delete st.answers[id]; save(); paintPalette(); });
          inputs.push(inp); body = inp;
        } else {
          body = h("ul", { class: "cp-q__options" });
          q.options.forEach(function (o, i) {
            var input = h("input", { type: q.type === "multi" ? "checkbox" : "radio", name: "cp-exam-q", value: String(i) });
            if (q.type === "multi") input.checked = Array.isArray(a) && a.indexOf(i) >= 0; else input.checked = a === i;
            input.addEventListener("change", function () {
              if (q.type === "multi") {
                var v = inputs.filter(function (x) { return x.checked; }).map(function (x) { return +x.value; });
                if (v.length) st.answers[id] = v; else delete st.answers[id];
              } else st.answers[id] = i;
              save(); paintPalette();
            });
            inputs.push(input);
            body.appendChild(h("li", null, h("label", null, input, h("span", { html: o }))));
          });
        }
        var flag = h("label", { class: "cp-exam__flag" }, h("input", { type: "checkbox", "data-cp-flag": "" }), " Flag for review");
        flag.firstChild.checked = !!st.flags[id];
        flag.firstChild.addEventListener("change", function () { if (flag.firstChild.checked) st.flags[id] = 1; else delete st.flags[id]; save(); paintPalette(); });
        var prev = h("button", { type: "button", class: "cp-btn", "data-cp-act": "prev", text: "← Previous", disabled: st.pos === 0 || st.strict,
          onclick: function () { st.pos--; save(); show(); } });
        var last = st.pos === st.ids.length - 1;
        var next = h("button", { type: "button", class: "cp-btn cp-btn--primary", "data-cp-act": "next", text: last ? "Review & submit" : "Next →",
          onclick: function () {
            if (st.strict && st.answers[id] === undefined) { stage.querySelector(".cp-exam__warn").textContent = "Answer before moving on (strict mode)."; return; }
            if (last) { if (st.strict) finish(); else review(); return; }
            st.pos++; save(); show();
          } });
        stage.appendChild(h("div", { class: "cp-q" },
          h("div", { class: "cp-q__head" }, h("span", { class: "cp-q__num", text: "Question " + (st.pos + 1) + " of " + st.ids.length }),
            q.type === "multi" ? h("span", { class: "cp-q__hint", text: "Select all that apply" }) : null),
          h("div", { class: "cp-q__prompt", html: q.prompt }), body,
          h("p", { class: "cp-exam__warn cp-err", "aria-live": "polite" }),
          h("div", { class: "cp-q__actions" }, st.strict ? null : prev, next, st.strict ? null : flag)));
        paintPalette();
      }
      function review() {
        stage.innerHTML = "";
        var unanswered = st.ids.filter(function (id) { return st.answers[id] === undefined; }).length;
        var flagged = Object.keys(st.flags).length;
        stage.appendChild(h("div", { class: "cp-panel" },
          h("p", null, h("strong", { text: "Review before submitting" })),
          h("p", { text: unanswered + " unanswered · " + flagged + " flagged. Use the numbers above to jump to any question." }),
          h("button", { type: "button", class: "cp-btn", text: "Back to question " + st.ids.length, onclick: function () { show(); } })));
      }
      function finish() {
        stopTick();
        var res = score(st, byId);
        var minutes = Math.round((Date.now() - st.started) / 600) / 100;
        CP.store.update("exam", {}, function (e) {
          e.history = e.history || [];
          e.history.push({ date: CP.today(), n: res.n, right: res.right, minutes: Math.min(minutes, st.seconds / 60), strict: st.strict, domains: res.domains });
          if (e.history.length > 50) e.history = e.history.slice(-50);
          return e;
        });
        res.missed.forEach(function (q) { if (CP.queueMissed) CP.queueMissed("exam:" + q.id, q, "Practice exam · D" + q.domain); });
        CP.store.remove("examActive");
        results(res, st);
      }
      paintTimer();
      if (remaining() > 0) { tick = setInterval(function () { if (!document.body.contains(timer)) { stopTick(); return; } paintTimer(); }, 1000); show(); }
    }

    function results(res, st) {
      root.innerHTML = "";
      var pct = Math.round(100 * res.right / res.n);
      var tb = h("tbody");
      parts.forEach(function (p) {
        var d = res.domains[p.id];
        if (!d) return;
        var dp = Math.round(100 * d[0] / d[1]);
        tb.appendChild(h("tr", { class: dp >= 80 ? "cp-row--ok" : "cp-row--bad" }, h("td", { text: p.id + ".0 " + p.title }), h("td", { text: p.weight + "%" }), h("td", { text: d[0] + " / " + d[1] }), h("td", { text: dp + "%" })));
      });
      root.appendChild(h("div", { class: "cp-panel cp-exam__result", "data-cp-score": String(pct) },
        h("p", { class: "cp-exam__big", text: pct + "%" }),
        h("p", { text: res.right + " of " + res.n + " correct. Aim for a consistent 85% or more before booking." }),
        h("table", null, h("thead", null, h("tr", null, h("th", { text: "Domain" }), h("th", { text: "Weight" }), h("th", { text: "Right" }), h("th", { text: "%" }))), tb),
        res.missed.length ? h("p", { class: "cp-muted", text: res.missed.length + " missed question(s) were added to your flashcards." }) : null,
        h("button", { type: "button", class: "cp-btn cp-btn--primary", text: "New exam", onclick: setup })));
      if (res.missed.length) {
        root.appendChild(h("h3", { text: "Review what you missed" }));
        res.missed.forEach(function (q) {
          var a = st.answers[q.id];
          var correct = q.type === "text" ? q.answer[0] : (Array.isArray(q.answer) ? q.answer : [q.answer]).map(function (i) { return q.options[i]; }).join("<br>");
          var yours = a === undefined ? "(no answer)" : q.type === "text" ? String(a) : (Array.isArray(a) ? a : [a]).map(function (i) { return q.options[i]; }).join("<br>");
          root.appendChild(h("details", { class: "cp-exam__missed" },
            h("summary", { html: "<span class='cp-tag'>D" + q.domain + " · " + q.topic + "</span> " + q.prompt.replace(/<pre[\s\S]*?<\/pre>/g, "[output]").replace(/<[^>]+>/g, "").slice(0, 120) + "…" }),
            h("div", { class: "cp-q__prompt", html: q.prompt }),
            h("p", { html: "<strong>Your answer:</strong> " + (q.type === "text" ? String(yours).replace(/[<>&]/g, "") : yours) }),
            h("p", { html: "<strong>Correct:</strong> " + correct }),
            h("div", { class: "cp-q__explain", html: q.explain || "" })));
        });
      }
    }

    if (CP.store.get("examActive", null)) run(); else setup();
  }

  CP.exam = { allocate: allocate, build: build };

  CP.onPage("exam", function () {
    CP.fresh(".cp-exam", "exam").forEach(function (root) {
      root.classList.add("cp-ui");
      root.textContent = "Loading question bank…";
      Promise.all([CP.data("exam-bank.json"), CP.data("chapters.json")]).then(function (r) {
        render(root, r[0].questions, r[1].parts);
      }).catch(function (e) { root.textContent = "Could not load the question bank (" + e.message + ")."; });
    });
  });
})();
