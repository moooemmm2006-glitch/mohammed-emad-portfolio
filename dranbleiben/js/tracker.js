/* Client page: Notion-style weekly tracker, weekly/monthly reviews, WhatsApp reports, Notion export.
   Progress is saved in this browser (localStorage) and sent to the coach as a WhatsApp report. */
(function () {
  "use strict";
  var D = window.DB, CFG = D.CFG, esc = D.esc;
  D.applyConfig();

  var app = document.getElementById("app");
  var params = new URLSearchParams(location.search);
  var cid = (params.get("c") || "demo").trim();
  var clients = window.CLIENTS || {};
  var C = Object.prototype.hasOwnProperty.call(clients, cid) ? clients[cid] : null;

  document.getElementById("waCoach").href = D.waLink("أهلًا محمد 👋");
  document.getElementById("waCoach").target = "_blank";

  if (!C) {
    app.innerHTML = '<div class="card card-pad notfound"><div style="font-size:3rem">🔎</div><h2>الصفحة دي مش موجودة</h2>' +
      '<p class="lead">اتأكد من اللينك اللي وصلك من محمد، أو كلّمه على الواتساب.</p>' +
      '<div class="hero-cta" style="justify-content:center"><a class="btn btn-primary" href="' + D.waLink("أهلًا محمد، لينك صفحتي مش شغال") + '" target="_blank" rel="noopener">كلّم محمد</a><a class="btn" href="index.html">الرئيسية</a></div></div>';
    return;
  }
  document.title = "صفحة " + C.name + " — " + (CFG.brand || "Dranbleiben");

  /* ---------------- weeks & dates ---------------- */
  var TODAY = D.today();
  var weeks = (C.weeks || []).map(function (w, i) {
    var start;
    if (C.demo) start = D.addDays(D.startOfWeek(TODAY), 7 * (i - (C.demoCurrentWeek || 0)));
    else start = D.parseDate(w.start) || (D.parseDate(C.startDate) ? D.addDays(D.startOfWeek(D.parseDate(C.startDate)), 7 * i) : D.addDays(D.startOfWeek(TODAY), 7 * i));
    var days = [], n = Math.max(7, (w.days || []).length); // a week can hold more than 7 days (e.g. a client's first week)
    for (var d = 0; d < n; d++) {
      var date = D.addDays(start, d);
      days.push({ idx: d, date: date, tasks: ((w.days || [])[d] || []).map(D.normTask) });
    }
    return { i: i, id: w.id || ("w" + (i + 1)), title: w.title || ("الأسبوع " + (i + 1)), focus: w.focus || "", start: start, end: D.addDays(start, n - 1), days: days };
  });

  function currentWeekIndex() {
    if (!weeks.length) return 0;
    for (var i = 0; i < weeks.length; i++) if (TODAY >= weeks[i].start && TODAY <= weeks[i].end) return i;
    return TODAY < weeks[0].start ? 0 : weeks.length - 1;
  }
  var CUR = currentWeekIndex();
  var sel = Math.min(Math.max(parseInt(params.get("w"), 10) || CUR, 0), Math.max(weeks.length - 1, 0));
  if (params.get("w") === "0") sel = 0;
  var tab = (location.hash || (weeks.length ? "#week" : "#plan")).slice(1);
  if (["week", "review", "month", "plan", "cal", "wins"].indexOf(tab) === -1) tab = weeks.length ? "week" : "plan";

  /* ---------------- state ---------------- */
  var KEY = "dranbleiben:" + cid + ":v1";
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { S = null; }
  if (!S) S = C.demo ? seedDemo() : {};
  S.t = S.t || {}; S.notes = S.notes || {}; S.reviews = S.reviews || {}; S.month = S.month || {};

  var saveT;
  function save(quiet) {
    var el = document.getElementById("saveState");
    el.textContent = "جاري الحفظ…"; el.classList.add("busy");
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      S.updated = new Date().toISOString();
      try { localStorage.setItem(KEY, JSON.stringify(S)); el.textContent = "✓ محفوظ"; }
      catch (e) { el.textContent = "⚠ مش قادر أحفظ"; }
      el.classList.remove("busy");
    }, quiet ? 450 : 120);
  }

  function seedDemo() {
    var st = { t: {}, notes: {}, reviews: {}, month: {} };
    var reasons = ["رجعت من الشغل متأخر ونمت 😴", "كان عندي امتحان في الكلية", "نسيت، هعوضها بكرة"];
    var r = 0;
    weeks.forEach(function (w) {
      w.days.forEach(function (d) {
        if (d.date >= TODAY) return;
        d.tasks.forEach(function (t, ti) {
          var id = tid(w, d.idx, ti);
          if ((d.idx === 3 && ti === 0 && w.i === 0) || (d.idx === 2 && ti === 1 && w.i > 0)) st.t[id] = { s: "missed", r: reasons[r++ % reasons.length] };
          else st.t[id] = { s: "done" };
        });
      });
      if (w.i < CUR) st.reviews[w.id] = { score: 8, good: "ذاكرت ٦ أيام من ٧ لأول مرة!", block: "يوم الأربع الشغل كان طويل", next: "أذاكر الصبح بدري في الأيام الطويلة" };
    });
    return st;
  }

  function tid(w, d, t) { return w.id + "-" + d + "-" + t; }

  /* ---------------- stats ---------------- */
  function weekStats(w) {
    var s = { total: 0, done: 0, missed: 0, minPlan: 0, minDone: 0, reasons: [] };
    w.days.forEach(function (d) {
      d.tasks.forEach(function (t, ti) {
        var st = S.t[tid(w, d.idx, ti)] || {};
        s.total++; s.minPlan += +t.min || 0;
        if (st.s === "done") { s.done++; s.minDone += +t.min || 0; }
        if (st.s === "missed") { s.missed++; if (st.r) s.reasons.push({ day: D.dayName(d.date), t: t.t, r: st.r }); }
      });
    });
    s.pct = s.total ? Math.round(s.done / s.total * 100) : 0;
    return s;
  }
  function dayStats(w, d) {
    var done = 0;
    d.tasks.forEach(function (t, ti) { if ((S.t[tid(w, d.idx, ti)] || {}).s === "done") done++; });
    return { done: done, total: d.tasks.length };
  }
  function streak() {
    var map = {};
    weeks.forEach(function (w) { w.days.forEach(function (d) { if (d.tasks.length) map[D.iso(d.date)] = { w: w, d: d }; }); });
    var first = weeks.length ? weeks[0].start : TODAY;
    var n = 0, day = TODAY, isToday = true;
    while (day >= first) {
      var e = map[D.iso(day)];
      if (e) {
        var ds = dayStats(e.w, e.d);
        if (ds.done > 0) n++;
        else if (!isToday) break;
      }
      isToday = false;
      day = D.addDays(day, -1);
    }
    return n;
  }

  function ring(pct, size) {
    size = size || 64;
    var r = (size - 10) / 2, c = 2 * Math.PI * r;
    return '<svg class="ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + " " + size + '" aria-hidden="true">' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="#eceae4" stroke-width="7"/>' +
      '<circle class="ring-fg" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="#17864a" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - pct / 100)).toFixed(1) + '" transform="rotate(-90 ' + size / 2 + " " + size / 2 + ')"/>' +
      '<text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-family="Readex Pro" font-weight="700" font-size="' + Math.round(size / 4.4) + '">' + pct + "%</text></svg>";
  }
  function range(w) { return D.fmtDay(w.start) + " ← " + D.fmtDay(w.end); }

  /* ---------------- render ---------------- */
  function render() {
    var w = weeks[sel];
    var ws = w ? weekStats(w) : { pct: 0 };
    var props = [
      ["🎯", "الهدف", C.goal],
      ["🎂", "السن", C.age ? esc(String(C.age)) + (/^\d+$/.test(String(C.age)) ? " سنة" : "") : ""],
      ["📍", "المدينة", esc(C.city || "")],
      ["💼", "الشغل / الدراسة", esc(C.job || "")],
      ["📊", "المستوى", C.level && C.target ? '<span dir="ltr">' + esc(C.level) + " → " + esc(C.target) + "</span>" : esc(C.level || "")],
      ["📝", "الامتحان", esc(C.exam || "")],
      ["⏰", "وقت المذاكرة", esc(C.dailyTime || "")],
      ["🗓️", "بداية المتابعة", C.demo ? "" : (D.parseDate(C.startDate) ? esc(D.fmtDay(D.parseDate(C.startDate))) : "")]
    ].filter(function (p) { return p[2]; });

    app.innerHTML =
      '<div class="cover" aria-hidden="true"><span class="cover-word" lang="de">Dranbleiben · Woche ' + (sel + 1) + "</span></div>" +
      '<div class="page-inner">' +
        (C.emoji ? '<div class="page-icon" aria-hidden="true">' + esc(C.emoji) + "</div>" : '<div class="page-icon-space"></div>') +
        (C.demo ? '<div class="demo-flag">👀 دي صفحة تجريبية للعرض، أي حاجة تعلّم عليها بتتحفظ على جهازك بس. <button type="button" id="resetDemo" class="link-btn">رجّعها زي ما كانت</button></div>' : "") +
        '<div class="page-head">' +
          '<div><h1 class="page-title">صفحة ' + esc(C.name) + "</h1>" +
          '<p class="muted page-sub">' + esc(CFG.tagline || "") + " · مع " + esc(CFG.coachName || "") + "</p></div>" +
          '<div class="head-stats">' +
            '<div class="stat-box"><span class="stat-num">🔥 <b id="streakNum">' + streak() + '</b></span><span class="stat-lbl">يوم ورا بعض</span></div>' +
            '<div class="stat-box ring-box" id="headRing">' + ring(ws.pct, 70) + '<span class="stat-lbl">الأسبوع ده</span></div>' +
          "</div>" +
        "</div>" +
        '<div class="props">' + props.map(function (p) {
          return '<div class="prop"><span class="prop-k">' + p[0] + " " + p[1] + '</span><span class="prop-v">' + (p[1] === "الهدف" ? esc(p[2]) : p[2]) + "</span></div>";
        }).join("") + "</div>" +
        (C.coachNote ? '<div class="callout"><span class="ic">💡</span><div><b>ملاحظة من ' + esc(CFG.coachName || "المدرب") + "</b>" + esc(C.coachNote) + "</div></div>" : "") +
        '<nav class="tabs" role="tablist">' +
          tabBtn("week", "📅", "الأسبوع") + tabBtn("review", "🔁", "المراجعة الأسبوعية") + tabBtn("month", "🗺️", "الشهر") + tabBtn("cal", "📆", "الكالندر") + tabBtn("wins", "🏆", "الإنجازات") + tabBtn("plan", "🎯", "الخطة والمصادر") +
        "</nav>" +
        '<div id="tabBody" class="tab-body"></div>' +
      "</div>";

    var rd = document.getElementById("resetDemo");
    if (rd) rd.addEventListener("click", function () { localStorage.removeItem(KEY); location.reload(); });
    app.querySelectorAll(".tab").forEach(function (b) {
      b.addEventListener("click", function () { tab = b.dataset.tab; history.replaceState(null, "", location.search + "#" + tab); render(); });
    });
    renderTab();
  }
  function tabBtn(id, ic, label) {
    return '<button type="button" role="tab" class="tab' + (tab === id ? " active" : "") + '" aria-selected="' + (tab === id) + '" data-tab="' + id + '"><span aria-hidden="true">' + ic + "</span> " + label + (C.tabSuffix && id !== "wins" && (C.tabSuffixSkip || []).indexOf(id) === -1 ? ' <span class="tab-suffix" lang="de">' + esc(C.tabSuffix) + "</span>" : "") + "</button>";
  }

  function renderTab() {
    var body = document.getElementById("tabBody");
    app.classList.toggle("page-wide", tab === "cal" && C.calendarMode === "week" && weeks.length > 0);
    if (!weeks.length && tab !== "plan" && tab !== "cal" && tab !== "wins") {
      body.innerHTML = '<div class="empty-state">🕐 محمد لسه بيجهّز خطة أسبوعك الأول. هتظهر هنا قريب!<br><button type="button" class="btn btn-sm" style="margin-top:14px" id="goPlan">🎯 شوف خطتك الكاملة</button></div>';
      document.getElementById("goPlan").addEventListener("click", function () { tab = "plan"; history.replaceState(null, "", location.search + "#plan"); render(); });
      return;
    }
    if (tab === "week") renderWeek(body);
    else if (tab === "review") renderReview(body);
    else if (tab === "month") renderMonth(body);
    else if (tab === "cal") renderCal(body);
    else if (tab === "wins") renderWins(body);
    else renderPlan(body);
  }

  function weekSwitcher() {
    var w = weeks[sel];
    return '<div class="week-switch">' +
      '<button type="button" class="icon-btn" data-go="-1" ' + (sel === 0 ? "disabled" : "") + ' aria-label="الأسبوع اللي فات">→</button>' +
      '<div class="week-switch-mid"><b>' + esc(w.title) + "</b><span>" + range(w) + (sel === CUR ? ' · <em class="now-pill">الأسبوع الحالي</em>' : "") + "</span></div>" +
      '<button type="button" class="icon-btn" data-go="1" ' + (sel >= weeks.length - 1 ? "disabled" : "") + ' aria-label="الأسبوع اللي جاي">←</button>' +
    "</div>";
  }
  function bindSwitcher(root) {
    root.querySelectorAll("[data-go]").forEach(function (b) {
      b.addEventListener("click", function () { sel += +b.dataset.go; render(); });
    });
  }

  /* ---- week tab ---- */
  function renderWeek(body) {
    var w = weeks[sel];
    var html = weekSwitcher();
    if (w.focus) html += '<div class="focus-line"><span>🎯 تركيز الأسبوع:</span> ' + esc(w.focus) + "</div>";
    html += '<div class="week-stats" id="weekStats"></div>';
    html += '<div class="days" id="days">';
    w.days.forEach(function (d) {
      var isToday = D.iso(d.date) === D.iso(TODAY);
      var past = d.date < TODAY;
      html += '<section class="n-day' + (isToday ? " is-today" : "") + (!d.tasks.length ? " is-rest" : "") + (past ? " is-past" : "") + '" id="day-' + d.idx + '">' +
        '<div class="n-day-head"><h4>' + D.dayName(d.date) + '</h4><span class="date">' + D.fmtDay(d.date) + '</span><span class="pct" data-daypct="' + d.idx + '"></span></div>';
      if (!d.tasks.length) html += '<div class="n-empty">مفيش تاسكات النهارده. ارتاح، أو راجع كلمات Anki لو حابب 🌿</div>';
      d.tasks.forEach(function (t, ti) {
        var id = tid(w, d.idx, ti);
        html += D.taskHTML(t, id, S.t[id], { overdue: past });
      });
      var nk = w.id + "-" + d.idx;
      html += '<details class="day-note"' + (S.notes[nk] ? " open" : "") + '><summary>📝 ملاحظة لليوم</summary>' +
        '<textarea data-note="' + esc(nk) + '" rows="2" maxlength="600" placeholder="حاجة عايز محمد يعرفها عن اليوم ده؟">' + esc(S.notes[nk] || "") + "</textarea></details>";
      html += "</section>";
    });
    html += "</div>";
    html += '<div class="action-bar">' +
      '<button type="button" class="btn btn-primary btn-sm" id="sendToday">💬 ابعت تقرير النهارده</button>' +
      '<button type="button" class="btn btn-sm" id="sendWeek">📤 ابعت تقرير الأسبوع</button>' +
      '<button type="button" class="btn btn-sm" id="copyNotion">📋 نسخ لـ Notion</button>' +
      (C.notionUrl ? '<a class="btn btn-sm" href="' + esc(C.notionUrl) + '" target="_blank" rel="noopener">↗ افتح Notion</a>' : "") +
    "</div>";
    body.innerHTML = html;
    bindSwitcher(body);

    var days = document.getElementById("days");
    D.bindTasks(days, {
      get: function (id) { return S.t[id]; },
      set: function (id, v) { if (v) S.t[id] = v; else delete S.t[id]; },
      changed: function (quiet) { save(quiet); updateStats(); }
    });
    days.addEventListener("input", function (e) {
      var ta = e.target.closest("[data-note]");
      if (!ta) return;
      if (ta.value.trim()) S.notes[ta.dataset.note] = ta.value; else delete S.notes[ta.dataset.note];
      save(true);
    });
    document.getElementById("sendToday").addEventListener("click", sendToday);
    document.getElementById("sendWeek").addEventListener("click", function () { openWA(weekReport(weeks[sel])); });
    document.getElementById("copyNotion").addEventListener("click", function () {
      D.copy(notionMarkdown(weeks[sel])).then(function () { D.toast("✓ اتنسخ! الصقه في صفحة Notion، وهيتحوّل لـ To-do."); }, function () { D.toast("مقدرتش أنسخ، جرّب تاني"); });
    });
    updateStats();
    var today = days.querySelector(".is-today");
    if (today && sel === CUR && !sessionStorage.getItem("db-scrolled")) {
      sessionStorage.setItem("db-scrolled", "1");
      setTimeout(function () { today.scrollIntoView({ behavior: "smooth", block: "center" }); }, 350);
    }
  }

  function updateStats() {
    var w = weeks[sel], s = weekStats(w);
    var box = document.getElementById("weekStats");
    if (box) box.innerHTML =
      '<div class="ws-card"><span class="ws-num">' + s.done + "<small>/" + s.total + '</small></span><span class="ws-lbl">✓ خلصت</span></div>' +
      '<div class="ws-card"><span class="ws-num' + (s.missed ? " red" : "") + '">' + s.missed + '</span><span class="ws-lbl">✕ ما اتعملتش</span></div>' +
      '<div class="ws-card"><span class="ws-num">' + s.minDone + "<small>/" + s.minPlan + '</small></span><span class="ws-lbl">⏱ دقايق</span></div>' +
      '<div class="ws-card ws-wide"><div class="ws-row"><span class="ws-lbl">إنجاز الأسبوع</span><b>' + s.pct + '%</b></div><div class="progress"><i style="width:' + s.pct + '%"></i></div></div>';
    w.days.forEach(function (d) {
      var el = document.querySelector('[data-daypct="' + d.idx + '"]');
      if (!el || !d.tasks.length) return;
      var ds = dayStats(w, d);
      el.textContent = ds.done + "/" + ds.total + (ds.done === ds.total ? " ✓" : "");
      el.classList.toggle("full", ds.done === ds.total);
    });
    var hr = document.getElementById("headRing");
    if (hr) hr.innerHTML = ring(s.pct, 70) + '<span class="stat-lbl">الأسبوع ده</span>';
    var sn = document.getElementById("streakNum");
    if (sn) sn.textContent = streak();
    if (s.total && s.done === s.total && !updateStats._cele) { updateStats._cele = true; D.toast("🎉 خلّصت الأسبوع كله! Sehr gut!"); }
  }

  /* ---- review tab ---- */
  function renderReview(body) {
    var w = weeks[sel], s = weekStats(w), R = S.reviews[w.id] || {};
    var html = weekSwitcher();
    if (C.reviewNote) html += '<div class="callout"><span class="ic">🔁</span><div><b>جلسة المراجعة الأسبوعية</b>' + esc(C.reviewNote) + "</div></div>";
    html += '<div class="review-grid">' +
      '<div class="card card-pad review-summary"><h3>📊 ملخص تلقائي</h3>' +
        '<div class="sum-ring">' + ring(s.pct, 110) + "</div>" +
        '<ul class="sum-list"><li>✓ خلّصت <b>' + s.done + "</b> من <b>" + s.total + "</b> تاسك</li><li>⏱ <b>" + s.minDone + "</b> دقيقة مذاكرة</li><li>✕ <b>" + s.missed + "</b> ما اتعملوش</li></ul>" +
        (s.reasons.length ? '<h4 class="sum-h">الأسباب اللي كتبتها:</h4><ul class="reasons-list">' + s.reasons.map(function (x) {
          return "<li><b>" + esc(x.day) + ":</b> " + esc(x.t) + '<span>"' + esc(x.r) + '"</span></li>';
        }).join("") + "</ul>" : '<p class="muted" style="margin-top:10px">مفيش أسباب مكتوبة الأسبوع ده 👌</p>') +
      "</div>" +
      '<form class="card card-pad review-form" id="reviewForm"><h3>🔁 مراجعة الأسبوع</h3>' +
        '<p class="muted" style="font-size:.92rem;margin-bottom:14px">اعملها آخر الأسبوع (السبت أو الأحد) في ٥ دقايق، وابعتها لمحمد.</p>' +
        '<label class="f-lbl">تقيّم أسبوعك كام من ١٠؟</label><div class="score" id="score">' +
          [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<button type="button" data-score="' + n + '" class="' + (R.score == n ? "on" : "") + '">' + n + "</button>"; }).join("") +
        "</div>" +
        field("good", "✨ إيه اللي مشي كويس؟", R.good, "مثلًا: ذاكرت كل يوم الصبح قبل الشغل") +
        field("block", "🧱 إيه اللي وقّفك؟", R.block, "مثلًا: الـ Sprechen لسه بخاف منه") +
        field("next", "🔧 هتعدّل إيه الأسبوع الجاي؟", R.next, "مثلًا: هسجّل صوتي ٣ مرات بدل مرة") +
        '<button type="button" class="btn btn-primary" id="sendReview" style="margin-top:6px">💬 ابعت المراجعة لمحمد</button>' +
      "</form></div>";
    body.innerHTML = html;
    bindSwitcher(body);
    var form = document.getElementById("reviewForm");
    function rv() { return (S.reviews[w.id] = S.reviews[w.id] || {}); }
    form.addEventListener("input", function (e) { if (e.target.name) { rv()[e.target.name] = e.target.value; save(true); } });
    document.getElementById("score").addEventListener("click", function (e) {
      var b = e.target.closest("[data-score]"); if (!b) return;
      rv().score = +b.dataset.score; save();
      this.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
    });
    document.getElementById("sendReview").addEventListener("click", function () { openWA(weekReport(w, true)); });
  }
  function field(name, label, val, ph) {
    return '<label class="f-lbl" for="f-' + name + '">' + label + '</label><textarea class="f-in" id="f-' + name + '" name="' + name + '" rows="2" maxlength="800" placeholder="' + esc(ph) + '">' + esc(val || "") + "</textarea>";
  }

  /* ---- month tab ---- */
  function renderMonth(body) {
    var M = C.month || {}, R = S.month;
    var total = { done: 0, total: 0, min: 0 };
    var cards = weeks.map(function (w) {
      var s = weekStats(w); total.done += s.done; total.total += s.total; total.min += s.minDone;
      var rev = S.reviews[w.id];
      return '<button type="button" class="card wk-card' + (w.i === CUR ? " cur" : "") + '" data-week="' + w.i + '">' +
        '<div class="wk-top"><b>' + esc(w.title) + '</b>' + ring(s.pct, 54) + "</div>" +
        '<span class="muted wk-range">' + range(w) + "</span>" +
        '<div class="wk-meta"><span>✓ ' + s.done + "/" + s.total + "</span><span>✕ " + s.missed + "</span>" + (rev && rev.score ? "<span>⭐ " + rev.score + "/10</span>" : "") + "</div>" +
      "</button>";
    });
    for (var k = weeks.length; k < 4; k++) cards.push('<div class="wk-card wk-locked"><b>الأسبوع ' + (k + 1) + '</b><span class="muted">🔒 بيتفتح لما نوصل له</span></div>');
    var pct = total.total ? Math.round(total.done / total.total * 100) : 0;
    body.innerHTML =
      '<div class="month-head card card-pad bg-lilac"><div><span class="chip">🗺️ الخطة الشهرية</span><h3 style="margin-top:10px;font-size:1.4rem">' + esc(M.title || "الشهر الحالي") + "</h3>" +
        (M.note ? '<p class="month-note">⏳ ' + esc(M.note) + "</p>" : "") +
        (M.goals && M.goals.length ? '<ul class="goals">' + M.goals.map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") + "</ul>" : "") +
        '</div><div class="month-ring">' + ring(pct, 120) + '<span class="muted">' + total.min + " دقيقة مذاكرة</span></div></div>" +
      '<div class="wk-grid">' + cards.join("") + "</div>" +
      '<form class="card card-pad review-form" id="monthForm" style="margin-top:26px"><h3>🗓️ المراجعة الشهرية (الـ ٤ أسابيع)</h3>' +
        '<p class="muted" style="font-size:.92rem;margin-bottom:14px">آخر كل شهر بنقعد نراجع الـ ٤ أسابيع مع بعض ونعدّل الخطة.</p>' +
        field("best", "🏆 أحسن أسبوع كان أنهي؟ وليه؟", R.best, "") +
        field("block", "🧱 أكبر حاجة وقّفتك الشهر ده؟", R.block, "") +
        field("level", "📈 حاسس بتقدّم في إيه؟ (سمع، كلام، كتابة…)", R.level, "") +
        field("change", "🔧 عايز تغيّر إيه في الشهر الجاي؟", R.change, "") +
        '<button type="button" class="btn btn-primary" id="sendMonth">💬 ابعت المراجعة الشهرية</button>' +
      "</form>";
    body.querySelectorAll("[data-week]").forEach(function (b) {
      b.addEventListener("click", function () { sel = +b.dataset.week; tab = "week"; history.replaceState(null, "", location.search + "#week"); render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    });
    var form = document.getElementById("monthForm");
    form.addEventListener("input", function (e) { if (e.target.name) { S.month[e.target.name] = e.target.value; save(true); } });
    document.getElementById("sendMonth").addEventListener("click", function () {
      var lines = ["🗓️ المراجعة الشهرية — " + C.name, (M.title || ""), "الإنجاز: " + pct + "% (" + total.done + "/" + total.total + ") · " + total.min + " دقيقة", ""];
      weeks.forEach(function (w) { var s = weekStats(w); lines.push("• " + w.title + ": " + s.pct + "%"); });
      lines.push("");
      [["best", "🏆 أحسن أسبوع"], ["block", "🧱 أكبر عائق"], ["level", "📈 التقدّم"], ["change", "🔧 التغيير"]].forEach(function (p) { if (S.month[p[0]]) lines.push(p[1] + ": " + S.month[p[0]]); });
      openWA(lines.join("\n"));
    });
  }


  /* ---- achievements tab: badges + certificates ---- */
  function allStats() {
    var s = { done: 0, min: 0, perfect: 0, reasons: 0, tags: {}, weeksDone: 0, reviews: 0, best: 0 };
    var list = [];
    weeks.forEach(function (w) {
      var ws = weekStats(w);
      if (ws.total && ws.pct >= 80) s.weeksDone++;
      w.days.forEach(function (d) {
        if (!d.tasks.length) return;
        var ds = dayStats(w, d);
        list.push({ date: d.date, done: ds.done });
        if (ds.done === ds.total) s.perfect++;
        d.tasks.forEach(function (t, ti) {
          var st = S.t[tid(w, d.idx, ti)] || {};
          if (st.s === "done") { s.done++; s.min += +t.min || 0; if (t.tag) s.tags[t.tag] = (s.tags[t.tag] || 0) + 1; }
          if (st.s === "missed" && st.r && String(st.r).trim()) s.reasons++;
        });
      });
    });
    Object.keys(S.reviews).forEach(function (k) { if (S.reviews[k] && S.reviews[k].score) s.reviews++; });
    list.sort(function (a, b) { return a.date - b.date; });
    var run = 0;
    list.forEach(function (x) { if (x.date > TODAY) return; if (x.done > 0) { run++; s.best = Math.max(s.best, run); } else run = 0; });
    return s;
  }
  function weekPct(n) { var w = weeks[n - 1]; return w ? weekStats(w).pct : 0; }
  function longDate(d) {
    try { return d.toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return D.iso(d); }
  }
  function renderWins(body) {
    var A = window.DBA, V = window.DBV, ar = A.ar, B = A.badge, s = allStats();
    var list = [
      B("first", "🌱", "أول خطوة", "خلّص أول تاسك", s.done, 1, "mint"),
      B("perfect", "✅", "يوم كامل", "خلّص كل تاسكات يوم", s.perfect, 1, "mint"),
      B("streak3", "🔥", "٣ أيام ورا بعض", "٣ أيام مذاكرة من غير وقفة", s.best, 3, "fire"),
      B("streak7", "⚡", "٧ أيام ورا بعض", "٧ أيام مذاكرة من غير وقفة", s.best, 7, "gold"),
      B("week", "📅", "أول أسبوع", "خلّص ٨٠٪ من أسبوع", s.weeksDone, 1, "gold"),
      B("min100", "⏱️", "١٠٠ دقيقة", "ذاكر ١٠٠ دقيقة", s.min, 100, "mint"),
      B("min500", "🏃", "٥٠٠ دقيقة", "ذاكر ٥٠٠ دقيقة", s.min, 500, "gold"),
      B("min1000", "🏔️", "١٠٠٠ دقيقة", "ذاكر ١٠٠٠ دقيقة", s.min, 1000, "forest"),
      B("voice", "🎙️", "صوتك وصل", "خلّص ٥ تاسكات Sprechen", s.tags.Sprechen || 0, 5, "forest"),
      B("ear", "🎧", "ودن ألماني", "خلّص ١٠ تاسكات Hören", s.tags["Hören"] || 0, 10, "forest"),
      B("honest", "🤝", "Ehrlichkeit", "تاسك فاتك؟ كتبت السبب بصراحة", s.reasons, 1, "mint"),
      B("review", "🔁", "المراجِع", "عملت مراجعة أسبوعية", s.reviews, 1, "mint")
    ];
    (C.chapters || []).forEach(function (ch, i) {
      list.push(B("ch" + i, "📘", ch.title, "خلّص " + ch.title + (ch.week ? " (٨٠٪ من الأسبوع " + ar(ch.week) + ")" : ""), ch.done || (ch.week && weekPct(ch.week) >= 80) ? 1 : 0, 1, "forest"));
    });
    (C.levels || []).forEach(function (lv, i) {
      list.push(B("lv" + i, "🎓", "مستوى " + lv.title, "خلّص مستوى " + lv.title, lv.done ? 1 : 0, 1, "gold"));
    });
    var g = A.grid(list);
    var n = Math.max(4, weeks.length);
    var certs = weeks.map(function (w) {
      var ws = weekStats(w), on = ws.total > 0 && ws.pct >= 80;
      return '<div class="cert-card' + (on ? " on" : "") + '"><span class="cert-ic">🎓</span><div class="cert-card-b"><b>شهادة ' + esc(w.title) + '</b><span class="muted">' + range(w) + "</span>" +
        '<div class="cert-card-p"><div class="progress"><i style="width:' + Math.min(100, Math.round(ws.pct / 80 * 100)) + '%"></i></div><small>' + ar(ws.pct) + "٪ / ٨٠٪</small></div></div>" +
        '<button type="button" class="btn btn-sm' + (on ? " btn-primary" : "") + '" data-cert="w' + w.i + '"' + (on ? "" : " disabled") + ">" + (on ? "اطلع الشهادة" : "🔒 محتاج ٨٠٪") + "</button></div>";
    });
    (C.levels || []).forEach(function (lv, i) {
      var on = !!lv.done;
      certs.push('<div class="cert-card lvl' + (on ? " on" : "") + '"><span class="cert-ic">🏅</span><div class="cert-card-b"><b>شهادة مستوى ' + esc(lv.title) + '</b><span class="muted">' + (on ? "اتفتحت " + esc(D.fmtDay(D.parseDate(lv.done) || TODAY)) : "بتتفتح لما تخلّص المستوى ده") + "</span></div>" +
        '<button type="button" class="btn btn-sm' + (on ? " btn-primary" : "") + '" data-cert="l' + i + '"' + (on ? "" : " disabled") + ">" + (on ? "اطلع الشهادة" : "🔒 لسه") + "</button></div>");
    });
    body.innerHTML =
      '<div class="wins-hero card mat">' +
        '<div class="wins-txt"><span class="chip">🏆 إنجازاتك</span><h3>فتحت <b>' + ar(g.on) + "</b> من " + ar(g.total) + " شارة</h3>" +
          '<div class="progress"><i style="width:' + Math.round(g.on / g.total * 100) + '%"></i></div>' +
          '<div class="wins-kpis"><span><b>🔥 ' + ar(s.best) + "</b>أطول سلسلة</span><span><b>⏱ " + ar(s.min) + "</b>دقيقة</span><span><b>✓ " + ar(s.done) + "</b>تاسك</span></div></div>" +
        '<figure class="wins-chart"><svg id="winsBars" viewBox="0 0 520 300" role="img" aria-label="أعمدة ثلاثية الأبعاد لنسبة إنجاز كل أسبوع"></svg><figcaption>إنجاز كل أسبوع (3D)</figcaption></figure>' +
      "</div>" +
      '<h3 class="wins-h">🏅 الشارات <small>لفّ على أي شارة مفتوحة</small></h3>' + g.html +
      '<h3 class="wins-h">🎓 الشهادات</h3><div class="cert-cards">' + certs.join("") + "</div>" +
      '<p class="muted wins-note">(الشهادات دي تحفيزية عشان نحتفل بيك وبمجهودك، مش شهادات رسمية معتمدة)</p>';
    var vals = [], states = [], labels = [];
    for (var k = 0; k < n; k++) {
      var w = weeks[k], ws = w ? weekStats(w) : null;
      vals.push(ws ? ws.pct / 100 : 0);
      states.push(!w || w.start > TODAY ? "lock" : ws.pct >= 80 ? "done" : ws.pct ? "part" : "todo");
      labels.push("أسبوع " + ar(k + 1));
    }
    V.isoBars(document.getElementById("winsBars"), { values: vals, states: states, labels: labels, today: weeks.length ? CUR : -1 });
    body.querySelectorAll("[data-cert]").forEach(function (b) {
      b.addEventListener("click", function () {
        var key = b.dataset.cert, o;
        if (key[0] === "w") {
          var w = weeks[+key.slice(1)], ws = weekStats(w);
          o = { name: C.name, title: "شهادة إتمام", reason: "علشان خلّص «" + w.title + "» بنسبة " + ar(ws.pct) + "٪", stats: [ar(ws.done) + " تاسك", ar(ws.minDone) + " دقيقة", ar(s.best) + " أيام ورا بعض"], date: longDate(w.end < TODAY ? w.end : TODAY) };
        } else {
          var lv = C.levels[+key.slice(1)];
          o = { name: C.name, title: "شهادة إتمام مستوى", reason: "علشان خلّص مستوى " + lv.title + " في الألماني مع Dranbleiben", stats: [ar(s.done) + " تاسك", ar(s.min) + " دقيقة", ar(s.best) + " أيام ورا بعض"], date: longDate(D.parseDate(lv.done) || TODAY) };
        }
        o.wa = "محمد! طلعت شهادتي 🎓🎉 — " + o.reason;
        A.open(o);
      });
    });
  }

  /* ---- calendar tab ---- */
  var calView = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1);
  var MONTHS_DE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  var EV_IC = { call: "📞", exam: "📝", review: "🔁", goal: "🎯" };
  function calEvents() {
    var map = {};
    function add(d, html) { var k = D.iso(d); (map[k] = map[k] || []).push(html); }
    var st = C.demo ? (weeks[0] && weeks[0].start) : D.parseDate(C.startDate);
    if (st) {
      add(st, '<span class="cal-ev ev-start">🚀 أول يوم</span>');
      ((C.plan || {}).phases || []).forEach(function (ph) {
        if (ph.from > 1) add(D.addDays(D.startOfWeek(st), 7 * (ph.from - 1)), '<span class="cal-ev ev-phase">🧭 ' + esc(ph.title || "") + "</span>");
      });
    }
    weeks.forEach(function (w) {
      w.days.forEach(function (dd) {
        if (!dd.tasks.length) return;
        var ds = dayStats(w, dd);
        add(dd.date, '<span class="cal-ev ev-day' + (ds.done === ds.total ? " ev-done" : "") + '">' + (ds.done === ds.total ? "✓ " : "") + ds.done + "/" + ds.total + " تاسك</span>");
      });
      add(w.end, '<span class="cal-ev ev-review">🔁 مراجعة</span>');
    });
    (C.calendar || []).forEach(function (e) {
      var d = D.parseDate(e.date);
      if (d && e.title) add(d, '<span class="cal-ev ev-custom ev-' + esc(e.type || "x") + '">' + (EV_IC[e.type] || "📌") + " " + esc(e.title) + "</span>");
    });
    return map;
  }
  function renderCal(body) {
    if (C.calendarMode === "week" && weeks.length) return renderCalWeek(body);
    var y = calView.getFullYear(), m = calView.getMonth(), ev = calEvents();
    var title;
    try { title = calView.toLocaleDateString("ar-EG", { month: "long", year: "numeric" }); } catch (e) { title = (m + 1) + "/" + y; }
    var ws = (CFG && CFG.weekStartsOn) || 0;
    var first = new Date(y, m, 1), start = D.addDays(first, -((first.getDay() - ws + 7) % 7));
    var cells = "";
    for (var i = 0; i < 42; i++) {
      var d = D.addDays(start, i);
      if (i === 35 && d.getMonth() !== m) break;
      var diff = Math.round((d - TODAY) / 864e5), cls = ["cal-day"];
      if (d.getMonth() !== m) cls.push("out");
      if (diff < 0) cls.push("past");
      if (diff === 0) cls.push("today");
      cells += '<div class="' + cls.join(" ") + '"><span class="cal-num">' + d.getDate() + "</span>" + (ev[D.iso(d)] || []).join("") + "</div>";
    }
    var empty = !Object.keys(ev).length;
    body.innerHTML = '<div class="card cal client-cal">' +
      '<div class="cal-top"><div class="cal-title"><b>' + esc(title) + '</b><span lang="de" dir="ltr">' + MONTHS_DE[m] + " " + y + "</span></div>" +
      '<div class="cal-nav"><button type="button" class="cal-btn" data-cm="-1" aria-label="الشهر اللي فات">→</button>' +
      '<button type="button" class="cal-btn cal-today-btn" data-cm="0"' + (y === TODAY.getFullYear() && m === TODAY.getMonth() ? " disabled" : "") + '>النهارده</button>' +
      '<button type="button" class="cal-btn" data-cm="1" aria-label="الشهر اللي جاي">←</button></div></div>' +
      '<div class="cal-head" aria-hidden="true"><span>الأحد</span><span>الاتنين</span><span>التلات</span><span>الأربع</span><span>الخميس</span><span>الجمعة</span><span>السبت</span></div>' +
      '<div class="cal-grid">' + cells + "</div></div>" +
      (empty ? '<p class="muted" style="text-align:center;margin-top:14px">🕐 مواعيدك ومحطات خطتك هتظهر هنا أول ما محمد يحطها.</p>' : "");
    body.querySelectorAll("[data-cm]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = +b.dataset.cm;
        calView = k ? new Date(calView.getFullYear(), calView.getMonth() + k, 1) : new Date(TODAY.getFullYear(), TODAY.getMonth(), 1);
        renderCal(body);
      });
    });
  }

  /* big one-week calendar: every task inside its day, checkable (same marks as the week tab) */
  function renderCalWeek(body) {
    var w = weeks[sel];
    var html = weekSwitcher() + '<div class="card wcal" id="wcal" style="--wd:' + w.days.length + '">';
    w.days.forEach(function (d) {
      var isToday = D.iso(d.date) === D.iso(TODAY), past = d.date < TODAY;
      html += '<section class="wcal-day' + (isToday ? " is-today" : "") + (past ? " is-past" : "") + '">' +
        '<header class="wcal-head"><b>' + D.dayName(d.date) + '</b><span>' + D.fmtDay(d.date) + '</span><span class="pct" data-calpct="' + d.idx + '"></span></header>';
      if (!d.tasks.length) html += '<div class="n-empty">راحة 🌿</div>';
      d.tasks.forEach(function (t, ti) { var id = tid(w, d.idx, ti); html += D.taskHTML(t, id, S.t[id], { overdue: past }); });
      html += "</section>";
    });
    html += "</div>";
    body.innerHTML = html;
    bindSwitcher(body);
    var root = document.getElementById("wcal");
    function paintPct() {
      w.days.forEach(function (d) {
        var el = root.querySelector('[data-calpct="' + d.idx + '"]');
        if (!el || !d.tasks.length) return;
        var ds = dayStats(w, d);
        el.textContent = ds.done + "/" + ds.total + (ds.done === ds.total ? " ✓" : "");
        el.classList.toggle("full", ds.done === ds.total);
      });
      var hr = document.getElementById("headRing");
      if (hr) hr.innerHTML = ring(weekStats(w).pct, 70) + '<span class="stat-lbl">الأسبوع ده</span>';
      var sn = document.getElementById("streakNum");
      if (sn) sn.textContent = streak();
    }
    D.bindTasks(root, {
      get: function (id) { return S.t[id]; },
      set: function (id, v) { if (v) S.t[id] = v; else delete S.t[id]; },
      changed: function (quiet) { save(quiet); paintPct(); }
    });
    paintPct();
  }

  /* ---- plan tab ---- */
  function weekNumber() {
    if (C.demo) return (C.demoCurrentWeek || 0) + 1;
    if (weeks.length && weeks[0].start) {
      if (TODAY < weeks[0].start) return 0;
      for (var i = 0; i < weeks.length; i++) if (TODAY >= weeks[i].start && TODAY <= weeks[i].end) return i + 1;
      return weeks.length + Math.floor((TODAY - weeks[weeks.length - 1].end) / (7 * 864e5)) + 1;
    }
    var st = D.parseDate(C.startDate);
    if (!st) return 0;
    return Math.floor((D.startOfWeek(TODAY) - D.startOfWeek(st)) / (7 * 864e5)) + 1;
  }
  function renderAbout() {
    var extra = (C.about || []).filter(function (x) { return x && x.v; });
    if (!C.why && !C.story && !extra.length) return "";
    return '<div class="card card-pad about-client"><h3>👤 عنك</h3>' +
      (C.story ? '<p class="about-story">' + esc(C.story) + "</p>" : "") +
      (C.why ? '<div class="why-box"><span>🔥 ليه الألماني؟</span><p>' + esc(C.why) + "</p></div>" : "") +
      (extra.length ? '<dl class="about-list">' + extra.map(function (x) { return "<div><dt>" + esc(x.k || "") + "</dt><dd>" + esc(x.v) + "</dd></div>"; }).join("") + "</dl>" : "") +
      "</div>";
  }
  function renderRoadmap() {
    var P = C.plan;
    if (!P || !(P.phases || []).length) return "";
    var wn = weekNumber();
    return '<div class="card card-pad roadmap"><div class="roadmap-head"><h3>🧭 ' + esc(P.title || "خطتك") + "</h3>" +
      (wn > 0 ? '<span class="now-pill">إنت في الأسبوع ' + wn + "</span>" : (D.parseDate(C.startDate) ? '<span class="now-pill">بنبدأ ' + esc(D.fmtDay(D.parseDate(C.startDate))) + "</span>" : "")) + "</div>" +
      (P.summary ? '<p class="muted">' + esc(P.summary) + "</p>" : "") +
      '<ol class="phases">' + P.phases.map(function (ph, i) {
        var st = ph.status;
        if (!st && ph.from && ph.to && wn) st = wn > ph.to ? "done" : (wn >= ph.from ? "now" : "next");
        st = st || "next";
        var lbl = { done: "✓ خلصت", now: "● دلوقتي", next: "جاية" }[st] || "";
        return '<li class="phase ' + st + '"><span class="phase-dot">' + (st === "done" ? "✓" : i + 1) + "</span>" +
          '<div class="phase-body"><div class="phase-top"><b>' + esc(ph.title || "") + "</b>" +
          (ph.from && ph.to ? '<span class="phase-when">' + (ph.from === ph.to ? "الأسبوع " + ph.from : "الأسابيع " + ph.from + "–" + ph.to) + "</span>" : (ph.when ? '<span class="phase-when">' + esc(ph.when) + "</span>" : "")) +
          '<span class="phase-st">' + lbl + "</span></div>" +
          (ph.goal ? '<p class="phase-goal">🎯 ' + esc(ph.goal) + "</p>" : "") +
          ((ph.items || []).length ? '<ul class="plain-list">' + ph.items.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") +
          "</div></li>";
      }).join("") + "</ol></div>";
  }
  function renderPlan(body) {
    var html = renderAbout() + renderRoadmap() + '<div class="plan-grid">';
    if ((C.blockers || []).length) html += '<div class="card card-pad"><h3>🧱 الحاجات اللي بتوقّفك</h3><p class="muted" style="font-size:.9rem">ودي اللي الخطة معمولة عشان تحلّها.</p><ul class="plain-list">' +
      (C.blockers || []).map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("") + "</ul></div>";
    if ((C.resources || []).length) html += '<div class="card card-pad"><h3>📚 مصادرك</h3><p class="muted" style="font-size:.9rem">دي بس. مفيش مصادر تانية لحد ما نتفق 🙂</p><ul class="res-list">' +
      (C.resources || []).map(function (r) {
        var title = r.url ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.title) + " ↗</a>" : esc(r.title);
        return '<li><span class="chip">' + esc(r.type || "مصدر") + '</span><span dir="auto">' + title + "</span></li>";
      }).join("") + "</ul></div>";
    html += "</div>";
    html += '<div class="card card-pad how-card"><h3>📖 إزاي تستخدم صفحتك</h3><ol>' +
      "<li>كل يوم افتح تاب <b>الأسبوع</b> وشوف تاسكات النهارده.</li>" +
      "<li>خلّصت تاسك؟ دوس على المربع ✓.</li>" +
      "<li>ما عملتهاش؟ دوس <b>«ما اتعملتش»</b> واكتب السبب بصراحة.</li>" +
      "<li>آخر اليوم دوس <b>«ابعت تقرير النهارده»</b>، وهيوصل لمحمد على الواتساب.</li>" +
      "<li>آخر الأسبوع اعمل <b>المراجعة الأسبوعية</b> وابعتها.</li>" +
      "</ol><p class=\"muted\" style=\"font-size:.88rem;margin-top:10px\">💾 علاماتك بتتحفظ على الجهاز والمتصفح ده. افتح الصفحة دايمًا من نفس الموبايل.</p>" +
      (C.notionUrl ? '<a class="btn btn-sm" style="margin-top:14px" href="' + esc(C.notionUrl) + '" target="_blank" rel="noopener">↗ افتح لوحة Notion بتاعتك</a>' : "") +
      "</div>";
    body.innerHTML = html;
  }

  /* ---------------- reports ---------------- */
  function taskLine(w, d, t, ti) {
    var st = S.t[tid(w, d.idx, ti)] || {};
    if (st.s === "done") return "✅ " + t.t;
    if (st.s === "missed") return "❌ " + t.t + (st.r ? " — السبب: " + st.r : "");
    return "⬜ " + t.t;
  }
  function findToday() {
    for (var i = 0; i < weeks.length; i++) for (var d = 0; d < weeks[i].days.length; d++) if (D.iso(weeks[i].days[d].date) === D.iso(TODAY)) return { w: weeks[i], d: weeks[i].days[d] };
    return null;
  }
  function sendToday() {
    var f = findToday();
    if (!f) { D.toast("النهارده مش جوه أسبوع من خطتك"); return; }
    if (!f.d.tasks.length) { D.toast("النهارده يوم راحة 🌿"); return; }
    var ds = dayStats(f.w, f.d);
    var lines = ["📅 تقرير " + D.dayName(f.d.date) + " " + D.fmtDay(f.d.date) + " — " + C.name, ""];
    f.d.tasks.forEach(function (t, ti) { lines.push(taskLine(f.w, f.d, t, ti)); });
    lines.push("", "النتيجة: " + ds.done + "/" + ds.total + " · 🔥 " + streak() + " يوم ورا بعض");
    var note = S.notes[f.w.id + "-" + f.d.idx];
    if (note) lines.push("📝 " + note);
    openWA(lines.join("\n"));
  }
  function weekReport(w, withReview) {
    var s = weekStats(w);
    var lines = [(withReview ? "🔁 مراجعة " : "📤 تقرير ") + w.title + " — " + C.name, range(w), ""];
    w.days.forEach(function (d) {
      if (!d.tasks.length) return;
      lines.push("*" + D.dayName(d.date) + "*");
      d.tasks.forEach(function (t, ti) { lines.push(taskLine(w, d, t, ti)); });
    });
    lines.push("", "الإنجاز: " + s.pct + "% (" + s.done + "/" + s.total + ") · ⏱ " + s.minDone + " دقيقة");
    var R = S.reviews[w.id];
    if (R) {
      lines.push("");
      if (R.score) lines.push("⭐ التقييم: " + R.score + "/10");
      if (R.good) lines.push("✨ مشي كويس: " + R.good);
      if (R.block) lines.push("🧱 وقّفني: " + R.block);
      if (R.next) lines.push("🔧 هعدّل: " + R.next);
    }
    return lines.join("\n");
  }
  function notionMarkdown(w) {
    var out = ["# " + w.title + " (" + range(w) + ")", ""];
    if (w.focus) out.push("> 🎯 " + w.focus, "");
    w.days.forEach(function (d) {
      out.push("## " + D.dayName(d.date) + " · " + D.fmtDay(d.date));
      if (!d.tasks.length) out.push("- راحة 🌿");
      d.tasks.forEach(function (t, ti) {
        var st = S.t[tid(w, d.idx, ti)] || {};
        var meta = [t.min ? t.min + " min" : "", t.tag || ""].filter(Boolean).join(" · ");
        out.push("- [" + (st.s === "done" ? "x" : " ") + "] " + t.t + (meta ? " (" + meta + ")" : "") + (st.s === "missed" ? " — ❌ " + (st.r || "") : ""));
      });
      out.push("");
    });
    return out.join("\n");
  }
  function openWA(text) { window.open(D.waLink(text), "_blank", "noopener"); }

  render();
})();
