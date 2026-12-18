/*
 * Cert Prep — persistent lab checklists.
 *
 * Markup:  <div class="cp-lab" data-lab="vlans"></div> anywhere on a lab page.
 *          Every Markdown task list item (- [ ] ...) in the article becomes a
 *          saved checkbox. The marker element shows progress and a reset button.
 * Storage: certprep:labs { "vlans": { checked: [0, 3, ...], total, updated } }
 */
(function () {
  "use strict";
  var CP = window.CertPrep;
  var h = CP.h;

  CP.onPage("labs", function () {
    CP.fresh(".cp-lab[data-lab]", "lab").forEach(function (el) {
      var id = el.getAttribute("data-lab");
      var article = el.closest("article") || document;
      var boxes = Array.prototype.slice.call(article.querySelectorAll("li.task-list-item input[type=checkbox]"));
      el.classList.add("cp-ui");
      var label = h("span", { class: "cp-lab__progress" });
      var bar = h("div", { class: "cp-fc__bar" }, h("span"));
      el.innerHTML = "";
      el.appendChild(h("div", { class: "cp-lab__row" },
        h("strong", { text: "Lab progress" }), label,
        CP.confirmButton("Reset checklist", "Click again to reset", function () {
          CP.store.update("labs", {}, function (all) { delete all[id]; return all; });
          boxes.forEach(function (b) { b.checked = false; });
          paint();
        }, "cp-btn--small")));
      el.appendChild(bar);

      function saved() { return (CP.store.get("labs", {})[id] || { checked: [] }).checked; }
      function paint() {
        var n = boxes.filter(function (b) { return b.checked; }).length;
        label.textContent = n + " / " + boxes.length + " checks done";
        bar.firstChild.style.width = (boxes.length ? Math.round(100 * n / boxes.length) : 0) + "%";
      }
      var have = saved();
      boxes.forEach(function (b, i) {
        b.disabled = false;
        b.checked = have.indexOf(i) >= 0;
        b.addEventListener("change", function () {
          CP.store.update("labs", {}, function (all) {
            all[id] = {
              checked: boxes.map(function (x, j) { return x.checked ? j : -1; }).filter(function (j) { return j >= 0; }),
              total: boxes.length,
              updated: CP.today()
            };
            return all;
          });
          paint();
        });
      });
      paint();
    });
  });
})();
