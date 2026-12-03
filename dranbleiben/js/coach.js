/* Coach page: client links + week builder that writes the code to paste into data/clients.js. */
(function () {
  "use strict";
  var D = window.DB, esc = D.esc;
  D.applyConfig();
  var clients = window.CLIENTS || {};
  var ids = Object.keys(clients);
  var DRAFT = "dranbleiben:coach-draft";
  var base = location.href.replace(/coach\.html.*$/, "");

  /* client list */
  var list = document.getElementById("clientList");
  list.innerHTML = ids.map(function (id) {
    var c = clients[id], url = base + "client.html?c=" + encodeURIComponent(id);
    return '<li><span class="em">' + esc(c.emoji || "📘") + '</span><span class="nm">' + esc(c.name) + (c.demo ? ' <small class="muted">(تجريبي)</small>' : "") +
      '<br><small class="muted" dir="ltr">' + (c.weeks || []).length + " weeks · ?c=" + esc(id) + "</small></span>" +
      '<a class="btn btn-sm" href="' + esc(url) + '" target="_blank" rel="noopener">فتح</a>' +
      '<button type="button" class="btn btn-sm" data-copy="' + esc(url) + '">نسخ اللينك</button>' +
      '<a class="btn btn-sm btn-yellow" target="_blank" rel="noopener" href="' + esc(D.waLink("أهلًا " + c.name + " 👋 دي صفحتك على " + (D.CFG.brand || "") + "، فيها تاسكات الأسبوع:\n" + url)) + '">ابعتهوله</a></li>';
  }).join("") || '<li class="muted">لسه مفيش عملاء.</li>';
  list.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]");
    if (b) D.copy(b.dataset.copy).then(function () { D.toast("✓ اتنسخ اللينك"); });
  });

  /* builder */
  var form = document.getElementById("builder");
  var sel = document.getElementById("b-client");
  sel.innerHTML = ids.map(function (id) { return '<option value="' + esc(id) + '">' + esc(clients[id].name) + " (" + esc(id) + ")</option>"; }).join("") +
    '<option value="__new">➕ عميل جديد</option>';
  var dayBox = document.getElementById("dayInputs");
  dayBox.innerHTML = D.DAYS.map(function (d, i) {
    return '<div class="day-input"><label for="b-day' + i + '">' + d + ' <small data-dlabel="' + i + '"></small></label>' +
      '<textarea class="f-in" id="b-day' + i + '" name="day' + i + '" rows="2" placeholder="' + (i === 5 ? "سيبه فاضي لو يوم راحة" : "Menschen A1 — Lektion 3 | 40 | Lesen") + '"></textarea></div>';
  }).join("");

  // defaults: next Sunday
  var nextSun = D.addDays(D.startOfWeek(D.today()), 7);
  form.start.value = D.iso(nextSun);

  // restore draft
  try {
    var dr = JSON.parse(localStorage.getItem(DRAFT) || "null");
    if (dr) Object.keys(dr).forEach(function (k) { if (form.elements[k]) form.elements[k].value = dr[k]; });
  } catch (e) { /* ignore */ }
  if (!sel.value) sel.value = ids[0] || "__new";

  function parseTasks(txt) {
    return String(txt || "").split("\n").map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
      var p = l.split("|").map(function (x) { return x.trim(); });
      var t = { t: p[0] };
      if (p[1] && !isNaN(+p[1])) t.min = +p[1];
      var tag = p[2] || (p[1] && isNaN(+p[1]) ? p[1] : "");
      if (tag) {
        var m = D.TAGS.filter(function (x) { return x.toLowerCase() === tag.toLowerCase(); })[0];
        t.tag = m || tag;
      }
      return t;
    });
  }
  function q(s) { return JSON.stringify(s == null ? "" : String(s)); }
  function taskCode(t) {
    return "{ t: " + q(t.t) + (t.min ? ", min: " + t.min : "") + (t.tag ? ", tag: " + q(t.tag) : "") + " }";
  }

  function update() {
    var f = form.elements, isNew = sel.value === "__new";
    document.getElementById("newClient").hidden = !isNew;
    var c = isNew ? null : clients[sel.value];
    var start = D.parseDate(f.start.value) || nextSun;
    var startSun = D.startOfWeek(start);
    if (D.iso(startSun) !== f.start.value) f.start.value = D.iso(startSun);
    for (var i = 0; i < 7; i++) {
      var l = document.querySelector('[data-dlabel="' + i + '"]');
      if (l) l.textContent = D.fmtDay(D.addDays(startSun, i));
    }
    var n = c ? (c.weeks || []).length + 1 : 1;
    var days = [];
    for (var d = 0; d < 7; d++) days.push(parseTasks(f["day" + d].value));
    var week = { id: "w" + n, title: f.wtitle.value || ("الأسبوع " + n), start: D.iso(startSun), focus: f.focus.value };

    var weekCode = "      {\n        id: " + q(week.id) + ",\n        title: " + q(week.title) + ",\n        start: " + q(week.start) + ",\n        focus: " + q(week.focus) + ",\n        days: [\n" +
      days.map(function (ts, di) { return "          [ " + ts.map(taskCode).join(", ") + " ]" + (di < 6 ? "," : "") + "   // " + D.DAYS[di]; }).join("\n") + "\n        ]\n      }";

    var code, hint;
    if (isNew) {
      var id = (f.id.value || "client").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
      var res = String(f.resources.value || "").split("\n").map(function (x) { return x.trim(); }).filter(Boolean).map(function (l) {
        var p = l.split("|").map(function (x) { return x.trim(); });
        return "{ title: " + q(p[0]) + ", type: " + q(p[1] || "مصدر") + (p[2] ? ", url: " + q(p[2]) : "") + " }";
      });
      var bl = String(f.blockers.value || "").split("\n").map(function (x) { return x.trim(); }).filter(Boolean).map(q);
      code = "  ,\n  " + id + ": {\n    name: " + q(f.name.value) + ",\n    emoji: " + q(f.emoji.value || "📘") + ",\n    level: " + q(f.level.value) + ",\n    target: " + q(f.target.value) +
        ",\n    goal: " + q(f.goal.value) + ",\n    exam: \"\",\n    dailyTime: " + q(f.dailyTime.value) + ",\n    startDate: " + q(week.start) +
        ",\n    blockers: [ " + bl.join(", ") + " ],\n    resources: [\n      " + res.join(",\n      ") + "\n    ],\n    notionUrl: \"\",\n    coachNote: " + q(f.note.value) +
        ",\n    month: { title: \"الشهر الأول\", goals: [] },\n    weeks: [\n" + weekCode + "\n    ]\n  }";
      hint = "عميل جديد: الصق الكود ده في clients.js قبل آخر سطر «};» على طول. لينكه هيبقى: client.html?c=" + id;
    } else {
      code = "      ," + "\n" + weekCode.replace(/^ {6}/, "      ");
      hint = "أسبوع جديد لـ" + c.name + ": الصق الكود ده جوه weeks بعد آخر أسبوع (بعد «}» بتاعته). " + (f.note.value ? "وغيّر coachNote للملاحظة الجديدة." : "");
      if (f.note.value) code += "\n\n// coachNote:\n// coachNote: " + q(f.note.value) + ",";
    }
    document.getElementById("codeOut").value = code;
    document.getElementById("codeHint").textContent = hint;

    // preview
    var html = "";
    if (week.focus) html += '<div class="focus-line"><span>🎯 تركيز الأسبوع:</span> ' + esc(week.focus) + "</div>";
    days.forEach(function (ts, di) {
      html += '<section class="n-day' + (!ts.length ? " is-rest" : "") + '"><div class="n-day-head"><h4>' + D.DAYS[di] + '</h4><span class="date">' + D.fmtDay(D.addDays(startSun, di)) + "</span></div>";
      ts.forEach(function (t, ti) { html += D.taskHTML(t, "p" + di + "-" + ti, null); });
      html += "</section>";
    });
    document.getElementById("preview").innerHTML = html;

    var draft = {};
    Array.prototype.forEach.call(form.elements, function (el) { if (el.name) draft[el.name] = el.value; });
    try { localStorage.setItem(DRAFT, JSON.stringify(draft)); } catch (e) { /* ignore */ }
  }
  form.addEventListener("input", update);
  sel.addEventListener("change", update);
  document.getElementById("copyCode").addEventListener("click", function () {
    D.copy(document.getElementById("codeOut").value).then(function () { D.toast("✓ اتنسخ الكود"); });
  });
  update();
})();
