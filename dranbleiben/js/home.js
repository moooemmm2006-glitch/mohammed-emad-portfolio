/* Landing page: config binding, nav, reveal, hero animation, interactive mini tracker. */
(function () {
  "use strict";
  var D = window.DB;
  D.applyConfig();
  D.navToggle();
  D.reveal();
  var yr = document.getElementById("yr");
  if (yr) yr.textContent = new Date().getFullYear();

  // cutting-mat ruler numbers
  var rn = document.getElementById("rulerNums");
  if (rn) { var out = ""; for (var r = 0; r < 20; r++) out += "<span>" + r + "</span>"; rn.innerHTML = out; }

  // decorative hero checkboxes
  document.querySelectorAll("#heroTasks .check").forEach(function (c) { c.innerHTML = D.CHECK_SVG; });
  var anim = document.querySelector(".hero-anim");
  var bar = document.getElementById("heroBar");
  if (anim && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setInterval(function () {
      var done = anim.dataset.state === "done";
      anim.dataset.state = done ? "todo" : "done";
      bar.style.width = done ? "58%" : "79%";
    }, 2200);
  }

  // interactive demo (kept in memory only)
  var tasks = [
    { day: "الأحد", items: [{ t: "Menschen A2 — Lektion 2", min: 40, tag: "Lesen" }, { t: "٢٠ كلمة جديدة على Anki", min: 15, tag: "Wortschatz" }] },
    { day: "الاتنين", items: [{ t: "Nicos Weg — حلقة ٢ + Shadowing", min: 30, tag: "Hören" }, { t: "Dativ — ١٥ تمرين", min: 30, tag: "Grammatik" }] },
    { day: "التلات", items: [{ t: "تسجيل صوتي دقيقتين: Meine Familie", min: 20, tag: "Sprechen" }] }
  ];
  var state = { "d0-0": { s: "done" } };
  var root = document.getElementById("demoTasks");
  if (!root) return;
  var html = "";
  tasks.forEach(function (d, di) {
    html += '<div class="n-day' + (di === 1 ? " is-today" : "") + '"><div class="n-day-head"><h4>' + d.day + "</h4></div>";
    d.items.forEach(function (t, ti) { var id = "d" + di + "-" + ti; html += D.taskHTML(t, id, state[id]); });
    html += "</div>";
  });
  root.innerHTML = html;
  var total = tasks.reduce(function (n, d) { return n + d.items.length; }, 0);
  function update() {
    var done = Object.keys(state).filter(function (k) { return state[k] && state[k].s === "done"; }).length;
    var pct = Math.round(done / total * 100);
    document.getElementById("demoBar").style.width = pct + "%";
    document.getElementById("demoPct").textContent = pct + "%";
  }
  D.bindTasks(root, {
    get: function (id) { return state[id]; },
    set: function (id, v) { if (v) state[id] = v; else delete state[id]; },
    changed: update
  });
  update();
})();
