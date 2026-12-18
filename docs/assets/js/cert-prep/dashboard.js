/*
 * Cert Prep — readiness dashboard and the compact summary on the home page.
 *
 * Markup:  <div class="cp-dashboard"></div>     full dashboard
 *          <div class="cp-home-summary"></div>  one-panel summary for the Cert Prep home
 * Reads everything other modules store; writes nothing.
 */
(function () {
  "use strict";
  var CP = window.CertPrep;
  var h = CP.h;
  var LABS = [
    ["vlans-trunks", "VLANs, trunks & ROAS", "cert-prep/labs/vlans-trunks/"],
    ["static-floating", "Static & floating routes", "cert-prep/labs/static-floating/"],
    ["ospf-dr-bdr", "OSPF & DR/BDR", "cert-prep/labs/ospf-dr-bdr/"],
    ["wireless", "Wireless", "cert-prep/labs/wireless/"]
  ];

  function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  function meter(value, max, label) {
    var p = max ? Math.min(100, Math.round(100 * value / max)) : 0;
    return h("div", { class: "cp-meter", role: "meter", "aria-valuemin": "0", "aria-valuemax": String(max), "aria-valuenow": String(value), "aria-label": label || "" },
      h("span", { style: "width:" + p + "%" }));
  }

  /** Gather every metric from storage plus static data. */
  function collect() {
    return Promise.all([CP.data("chapters.json"), CP.srs ? CP.srs.loadDecks() : Promise.resolve([]), CP.srs ? CP.srs.dueCount() : Promise.resolve(0)]).then(function (r) {
      var chapters = r[0], decks = r[1], dueToday = r[2];
      var done = CP.store.get("chapters", {}), quiz = CP.store.get("quiz", {});
      var parts = chapters.parts.map(function (p) {
        var nDone = 0, written = 0, qAsked = 0, qFirst = 0, qNow = 0;
        p.chapters.forEach(function (c) {
          if (c.written) written++;
          if (done[c.id] && done[c.id].done) nDone++;
          var res = quiz[c.id] || {};
          Object.keys(res).forEach(function (k) { qAsked++; if (res[k].firstTry) qFirst++; if (res[k].correct) qNow++; });
        });
        return { id: p.id, title: p.title, weight: p.weight, total: p.chapters.length, written: written, done: nDone, qAsked: qAsked, qFirst: qFirst, qNow: qNow };
      });
      // flashcards
      var srs = CP.store.get("srs", {}), today = CP.today(), due = 0, mature = 0, learning = 0, total = 0;
      decks.forEach(function (d) { d.cards.forEach(function (c) {
        total++;
        var s = srs[c.id];
        if (!s) return;
        if (s.due <= today) due++;
        if (s.box >= 4) mature++; else learning++;
      }); });
      // subnetting
      var sn = CP.store.get("subnet", { modes: {}, recent: [] });
      var recent = (sn.recent || []).slice(-50);
      var nb = (sn.recent || []).filter(function (x) { return x.m === "netbcast" && x.ok; }).slice(-20);
      var speed = nb.length ? nb.reduce(function (a, x) { return a + x.ms; }, 0) / nb.length / 1000 : null;
      var acc = recent.length ? pct(recent.filter(function (x) { return x.ok; }).length, recent.length) : null;
      // labs
      var labState = CP.store.get("labs", {});
      var labs = LABS.map(function (l) { var s = labState[l[0]]; return { id: l[0], title: l[1], path: l[2], checked: s ? s.checked.length : 0, total: s ? s.total : null }; });
      // drills
      var dr = CP.store.get("drills", {});
      var showT = 0, showR = 0;
      Object.keys(dr.show || {}).forEach(function (k) { showT += dr.show[k].n; showR += dr.show[k].right; });
      var cfgSolved = Object.keys(dr.config || {}).filter(function (k) { return dr.config[k].solved; }).length;
      // exams
      var hist = (CP.store.get("exam", {}).history || []);
      var domainAgg = {};
      hist.slice(-5).forEach(function (e) { Object.keys(e.domains).forEach(function (d) {
        var a = domainAgg[d] = domainAgg[d] || [0, 0]; a[0] += e.domains[d][0]; a[1] += e.domains[d][1];
      }); });
      return {
        parts: parts, cards: { due: dueToday, scheduledDue: due, mature: mature, learning: learning, total: total, missed: CP.store.get("missed", []).length },
        subnet: { speed: speed, acc: acc, n: (sn.recent || []).length }, labs: labs,
        drills: { showT: showT, showR: showR, cfgSolved: cfgSolved, show: dr.show || {} },
        exams: hist, domainAgg: domainAgg
      };
    });
  }

  function criteria(m) {
    var last2 = m.exams.slice(-2);
    var labsDone = m.labs.filter(function (l) { return l.total && l.checked === l.total; }).length;
    var chDone = m.parts.reduce(function (a, p) { return a + p.done; }, 0), chTotal = m.parts.reduce(function (a, p) { return a + p.total; }, 0);
    return [
      { ok: last2.length === 2 && last2.every(function (e) { return pct(e.right, e.n) >= 85; }), text: "Last two practice exams at 85% or more", detail: last2.length ? last2.map(function (e) { return pct(e.right, e.n) + "%"; }).join(", ") : "none taken yet" },
      { ok: Object.keys(m.domainAgg).length === 5 && Object.keys(m.domainAgg).every(function (d) { return pct(m.domainAgg[d][0], m.domainAgg[d][1]) >= 75; }), text: "Every domain at 75% or more across recent exams", detail: Object.keys(m.domainAgg).length ? Object.keys(m.domainAgg).sort().map(function (d) { return "D" + d + " " + pct(m.domainAgg[d][0], m.domainAgg[d][1]) + "%"; }).join(" · ") : "no exam data" },
      { ok: m.subnet.speed !== null && m.subnet.speed <= 15 && m.subnet.acc >= 95, text: "Subnetting: network/broadcast in 15 s or less with 95%+ accuracy", detail: m.subnet.speed === null ? "no data yet" : m.subnet.speed.toFixed(1) + " s · " + m.subnet.acc + "%" },
      { ok: labsDone === m.labs.length, text: "Every lab's verify checklist complete", detail: labsDone + " / " + m.labs.length },
      { ok: chTotal > 0 && chDone === chTotal, text: "Every chapter marked done", detail: chDone + " / " + chTotal },
      { ok: m.cards.due <= 20, text: "Flashcard backlog under control (20 or fewer due)", detail: m.cards.due + " due" }
    ];
  }

  function renderFull(root) {
    root.innerHTML = "";
    root.textContent = "Loading…";
    Promise.all([collect(), CP.plan ? CP.plan.todayTasks() : Promise.resolve(null)]).then(function (r) {
      var m = r[0], plan = r[1];
      root.innerHTML = "";
      // countdown
      root.appendChild(h("div", { class: "cp-dash__tiles" },
        tile(plan ? String(plan.daysLeft) : "–", plan ? "days to exam (" + plan.examDate + ")" : h("a", { href: CP.url("cert-prep/plan/"), text: "set your exam date" })),
        tile(String(m.cards.due), "flashcards due", CP.url("cert-prep/practice/flashcards/")),
        tile(m.subnet.speed === null ? "–" : m.subnet.speed.toFixed(1) + " s", "avg network/broadcast time (last 20)", CP.url("cert-prep/practice/subnetting/")),
        tile(m.exams.length ? pct(m.exams[m.exams.length - 1].right, m.exams[m.exams.length - 1].n) + "%" : "–", "last practice exam", CP.url("cert-prep/practice/exam/"))));
      if (plan && (plan.today.length || plan.overdue)) {
        var ul = h("ul");
        plan.today.forEach(function (t) { ul.appendChild(h("li", null, t.href ? h("a", { href: t.href, text: t.title }) : t.title)); });
        root.appendChild(h("div", { class: "cp-panel" }, h("strong", { text: "Today's plan" }),
          plan.overdue ? h("span", { class: "cp-err", text: " · " + plan.overdue + " overdue task(s)" }) : null, ul,
          h("a", { href: CP.url("cert-prep/plan/"), text: "Open the study plan →" })));
      }
      // readiness criteria
      var cl = h("ul", { class: "cp-dash__criteria" });
      criteria(m).forEach(function (c) {
        cl.appendChild(h("li", { class: c.ok ? "cp-ok" : "" }, h("span", { class: "cp-dash__mark", text: c.ok ? "✓" : "○" }), " " + c.text + " ", h("span", { class: "cp-muted", text: "(" + c.detail + ")" })));
      });
      root.appendChild(h("h2", { text: "Ready to book?" }));
      root.appendChild(cl);
      // parts
      var tb = h("tbody");
      m.parts.forEach(function (p) {
        tb.appendChild(h("tr", null,
          h("td", null, h("a", { href: CP.url("cert-prep/part-" + p.id + "/"), text: "Part " + p.id + " · " + p.title })),
          h("td", { text: p.weight + "%" }),
          h("td", null, meter(p.done, p.total, "Chapters done"), h("span", { class: "cp-muted", text: p.done + " / " + p.total + " done · " + p.written + " written" })),
          h("td", { text: p.qAsked ? pct(p.qFirst, p.qAsked) + "% first try" : "–" }),
          h("td", { text: m.domainAgg[p.id] ? pct(m.domainAgg[p.id][0], m.domainAgg[p.id][1]) + "%" : "–" })));
      });
      root.appendChild(h("h2", { text: "Progress by part" }));
      root.appendChild(h("table", { class: "cp-dash__parts" }, h("thead", null, h("tr", null,
        h("th", { text: "Part" }), h("th", { text: "Weight" }), h("th", { text: "Chapters" }), h("th", { text: "Quizzes" }), h("th", { text: "Exams (last 5)" }))), tb));
      // practice
      var lt = h("tbody");
      m.labs.forEach(function (l) {
        lt.appendChild(h("tr", null, h("td", null, h("a", { href: CP.url(l.path), text: l.title })),
          h("td", null, l.total ? meter(l.checked, l.total, "Lab checks") : null, h("span", { class: "cp-muted", text: l.total ? l.checked + " / " + l.total : "not started" }))));
      });
      root.appendChild(h("h2", { text: "Practice" }));
      root.appendChild(h("div", { class: "cp-dash__grid" },
        h("div", { class: "cp-panel" }, h("strong", { text: "Flashcards" }),
          h("p", { text: m.cards.due + " due · " + m.cards.learning + " learning · " + m.cards.mature + " mature (box 4+) · " + m.cards.missed + " from misses · " + m.cards.total + " cards in total" })),
        h("div", { class: "cp-panel" }, h("strong", { text: "Subnetting" }),
          h("p", { text: m.subnet.n ? m.subnet.n + " answered · " + m.subnet.acc + "% accuracy (last 50)" + (m.subnet.speed !== null ? " · " + m.subnet.speed.toFixed(1) + " s avg network/broadcast" : "") : "No attempts yet." })),
        h("div", { class: "cp-panel" }, h("strong", { text: "Drills" }),
          h("p", { text: (m.drills.showT ? pct(m.drills.showR, m.drills.showT) + "% of " + m.drills.showT + " show-output answers" : "No show-output drills yet") + " · " + m.drills.cfgSolved + " config exercises solved" }))));
      root.appendChild(h("table", { class: "cp-dash__labs" }, h("thead", null, h("tr", null, h("th", { text: "Lab" }), h("th", { text: "Verify checklist" }))), lt));
      // weakest show topics
      var weak = Object.keys(m.drills.show).map(function (k) { var t = m.drills.show[k]; return { k: k, p: pct(t.right, t.n), n: t.n }; })
        .filter(function (x) { return x.n >= 3; }).sort(function (a, b) { return a.p - b.p; }).slice(0, 3);
      if (weak.length) root.appendChild(h("p", { class: "cp-muted", text: "Weakest show-output topics: " + weak.map(function (w) { return w.k + " " + w.p + "%"; }).join(" · ") }));
    }).catch(function (e) { root.textContent = "Could not load the dashboard (" + e.message + ")."; });
  }

  function tile(big, label, href) {
    var inner = [h("span", { class: "cp-dash__big", text: big }), h("span", { class: "cp-dash__label" }, label)];
    return href && typeof href === "string" ? h("a", { class: "cp-dash__tile", href: href }, inner) : h("div", { class: "cp-dash__tile" }, inner);
  }

  function renderHome(root) {
    Promise.all([collect(), CP.plan ? CP.plan.todayTasks() : Promise.resolve(null)]).then(function (r) {
      var m = r[0], plan = r[1];
      var chDone = m.parts.reduce(function (a, p) { return a + p.done; }, 0), chTotal = m.parts.reduce(function (a, p) { return a + p.total; }, 0);
      var written = m.parts.reduce(function (a, p) { return a + p.written; }, 0);
      var last = m.exams[m.exams.length - 1];
      root.innerHTML = "";
      root.appendChild(h("div", { class: "cp-dash__tiles" },
        tile(chDone + "/" + chTotal, "chapters done (" + written + " written so far)", CP.url("cert-prep/dashboard/")),
        tile(String(m.cards.due), "flashcards due", CP.url("cert-prep/practice/flashcards/")),
        tile(plan ? String(plan.daysLeft) : "–", plan ? "days to exam" : "set exam date", CP.url("cert-prep/plan/")),
        tile(last ? pct(last.right, last.n) + "%" : "–", "last practice exam", CP.url("cert-prep/practice/exam/"))));
      if (plan && plan.today.length) {
        root.appendChild(h("p", { class: "cp-muted" }, "Today: " + plan.today.filter(function (t) { return t.kind !== "review"; }).map(function (t) { return t.title; }).join(" · ") + " ",
          h("a", { href: CP.url("cert-prep/plan/"), text: "(plan)" })));
      }
    }).catch(function () { root.textContent = ""; });
  }

  CP.dashboard = { collect: collect, criteria: criteria };

  CP.onPage("dashboard", function () {
    CP.fresh(".cp-dashboard", "dashboard").forEach(function (root) { root.classList.add("cp-ui"); renderFull(root); });
    CP.fresh(".cp-home-summary", "home").forEach(function (root) { root.classList.add("cp-ui"); renderHome(root); });
  });
})();
