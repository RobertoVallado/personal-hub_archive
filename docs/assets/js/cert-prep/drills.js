/*
 * Cert Prep — show-output drills and fill-in-the-config exercises.
 *
 * Markup:  <div class="cp-drills" data-set="show"></div>
 *          <div class="cp-drills" data-set="config"></div>
 * Data:    cert-prep/data/drills.json { show: [...], config: [...] }
 * Storage: certprep:drills { show: { <topic>: { n, right } }, config: { <id>: { tries, solved } } }
 *
 * show drill:   { id, topic, title, output, questions: [quiz-style question] }
 * config drill: { id, topic, title, task, prompt, lines: [ "cmd" | ["alt", "alt"] ], anyOrder?, note? }
 */
(function () {
  "use strict";
  var CP = window.CertPrep;
  var h = CP.h;

  /* ============================================================ IOS matcher */
  // Minimum unambiguous abbreviations for common keywords. Anything not listed
  // must be typed with at least 3 characters (or in full if shorter).
  var MIN = {
    interface: 3, switchport: 2, mode: 2, access: 3, trunk: 2, allowed: 2, vlan: 2, native: 2, name: 2,
    "no": 2, shutdown: 4, ip: 2, address: 3, route: 5, routing: 7, router: 6, ospf: 2, network: 3, area: 2,
    "passive-interface": 3, "router-id": 7, priority: 3, encapsulation: 5, dot1q: 3, description: 4,
    hostname: 3, "default-information": 9, originate: 3, "nonegotiate": 4, "spanning-tree": 4, portfast: 4,
    "channel-group": 3, active: 3, passive: 4, cost: 3, "helper-address": 3, standby: 3, preempt: 3,
    voice: 3, add: 3, remove: 3, "ipv6": 4, "unicast-routing": 3, enable: 2, secret: 2, username: 2,
    password: 4, line: 2, vty: 2, login: 4, local: 3, transport: 3, input: 2, ssh: 2, crypto: 2, key: 2,
    generate: 2, rsa: 2, modulus: 3, domain: 2, version: 3, "auto-cost": 4, "reference-bandwidth": 3,
    "ip-address": 4, "default-gateway": 9, bpduguard: 5, rapid: 2, "rapid-pvst": 7, root: 2, primary: 2,
    secondary: 2, "range": 2, "inside": 3, "outside": 3, nat: 2, source: 2, list: 2, overload: 2, "static": 2,
    "access-list": 8, "access-group": 8, permit: 2, deny: 2, "in": 2, "out": 3, any: 2, host: 2
  };
  var IFACE = [
    [/^(g|gi|gig|giga|gigabit|gigabitethernet)$/i, "GigabitEthernet"],
    [/^(f|fa|fas|fast|fastethernet)$/i, "FastEthernet"],
    [/^(te|ten|tengig|tengigabitethernet)$/i, "TenGigabitEthernet"],
    [/^(e|et|eth|ethernet)$/i, "Ethernet"],
    [/^(s|se|ser|serial)$/i, "Serial"],
    [/^(lo|loop|loopback)$/i, "Loopback"],
    [/^(po|port|port-channel)$/i, "Port-channel"],
    [/^(vl|vla|vlan)$/i, "Vlan"]
  ];

  /** Join "g 0/1" into "GigabitEthernet0/1" and expand interface names. */
  function normaliseIfaces(tokens) {
    var out = [];
    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i];
      var m = /^([a-z-]+)(\d+(?:\/\d+)*(?:\.\d+)?(?:-\d+)?)$/i.exec(t);
      var name = m ? m[1] : t, num = m ? m[2] : null;
      if (!num && i + 1 < tokens.length && /^\d+(?:\/\d+)*(?:\.\d+)?(?:-\d+)?$/.test(tokens[i + 1])) num = tokens[i + 1];
      var full = null;
      if (num && i > 0) {
        for (var k = 0; k < IFACE.length; k++) if (IFACE[k][0].test(name)) { full = IFACE[k][1]; break; }
      }
      // `vlan 10` at the start of a line is the VLAN command, not interface Vlan10
      if (full === "Vlan" && i > 0 && !/^(int|inte|inter|interf|interfa|interfac|interface)$/i.test(tokens[i - 1]) && !/^(int|interface|range)$/i.test(tokens[i - 1])) full = null;
      if (full) {
        out.push((full + num).toLowerCase());
        if (!m) i++; // consumed the separate number token
      } else out.push(t);
    }
    return out;
  }
  function tokens(line) {
    return normaliseIfaces(String(line).trim().replace(/\s+/g, " ").split(" ").filter(Boolean));
  }
  function tokenMatches(user, canon) {
    var u = user.toLowerCase(), c = canon.toLowerCase();
    if (u === c) return true;
    // Convention in drills.json: keywords are lowercase; any token with an
    // uppercase letter (hostnames, VLAN names, ACL names) is a literal value.
    if (/[A-Z]/.test(canon)) return false;
    if (!/^[a-z][a-z0-9-]*$/.test(c)) return false;  // values must match exactly
    if (/\d/.test(c) && /\d/.test(u)) return false;  // interface names were expanded already
    var min = MIN[c] !== undefined ? MIN[c] : Math.min(3, c.length);
    return u.length >= min && c.indexOf(u) === 0;
  }
  function lineMatches(user, canon) {
    var a = tokens(user), b = tokens(canon);
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (!tokenMatches(a[i], b[i])) return false;
    return true;
  }
  function anyMatch(user, expected) {
    var alts = Array.isArray(expected) ? expected : [expected];
    return alts.some(function (c) { return lineMatches(user, c); });
  }
  var IGNORE = /^(!.*|end|exit|enable|en|conf(ig(ure)?)?( t(erminal)?)?|configure terminal|do .*|wr(ite)?( mem(ory)?)?|copy run(ning-config)? start(up-config)?)$/i;

  /** Grade typed config. Returns { ok, rows: [{ expected, got, ok }], extra: [lines] } */
  function grade(text, drill) {
    var user = String(text).split(/\r?\n/).map(function (l) { return l.replace(/^\S*[#>]\s*/, "").trim(); })
      .filter(function (l) { return l && !IGNORE.test(l); });
    var rows = [], used = [];
    if (drill.anyOrder) {
      drill.lines.forEach(function (exp) {
        var idx = -1;
        for (var i = 0; i < user.length; i++) if (used.indexOf(i) < 0 && anyMatch(user[i], exp)) { idx = i; break; }
        if (idx >= 0) used.push(idx);
        rows.push({ expected: exp, got: idx >= 0 ? user[idx] : null, ok: idx >= 0 });
      });
    } else {
      var pos = 0;
      drill.lines.forEach(function (exp) {
        var idx = -1;
        for (var i = pos; i < user.length; i++) if (anyMatch(user[i], exp)) { idx = i; break; }
        if (idx >= 0) { used.push(idx); pos = idx + 1; }
        rows.push({ expected: exp, got: idx >= 0 ? user[idx] : null, ok: idx >= 0 });
      });
    }
    var extra = user.filter(function (_, i) { return used.indexOf(i) < 0; });
    return { ok: rows.every(function (r) { return r.ok; }) && !extra.length, rows: rows, extra: extra };
  }

  /* ============================================================ generators */
  function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  function genRouteTable() {
    var L = CP.subnet.lib;
    var A = rint(1, 3) === 1 ? 10 : 172, B = A === 10 ? rint(0, 200) : rint(16, 31);
    var base = (A * 16777216 + B * 65536) >>> 0;
    function n(c, d) { return (base + c * 256 + d) >>> 0; }
    var c1 = rint(1, 50), c2 = c1 + rint(1, 30);
    var connected = [{ net: n(c1, 0), p: 24, ifc: "GigabitEthernet0/0", me: n(c1, 1) }, { net: n(250, 0), p: 30, ifc: "GigabitEthernet0/1", me: n(250, 1) }];
    var nh = L.intToIp(n(250, 2));
    var routes = [
      { code: "O", net: n(c2, 0), p: 24, ad: 110, metric: rint(2, 4) * 10 + 1, via: nh, ifc: "GigabitEthernet0/1" },
      { code: "O", net: n(c2, 128), p: 25, ad: 110, metric: rint(2, 4) * 10 + 1, via: nh, ifc: "GigabitEthernet0/1" },
      { code: "S", net: n(c2 + 1, 0), p: 24, ad: 1, metric: 0, via: L.intToIp(n(250, 2)), ifc: null },
      { code: "S*", net: 0, p: 0, ad: 1, metric: 0, via: "203.0.113.9", ifc: null }
    ];
    var lines = ["Codes: L - local, C - connected, S - static, O - OSPF, * - candidate default", "",
      "Gateway of last resort is 203.0.113.9 to network 0.0.0.0", "",
      "S*    0.0.0.0/0 [1/0] via 203.0.113.9"];
    lines.push("      " + A + "." + B + ".0.0/16 is variably subnetted, 7 subnets, 4 masks");
    connected.forEach(function (c) {
      lines.push("C        " + L.intToIp(c.net) + "/" + c.p + " is directly connected, " + c.ifc);
      lines.push("L        " + L.intToIp(c.me) + "/32 is directly connected, " + c.ifc);
    });
    routes.slice(0, 3).forEach(function (r) {
      lines.push((r.code + "        ").slice(0, 9) + L.intToIp(r.net) + "/" + r.p + " [" + r.ad + "/" + r.metric + "] via " + r.via + (r.ifc ? ", 00:12:41, " + r.ifc : ""));
    });
    var hostInUpper = (n(c2, 128) + rint(1, 126)) >>> 0, hostInLower = (n(c2, 0) + rint(1, 126)) >>> 0;
    var all = routes.map(function (r) { return { net: r.net, p: r.p, via: r.via }; })
      .concat(connected.map(function (c) { return { net: c.net, p: c.p, via: "directly connected" }; }));
    var ext = "198.51.100." + rint(1, 254);
    function best(ip) { var b = L.lpm(all, ip); return L.intToIp(b.net) + "/" + b.p; }
    var options = ["0.0.0.0/0", L.intToIp(n(c2, 0)) + "/24", L.intToIp(n(c2, 128)) + "/25", L.intToIp(n(c2 + 1, 0)) + "/24"];
    return {
      id: "gen-route", topic: "show ip route", title: "Generated routing table", command: "R1# show ip route",
      output: lines.join("\n"),
      questions: [
        { id: "a", type: "single", prompt: "<p>Which route does R1 use for a packet to <code>" + L.intToIp(hostInUpper) + "</code>?</p>", options: options, answer: options.indexOf(best(hostInUpper)),
          explain: "<p>Both the /24 and the /25 contain the address. The router takes the <strong>longest prefix</strong>, the /25.</p>" },
        { id: "b", type: "single", prompt: "<p>Which route does R1 use for a packet to <code>" + L.intToIp(hostInLower) + "</code>?</p>", options: options, answer: options.indexOf(best(hostInLower)),
          explain: "<p>The /25 covers only .128–.255 of that /24, so this address matches only the /24 (and the default route, which is shorter).</p>" },
        { id: "c", type: "single", prompt: "<p>A packet arrives for <code>" + ext + "</code>. What happens?</p>",
          options: ["It is dropped: there is no matching route", "It is forwarded to 203.0.113.9 using the default route", "It is forwarded to " + nh + " because OSPF routes are preferred", "It is flooded out every interface"],
          answer: 1, explain: "<p>No specific route matches, so the <strong>gateway of last resort</strong> (S* 0.0.0.0/0) is used.</p>" },
        { id: "d", type: "text", prompt: "<p>What is the administrative distance of the route to <code>" + L.intToIp(n(c2, 0)) + "/24</code>? (number)</p>", answer: ["110"],
          explain: "<p>In <code>[110/" + routes[0].metric + "]</code> the first number is the AD (OSPF = 110) and the second is the metric (cost).</p>" }
      ]
    };
  }

  function genIpIntBrief() {
    var rows = [
      ["GigabitEthernet0/0", "10.0." + rint(1, 9) + ".1", "YES", "manual", "up", "up"],
      ["GigabitEthernet0/1", "unassigned", "YES", "unset", "administratively down", "down"],
      ["GigabitEthernet0/2", "192.168." + rint(10, 99) + ".1", "YES", "manual", "down", "down"],
      ["Serial0/0/0", "172.16.0." + (rint(0, 60) * 4 + 1), "YES", "manual", "up", "down"],
      ["Loopback0", "1.1.1.1", "YES", "manual", "up", "up"]
    ];
    rows = CP.shuffle(rows.slice(0, 4)).concat([rows[4]]);
    var pad = function (s, n) { s = String(s); while (s.length < n) s += " "; return s; };
    var out = ["Interface              IP-Address      OK? Method Status                Protocol"];
    rows.forEach(function (r) { out.push(pad(r[0], 23) + pad(r[1], 16) + pad(r[2], 4) + pad(r[3], 7) + pad(r[4], 22) + r[5]); });
    var names = rows.map(function (r) { return r[0]; });
    function nameWith(st, pr) { return rows.filter(function (r) { return r[4] === st && r[5] === pr; })[0][0]; }
    return {
      id: "gen-brief", topic: "show ip interface brief", title: "Generated interface summary", command: "R1# show ip interface brief",
      output: out.join("\n"),
      questions: [
        { id: "a", type: "single", prompt: "<p>Which interface was disabled with the <code>shutdown</code> command?</p>", options: names, answer: names.indexOf(nameWith("administratively down", "down")),
          explain: "<p><code>administratively down</code> means someone shut the interface down. <code>no shutdown</code> fixes it.</p>" },
        { id: "b", type: "single", prompt: "<p>Which interface most likely has a Layer 1 problem (cable unplugged, wrong cable or the far end shut down)?</p>", options: names, answer: names.indexOf(nameWith("down", "down")),
          explain: "<p><strong>down/down</strong> means no physical signal. Check the cable, the far end, and speed or duplex settings.</p>" },
        { id: "c", type: "single", prompt: "<p>Serial0/0/0 shows <code>up / down</code>. Which cause fits best?</p>",
          options: ["The cable is unplugged", "A Layer 2 problem such as mismatched encapsulation or missing keepalives from the far end", "Someone typed shutdown on it", "The IP address is in the wrong subnet"],
          answer: 1, explain: "<p>Status up means Layer 1 is fine. Protocol down means the data-link layer isn't working, for example an encapsulation mismatch (HDLC vs PPP) or a problem at the far end. A wrong IP subnet doesn't bring the protocol down.</p>" }
      ]
    };
  }

  /* ============================================================ stats */
  function recordShow(topic, ok) {
    CP.store.update("drills", {}, function (d) {
      d.show = d.show || {};
      var t = d.show[topic] = d.show[topic] || { n: 0, right: 0 };
      t.n++; if (ok) t.right++;
      return d;
    });
  }
  function recordConfig(id, ok) {
    CP.store.update("drills", {}, function (d) {
      d.config = d.config || {};
      var t = d.config[id] = d.config[id] || { tries: 0, solved: false };
      t.tries++; if (ok) t.solved = true;
      return d;
    });
  }

  /* ============================================================ show UI */
  function renderShow(root, data) {
    var topics = ["All"];
    data.show.forEach(function (d) { if (topics.indexOf(d.topic) < 0) topics.push(d.topic); });
    var topic = "All", order = [], pos = 0;
    var chips = h("div", { class: "cp-chips" });
    var stage = h("div", { class: "cp-drill" });
    root.appendChild(chips);
    root.appendChild(stage);

    function pool() {
      var items = data.show.filter(function (d) { return topic === "All" || d.topic === topic; });
      var gens = [];
      if (topic === "All" || topic === "show ip route") gens.push(genRouteTable);
      if (topic === "All" || topic === "show ip interface brief") gens.push(genIpIntBrief);
      return CP.shuffle(items.map(function (d) { return function () { return d; }; }).concat(gens, gens));
    }
    function paintChips() {
      chips.innerHTML = "";
      topics.forEach(function (t) {
        chips.appendChild(h("button", { type: "button", class: "cp-chip" + (t === topic ? " cp-chip--on" : ""), "data-topic": t, text: t,
          onclick: function () { topic = t; order = pool(); pos = 0; paintChips(); next(); } }));
      });
    }
    function next() {
      if (pos >= order.length) { order = pool(); pos = 0; }
      var drill = order[pos++]();
      stage.innerHTML = "";
      var answered = 0;
      var nextBtn = h("button", { type: "button", class: "cp-btn cp-btn--primary", "data-cp-act": "next-drill", text: "Next output →", onclick: next });
      stage.appendChild(h("div", { class: "cp-drill__head" }, h("span", { class: "cp-tag", text: drill.topic }), h("strong", { text: drill.title || "" })));
      stage.appendChild(h("pre", { class: "cp-drill__out" }, h("code", { text: (drill.command ? drill.command + "\n" : "") + drill.output })));
      var qs = h("div", { class: "cp-drill__qs" });
      stage.appendChild(qs);
      drill.questions.forEach(function (q, i) {
        qs.appendChild(question(drill, q, i + 1, function () { answered++; }));
      });
      stage.appendChild(h("div", { class: "cp-q__actions" }, nextBtn));
      root._cpCurrent = drill;
    }
    paintChips();
    order = pool();
    next();
  }

  /** A self-contained question card that records into drill stats. */
  function question(drill, q, n, onAnswer) {
    var name = "cp-d-" + drill.id + "-" + q.id + "-" + Math.random().toString(36).slice(2, 6);
    var inputs = [], fb = h("div", { class: "cp-q__feedback" });
    var body = h("div", { class: "cp-q__body" });
    if (q.type === "text") {
      var inp = h("input", { type: "text", class: "cp-input", "aria-label": "Answer", spellcheck: "false", autocomplete: "off" });
      inputs.push(inp); body.appendChild(inp);
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
    } else {
      var ul = h("ul", { class: "cp-q__options" });
      q.options.forEach(function (o, i) {
        var input = h("input", { type: q.type === "multi" ? "checkbox" : "radio", name: name, value: String(i) });
        inputs.push(input);
        ul.appendChild(h("li", null, h("label", null, input, h("span", { html: o }))));
      });
      body.appendChild(ul);
    }
    var btn = h("button", { type: "button", class: "cp-btn", text: "Check", onclick: check });
    var card = h("section", { class: "cp-q", "data-qid": q.id }, h("div", { class: "cp-q__prompt", html: q.prompt }), body, h("div", { class: "cp-q__actions" }, btn), fb);
    function check() {
      var p;
      if (q.type === "text") p = inputs[0].value;
      else if (q.type === "multi") p = inputs.filter(function (i) { return i.checked; }).map(function (i) { return +i.value; });
      else { var s = inputs.filter(function (i) { return i.checked; })[0]; p = s ? +s.value : null; }
      if (p === null || p === "" || (Array.isArray(p) && !p.length)) { fb.textContent = "Pick an answer first."; return; }
      var ok = CP.quizIsCorrect(q, p);
      recordShow(drill.topic, ok);
      if (!ok && CP.queueMissed) {
        var copy = JSON.parse(JSON.stringify(q));
        copy.prompt = "<pre><code>" + escapeHtml((drill.command ? drill.command + "\n" : "") + drill.output) + "</code></pre>" + q.prompt;
        CP.queueMissed("drill:" + drill.id + ":" + q.id, copy, "Drill: " + drill.topic);
      }
      card.classList.add(ok ? "cp-q--right" : "cp-q--wrong");
      inputs.forEach(function (i) {
        i.disabled = true;
        if (q.type !== "text") {
          var v = +i.value, right = Array.isArray(q.answer) ? q.answer.indexOf(v) >= 0 : q.answer === v;
          i.closest("li").classList.toggle("cp-opt--answer", right);
        }
      });
      btn.hidden = true;
      fb.innerHTML = "";
      fb.appendChild(h("p", { class: "cp-q__verdict", text: ok ? "Correct." : "Not quite." }));
      if (!ok && q.type === "text") fb.appendChild(h("p", { html: "<strong>Answer:</strong> " + escapeHtml(q.answer[0]) }));
      if (q.explain) fb.appendChild(h("div", { class: "cp-q__explain", html: q.explain }));
      onAnswer(ok);
    }
    return card;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }

  /* ============================================================ config UI */
  function renderConfig(root, data) {
    var list = data.config;
    var solved = (CP.store.get("drills", {}).config) || {};
    var sel = h("select", { class: "cp-select", "aria-label": "Exercise" });
    list.forEach(function (d, i) {
      sel.appendChild(h("option", { value: String(i), text: (solved[d.id] && solved[d.id].solved ? "✓ " : "") + d.topic + ": " + d.title }));
    });
    var stage = h("div", { class: "cp-drill" });
    root.appendChild(h("div", { class: "cp-sn__bar" }, h("label", null, "Exercise ", sel)));
    root.appendChild(stage);

    function show(i) {
      var d = list[i];
      stage.innerHTML = "";
      var ta = h("textarea", { class: "cp-notes__text cp-cfg__input", rows: String(Math.max(4, d.lines.length + 1)), spellcheck: "false",
        "aria-label": "Your configuration", placeholder: "Type the commands, one per line. Abbreviations are fine." });
      var fb = h("div", { class: "cp-cfg__fb", "aria-live": "polite" });
      var check = h("button", { type: "button", class: "cp-btn cp-btn--primary", "data-cp-act": "check-config", text: "Check config", onclick: function () {
        if (!ta.value.trim()) { fb.textContent = "Type your commands first."; return; }
        var r = grade(ta.value, d);
        recordConfig(d.id, r.ok);
        fb.innerHTML = "";
        fb.appendChild(h("p", { class: "cp-q__verdict " + (r.ok ? "cp-ok" : "cp-err"), text: r.ok ? "All lines match." : "Not yet: see below." }));
        var tb = h("tbody");
        r.rows.forEach(function (row) {
          var exp = Array.isArray(row.expected) ? row.expected[0] : row.expected;
          tb.appendChild(h("tr", { class: row.ok ? "cp-row--ok" : "cp-row--bad" },
            h("td", { text: row.ok ? "✓" : "✗" }), h("td", null, h("code", { text: row.ok ? row.got : "(missing)" })), h("td", null, h("code", { text: exp }))));
        });
        r.extra.forEach(function (x) {
          tb.appendChild(h("tr", { class: "cp-row--bad" }, h("td", { text: "?" }), h("td", null, h("code", { text: x })), h("td", { text: "not expected here (typo, wrong mode or wrong order?)" })));
        });
        fb.appendChild(h("table", { class: "cp-cfg__table" }, h("thead", null, h("tr", null, h("th", { text: "" }), h("th", { text: "You typed" }), h("th", { text: "Expected" }))), tb));
        if (d.note) fb.appendChild(h("div", { class: "cp-q__explain", html: d.note }));
        if (r.ok) sel.options[i].text = "✓ " + d.topic + ": " + d.title;
      } });
      var reveal = h("details", { class: "cp-cfg__answer" }, h("summary", { text: "Show a model answer" }),
        h("pre", null, h("code", { text: (d.prompt ? d.prompt + "\n" : "") + d.lines.map(function (l) { return Array.isArray(l) ? l[0] : l; }).join("\n") })));
      stage.appendChild(h("div", { class: "cp-drill__head" }, h("span", { class: "cp-tag", text: d.topic }), h("strong", { text: d.title })));
      stage.appendChild(h("div", { class: "cp-q__prompt", html: d.task }));
      if (d.prompt) stage.appendChild(h("p", { class: "cp-muted", html: "Start from: <code>" + escapeHtml(d.prompt) + "</code>" + (d.anyOrder ? " · order doesn't matter" : " · order matters") }));
      stage.appendChild(ta);
      stage.appendChild(h("div", { class: "cp-q__actions" }, check,
        h("button", { type: "button", class: "cp-btn", text: "Next exercise →", onclick: function () { sel.value = String((i + 1) % list.length); show((i + 1) % list.length); } })));
      stage.appendChild(fb);
      stage.appendChild(reveal);
      root._cpCurrent = d;
    }
    sel.addEventListener("change", function () { show(+sel.value); });
    show(0);
  }

  CP.drills = { grade: grade, lineMatches: lineMatches, tokens: tokens, genRouteTable: genRouteTable, genIpIntBrief: genIpIntBrief };

  CP.onPage("drills", function () {
    CP.fresh(".cp-drills[data-set]", "drills").forEach(function (root) {
      root.classList.add("cp-ui");
      root.textContent = "Loading…";
      CP.data("drills.json").then(function (data) {
        root.innerHTML = "";
        if (root.getAttribute("data-set") === "config") renderConfig(root, data);
        else renderShow(root, data);
      }).catch(function (e) { root.textContent = "Could not load drills (" + e.message + ")."; });
    });
  });
})();
