/* Client portal: open with ?code=XXXX — progress, plans, coach notes, weekly check-in form. */
(function () {
  "use strict";
  var CFG = window.FK_CONFIG || {}, ui = FK.ui, store = FK.store, esc = ui.esc, fmt = ui.fmt;
  var $ = function (id) { return document.getElementById(id); };
  var REM = "fk_client_code";
  var state = { code: "", client: null, checkins: [], tab: "progress", editCi: false };

  ui.bindConfig();
  if (!FK.cloud) $("demoBar").classList.remove("hide");

  function show(v) {
    $("codeView").classList.toggle("hide", v !== "code");
    $("portalView").classList.toggle("hide", v !== "portal");
    $("outBtn").classList.toggle("hide", v !== "portal");
  }
  var qs = new URLSearchParams(location.search);
  var urlCode = qs.get("code");
  var wantId = qs.get("c"); // opened from a card on the home page: only this client's password works
  var code = (urlCode || localStorage.getItem(REM) || "").replace(/\s+/g, "").toUpperCase();
  if (wantId) {
    $("codeHint").textContent = "الصفحة دي خاصة. اكتب الباسورد اللي الكوتش بعتهولك.";
    if (store.publicClients) store.publicClients().then(function (r) {
      var me = ((r && r.list) || []).filter(function (x) { return x.id === wantId; })[0];
      if (me) $("codeTitle").textContent = "صفحة " + me.name;
    }).catch(function () {});
  }
  if (code) open(code, true); else show("code");

  $("codeForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var c = $("codeInput").value.replace(/\s+/g, "").toUpperCase();
    if (c) open(c);
  });
  $("outBtn").addEventListener("click", function () {
    localStorage.removeItem(REM); history.replaceState(null, "", "client.html"); show("code");
  });

  function open(c, auto) {
    $("codeErr").textContent = "";
    return store.portal(c).then(function (r) {
      var wrongPage = r && r.client && wantId && r.client.id !== wantId;
      if (!r || !r.client || wrongPage) {
        if (!wrongPage) localStorage.removeItem(REM);
        show("code");
        if (auto && wrongPage) return; // a saved password of another client: just ask for this one
        $("codeInput").value = c; $("codeErr").textContent = "الباسورد غلط. اتأكد منه أو كلّم الكوتش.";
        return;
      }
      state.code = c; state.client = r.client; state.checkins = (r.checkins || []).sort(function (a, b) { return a.week_no - b.week_no; });
      localStorage.setItem(REM, c);
      if (!urlCode) history.replaceState(null, "", "client.html?code=" + encodeURIComponent(c));
      wantId = null;
      document.title = state.client.name + " | Coach Fathy Khaled";
      render(); show("portal");
    }).catch(function (e) { show("code"); $("codeErr").textContent = e.message; });
  }

  function render() {
    var c = state.client, ci = state.checkins, st = ui.stats(c, ci), g = ui.GOALS[c.goal] || ui.GOALS.cut;
    var first = String(c.name).split(" ")[0];
    var good = function (v) { return v !== null && (c.goal === "bulk" ? v > 0 : v < 0); };
    var lastCoach = ci.slice().reverse().filter(function (x) { return x.coach_note; })[0];
    var msg = motivation(st.pct);

    $("portal").innerHTML =
      '<section class="hello">' + ui.ring(st.pct) +
      '<div style="flex:1;min-width:220px"><span class="week-badge">الأسبوع ' + st.week + " من " + st.totalWeeks + "</span>" +
      "<h1>أهلًا يا " + esc(first) + "</h1><p>" + g.icon + " هدفك: " + g.label + " — من " + fmt(st.startWeight, 1) + " لـ " + fmt(st.targetWeight, 1) + " كجم</p>" +
      '<p class="motto">' + msg + "</p></div></section>" +

      '<div class="kpis">' +
      kpi("", "وزنك دلوقتي", fmt(st.currentWeight, 1), "كجم") +
      kpi("volt", c.goal === "bulk" ? "زودت" : "نزلت", st.change === null ? "—" : fmt(Math.abs(st.change), 1), good(st.change) || st.change === 0 ? "كجم من البداية" : "كجم من البداية") +
      kpi("gold", "فاضل للهدف", st.remaining === null ? "—" : fmt(Math.abs(st.remaining), 1), "كجم") +
      kpi("blue", "الوسط", ui.signed(st.waistChange), "سم من البداية") +
      "</div>" +

      checkinBlock(st) +
      (lastCoach ? '<div class="panel" style="margin-bottom:1.2rem"><h3>آخر رسالة من الكوتش <small style="color:var(--muted);font-weight:600">أسبوع ' + esc(lastCoach.week_no) + '</small></h3><div class="tl-note coach" style="margin:0;font-size:1rem">' + esc(lastCoach.coach_note) + "</div></div>" : "") +

      '<div class="tabs" id="tabs">' + [["progress", "تقدمي"], ["training", "تمريني"], ["nutrition", "أكلي"], ["history", "متابعاتي"]].map(function (t) {
        return '<button class="tab' + (state.tab === t[0] ? " on" : "") + '" data-t="' + t[0] + '">' + t[1] + "</button>";
      }).join("") + "</div>" +
      '<div class="panel" id="tabBody"></div>' +
      dailyBlock();

    renderTab();
    bindDaily();
    $("tabs").addEventListener("click", function (e) {
      var b = e.target.closest(".tab"); if (!b) return;
      state.tab = b.getAttribute("data-t");
      this.querySelectorAll(".tab").forEach(function (x) { x.classList.toggle("on", x === b); });
      renderTab();
    });
    bindCheckin(st);
  }
  function kpi(cls, label, val, sub) {
    return '<div class="kpi ' + cls + '"><span>' + esc(label) + "</span><b>" + esc(val) + "</b><small>" + esc(sub) + "</small></div>";
  }
  function motivation(p) {
    if (p >= 100) return "وصلت للهدف! فخور بيك جدًا.";
    if (p >= 75) return "خلاص قربت جدًا، ماتفصلش دلوقتي.";
    if (p >= 50) return "عدّيت نص الطريق، كمّل بنفس القوة.";
    if (p >= 20) return "البداية حلوة والنتايج باينة، استمر.";
    return "كل أسبوع بتلتزم فيه بيقرّبك. يلا بينا.";
  }

  /* ---------------- weekly check-in ---------------- */
  function checkinBlock(st) {
    var done = st.thisWeek;
    if (done && !state.editCi) {
      return '<div class="panel done-cta" style="margin-bottom:1.2rem;display:flex;gap:1rem;align-items:center;flex-wrap:wrap"><div style="flex:1"><b style="color:var(--volt)">✓ سجّلت متابعة الأسبوع ' + st.week + "</b>" +
        '<div style="color:var(--muted);font-size:.92rem">وزنك ' + fmt(done.weight, 1) + " كجم. الكوتش هيراجعها ويرد عليك.</div></div>" +
        '<button class="btn btn-ghost btn-sm" id="editCi">تعديل</button></div>';
    }
    var v = done || {};
    function rng(name, label, val, max) {
      return '<label class="f range-f">' + label + ' <span class="rv" data-for="' + name + '">' + val + "/" + max + '</span><input type="range" name="' + name + '" min="1" max="' + max + '" value="' + val + '"></label>';
    }
    return '<form class="panel checkin-cta" id="ciForm" style="margin-bottom:1.2rem">' +
      "<h3>متابعة الأسبوع " + st.week + ' <small style="color:var(--muted);font-weight:600">اتوزن الصبح على الريق</small></h3>' +
      '<div class="fgrid">' +
      '<label class="f">الوزن (كجم)<input name="weight" type="number" step="0.1" required value="' + esc(v.weight == null ? "" : v.weight) + '"></label>' +
      '<label class="f">الوسط (سم)<input name="waist" type="number" step="0.1" value="' + esc(v.waist == null ? "" : v.waist) + '"></label>' +
      '<label class="f">اتمرنت كام يوم؟<input name="workouts" type="number" min="0" max="7" value="' + esc(v.workouts == null ? "" : v.workouts) + '"></label>' +
      '<label class="f">متوسط النوم (ساعات)<input name="sleep" type="number" step="0.5" min="0" max="14" value="' + esc(v.sleep == null ? "" : v.sleep) + '"></label>' +
      "</div>" +
      '<details style="margin-top:.8rem"><summary style="cursor:pointer;color:var(--muted);font-weight:700">قياسات زيادة (اختياري)</summary><div class="fgrid" style="margin-top:.7rem">' +
      '<label class="f">الصدر (سم)<input name="chest" type="number" step="0.1" value="' + esc(v.chest == null ? "" : v.chest) + '"></label>' +
      '<label class="f">الدراع (سم)<input name="arm" type="number" step="0.1" value="' + esc(v.arm == null ? "" : v.arm) + '"></label>' +
      '<label class="f">الهيب (سم)<input name="hips" type="number" step="0.1" value="' + esc(v.hips == null ? "" : v.hips) + '"></label>' +
      '<label class="f">نسبة الدهون %<input name="body_fat" type="number" step="0.1" value="' + esc(v.body_fat == null ? "" : v.body_fat) + '"></label>' +
      "</div></details>" +
      '<div class="fgrid" style="margin-top:.9rem">' + rng("adherence", "التزامك بالأكل", v.adherence || 8, 10) + rng("energy", "طاقتك", v.energy || 7, 10) + "</div>" +
      '<label class="f" style="margin-top:.9rem">عايز تقول حاجة للكوتش؟<textarea name="client_note" rows="2" placeholder="الأسبوع كان عامل إزاي؟ في حاجة صعبة؟">' + esc(v.client_note || "") + "</textarea></label>" +
      '<div class="modal-foot" style="margin-top:1rem">' + (done ? '<button type="button" class="btn btn-ghost" id="cancelCi">إلغاء</button>' : "") + '<button class="btn btn-primary" type="submit">ابعت المتابعة </button></div></form>';
  }
  function bindCheckin() {
    var e1 = $("editCi"); if (e1) e1.onclick = function () { state.editCi = true; render(); };
    var c1 = $("cancelCi"); if (c1) c1.onclick = function () { state.editCi = false; render(); };
    var f = $("ciForm"); if (!f) return;
    f.querySelectorAll("input[type=range]").forEach(function (r) {
      r.addEventListener("input", function () { f.querySelector('[data-for="' + r.name + '"]').textContent = r.value + "/" + r.max; });
    });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = {};
      Array.prototype.forEach.call(f.elements, function (el) {
        if (!el.name) return;
        var v = el.value.trim();
        d[el.name] = el.type === "number" || el.type === "range" ? (v === "" ? null : +v) : v;
      });
      var btn = f.querySelector("[type=submit]"); btn.disabled = true;
      store.portalCheckin(state.code, d).then(function () {
        state.editCi = false; ui.toast("المتابعة وصلت للكوتش ✓");
        return open(state.code);
      }).catch(function (err) { ui.toast(err.message, true); btn.disabled = false; });
    });
  }

  /* ---------------- daily follow-up → WhatsApp ---------------- */
  var DAILY = [
    ["breakfast", "الفطار", "مثلًا: 50 جرام جبنة قريش + 2 بيضة مسلوقة + سلطة"],
    ["lunch", "الغدا", "مثلًا: 120 جرام سمك + 150 جرام رز"],
    ["dinner", "العشا", "مثلًا: ربع فراخ + سلطة"],
    ["snacks", "سناكس", "مثلًا: 50 جرام سوداني + موزة + برتقالة"],
    ["workout", "التمرين (التمارين)", "مثلًا: صدر وتراي… أو راحة"],
    ["sets", "عدد السيتات والعدّات", "مثلًا: بنش 4×10، تفتيح 3×12"]
  ];
  function dailyKey() { return "fk_daily_" + (state.client && state.client.id) + "_" + FK.util.isoDate(new Date()); }
  function dailyBlock() {
    var v = {}; try { v = JSON.parse(localStorage.getItem(dailyKey())) || {}; } catch (e) {}
    var today = FK.util.isoDate(new Date());
    return '<form class="panel daily" id="dailyForm">' +
      '<div class="daily-h"><span class="daily-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 2v3M16 2v3M3.5 9h17M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="m8.5 15 2.2 2.2 4.8-4.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
      '<div><h3>المتابعة اليومية</h3><p>املاها آخر اليوم وابعتها للكوتش على واتساب في ضغطة.</p></div></div>' +
      '<div class="fgrid">' +
      '<label class="f">الاسم<input name="name" value="' + esc(v.name || state.client.name) + '" required></label>' +
      '<label class="f">التاريخ<input name="date" type="date" value="' + esc(v.date || today) + '" required></label>' +
      "</div>" +
      '<div class="daily-grid">' + DAILY.map(function (d) {
        return '<label class="f">' + d[1] + '<textarea name="' + d[0] + '" rows="2" placeholder="' + esc(d[2]) + '">' + esc(v[d[0]] || "") + "</textarea></label>";
      }).join("") + "</div>" +
      '<label class="f daily-water">المياه (لتر)<span class="water-row"><input name="water" type="number" min="0" max="10" step="0.5" value="' + esc(v.water == null ? "" : v.water) + '" placeholder="3"><span class="water-cups" id="waterCups"></span></span></label>' +
      '<label class="adm-check daily-photos"><input type="checkbox" name="photos"' + (v.photos ? " checked" : "") + "> هبعت صور الأكل تحت في نفس الشات</label>" +
      '<div class="modal-foot" style="margin-top:1rem"><button type="button" class="btn btn-ghost" id="dailyClear">مسح</button><button class="btn btn-wa" type="submit"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3s-.9.9-.9 2.2.9 2.5 1 2.7 1.8 2.8 4.4 3.9c1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2s.2-1.1.2-1.2-.2-.2-.5-.3z"/></svg> ابعت على واتساب</button></div>' +
      "</form>";
  }
  function dailyText(d) {
    var p = d.date.split("-");
    var lines = ["الاسم: " + d.name, "التاريخ: " + p[2] + "/" + p[1] + "/" + p[0]];
    DAILY.forEach(function (x) { lines.push(x[1] + ": " + (d[x[0]] || "-")); });
    lines.splice(6, 0, "المياه: " + (d.water ? d.water + " لتر" : "-"));
    if (d.photos) lines.push("", "الصور هبعتها تحت في نفس الشات.");
    return lines.join("\n");
  }
  function bindDaily() {
    var f = $("dailyForm"); if (!f) return;
    function read() {
      var d = {};
      Array.prototype.forEach.call(f.elements, function (el) {
        if (!el.name) return;
        d[el.name] = el.type === "checkbox" ? el.checked : el.value.trim();
      });
      return d;
    }
    function cups() {
      var n = Math.min(10, Math.round((+f.water.value || 0) * 2) / 2), full = Math.floor(n), half = n - full >= 0.5;
      var h = "";
      for (var i = 0; i < 10; i++) h += '<i class="' + (i < full ? "on" : i === full && half ? "half" : "") + '"></i>';
      $("waterCups").innerHTML = h;
    }
    cups();
    f.addEventListener("input", function () { localStorage.setItem(dailyKey(), JSON.stringify(read())); cups(); });
    f.addEventListener("change", function () { localStorage.setItem(dailyKey(), JSON.stringify(read())); });
    $("dailyClear").onclick = function () {
      if (!confirm("تمسح اللي كتبته النهارده؟")) return;
      localStorage.removeItem(dailyKey()); render();
    };
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = read();
      if (!DAILY.some(function (x) { return d[x[0]]; }) && !d.water) { ui.toast("اكتب أكلك أو تمرينك الأول.", true); return; }
      window.open(ui.wa(dailyText(d)), "_blank", "noopener");
    });
  }

  /* ---------------- tabs ---------------- */
  function renderTab() {
    var c = state.client, ci = state.checkins, body = $("tabBody");
    if (state.tab === "training") { body.innerHTML = "<h3>خطة التمرين</h3>" + ui.planPdfHTML(c, "workout"); ui.bindPdfLinks(body); return; }
    if (state.tab === "nutrition") { body.innerHTML = "<h3>النظام الغذائي</h3>" + ui.planPdfHTML(c, "diet"); ui.bindPdfLinks(body); return; }
    if (state.tab === "history") {
      body.innerHTML = "<h3>كل متابعاتي</h3>" + (ci.length ? '<div class="timeline">' + ci.slice().reverse().map(function (x) {
        return '<div class="tl-item"><div class="tl-wk"><small>أسبوع</small><b>' + esc(x.week_no) + '</b></div><div class="tl-body"><div class="row">' +
          "<span>الوزن <b>" + fmt(x.weight, 1) + "</b> كجم</span><span>الوسط <b>" + fmt(x.waist, 1) + "</b></span><span>تمرين <b>" + fmt(x.workouts) + "</b> أيام</span><span>الأكل <b>" + fmt(x.adherence) + "</b>/10</span><span>" + ui.fmtDate(x.date) + "</span></div>" +
          (x.client_note ? '<div class="tl-note client"><span class="who">العميل</span>' + esc(x.client_note) + "</div>" : "") +
          (x.coach_note ? '<div class="tl-note coach"><span class="who">الكوتش</span>' + esc(x.coach_note) + "</div>" : "") + "</div></div>";
      }).join("") + "</div>" : '<p class="empty">لسه مفيش متابعات. سجّل أول متابعة من فوق</p>');
      return;
    }
    body.innerHTML = "<h3>جراف وزني</h3>" + ui.chartSVG(c, ci, "weight") +
      (c.start_waist ? '<h3 style="margin-top:1.4rem">جراف الوسط</h3>' + ui.chartSVG(c, ci, "waist") : "");
  }
})();
