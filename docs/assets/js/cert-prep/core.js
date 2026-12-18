/*
 * Cert Prep — core helpers.
 *
 * Every Cert Prep module registers through CertPrep.onPage(). With Material's
 * navigation.instant the page body is swapped without a reload, so modules
 * must (re)initialise on every emission of Material's `document$` observable
 * and must be idempotent for elements they have already set up.
 *
 * All browser storage lives in localStorage under keys prefixed "certprep:".
 */
(function () {
  "use strict";

  var PREFIX = "certprep:";
  var script = document.currentScript;
  // core.js lives at <root>/assets/js/cert-prep/core.js
  var ROOT = script && script.src
    ? new URL("../../../", script.src).href
    : new URL("/", location.href).href;

  /* ------------------------------------------------------------ storage */
  var store = {
    get: function (key, fallback) {
      try {
        var raw = localStorage.getItem(PREFIX + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    set: function (key, value) {
      try {
        localStorage.setItem(PREFIX + key, JSON.stringify(value));
        emit("change", { key: key });
        return true;
      } catch (e) {
        console.warn("[certprep] could not save", key, e);
        return false;
      }
    },
    update: function (key, fallback, fn) {
      var next = fn(store.get(key, fallback));
      store.set(key, next);
      return next;
    },
    remove: function (key) {
      localStorage.removeItem(PREFIX + key);
      emit("change", { key: key });
    },
    /** All Cert Prep keys, without the prefix. */
    keys: function () {
      var out = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(PREFIX) === 0) out.push(k.slice(PREFIX.length));
      }
      return out.sort();
    },
    rawSize: function () {
      var n = 0;
      store.keys().forEach(function (k) {
        n += (localStorage.getItem(PREFIX + k) || "").length + PREFIX.length + k.length;
      });
      return n;
    }
  };

  /* ------------------------------------------------------------ events */
  var listeners = {};
  function on(name, fn) {
    (listeners[name] = listeners[name] || []).push(fn);
  }
  function emit(name, detail) {
    (listeners[name] || []).forEach(function (fn) {
      try { fn(detail); } catch (e) { console.error("[certprep]", e); }
    });
  }

  /* ------------------------------------------------------------ lifecycle */
  function onPage(name, fn) {
    function run() {
      try {
        fn(document);
      } catch (e) {
        console.error("[certprep] " + name + " failed", e);
      }
    }
    if (typeof window.document$ !== "undefined" && window.document$.subscribe) {
      // document$ replays the current page to late subscribers, then emits
      // again after every instant-navigation swap.
      window.document$.subscribe(run);
    } else if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", run);
    } else {
      run();
    }
  }

  /** Elements matching selector that this module has not set up yet. */
  function fresh(selector, flag) {
    var attr = "data-cp-" + flag;
    return Array.prototype.filter.call(
      document.querySelectorAll(selector),
      function (el) {
        if (el.hasAttribute(attr)) return false;
        el.setAttribute(attr, "");
        return true;
      }
    );
  }

  /* ------------------------------------------------------------ data */
  var cache = {};
  function data(name) {
    if (!cache[name]) {
      cache[name] = fetch(ROOT + "cert-prep/data/" + name, { cache: "no-cache" })
        .then(function (r) {
          if (!r.ok) throw new Error(name + ": HTTP " + r.status);
          return r.json();
        })
        .catch(function (e) {
          delete cache[name];
          throw e;
        });
    }
    return cache[name];
  }

  /* ------------------------------------------------------------ dates */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function parseYmd(s) {
    var p = String(s).split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function today() { return ymd(new Date()); }
  function addDays(s, n) {
    var d = parseYmd(s);
    d.setDate(d.getDate() + n);
    return ymd(d);
  }
  function daysBetween(a, b) {
    return Math.round((parseYmd(b) - parseYmd(a)) / 86400000);
  }

  /* ------------------------------------------------------------ DOM */
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") el.className = v;
        else if (k === "text") el.textContent = v;
        else if (k === "html") el.innerHTML = v;
        else if (k.indexOf("on") === 0 && typeof v === "function") el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? "" : v);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c === null || c === undefined || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x) el.appendChild(typeof x === "string" ? document.createTextNode(x) : x); });
      else el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return el;
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function download(filename, text, type) {
    var blob = new Blob([text], { type: type || "application/json" });
    var url = URL.createObjectURL(blob);
    var a = h("a", { href: url, download: filename, style: "display:none" });
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
  }

  /** A two-click confirm button: avoids blocking window.confirm dialogs. */
  function confirmButton(label, confirmLabel, action, cls) {
    var armed = false, timer;
    var btn = h("button", { type: "button", class: "cp-btn " + (cls || ""), text: label });
    btn.addEventListener("click", function () {
      if (!armed) {
        armed = true;
        btn.textContent = confirmLabel;
        btn.classList.add("cp-btn--danger");
        timer = setTimeout(function () {
          armed = false;
          btn.textContent = label;
          btn.classList.remove("cp-btn--danger");
        }, 4000);
        return;
      }
      clearTimeout(timer);
      armed = false;
      btn.textContent = label;
      btn.classList.remove("cp-btn--danger");
      action();
    });
    return btn;
  }

  function normalise(s) {
    return String(s).toLowerCase().replace(/\s+/g, " ").trim();
  }

  window.CertPrep = {
    PREFIX: PREFIX,
    ROOT: ROOT,
    store: store,
    on: on,
    emit: emit,
    onPage: onPage,
    fresh: fresh,
    data: data,
    today: today,
    ymd: ymd,
    parseYmd: parseYmd,
    addDays: addDays,
    daysBetween: daysBetween,
    h: h,
    shuffle: shuffle,
    download: download,
    confirmButton: confirmButton,
    normalise: normalise,
    url: function (path) { return ROOT + path; }
  };
})();
