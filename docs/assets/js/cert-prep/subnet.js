/*
 * Cert Prep — subnetting trainer.
 *
 * Markup:  <div class="cp-subnet"></div>
 * Storage: certprep:subnet { modes: { <mode>: { n, right, ms, streak, best } },
 *                            recent: [ { m, ok, ms, at } ] (last 200) }
 *
 * The arithmetic lives in CP.subnet.lib (pure functions, no DOM).
 */
(function () {
  "use strict";
  var CP = window.CertPrep;
  var h = CP.h;

  /* ============================================================ pure lib */
  function ipToInt(s) {
    var m = /^\s*(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\s*$/.exec(String(s));
    if (!m) return null;
    var n = 0;
    for (var i = 1; i <= 4; i++) {
      var o = +m[i];
      if (o > 255 || (m[i].length > 1 && m[i][0] === "0")) return null;
      n = n * 256 + o;
    }
    return n >>> 0;
  }
  function intToIp(n) {
    return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
  }
  function maskInt(p) { return p === 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0; }
  function maskStr(p) { return intToIp(maskInt(p)); }
  function prefixFromMask(s) {
    var n = ipToInt(s);
    if (n === null) return null;
    for (var p = 0; p <= 32; p++) if (maskInt(p) === n) return p;
    return null; // not a contiguous mask
  }
  function network(ip, p) { return (ip & maskInt(p)) >>> 0; }
  function broadcast(ip, p) { return (network(ip, p) | (~maskInt(p) >>> 0)) >>> 0; }
  function usable(p) {
    if (p === 32) return 1;
    if (p === 31) return 2; // RFC 3021 point-to-point
    return Math.pow(2, 32 - p) - 2;
  }
  function prefixForHosts(n) {
    for (var p = 30; p >= 0; p--) if (usable(p) >= n) return p;
    return null;
  }
  function contains(net, p, ip) { return network(ip, p) === network(net, p); }
  function lpm(routes, ip) {
    var best = null;
    routes.forEach(function (r) {
      if (contains(r.net, r.p, ip) && (!best || r.p > best.p)) best = r;
    });
    return best;
  }
  function explainNetwork(ip, p) {
    var o = intToIp(ip).split(".").map(Number);
    var net = intToIp(network(ip, p)), bc = intToIp(broadcast(ip, p));
    if (p % 8 === 0) {
      return "/" + p + " ends on an octet boundary. Keep the first " + (p / 8) + " octet(s) and set the rest to 0 for the network (" + net +
        ") or to 255 for the broadcast (" + bc + ").";
    }
    var idx = Math.floor(p / 8);
    var maskOct = 256 - Math.pow(2, 8 - (p % 8));
    var block = 256 - maskOct;
    var start = Math.floor(o[idx] / block) * block;
    return "/" + p + " = " + maskStr(p) + ". The interesting octet is octet " + (idx + 1) + " (mask " + maskOct +
      "), so the block size is 256 − " + maskOct + " = " + block + ". " + o[idx] + " falls in the block starting at " + start +
      " (" + start + "–" + (start + block - 1) + "). Network " + net + ", broadcast " + bc +
      ", usable " + intToIp(network(ip, p) + 1) + " – " + intToIp(broadcast(ip, p) - 1) + ".";
  }

  var lib = {
    ipToInt: ipToInt, intToIp: intToIp, maskInt: maskInt, maskStr: maskStr, prefixFromMask: prefixFromMask,
    network: network, broadcast: broadcast, usable: usable, prefixForHosts: prefixForHosts,
    contains: contains, lpm: lpm, explainNetwork: explainNetwork
  };

  /* ============================================================ generators */
  function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  var RANGES = { easy: [24, 30], mid: [16, 30], all: [8, 30] };

  function randomIp() {
    var kind = rint(0, 3);
    if (kind === 0) return ipToInt("10." + rint(0, 255) + "." + rint(0, 255) + "." + rint(0, 255));
    if (kind === 1) return ipToInt("172." + rint(16, 31) + "." + rint(0, 255) + "." + rint(0, 255));
    if (kind === 2) return ipToInt("192.168." + rint(0, 255) + "." + rint(0, 255));
    var first = pick([rint(1, 126), rint(128, 223)]);
    return ipToInt(first + "." + rint(0, 255) + "." + rint(0, 255) + "." + rint(0, 255));
  }
  function randomPrefix(level) { var r = RANGES[level] || RANGES.easy; return rint(r[0], r[1]); }
  /** Pick a "harder" prefix more often: not on an octet boundary. */
  function prefixNoBoundary(level) {
    var p, tries = 0;
    do { p = randomPrefix(level); tries++; } while (p % 8 === 0 && tries < 5);
    return p;
  }
  function hostIn(net, p) {
    var size = Math.pow(2, 32 - p);
    return (net + (size > 2 ? rint(1, size - 2) : 0)) >>> 0;
  }

  var MODES = {
    mask: {
      title: "Mask ↔ prefix",
      gen: function (level) {
        var p = randomPrefix(level === "easy" ? "mid" : level);
        if (Math.random() < 0.5) {
          return { prompt: "Write <strong>/" + p + "</strong> as a dotted-decimal mask.", fields: ["Mask"],
            check: function (v) { return ipToInt(v[0]) === maskInt(p); }, answer: maskStr(p),
            explain: p + " ones followed by " + (32 - p) + " zeros: " + maskStr(p) + "." };
        }
        return { prompt: "What prefix length is the mask <code>" + maskStr(p) + "</code>?", fields: ["Prefix (e.g. /26)"],
          check: function (v) { return parseInt(String(v[0]).replace("/", ""), 10) === p; }, answer: "/" + p,
          explain: maskStr(p) + " has " + p + " one-bits, so /" + p + "." };
      }
    },
    netbcast: {
      title: "Network & broadcast",
      gen: function (level) {
        var p = prefixNoBoundary(level), ip = hostIn(network(randomIp(), p), p);
        return { prompt: "For host <code>" + intToIp(ip) + "/" + p + "</code>, what are the network and broadcast addresses?",
          fields: ["Network address", "Broadcast address"],
          check: function (v) { return ipToInt(v[0]) === network(ip, p) && ipToInt(v[1]) === broadcast(ip, p); },
          answer: intToIp(network(ip, p)) + " and " + intToIp(broadcast(ip, p)),
          explain: explainNetwork(ip, p) };
      }
    },
    hosts: {
      title: "Usable hosts",
      gen: function (level) {
        if (Math.random() < 0.5) {
          var p = randomPrefix(level);
          return { prompt: "How many usable host addresses does a <strong>/" + p + "</strong> subnet (" + maskStr(p) + ") have?",
            fields: ["Usable hosts"],
            check: function (v) { return parseInt(String(v[0]).replace(/[,\s]/g, ""), 10) === usable(p); },
            answer: usable(p).toLocaleString("en-US"),
            explain: (32 - p) + " host bits: 2<sup>" + (32 - p) + "</sup> − 2 = " + usable(p).toLocaleString("en-US") + " (minus the network and broadcast addresses)." };
        }
        var r = RANGES[level] || RANGES.easy;
        var need = rint(2, usable(Math.max(r[0], 20)));
        if (level === "easy") need = rint(2, 250);
        var bp = prefixForHosts(need);
        return { prompt: "A LAN needs <strong>" + need + "</strong> usable host addresses. What is the longest prefix (smallest subnet) that fits?",
          fields: ["Prefix (e.g. /26)"],
          check: function (v) { return parseInt(String(v[0]).replace("/", ""), 10) === bp; },
          answer: "/" + bp + " (" + maskStr(bp) + ")",
          explain: "/" + bp + " gives " + usable(bp).toLocaleString("en-US") + " usable hosts; /" + (bp + 1) + " would give only " + usable(bp + 1).toLocaleString("en-US") + "." };
      }
    },
    same: {
      title: "Same subnet?",
      gen: function (level) {
        var p = prefixNoBoundary(level), a = randomIp(), net = network(a, p), size = Math.pow(2, 32 - p);
        var same = Math.random() < 0.5, b;
        if (same) b = hostIn(net, p);
        else {
          // a neighbouring subnet: looks close but is not the same
          var neighbour = (net + (Math.random() < 0.5 ? size : -size)) >>> 0;
          b = hostIn(neighbour, p);
        }
        return { prompt: "With mask <code>" + maskStr(p) + "</code> (/" + p + "), are <code>" + intToIp(a) + "</code> and <code>" + intToIp(b) + "</code> in the same subnet?",
          choices: ["Yes", "No"],
          check: function (v) { return (v[0] === "Yes") === contains(a, p, b); },
          answer: contains(a, p, b) ? "Yes" : "No",
          explain: intToIp(a) + " is in " + intToIp(network(a, p)) + "/" + p + "; " + intToIp(b) + " is in " + intToIp(network(b, p)) + "/" + p + "." };
      }
    },
    which: {
      title: "Which subnet?",
      gen: function (level) {
        var p = prefixNoBoundary(level === "easy" ? "easy" : level), size = Math.pow(2, 32 - p);
        var base = network(randomIp(), p);
        var k = rint(0, 3);
        var first = (base - k * size) >>> 0;
        var nets = [0, 1, 2, 3].map(function (i) { return (first + i * size) >>> 0; });
        var target = hostIn(base, p);
        var labels = nets.map(function (n) { return intToIp(n) + "/" + p; });
        return { prompt: "Which subnet contains <code>" + intToIp(target) + "</code>?",
          choices: labels,
          check: function (v) { return v[0] === intToIp(base) + "/" + p; },
          answer: intToIp(base) + "/" + p,
          explain: explainNetwork(target, p) };
      }
    },
    lpm: {
      title: "Longest-prefix match",
      gen: function () {
        var dest = randomIp();
        var p16 = network(dest, 16), p24 = network(dest, 24);
        var p26 = network(dest, 26), size26 = 64;
        var neighbour26 = (p26 ^ size26) >>> 0; // same /24, different /26
        var useNeighbour = Math.random() < 0.5;
        var routes = [
          { code: "S*", net: 0, p: 0, ad: "1/0", via: "203.0.113.1" },
          { code: "O", net: p16, p: 16, ad: "110/30", via: "10.255.0.2" },
          { code: "O", net: p24, p: 24, ad: "110/20", via: "10.255.0.6" },
          { code: "S", net: useNeighbour ? neighbour26 : p26, p: 26, ad: "1/0", via: "10.255.0.10" }
        ];
        if (Math.random() < 0.4) routes.push({ code: "D", net: network(dest ^ 0x10000, 16), p: 16, ad: "90/2816", via: "10.255.0.14" });
        var best = lpm(routes, dest);
        var lines = CP.shuffle(routes).map(function (r) {
          return (r.code + "      ").slice(0, 5) + intToIp(r.net) + "/" + r.p + " [" + r.ad + "] via " + r.via;
        });
        return { prompt: "<p>A packet arrives for <code>" + intToIp(dest) + "</code>. Which next hop does the router use?</p><pre><code>" + lines.join("\n") + "</code></pre>",
          choices: routes.map(function (r) { return r.via; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(),
          check: function (v) { return v[0] === best.via; },
          answer: best.via + " (" + intToIp(best.net) + "/" + best.p + ")",
          explain: "The router uses the <strong>longest prefix</strong> that contains the destination, whatever the administrative distance. " +
            (useNeighbour ? "The /26 covers " + intToIp(neighbour26) + "–" + intToIp(broadcast(neighbour26, 26)) + ", which does not include the destination, so the /24 wins." :
              "The /26 contains the destination and is the most specific route.") +
            " AD only breaks ties between routes to the <em>same</em> prefix." };
      }
    },
    trap: {
      title: "Broadcast traps",
      gen: function (level) {
        var lv = level === "easy" ? "mid" : level;
        var p = randomPrefix(lv), net = network(randomIp(), p), size = Math.pow(2, 32 - p), kind = rint(0, 2), addr, ans;
        if (kind === 0) { addr = net; ans = "Network address"; }
        else if (kind === 1) { addr = broadcast(net, p); ans = "Broadcast address"; }
        else {
          // a valid host that *looks* suspicious: last octet .0 or .255 inside a bigger block
          if (p <= 23) {
            var candidates = [];
            for (var x = net + 256; x < net + size - 1; x += 256) candidates.push(x >>> 0, (x - 1) >>> 0);
            addr = candidates.length ? pick(candidates) : hostIn(net, p);
          } else addr = hostIn(net, p);
          ans = "Valid host address";
        }
        return { prompt: "Can <code>" + intToIp(addr) + "/" + p + "</code> be assigned to a host interface?",
          choices: ["Valid host address", "Network address", "Broadcast address"],
          check: function (v) { return v[0] === ans; },
          answer: ans,
          explain: explainNetwork(addr, p) + (ans === "Valid host address" && /\.(0|255)$/.test(intToIp(addr)) ? " An address ending in .0 or .255 can still be a normal host when the subnet is bigger than a /24." : "") };
      }
    }
  };

  /* ============================================================ UI */
  function stats() { return CP.store.get("subnet", { modes: {}, recent: [] }); }
  function record(mode, ok, ms) {
    return CP.store.update("subnet", { modes: {}, recent: [] }, function (s) {
      s.modes = s.modes || {}; s.recent = s.recent || [];
      var m = s.modes[mode] = s.modes[mode] || { n: 0, right: 0, ms: 0, streak: 0, best: 0 };
      m.n++; m.ms += ms;
      if (ok) { m.right++; m.streak++; m.best = Math.max(m.best, m.streak); } else m.streak = 0;
      s.recent.push({ m: mode, ok: ok, ms: Math.round(ms), at: CP.today() });
      if (s.recent.length > 200) s.recent = s.recent.slice(-200);
      return s;
    });
  }

  function render(root) {
    root.innerHTML = "";
    root.classList.add("cp-ui");
    var mode = root.getAttribute("data-mode") || "netbcast";
    var level = CP.store.get("subnetLevel", "easy");
    var timerId = null;

    var modeBar = h("div", { class: "cp-chips", role: "tablist", "aria-label": "Trainer mode" });
    Object.keys(MODES).forEach(function (k) {
      modeBar.appendChild(h("button", { type: "button", role: "tab", class: "cp-chip" + (k === mode ? " cp-chip--on" : ""), "data-mode": k, "aria-selected": String(k === mode), text: MODES[k].title,
        onclick: function () { mode = k; root.setAttribute("data-mode", k); stop(); render(root); } }));
    });
    var levelSel = h("select", { class: "cp-select", "aria-label": "Prefix range" },
      h("option", { value: "easy", text: "/24 – /30" }), h("option", { value: "mid", text: "/16 – /30" }), h("option", { value: "all", text: "/8 – /30" }));
    levelSel.value = level;
    levelSel.addEventListener("change", function () { CP.store.set("subnetLevel", levelSel.value); level = levelSel.value; newQuestion(); });

    var timer = h("span", { class: "cp-sn__timer", text: "0.0 s" });
    var streak = h("span", { class: "cp-sn__streak" });
    var qBox = h("div", { class: "cp-sn__q" });
    var statsBox = h("div", { class: "cp-sn__stats" });

    root.appendChild(modeBar);
    root.appendChild(h("div", { class: "cp-sn__bar" }, h("label", null, "Prefixes ", levelSel), timer, streak));
    root.appendChild(qBox);
    root.appendChild(statsBox);

    function paintStats() {
      var s = stats(), m = (s.modes || {})[mode] || { n: 0, right: 0, ms: 0, streak: 0, best: 0 };
      streak.textContent = "Streak " + m.streak + " · best " + m.best;
      statsBox.innerHTML = "";
      var tbody = h("tbody");
      Object.keys(MODES).forEach(function (k) {
        var x = (s.modes || {})[k];
        if (!x) return;
        tbody.appendChild(h("tr", null, h("td", { text: MODES[k].title }), h("td", { text: x.right + " / " + x.n }),
          h("td", { text: Math.round(100 * x.right / x.n) + "%" }), h("td", { text: (x.ms / x.n / 1000).toFixed(1) + " s" }), h("td", { text: String(x.best) })));
      });
      if (tbody.children.length) {
        statsBox.appendChild(h("table", null, h("thead", null, h("tr", null, h("th", { text: "Mode" }), h("th", { text: "Right" }), h("th", { text: "Accuracy" }), h("th", { text: "Avg time" }), h("th", { text: "Best streak" }))), tbody));
      }
    }
    function stop() { if (timerId) { clearInterval(timerId); timerId = null; } }

    function newQuestion() {
      stop();
      var q = MODES[mode].gen(level), t0 = performance.now(), answered = false;
      qBox.innerHTML = "";
      var inputs = [];
      var feedback = h("div", { class: "cp-sn__feedback", "aria-live": "polite" });
      var nextBtn = h("button", { type: "button", class: "cp-btn cp-btn--primary", "data-cp-act": "next", text: "Next (Enter)", hidden: true, onclick: newQuestion });
      var form = h("form", { class: "cp-sn__form", autocomplete: "off" });

      function submit(values) {
        if (answered) return;
        var ms = performance.now() - t0;
        stop();
        answered = true;
        var ok = !!q.check(values);
        record(mode, ok, ms);
        qBox.classList.toggle("cp-sn--right", ok);
        qBox.classList.toggle("cp-sn--wrong", !ok);
        inputs.forEach(function (i) { i.disabled = true; });
        feedback.innerHTML = "";
        feedback.appendChild(h("p", { class: "cp-q__verdict", html: (ok ? "Correct" : "Not quite") + " · " + (ms / 1000).toFixed(1) + " s" }));
        if (!ok) feedback.appendChild(h("p", { html: "<strong>Answer:</strong> " + q.answer }));
        feedback.appendChild(h("p", { class: "cp-q__explain", html: q.explain }));
        nextBtn.hidden = false;
        nextBtn.focus();
        paintStats();
      }

      if (q.choices) {
        var wrap = h("div", { class: "cp-sn__choices" });
        q.choices.forEach(function (c, i) {
          var b = h("button", { type: "button", class: "cp-btn", "data-choice": c, text: (i + 1) + ". " + c, onclick: function () { b.classList.add("cp-chip--on"); submit([c]); } });
          inputs.push(b);
          wrap.appendChild(b);
        });
        form.appendChild(wrap);
        qBox._cpKeys = function (e) {
          var n = parseInt(e.key, 10);
          if (!answered && n >= 1 && n <= q.choices.length) inputs[n - 1].click();
          else if (answered && e.key === "Enter") { e.preventDefault(); newQuestion(); }
        };
      } else {
        q.fields.forEach(function (f) {
          var inp = h("input", { type: "text", class: "cp-input", placeholder: f, "aria-label": f, spellcheck: "false", inputmode: "decimal" });
          inputs.push(inp);
          form.appendChild(h("label", { class: "cp-sn__field" }, h("span", { text: f }), inp));
        });
        form.appendChild(h("button", { type: "submit", class: "cp-btn cp-btn--primary", "data-cp-act": "check", text: "Check" }));
        qBox._cpKeys = function (e) {
          if (answered && e.key === "Enter") { e.preventDefault(); newQuestion(); }
        };
      }
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (answered) { newQuestion(); return; }
        var vals = inputs.map(function (i) { return i.value.trim(); });
        if (vals.some(function (v) { return !v; })) { feedback.textContent = "Fill in every field."; return; }
        submit(vals);
      });

      qBox.classList.remove("cp-sn--right", "cp-sn--wrong");
      qBox.appendChild(h("div", { class: "cp-sn__prompt", html: q.prompt }));
      qBox.appendChild(form);
      qBox.appendChild(feedback);
      qBox.appendChild(nextBtn);
      if (inputs[0] && inputs[0].tagName === "INPUT") inputs[0].focus({ preventScroll: true });
      timerId = setInterval(function () {
        if (!document.body.contains(timer)) { stop(); return; }
        timer.textContent = ((performance.now() - t0) / 1000).toFixed(1) + " s";
      }, 100);
      root._cpCurrent = q; // exposed for automated tests
    }

    paintStats();
    newQuestion();
  }

  if (!window.__cpSubnetKeys) {
    window.__cpSubnetKeys = true;
    document.addEventListener("keydown", function (e) {
      var q = document.querySelector(".cp-sn__q");
      if (!q || !q._cpKeys) return;
      if (e.target.tagName === "INPUT" && e.key !== "Enter") return;
      if (e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA") return;
      if (e.target.tagName === "INPUT" && !q.querySelector("input:disabled")) return; // form submit handles Enter
      q._cpKeys(e);
    });
  }

  CP.subnet = { lib: lib, modes: MODES, stats: stats };

  CP.onPage("subnet", function () {
    CP.fresh(".cp-subnet", "subnet").forEach(render);
  });
})();
