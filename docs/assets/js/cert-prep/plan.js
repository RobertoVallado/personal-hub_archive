/*
 * Cert Prep — dated study plan.
 *
 * Markup:  <div class="cp-plan"></div>
 * Data:    cert-prep/data/jit.json, cert-prep/data/chapters.json
 * Storage: certprep:plan { examDate, start, daysOff: [0..6], buffer, done: { taskId: true } }
 *
 * Tasks are keyed by what they are (e.g. "jit-26", "ch-3.4", "lab-ospf-dr-bdr"),
 * not by date, so regenerating the plan never loses ticks.
 */
(function () {
  "use strict";
  var CP = window.CertPrep;
  var h = CP.h;
  var V2_FIRST_DAY = "2027-02-03";
  var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var LABS = [
    { id: "vlans-trunks", after: 18, title: "Lab: VLANs, trunks and router-on-a-stick", path: "cert-prep/labs/vlans-trunks/" },
    { id: "static-floating", after: 24, title: "Lab: static, host and floating routes", path: "cert-prep/labs/static-floating/" },
    { id: "ospf-dr-bdr", after: 28, title: "Lab: OSPF and the DR/BDR election", path: "cert-prep/labs/ospf-dr-bdr/" },
    { id: "wireless", after: 58, title: "Lab: WLC, AP and a WPA2 WLAN", path: "cert-prep/labs/wireless/" }
  ];

  function settings() {
    var s = CP.store.get("plan", {});
    s.daysOff = s.daysOff || [0];
    s.buffer = typeof s.buffer === "number" ? s.buffer : 10;
    s.start = s.start || CP.today();
    s.done = s.done || {};
    return s;
  }

  /** Units of work in course order: one per Jeremy day, then extras. */
  function units(jit, chapters) {
    var byDay = {};
    jit.lessons.forEach(function (l) { if (l.day) (byDay[l.day] = byDay[l.day] || []).push(l); });
    var chByDay = {}, noDay = [];
    chapters.parts.forEach(function (p) {
      p.chapters.forEach(function (c) {
        if (!c.days.length) { noDay.push(c); return; }
        var last = Math.max.apply(null, c.days);
        (chByDay[last] = chByDay[last] || []).push(c);
      });
    });
    var out = [];
    Object.keys(byDay).map(Number).sort(function (a, b) { return a - b; }).forEach(function (d) {
      var tasks = [];
      byDay[d].forEach(function (l) {
        tasks.push({ id: "jit-" + l.video, kind: l.kind === "lab" ? "lab" : "watch", title: "Jeremy " + l.label + ": " + l.title, href: "https://www.youtube.com/watch?v=" + l.video });
      });
      (chByDay[d] || []).forEach(function (c) {
        tasks.push({ id: "ch-" + c.id, kind: "read", title: "Cert Prep " + c.id + " " + c.title + (c.written ? "" : " (planned)"), href: c.written ? CP.url("cert-prep/" + c.path) : null });
      });
      LABS.forEach(function (lab) {
        if (lab.after === d) tasks.push({ id: "lab-" + lab.id, kind: "lab", title: lab.title, href: CP.url(lab.path) });
      });
      out.push({ label: "Day " + d, tasks: tasks });
    });
    noDay.forEach(function (c) {
      out.push({ label: "v2.0 extra", tasks: [{ id: "ch-" + c.id, kind: "read", title: "Cert Prep " + c.id + " " + c.title + " (new in v2.0)", href: c.written ? CP.url("cert-prep/" + c.path) : null }] });
    });
    var mega = jit.lessons.filter(function (l) { return !l.day; })[0];
    if (mega) out.push({ label: "Capstone", tasks: [{ id: "jit-" + mega.video, kind: "lab", title: "Jeremy " + mega.title, href: "https://www.youtube.com/watch?v=" + mega.video }] });
    return out;
  }

  /** Spread units over study dates. Returns { days: [{ date, label, tasks }], perDay, warn } */
  function schedule(s, list) {
    var dates = [];
    var last = CP.addDays(s.examDate, -1);
    for (var d = s.start; d <= last; d = CP.addDays(d, 1)) {
      if (s.daysOff.indexOf(CP.parseYmd(d).getDay()) < 0) dates.push(d);
    }
    var bufferDays = Math.min(s.buffer, Math.max(0, dates.length - 1));
    var learnDates = dates.slice(0, dates.length - bufferDays);
    var reviewDates = dates.slice(dates.length - bufferDays);
    var out = [];
    if (!learnDates.length) return { days: [], perDay: Infinity, warn: "There are no study days before the exam with these settings." };
    var perDay = list.length / learnDates.length;
    learnDates.forEach(function (date, i) {
      // ceil keeps day 1 non-empty when there are more study days than units
      var from = Math.min(list.length, Math.ceil(i * perDay)), to = Math.min(list.length, Math.ceil((i + 1) * perDay));
      if (i === learnDates.length - 1) to = list.length;
      var chunk = list.slice(from, to);
      var tasks = [];
      chunk.forEach(function (u) { tasks = tasks.concat(u.tasks); });
      var label = chunk.length ? chunk.map(function (u) { return u.label; }).join(" + ") : "Catch-up / revisit labs";
      // daily habits, keyed by date
      tasks.push({ id: "fc-" + date, kind: "review", title: "Flashcards due today", href: CP.url("cert-prep/practice/flashcards/") });
      if (list.indexOf(chunk[0]) >= 12 || i > learnDates.length * 0.2) tasks.push({ id: "sn-" + date, kind: "review", title: "10 min subnetting trainer", href: CP.url("cert-prep/practice/subnetting/") });
      out.push({ date: date, label: label, tasks: tasks });
    });
    reviewDates.forEach(function (date, i) {
      var tasks = [
        { id: "exam-" + date, kind: "exam", title: i % 2 === 0 ? "Practice exam (60 questions), then review every miss" : "Weakest domain: re-read chapters, redo its lab and drills", href: CP.url(i % 2 === 0 ? "cert-prep/practice/exam/" : "cert-prep/dashboard/") },
        { id: "fc-" + date, kind: "review", title: "Flashcards due today", href: CP.url("cert-prep/practice/flashcards/") },
        { id: "dr-" + date, kind: "review", title: "Show-output drills and config exercises (20 min)", href: CP.url("cert-prep/practice/show-output/") }
      ];
      out.push({ date: date, label: "Review " + (i + 1) + "/" + reviewDates.length, tasks: tasks });
    });
    var warn = null;
    if (perDay > 2) warn = "That is " + perDay.toFixed(1) + " course days per study day, which is a heavy pace. Consider a later exam date, fewer rest days or a shorter review buffer.";
    return { days: out, perDay: perDay, warn: warn };
  }

  function render(root, jit, chapters) {
    root.innerHTML = "";
    var s = settings();
    var form = h("div", { class: "cp-panel cp-plan__form" });
    var exam = h("input", { type: "date", class: "cp-input", "data-cp-plan": "exam", value: s.examDate || "", min: CP.today() });
    var start = h("input", { type: "date", class: "cp-input", "data-cp-plan": "start", value: s.start });
    var buffer = h("input", { type: "number", class: "cp-input cp-input--num", min: "0", max: "60", value: String(s.buffer), "data-cp-plan": "buffer" });
    var offBoxes = DOW.map(function (name, i) {
      var cb = h("input", { type: "checkbox", value: String(i) });
      cb.checked = s.daysOff.indexOf(i) >= 0;
      return h("label", { class: "cp-plan__dow" }, cb, " " + name);
    });
    var msg = h("p", { class: "cp-plan__msg", "aria-live": "polite" });
    form.appendChild(h("div", { class: "cp-plan__row" },
      h("label", null, "Exam date ", exam), h("label", null, "Start ", start), h("label", null, "Review days before the exam ", buffer)));
    form.appendChild(h("div", { class: "cp-plan__row" }, h("span", { text: "Rest days: " }), offBoxes));
    form.appendChild(h("button", { type: "button", class: "cp-btn cp-btn--primary", "data-cp-act": "make-plan", text: s.examDate ? "Update plan" : "Make my plan", onclick: function () {
      if (!exam.value) { msg.textContent = "Pick your exam date first."; msg.className = "cp-plan__msg cp-err"; return; }
      if (exam.value <= start.value) { msg.textContent = "The exam date must be after the start date."; msg.className = "cp-plan__msg cp-err"; return; }
      CP.store.update("plan", {}, function (p) {
        p.examDate = exam.value; p.start = start.value;
        p.buffer = Math.max(0, Math.min(60, parseInt(buffer.value, 10) || 0));
        p.daysOff = offBoxes.map(function (l) { return l.firstChild; }).filter(function (c) { return c.checked; }).map(function (c) { return +c.value; });
        p.done = p.done || {};
        return p;
      });
      render(root, jit, chapters);
    } }));
    form.appendChild(msg);
    root.appendChild(form);
    if (!s.examDate) return;

    if (s.examDate < V2_FIRST_DAY) {
      root.appendChild(h("div", { class: "cp-panel cp-plan__warn", html: "<strong>Heads-up:</strong> exams taken before " + V2_FIRST_DAY + " use outline <strong>v1.1</strong>, not the v2.0 outline this site follows." }));
    }
    var plan = schedule(s, units(jit, chapters));
    var today = CP.today();
    var allTasks = [], overdue = 0, doneCount = 0;
    plan.days.forEach(function (d) { d.tasks.forEach(function (t) { allTasks.push(t); if (s.done[t.id]) doneCount++; else if (d.date < today) overdue++; }); });
    var left = CP.daysBetween(today, s.examDate);
    root.appendChild(h("p", { class: "cp-plan__summary", "data-cp-plan-summary": "" },
      h("strong", { text: left + " days to the exam" }),
      " · " + plan.days.length + " study days · " + doneCount + " / " + allTasks.length + " tasks done" + (overdue ? " · " : ""),
      overdue ? h("span", { class: "cp-err", text: overdue + " overdue" }) : null));
    if (plan.warn) root.appendChild(h("p", { class: "cp-plan__msg cp-err", text: plan.warn }));

    var list = h("div", { class: "cp-plan__days" });
    var currentWeek = null, todayEl = null;
    plan.days.forEach(function (d) {
      var dt = CP.parseYmd(d.date);
      var monday = CP.addDays(d.date, -((dt.getDay() + 6) % 7));
      if (monday !== currentWeek) { currentWeek = monday; list.appendChild(h("h3", { class: "cp-plan__week", text: "Week of " + monday })); }
      var allDone = d.tasks.every(function (t) { return s.done[t.id]; });
      var cls = "cp-plan__day" + (d.date === today ? " cp-plan__day--today" : "") + (d.date < today && !allDone ? " cp-plan__day--late" : "") + (allDone ? " cp-plan__day--done" : "");
      var ul = h("ul", { class: "cp-plan__tasks" });
      d.tasks.forEach(function (t) {
        var cb = h("input", { type: "checkbox", "data-task": t.id });
        cb.checked = !!s.done[t.id];
        cb.addEventListener("change", function () {
          CP.store.update("plan", {}, function (p) { p.done = p.done || {}; if (cb.checked) p.done[t.id] = CP.today(); else delete p.done[t.id]; return p; });
          s = settings();
          var ok = d.tasks.every(function (x) { return s.done[x.id]; });
          day.classList.toggle("cp-plan__day--done", ok);
        });
        ul.appendChild(h("li", { class: "cp-plan__task cp-plan__task--" + t.kind }, h("label", null, cb, " ",
          t.href ? h("a", { href: t.href, text: t.title, target: /^https?:\/\/(www\.)?youtube/.test(t.href) ? "_blank" : null, rel: /youtube/.test(t.href) ? "noopener" : null }) : h("span", { text: t.title }))));
      });
      var day = h("section", { class: cls, "data-date": d.date },
        h("div", { class: "cp-plan__date" }, h("strong", { text: DOW[dt.getDay()] + " " + d.date }), h("span", { class: "cp-muted", text: d.label })), ul);
      if (d.date === today) todayEl = day;
      list.appendChild(day);
    });
    root.appendChild(list);
    if (todayEl) root.appendChild(h("p", null, h("button", { type: "button", class: "cp-btn cp-btn--small", text: "Jump to today", onclick: function () { todayEl.scrollIntoView({ behavior: "smooth", block: "start" }); } })));
  }

  /** Today's tasks for the dashboard/home summary. */
  function todayTasks() {
    var s = settings();
    if (!s.examDate) return Promise.resolve(null);
    return Promise.all([CP.data("jit.json"), CP.data("chapters.json")]).then(function (r) {
      var plan = schedule(s, units(r[0], r[1])), today = CP.today(), overdue = 0, todays = [];
      plan.days.forEach(function (d) {
        d.tasks.forEach(function (t) {
          if (s.done[t.id]) return;
          if (d.date < today) overdue++;
          else if (d.date === today) todays.push(t);
        });
      });
      return { examDate: s.examDate, daysLeft: CP.daysBetween(today, s.examDate), today: todays, overdue: overdue };
    });
  }

  CP.plan = { units: units, schedule: schedule, settings: settings, todayTasks: todayTasks };

  CP.onPage("plan", function () {
    CP.fresh(".cp-plan", "plan").forEach(function (root) {
      root.classList.add("cp-ui");
      root.textContent = "Loading…";
      Promise.all([CP.data("jit.json"), CP.data("chapters.json")]).then(function (r) { render(root, r[0], r[1]); })
        .catch(function (e) { root.textContent = "Could not build the plan (" + e.message + ")."; });
    });
  });
})();
