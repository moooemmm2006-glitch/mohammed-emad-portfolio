/* Coach dashboard: login, client list with KPIs, client detail (progress, plans, check-ins), forms. */
(function () {
  "use strict";
  var CFG = window.FK_CONFIG || {}, ui = FK.ui, store = FK.store, esc = ui.esc, num = ui.num, fmt = ui.fmt;
  var $ = function (id) { return document.getElementById(id); };
  var state = { clients: [], checkins: [], filter: "all", q: "", chartField: "weight", tab: "progress" };

  /* ---------------- boot / auth ---------------- */
  function show(view) {
    ["loginView", "dashView", "detailView"].forEach(function (v) { $(v).classList.toggle("hide", v !== view); });
    $("logoutBtn").classList.toggle("hide", view === "loginView");
    window.scrollTo(0, 0);
  }
  if (!FK.cloud) {
    $("demoBar").classList.remove("hide");
    $("demoTools").classList.remove("hide");
    $("loginHint").textContent = "وضع تجريبي: دوس دخول على طول من غير إيميل.";
    $("lEmail").classList.add("hide"); $("lPass").classList.add("hide");
    $("lBtn").textContent = "دخول تجريبي";
  }
  $("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    $("lErr").textContent = ""; $("lBtn").disabled = true;
    store.signIn($("lEmail").value.trim(), $("lPass").value)
      .then(function () { return load().then(route).catch(loadFailed); })
      .catch(function (err) { $("lErr").textContent = err.message === "Invalid login credentials" ? "الإيميل أو الباسورد غلط" : err.message; })
      .then(function () { $("lBtn").disabled = false; });
  });
  $("logoutBtn").addEventListener("click", function () { store.signOut().then(function () { location.hash = ""; show("loginView"); }); });

  function load() {
    return Promise.all([store.listClients(), store.listAllCheckins()]).then(function (r) {
      state.clients = r[0] || []; state.checkins = r[1] || [];
    });
  }
  function checkinsOf(id) {
    return state.checkins.filter(function (c) { return c.client_id === id; }).sort(function (a, b) { return a.week_no - b.week_no; });
  }
  function clientById(id) { return state.clients.filter(function (c) { return c.id === id; })[0]; }

  function route() {
    if (location.hash === "#/new") { history.replaceState(null, "", "coach.html"); renderDash(); show("dashView"); openClientForm(null); return; }
    var m = /^#\/c\/(.+)$/.exec(location.hash);
    if (m && clientById(decodeURIComponent(m[1]))) { renderDetail(clientById(decodeURIComponent(m[1]))); show("detailView"); }
    else { renderDash(); show("dashView"); }
  }
  window.addEventListener("hashchange", function () { if (!$("loginView").classList.contains("hide")) return; route(); });

  if (store.getSite) store.getSite().then(FK.applySiteConfig).catch(function () {});
  store.session().then(function (s) {
    if (!s) { show("loginView"); return; }
    // Already signed in (same login as admin.html): never ask again, even if loading the data fails.
    return load().then(route).catch(loadFailed);
  }).catch(function (err) { show("loginView"); $("lErr").textContent = err.message; });

  function friendly(msg) {
    return /permission denied/i.test(msg || "") ?
      "قاعدة البيانات محتاجة تحديث صغير: افتح Supabase ← SQL Editor وشغّل ملف supabase/schema.sql تاني." : msg;
  }
  function loadFailed(err) {
    state.clients = []; state.checkins = [];
    renderDash(); show("dashView");
    $("clientsGrid").innerHTML = '<div class="panel" style="grid-column:1/-1;border-color:#e5484d"><b>ماقدرناش نجيب العملاء.</b><p style="color:var(--muted);margin:.4rem 0 0">' +
      esc(friendly(err && err.message)) + "</p></div>";
  }

  /* ---------------- dashboard ---------------- */
  function initials(name) {
    var p = String(name || "?").trim().split(/\s+/);
    return (p[0] || "?").charAt(0) + (p[1] ? p[1].charAt(0) : "");
  }
  function clientState(c, st) {
    if (c.status === "paused") return { cls: "off", txt: "متوقف", key: "paused" };
    if (!st.thisWeek) return { cls: "wait", txt: "مستني متابعة الأسبوع", key: "wait" };
    return { cls: "ok", txt: "اتابع الأسبوع ✓", key: "active" };
  }
  function renderDash() {
    var d = new Date();
    $("today").textContent = d.toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    $("greet").textContent = "(" + state.clients.length + ")";
    var active = state.clients.filter(function (c) { return c.status !== "paused"; });
    var all = state.clients.map(function (c) { var ci = checkinsOf(c.id); return { c: c, ci: ci, st: ui.stats(c, ci) }; });
    var activeRows = all.filter(function (r) { return r.c.status !== "paused"; });
    var waiting = activeRows.filter(function (r) { return !r.st.thisWeek; }).length;
    var totalLost = activeRows.reduce(function (s, r) { return s + (r.c.goal === "bulk" || r.st.change === null ? 0 : Math.max(0, -r.st.change)); }, 0);
    var avgPct = activeRows.length ? Math.round(activeRows.reduce(function (s, r) { return s + r.st.pct; }, 0) / activeRows.length) : 0;
    $("kpis").innerHTML =
      kpi("", "عملاء نشطين", active.length, "من " + state.clients.length + " عميل") +
      kpi("gold", "مستنيين متابعة الأسبوع", waiting, waiting ? "ابعتلهم فكّرهم" : "الكل اتابع") +
      kpi("volt", "متوسط الوصول للهدف", avgPct + "%", "لكل العملاء النشطين") +
      kpi("blue", "كيلوهات نزلت (تنشيف)", fmt(totalLost, 1), "مجموع كل العملاء");

    var q = state.q.toLowerCase();
    var rows = all.filter(function (r) {
      if (q && (r.c.name + " " + (r.c.phone || "")).toLowerCase().indexOf(q) < 0) return false;
      var k = clientState(r.c, r.st).key;
      if (state.filter === "all") return true;
      if (state.filter === "active") return r.c.status !== "paused";
      return k === state.filter;
    });
    rows.sort(function (a, b) {
      var ka = clientState(a.c, a.st).key, kb = clientState(b.c, b.st).key, o = { wait: 0, active: 1, paused: 2 };
      return o[ka] - o[kb] || a.c.name.localeCompare(b.c.name, "ar");
    });
    $("clientsGrid").innerHTML = rows.length ? rows.map(function (r) {
      var c = r.c, st = r.st, s = clientState(c, st), g = ui.GOALS[c.goal] || ui.GOALS.cut;
      var ch = st.change, good = ch !== null && ((c.goal === "bulk") ? ch > 0 : ch < 0);
      return '<button type="button" class="ccard" data-id="' + esc(c.id) + '">' +
        '<div class="ccard-top"><span class="avatar">' + esc(initials(c.name)) + '</span><div><h4>' + esc(c.name) + "</h4><small>" + g.icon + " " + g.short + " · أسبوع " + st.week + "</small></div>" +
        '<span class="status ' + s.cls + '">' + s.txt + "</span></div>" +
        '<div class="ccard-nums"><div><b>' + fmt(st.currentWeight, 1) + '</b><small>الوزن الحالي</small></div><div><b class="' + (ch ? (good ? "down" : "upc") : "") + '">' + ui.signed(ch) + '</b><small>التغيير</small></div><div><b>' + fmt(st.targetWeight, 1) + "</b><small>الهدف</small></div></div>" +
        '<div><div class="bar-row"><span>الوصول للهدف</span><span>' + st.pct + '%</span></div><div class="bar"><i style="width:' + st.pct + '%"></i></div></div>' +
        "</button>";
    }).join("") : '<div class="panel empty" style="grid-column:1/-1">' + (state.clients.length ? "مفيش عملاء بالفلتر ده." : "لسه مفيش عملاء. دوس «عميل جديد» وابدأ.") + "</div>";
  }
  function kpi(cls, label, val, sub) {
    return '<div class="kpi ' + cls + '"><span>' + esc(label) + "</span><b>" + esc(val) + "</b><small>" + esc(sub) + "</small></div>";
  }
  $("clientsGrid").addEventListener("click", function (e) {
    var card = e.target.closest(".ccard"); if (card) location.hash = "#/c/" + encodeURIComponent(card.getAttribute("data-id"));
  });
  $("search").addEventListener("input", function () { state.q = this.value.trim(); renderDash(); });
  $("filters").addEventListener("click", function (e) {
    var b = e.target.closest(".chip"); if (!b) return;
    state.filter = b.getAttribute("data-f");
    this.querySelectorAll(".chip").forEach(function (x) { x.classList.toggle("on", x === b); });
    renderDash();
  });
  $("newClientBtn").addEventListener("click", function () { openClientForm(null); });

  /* ---------------- client detail ---------------- */
  function renderDetail(c) {
    var ci = checkinsOf(c.id), st = ui.stats(c, ci), g = ui.GOALS[c.goal] || ui.GOALS.cut, s = clientState(c, st);
    var url = ui.portalURL(c.code);
    var good = function (v) { return v !== null && (c.goal === "bulk" ? v > 0 : v < 0); };
    var html =
      '<a href="#/" class="btn btn-ghost btn-sm" style="margin-bottom:1.2rem">→ كل العملاء</a>' +
      '<div class="detail-head"><span class="avatar lg">' + esc(initials(c.name)) + "</span><div><h1>" + esc(c.name) + "</h1>" +
      '<div class="meta"><span>' + g.icon + " " + g.label + "</span><span>من " + ui.fmtDate(c.start_date) + "</span><span>أسبوع " + st.week + " من " + st.totalWeeks + '</span><span class="status ' + s.cls + '">' + s.txt + "</span></div></div>" +
      '<div class="actions"><button class="btn btn-primary" id="addCi">متابعة الأسبوع</button><button class="btn btn-ghost" id="editC">تعديل</button></div></div>' +

      '<div class="kpis">' +
      kpi("", "الوزن الحالي", fmt(st.currentWeight, 1), "البداية " + fmt(st.startWeight, 1) + " كجم") +
      kpi("volt", "التغيير", ui.signed(st.change), st.remaining !== null ? "فاضل " + fmt(Math.abs(st.remaining), 1) + " كجم" : "") +
      kpi("gold", "الوسط", ui.signed(st.waistChange), "سم من البداية") +
      kpi("blue", "مؤشر كتلة الجسم", st.bmi ? fmt(st.bmi, 1) : "—", ui.bmiLabel(st.bmi)) +
      "</div>" +

      '<div class="grid-2"><div>' +
      '<div class="tabs" id="tabs">' + [["progress", "التقدم"], ["daily", "اليومي"], ["checkins", "المتابعات (" + ci.length + ")"], ["training", "التمرين"], ["nutrition", "الأكل"]].map(function (t) {
        return '<button class="tab' + (state.tab === t[0] ? " on" : "") + '" data-t="' + t[0] + '">' + t[1] + "</button>";
      }).join("") + "</div>" +
      '<div class="panel" id="tabBody"></div></div>' +

      '<div class="stack">' +
      '<div class="panel"><h3>الهدف</h3><div class="goal-box">' + ui.ring(st.pct) +
      '<div class="goal-nums"><div><small>البداية</small><b>' + fmt(st.startWeight, 1) + '</b></div><div><small>الهدف</small><b>' + fmt(st.targetWeight, 1) + "</b></div>" +
      '<div><small>متوسط الالتزام</small><b>' + (st.avgAdherence ? fmt(st.avgAdherence, 1) + "/10" : "—") + '</b></div><div><small>المدة</small><b>' + esc(c.months || 5) + " شهور</b></div></div></div>" +
      '<div style="margin-top:1rem"><div class="bar-row"><span>الوقت اللي عدّى</span><span>' + st.timePct + '%</span></div><div class="bar volt"><i style="width:' + st.timePct + '%"></i></div></div></div>' +

      '<div class="panel"><h3>صفحة العميل</h3><div class="code-box"><span>الكود:</span><code>' + esc(c.code) + "</code></div>" +
      '<div class="toolbar" style="margin:.8rem 0 0"><button class="btn btn-tint btn-sm" id="sendWa">ابعتها واتساب</button><button class="btn btn-ghost btn-sm" id="copyLink">نسخ اللينك</button><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + esc(url) + '">فتح ↗</a></div></div>' +

      '<div class="panel"><h3>البيانات</h3><dl class="info-list">' +
      info("الموبايل", c.phone ? '<span dir="ltr">' + esc(c.phone) + "</span>" : "—") +
      info("النوع / السن", (c.gender === "f" ? "أنثى" : "ذكر") + " · " + (c.age ? esc(c.age) + " سنة" : "—")) +
      info("الطول", fmt(c.height_cm) + " سم") +
      info("الوسط / الصدر", fmt(c.start_waist, 1) + " / " + fmt(c.start_chest, 1)) +
      info("الدراع / الهيب", fmt(c.start_arm, 1) + " / " + fmt(c.start_hips, 1)) +
      info("نسبة الدهون", c.start_fat ? fmt(c.start_fat, 1) + "%" : "—") +
      "</dl>" + (c.private_notes ? '<div class="tl-note coach" style="margin-top:1rem">' + esc(c.private_notes) + "</div>" : "") + "</div>" +

      '<div class="panel"><h3>منطقة الخطر</h3><button class="btn btn-danger btn-sm" id="delC">حذف العميل وكل متابعاته</button></div>' +
      "</div></div>";
    $("detail").innerHTML = html;
    renderTab(c, ci);

    $("tabs").addEventListener("click", function (e) {
      var b = e.target.closest(".tab"); if (!b) return;
      state.tab = b.getAttribute("data-t");
      this.querySelectorAll(".tab").forEach(function (x) { x.classList.toggle("on", x === b); });
      renderTab(c, ci);
    });
    $("addCi").onclick = function () { openCiForm(c, null); };
    $("editC").onclick = function () { openClientForm(c); };
    $("delC").onclick = function () {
      if (!confirm("متأكد إنك عايز تحذف " + c.name + " وكل متابعاته؟ مفيش رجوع.")) return;
      store.deleteClient(c.id).then(load).then(function () { ui.toast("اتحذف"); location.hash = "#/"; })
        .catch(function (e) { ui.toast(e.message, true); });
    };
    $("copyLink").onclick = function () {
      navigator.clipboard.writeText(url).then(function () { ui.toast("اللينك اتنسخ ✓"); }, function () { prompt("انسخ اللينك:", url); });
    };
    $("sendWa").onclick = function () {
      var msg = "أهلًا " + c.name.split(" ")[0] + "،\nدي صفحة المتابعة بتاعتك مع كوتش " + (CFG.coachName || "") +
        "، فيها خطة التمرين والأكل وجراف تقدمك:\n" + url + "\n\nالباسورد بتاعك: " + c.code + "\nكل أسبوع سجّل وزنك وقياساتك من الصفحة ";
      window.open(ui.wa(msg, c.phone || ""), "_blank", "noopener");
    };
  }
  function info(k, v) { return "<div><dt>" + esc(k) + "</dt><dd>" + v + "</dd></div>"; }

  function renderTab(c, ci) {
    var body = $("tabBody"), t = state.tab;
    if (t === "training") { body.innerHTML = "<h3>خطة التمرين</h3>" + ui.planPdfHTML(c, "workout"); ui.bindPdfLinks(body); return; }
    if (t === "nutrition") { body.innerHTML = "<h3>النظام الغذائي</h3>" + ui.planPdfHTML(c, "diet"); ui.bindPdfLinks(body); return; }
    if (t === "checkins") { body.innerHTML = checkinsTable(ci); bindTable(c, ci); return; }
    if (t === "daily") { renderDaily(c, body); return; }
    var fields = [["weight", "الوزن"], ["waist", "الوسط"], ["chest", "الصدر"], ["arm", "الدراع"], ["body_fat", "الدهون %"]];
    body.innerHTML = '<h3><span>جراف التقدم</span><span class="chips" id="chartSw">' + fields.map(function (f) {
      return '<button class="chip' + (state.chartField === f[0] ? " on" : "") + '" data-f="' + f[0] + '">' + f[1] + "</button>";
    }).join("") + "</span></h3>" +
      ui.chartSVG(c, ci, state.chartField) +
      '<h3 style="margin-top:1.4rem">آخر المتابعات</h3>' + timeline(ci.slice(-3).reverse());
    $("chartSw").addEventListener("click", function (e) {
      var b = e.target.closest(".chip"); if (!b) return;
      state.chartField = b.getAttribute("data-f"); renderTab(c, ci);
    });
  }
  /* ---------- daily follow-up (what the client sent each day) ---------- */
  var DAILY_F = [["breakfast", "الفطار"], ["lunch", "الغدا"], ["dinner", "العشا"], ["snacks", "سناكس"], ["workout", "التمرين"], ["sets", "السيتات والعدّات"], ["note", "ملاحظة العميل"]];
  function dmy(iso) { var p = String(iso).slice(0, 10).split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
  function dayLabel(iso) {
    var d = FK.util.parseDate(iso); if (!d) return "";
    var diff = Math.round((FK.util.parseDate(FK.util.isoDate(new Date())) - d) / 86400000);
    if (diff === 0) return "النهارده"; if (diff === 1) return "امبارح";
    return ["الأحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت"][d.getDay()];
  }
  function renderDaily(c, body) {
    body.innerHTML = '<h3>المتابعة اليومية</h3><p class="empty">بيحمّل…</p>';
    store.listDaily(c.id).then(function (list) {
      if (state.tab !== "daily" || $("tabBody") !== body) return;
      list = list || [];
      var last7 = 0, water = [], todayIso = FK.util.isoDate(new Date());
      for (var i = 0; i < 7; i++) {
        var iso = FK.util.isoDate(new Date(Date.now() - i * 86400000));
        var x = list.filter(function (y) { return String(y.date).slice(0, 10) === iso; })[0];
        if (x) { last7++; if (num(x.water) !== null) water.push(num(x.water)); }
      }
      var avgW = water.length ? water.reduce(function (a, b) { return a + b; }, 0) / water.length : null;
      var sentToday = list.some(function (y) { return String(y.date).slice(0, 10) === todayIso; });
      var head = '<h3>المتابعة اليومية</h3><div class="dl-stats">' +
        '<div><small>آخر 7 أيام</small><b>' + last7 + "/7</b><span>أيام بعتها</span></div>" +
        '<div><small>متوسط الميه</small><b>' + (avgW === null ? "—" : fmt(avgW, 1)) + "</b><span>لتر في اليوم</span></div>" +
        '<div class="' + (sentToday ? "ok" : "wait") + '"><small>النهارده</small><b>' + (sentToday ? "✓" : "—") + "</b><span>" + (sentToday ? "بعت متابعته" : "لسه ما بعتش") + "</span></div></div>";
      if (!list.length) { body.innerHTML = head + '<p class="empty">لسه ما بعتش أي متابعة يومية. العميل بيملاها من صفحته تحت النظام بتاعه.</p>'; return; }
      body.innerHTML = head + '<div class="dl-list">' + list.map(function (x, i) {
        return '<details class="dl-item"' + (i < 2 ? " open" : "") + '><summary><span class="dl-date"><b>' + esc(dayLabel(x.date)) + "</b><small>" + dmy(x.date) + "</small></span>" +
          '<span class="dl-tags"><span class="dl-tag water">' + (num(x.water) !== null ? fmt(x.water, 1) + " لتر ميه" : "ميه —") + "</span>" +
          (x.photos ? '<span class="dl-tag">📷 صور على الواتساب</span>' : "") + "</span></summary>" +
          '<dl class="dl-body">' + DAILY_F.filter(function (f) { return x[f[0]]; }).map(function (f) {
            return "<div><dt>" + f[1] + "</dt><dd>" + esc(x[f[0]]) + "</dd></div>";
          }).join("") + "</dl></details>";
      }).join("") + "</div>";
    }).catch(function (e) {
      if ($("tabBody") !== body) return;
      body.innerHTML = "<h3>المتابعة اليومية</h3>" + (e.missing || /daily_logs|does not exist|schema cache/i.test(e.message) ?
        '<p class="empty">عشان المتابعة اليومية تتحفظ هنا، شغّل آخر جزء في ملف <code>supabase/schema.sql</code> (من «Daily follow-up») في Supabase ← SQL Editor مرة واحدة. لحد ما تعمل كده، العملاء بيبعتوها على الواتساب بس.</p>' :
        '<p class="empty">' + esc(friendly(e.message)) + "</p>");
    });
  }

  function timeline(list) {
    if (!list.length) return '<p class="empty">لسه مفيش متابعات.</p>';
    return '<div class="timeline">' + list.map(function (x) {
      return '<div class="tl-item"><div class="tl-wk"><small>أسبوع</small><b>' + esc(x.week_no) + "</b></div><div class=\"tl-body\"><div class=\"row\">" +
        "<span>الوزن <b>" + fmt(x.weight, 1) + "</b> كجم</span><span>الوسط <b>" + fmt(x.waist, 1) + "</b></span><span>تمرين <b>" + fmt(x.workouts) + "</b> أيام</span><span>الأكل <b>" + fmt(x.adherence) + "</b>/10</span><span>الطاقة <b>" + fmt(x.energy) + "</b>/10</span><span>" + ui.fmtDate(x.date) + "</span></div>" +
        (x.client_note ? '<div class="tl-note client"><span class="who">العميل</span>' + esc(x.client_note) + "</div>" : "") +
        (x.coach_note ? '<div class="tl-note coach"><span class="who">الكوتش</span>' + esc(x.coach_note) + "</div>" : "") + "</div></div>";
    }).join("") + "</div>";
  }
  function checkinsTable(ci) {
    if (!ci.length) return '<h3>المتابعات</h3><p class="empty">لسه مفيش متابعات. العميل يقدر يسجّل من صفحته، أو دوس «متابعة الأسبوع».</p>';
    var prev = null;
    var rows = ci.map(function (x) {
      var d = (prev !== null && num(x.weight) !== null) ? num(x.weight) - prev : null;
      if (num(x.weight) !== null) prev = num(x.weight);
      return "<tr><td><b>" + esc(x.week_no) + "</b></td><td>" + ui.fmtDate(x.date) + "</td><td><b>" + fmt(x.weight, 1) + "</b></td><td class=\"" + (d === null ? "" : d <= 0 ? "down" : "upc") + "\">" + ui.signed(d) + "</td><td>" + fmt(x.waist, 1) + "</td><td>" + fmt(x.workouts) + "</td><td>" + fmt(x.adherence) + "</td><td>" + fmt(x.energy) + "</td>" +
        '<td class="note">' + (x.client_note ? "العميل: " + esc(x.client_note) : "") + (x.coach_note ? (x.client_note ? "<br>" : "") + "الكوتش: " + esc(x.coach_note) : "") + "</td>" +
        '<td><button class="icon-btn" data-edit="' + esc(x.week_no) + '" title="تعديل">تعديل</button></td></tr>';
    }).reverse().join("");
    return '<h3>كل المتابعات</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>أسبوع</th><th>التاريخ</th><th>الوزن</th><th>الفرق</th><th>الوسط</th><th>تمرين</th><th>أكل</th><th>طاقة</th><th>ملاحظات</th><th></th></tr></thead><tbody>' + rows + "</tbody></table></div>";
  }
  function bindTable(c, ci) {
    $("tabBody").querySelectorAll("[data-edit]").forEach(function (b) {
      b.onclick = function () {
        var wk = +b.getAttribute("data-edit");
        openCiForm(c, ci.filter(function (x) { return x.week_no === wk; })[0]);
      };
    });
  }

  /* ---------------- modals ---------------- */
  function openModal(id) { $(id).classList.add("open"); document.body.style.overflow = "hidden"; }
  function closeModal(id) { $(id).classList.remove("open"); document.body.style.overflow = ""; }
  document.querySelectorAll(".modal").forEach(function (m) {
    m.addEventListener("click", function (e) { if (e.target === m || e.target.closest("[data-close]")) closeModal(m.id); });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") document.querySelectorAll(".modal.open").forEach(function (m) { closeModal(m.id); }); });

  function fillForm(form, obj) {
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      if (el.type === "checkbox") { el.checked = !!obj[el.name]; return; }
      el.value = obj[el.name] == null ? (el.tagName === "SELECT" ? el.options[0].value : "") : obj[el.name];
    });
  }
  function readForm(form) {
    var o = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      if (el.type === "checkbox") { o[el.name] = el.checked; return; }
      var v = el.value.trim();
      o[el.name] = el.type === "number" ? (v === "" ? null : +v) : v;
    });
    return o;
  }

  var editing = null;
  /* ---------- PDF slots (diet / workout) ---------- */
  function syncSlot(slot) {
    var url = slot.querySelector('input[name$="_pdf"]').value, name = slot.querySelector('input[name$="_pdf_name"]').value;
    var view = slot.querySelector(".pdf-view");
    slot.classList.toggle("has", !!url);
    slot.querySelector(".pdf-state").textContent = url ? (name || "ملف PDF") : "لسه مفيش ملف";
    slot.querySelector(".pdf-pick").firstChild.nodeValue = url ? "تغيير" : "ارفع PDF";
    view.classList.toggle("hide", !url); slot.querySelector(".pdf-del").classList.toggle("hide", !url);
    if (url) ui.bindPdfLink(view, url);
  }
  function syncSlots() { document.querySelectorAll(".pdf-slot").forEach(syncSlot); }
  document.querySelectorAll(".pdf-slot").forEach(function (slot) {
    var kind = slot.getAttribute("data-kind");
    slot.querySelector("input[type=file]").addEventListener("change", function () {
      var file = this.files[0]; this.value = "";
      if (!file) return;
      if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) { ui.toast("الملف لازم يكون PDF.", true); return; }
      if (file.size > 20 * 1024 * 1024) { ui.toast("الملف أكبر من 20 ميجا.", true); return; }
      slot.classList.add("busy"); slot.querySelector(".pdf-state").textContent = "بيترفع…";
      store.uploadPdf(file, kind).then(function (url) {
        slot.querySelector('input[name$="_pdf"]').value = url;
        slot.querySelector('input[name$="_pdf_name"]').value = file.name;
        ui.toast("الملف اترفع ✓ متنساش تدوس حفظ");
      }).catch(function (err) { ui.toast(err.message, true); })
        .then(function () { slot.classList.remove("busy"); syncSlot(slot); });
    });
    slot.querySelector(".pdf-del").addEventListener("click", function () {
      slot.querySelector('input[name$="_pdf"]').value = ""; slot.querySelector('input[name$="_pdf_name"]').value = "";
      syncSlot(slot);
    });
  });

  function openClientForm(c) {
    editing = c;
    var f = $("clientForm");
    $("cmTitle").textContent = c ? "تعديل: " + c.name : "عميل جديد";
    fillForm(f, c || { start_date: FK.util.isoDate(new Date()), months: 5, activity: "med", status: "active", code: FK.util.newCode() });
    syncSlots();
    openModal("clientModal");
    setTimeout(function () { f.name.focus(); }, 50);
  }
  $("newPwBtn").addEventListener("click", function () { $("clientForm").code.value = FK.util.newCode(); });
  $("clientForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var data = readForm(this);
    data.code = String(data.code || "").toUpperCase();
    var c = editing ? Object.assign({}, editing, data) : data;
    var btn = this.querySelector("[type=submit]"); btn.disabled = true;
    store.saveClient(c).then(function (saved) {
      closeModal("clientModal"); ui.toast(editing ? "اتحفظ ✓" : "العميل اتضاف. ابعتله صفحته.");
      return load().then(function () {
        if (location.hash === "#/c/" + encodeURIComponent(saved.id)) route(); else location.hash = "#/c/" + encodeURIComponent(saved.id);
      });
    }).catch(function (err) { ui.toast(err.message, true); }).then(function () { btn.disabled = false; });
  });

  var ciClient = null, ciEditing = null;
  function openCiForm(c, ci) {
    ciClient = c; ciEditing = ci;
    var st = ui.stats(c, checkinsOf(c.id));
    $("ciTitle").textContent = (ci ? "تعديل متابعة أسبوع " + ci.week_no : "متابعة الأسبوع") + " — " + c.name;
    fillForm($("ciForm"), ci || { week_no: st.week, date: FK.util.isoDate(new Date()) });
    $("ciDelete").classList.toggle("hide", !ci);
    openModal("ciModal");
  }
  $("ciForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var d = readForm(this);
    var ci = Object.assign({}, ciEditing || { source: "coach" }, d, { client_id: ciClient.id });
    if (ciEditing && ciEditing.week_no !== d.week_no) ci.id = undefined;
    var btn = this.querySelector("[type=submit]"); btn.disabled = true;
    var p = (ciEditing && ciEditing.week_no !== d.week_no) ? store.deleteCheckin(ciEditing.id) : Promise.resolve();
    p.then(function () { return store.saveCheckin(ci); }).then(load).then(function () {
      closeModal("ciModal"); ui.toast("المتابعة اتحفظت ✓"); route();
    }).catch(function (err) { ui.toast(err.message, true); }).then(function () { btn.disabled = false; });
  });
  $("ciDelete").addEventListener("click", function () {
    if (!ciEditing || !confirm("حذف متابعة أسبوع " + ciEditing.week_no + "؟")) return;
    store.deleteCheckin(ciEditing.id).then(load).then(function () { closeModal("ciModal"); ui.toast("اتحذفت"); route(); });
  });

  /* ---------------- demo tools ---------------- */
  if (!FK.cloud) {
    $("exportBtn").onclick = function () {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([store.exportJSON()], { type: "application/json" }));
      a.download = "coach-fathy-backup-" + FK.util.isoDate(new Date()) + ".json"; a.click();
    };
    $("importFile").onchange = function () {
      var file = this.files[0]; if (!file) return;
      file.text().then(function (t) { store.importJSON(t); return load(); }).then(function () { ui.toast("اتسترجعت ✓"); route(); })
        .catch(function (e) { ui.toast(e.message, true); });
    };
    $("resetBtn").onclick = function () {
      if (!confirm("هيتمسح كل اللي ضفته ويرجع للأمثلة. متأكد؟")) return;
      store.reset(); load().then(route);
    };
  }
})();
