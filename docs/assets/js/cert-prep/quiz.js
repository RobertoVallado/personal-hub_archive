/*
 * Cert Prep — inline chapter quizzes.
 *
 * Markup:  <div class="cp-quiz" data-quiz="1.1"></div>
 * Data:    cert-prep/data/quizzes.json  { "1.1": [question, ...], ... }
 *
 * Question shape:
 *   { "id": "q1", "type": "single" | "multi" | "text",
 *     "prompt": "<html>", "options": ["<html>", ...],
 *     "answer": 0 | [0, 2] | ["accepted", "answers"],
 *     "explain": "<html>" }
 *
 * Results:  certprep:quiz  { "1.1": { "q1": { correct, attempts, at, picked } } }
 * Misses are queued in certprep:missed for the flashcard module.
 */
(function () {
  "use strict";
  var CP = window.CertPrep;
  var h = CP.h;

  function isCorrect(q, picked) {
    if (q.type === "text") {
      var v = CP.normalise(picked || "");
      return (q.answer || []).some(function (a) { return CP.normalise(a) === v; });
    }
    if (q.type === "multi") {
      var want = (q.answer || []).slice().sort().join(",");
      return (picked || []).slice().sort().join(",") === want;
    }
    return picked === q.answer;
  }

  function answerText(q) {
    if (q.type === "text") return q.answer[0];
    var idx = Array.isArray(q.answer) ? q.answer : [q.answer];
    return idx.map(function (i) { return q.options[i]; }).join("<br>");
  }

  /** Queue a missed question as a flashcard (used by quizzes and the exam). */
  function queueMissed(id, q, source) {
    CP.store.update("missed", [], function (list) {
      if (list.some(function (c) { return c.id === id; })) return list;
      list.push({
        id: id,
        front: q.prompt,
        back: "<p><strong>Answer:</strong> " + answerText(q) + "</p>" + (q.explain || ""),
        source: source,
        added: CP.today()
      });
      return list;
    });
  }

  function renderQuestion(quizId, q, n, onDone) {
    var key = quizId;
    var saved = (CP.store.get("quiz", {})[key] || {})[q.id];
    var name = "cp-q-" + quizId.replace(/\W/g, "_") + "-" + q.id;

    var body = h("div", { class: "cp-q__body" });
    var inputs = [];
    if (q.type === "text") {
      var inp = h("input", { type: "text", class: "cp-input", "aria-label": "Your answer", autocomplete: "off", spellcheck: "false" });
      inputs.push(inp);
      body.appendChild(inp);
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
    } else {
      var ul = h("ul", { class: "cp-q__options" });
      q.options.forEach(function (opt, i) {
        var input = h("input", { type: q.type === "multi" ? "checkbox" : "radio", name: name, value: String(i) });
        inputs.push(input);
        ul.appendChild(h("li", null, h("label", null, input, h("span", { html: opt }))));
      });
      body.appendChild(ul);
    }

    var feedback = h("div", { class: "cp-q__feedback", "aria-live": "polite" });
    var checkBtn = h("button", { type: "button", class: "cp-btn cp-btn--primary", text: "Check" });
    var retryBtn = h("button", { type: "button", class: "cp-btn", text: "Try again", hidden: true });

    var card = h("section", { class: "cp-q", "data-qid": q.id },
      h("div", { class: "cp-q__head" },
        h("span", { class: "cp-q__num", text: "Question " + n }),
        q.type === "multi" ? h("span", { class: "cp-q__hint", text: "Select all that apply" }) : null),
      h("div", { class: "cp-q__prompt", html: q.prompt }),
      body,
      h("div", { class: "cp-q__actions" }, checkBtn, retryBtn),
      feedback);

    function picked() {
      if (q.type === "text") return inputs[0].value;
      if (q.type === "multi") return inputs.filter(function (i) { return i.checked; }).map(function (i) { return +i.value; });
      var sel = inputs.filter(function (i) { return i.checked; })[0];
      return sel ? +sel.value : null;
    }

    function show(ok, p) {
      card.classList.toggle("cp-q--right", ok);
      card.classList.toggle("cp-q--wrong", !ok);
      inputs.forEach(function (i) { i.disabled = true; });
      if (q.type === "text") inputs[0].value = p || "";
      else inputs.forEach(function (i) {
        var v = +i.value;
        i.checked = Array.isArray(p) ? p.indexOf(v) >= 0 : p === v;
        var right = Array.isArray(q.answer) ? q.answer.indexOf(v) >= 0 : q.answer === v;
        i.closest("li").classList.toggle("cp-opt--answer", right);
      });
      feedback.innerHTML = "";
      feedback.appendChild(h("p", { class: "cp-q__verdict", text: ok ? "Correct." : "Not quite." }));
      if (!ok) feedback.appendChild(h("p", { html: "<strong>Answer:</strong> " + answerText(q) }));
      if (q.explain) feedback.appendChild(h("div", { class: "cp-q__explain", html: q.explain }));
      if (!ok) feedback.appendChild(h("p", { class: "cp-q__queued", text: "Added to your flashcard review queue." }));
      checkBtn.hidden = true;
      retryBtn.hidden = false;
    }

    function check() {
      var p = picked();
      if (p === null || (Array.isArray(p) && !p.length) || (q.type === "text" && !String(p).trim())) {
        feedback.textContent = "Pick an answer first.";
        return;
      }
      var ok = isCorrect(q, p);
      CP.store.update("quiz", {}, function (all) {
        var qz = all[key] = all[key] || {};
        var prev = qz[q.id] || { attempts: 0 };
        qz[q.id] = { correct: ok, attempts: prev.attempts + 1, at: CP.today(), picked: p, firstTry: prev.attempts === 0 ? ok : prev.firstTry };
        return all;
      });
      if (!ok) queueMissed("quiz:" + quizId + ":" + q.id, q, "Quiz " + quizId);
      show(ok, p);
      onDone();
    }

    checkBtn.addEventListener("click", check);
    retryBtn.addEventListener("click", function () {
      card.classList.remove("cp-q--right", "cp-q--wrong");
      inputs.forEach(function (i) {
        i.disabled = false;
        if (q.type === "text") i.value = ""; else i.checked = false;
        var li = i.closest("li"); if (li) li.classList.remove("cp-opt--answer");
      });
      feedback.innerHTML = "";
      checkBtn.hidden = false;
      retryBtn.hidden = true;
    });

    if (saved) show(saved.correct, saved.picked);
    return card;
  }

  function render(el, questions) {
    var quizId = el.getAttribute("data-quiz");
    var score = h("span", { class: "cp-quiz__score" });
    function updateScore() {
      var res = CP.store.get("quiz", {})[quizId] || {};
      var done = 0, right = 0;
      questions.forEach(function (q) { if (res[q.id]) { done++; if (res[q.id].correct) right++; } });
      score.textContent = done ? right + " / " + questions.length + " correct" : questions.length + " questions";
    }
    el.innerHTML = "";
    el.classList.add("cp-ui");
    el.appendChild(h("header", { class: "cp-quiz__head" },
      h("strong", { text: "Check your understanding" }), score));
    questions.forEach(function (q, i) { el.appendChild(renderQuestion(quizId, q, i + 1, updateScore)); });
    updateScore();
  }

  CP.queueMissed = queueMissed;
  CP.quizIsCorrect = isCorrect;

  CP.onPage("quiz", function () {
    CP.fresh(".cp-quiz[data-quiz]", "quiz").forEach(function (el) {
      el.textContent = "Loading quiz…";
      CP.data("quizzes.json").then(function (all) {
        var qs = all[el.getAttribute("data-quiz")];
        if (!qs || !qs.length) { el.textContent = "No questions for this chapter yet."; return; }
        render(el, qs);
      }).catch(function (e) {
        el.textContent = "Could not load the quiz (" + e.message + ").";
      });
    });
  });
})();
