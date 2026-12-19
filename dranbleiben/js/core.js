/* Dranbleiben — shared helpers: dates, brand/config binding, Notion-style task blocks. */
window.DB = (function () {
  "use strict";
  var CFG = window.DB_CONFIG || {};
  var IS_DE = document.documentElement.lang === "de";
  function L(ar, de) { return IS_DE ? de : ar; }
  var DAYS = IS_DE ? ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"] : ["الأحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت"];
  var DAYS_DE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  var TAGS = ["Hören", "Lesen", "Schreiben", "Sprechen", "Grammatik", "Wortschatz", "Review"];
  var CHECK_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 8.6l3 3 6.6-7.4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- dates (local time, no timezone surprises) ---------- */
  function parseDate(s) {
    if (!s) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function iso(d) {
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function today() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function startOfWeek(d) {
    var s = CFG.weekStartsOn || 0;
    var diff = (d.getDay() - s + 7) % 7;
    return addDays(d, -diff);
  }
  function fmtDay(d) {
    try { return d.toLocaleDateString(IS_DE ? "de-DE" : "ar-EG", { day: "numeric", month: "long" }); }
    catch (e) { return iso(d); }
  }
  function dayName(d) { return DAYS[d.getDay()]; }

  /* ---------- tasks ---------- */
  function normTask(t) {
    if (typeof t === "string") return { t: t };
    return t || { t: "" };
  }
  function taskHTML(task, id, st, opts) {
    task = normTask(task);
    opts = opts || {};
    var state = (st && st.s) || "todo";
    var meta = "";
    if (task.min) meta += '<span class="tag tag-time">⏱ ' + esc(task.min) + " min</span>";
    if (task.tag) meta += '<span class="tag tag-' + esc(task.tag) + '">' + esc(task.tag) + "</span>";
    var overdue = opts.overdue && state === "todo"
      ? '<span class="task-overdue">' + L("⏳ اليوم ده عدّى — خلّصتها؟ علّم عليها أو اكتب السبب", "⏳ Der Tag ist vorbei — erledigt? Abhaken oder Grund notieren") + '</span>' : "";
    return '' +
      '<div class="task" data-id="' + esc(id) + '" data-state="' + state + '">' +
        '<button type="button" class="check" role="checkbox" aria-checked="' + (state === "done") + '" aria-label="' + L("خلّصت: ", "Erledigt: ") + esc(task.t) + '">' + CHECK_SVG + "</button>" +
        '<div class="task-body">' +
          '<div class="task-text">' + esc(task.t) + "</div>" +
          (meta ? '<div class="task-meta">' + meta + "</div>" : "") +
          overdue +
          '<div class="reason-box">' +
            '<label for="r-' + esc(id) + '">' + L("ليه ما اتعملتش؟ (بصراحة، مفيش لوم)", "Warum nicht erledigt? (Ehrlich, ohne Vorwurf)") + '</label>' +
            '<input id="r-' + esc(id) + '" type="text" maxlength="240" placeholder="' + L("مثلًا: رجعت من الشغل متأخر ونمت…", "z. B. spät von der Arbeit gekommen und eingeschlafen …") + '" value="' + esc(st && st.r) + '">' +
          "</div>" +
        "</div>" +
        '<button type="button" class="miss-btn">' + (state === "missed" ? L("↺ تراجع", "↺ Rückgängig") : L("ما اتعملتش", "Nicht geschafft")) + "</button>" +
      "</div>";
  }

  /* Event delegation for every .task inside root.
     store = { get(id) -> {s, r} | undefined, set(id, value|null), changed() } */
  function bindTasks(root, store) {
    function rowOf(el) { return el.closest(".task"); }
    function paint(row) {
      var st = store.get(row.dataset.id) || {};
      var state = st.s || "todo";
      row.dataset.state = state;
      row.querySelector(".check").setAttribute("aria-checked", String(state === "done"));
      row.querySelector(".miss-btn").textContent = state === "missed" ? L("↺ تراجع", "↺ Rückgängig") : L("ما اتعملتش", "Nicht geschafft");
      var od = row.querySelector(".task-overdue");
      if (od) od.style.display = state === "todo" ? "" : "none";
    }
    root.addEventListener("click", function (e) {
      var btn = e.target.closest(".check, .miss-btn");
      if (!btn || !root.contains(btn)) return;
      var row = rowOf(btn); if (!row) return;
      var id = row.dataset.id;
      var st = store.get(id) || {};
      if (btn.classList.contains("check")) {
        store.set(id, st.s === "done" ? null : { s: "done" });
      } else if (st.s === "missed") {
        store.set(id, null);
      } else {
        store.set(id, { s: "missed", r: st.r || "" });
      }
      paint(row);
      if (row.dataset.state === "missed" && btn.classList.contains("miss-btn")) {
        var inp = row.querySelector(".reason-box input");
        if (inp) inp.focus();
      }
      if (row.dataset.state === "done") pop(row.querySelector(".check"));
      store.changed();
    });
    root.addEventListener("input", function (e) {
      var inp = e.target.closest(".reason-box input");
      if (!inp) return;
      var row = rowOf(inp);
      store.set(row.dataset.id, { s: "missed", r: inp.value });
      store.changed(true);
    });
  }

  function pop(el) {
    if (!el || !el.animate) return;
    el.animate([{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 260, easing: "ease-out" });
  }

  /* ---------- config binding ---------- */
  function waLink(text) {
    return "https://wa.me/" + (CFG.whatsapp || "") + (text ? "?text=" + encodeURIComponent(text) : "");
  }
  function fmtNum(n) { try { return Number(n).toLocaleString("en-US"); } catch (e) { return String(n); } }

  function applyConfig(doc) {
    doc = doc || document;
    doc.querySelectorAll("[data-brand]").forEach(function (el) { el.textContent = CFG.brand || el.textContent; });
    doc.querySelectorAll("[data-tagline]").forEach(function (el) { el.textContent = CFG.tagline || el.textContent; });
    doc.querySelectorAll("[data-coach]").forEach(function (el) { el.textContent = (IS_DE ? CFG.coachNameDe : CFG.coachName) || el.textContent; });
    doc.querySelectorAll("[data-price]").forEach(function (el) {
      var P = CFG.price || {};
      var v = el.dataset.price === "save" ? (P.monthFull && P.month ? P.monthFull - P.month : null) : P[el.dataset.price];
      if (el.dataset.price === "save" || el.dataset.price === "monthFull") {
        var wrap = el.closest("s, .save");
        if (wrap && (!P.monthFull || P.monthFull <= P.month)) { wrap.style.display = "none"; return; }
      }
      if (v != null) el.textContent = fmtNum(v);
    });
    doc.querySelectorAll("[data-currency]").forEach(function (el) { el.textContent = IS_DE ? "EGP" : ((CFG.price && CFG.price.currency) || el.textContent); });
    doc.querySelectorAll("[data-wa]").forEach(function (el) {
      el.href = waLink(el.dataset.wa === "join" ? (IS_DE && CFG.joinMessageDe ? CFG.joinMessageDe : CFG.joinMessage) : el.dataset.wa);
      el.target = "_blank"; el.rel = "noopener";
    });
    doc.querySelectorAll("[data-social]").forEach(function (el) {
      var url = CFG.social && CFG.social[el.dataset.social];
      if (url) { el.href = url; el.target = "_blank"; el.rel = "noopener"; } else { el.remove(); }
    });
    if (CFG.brand && document.title.indexOf("Dranbleiben") !== -1) {
      document.title = document.title.replace(/Dranbleiben/g, CFG.brand);
    }
  }

  /* ---------- ui bits ---------- */
  var toastEl;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () { toastEl.classList.remove("show"); }, 2400);
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? resolve() : reject(); } catch (e) { reject(e); }
      ta.remove();
    });
  }
  function navToggle() {
    var nav = document.querySelector(".nav");
    var b = document.querySelector(".nav-burger");
    if (!nav || !b) return;
    b.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      b.setAttribute("aria-expanded", String(open));
    });
    nav.querySelectorAll(".nav-links a").forEach(function (a) {
      a.addEventListener("click", function () { nav.classList.remove("open"); b.setAttribute("aria-expanded", "false"); });
    });
  }
  function reveal() {
    var els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: .14, rootMargin: "0px 0px -40px 0px" });
    els.forEach(function (e) { io.observe(e); });
  }

  return {
    CFG: CFG, DAYS: DAYS, DAYS_DE: DAYS_DE, TAGS: TAGS, CHECK_SVG: CHECK_SVG,
    esc: esc, parseDate: parseDate, iso: iso, today: today, addDays: addDays, startOfWeek: startOfWeek,
    fmtDay: fmtDay, isDe: IS_DE, L: L, dayName: dayName, normTask: normTask, taskHTML: taskHTML, bindTasks: bindTasks,
    waLink: waLink, fmtNum: fmtNum, applyConfig: applyConfig, toast: toast, copy: copy,
    navToggle: navToggle, reveal: reveal
  };
})();

/* developer credit: 3D tilt + wobble on click */
(function () {
  var pill = document.querySelector('.fc-pill');
  if (!pill || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  pill.addEventListener('pointermove', function (e) {
    var r = pill.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    pill.style.setProperty('--ry', (x * 22).toFixed(1) + 'deg');
    pill.style.setProperty('--rx', (-y * 18).toFixed(1) + 'deg');
  });
  pill.addEventListener('pointerleave', function () { pill.style.setProperty('--rx', '0deg'); pill.style.setProperty('--ry', '0deg'); });
  pill.addEventListener('click', function () {
    pill.classList.remove('fc-wobble'); void pill.offsetWidth; pill.classList.add('fc-wobble');
  });
  pill.addEventListener('animationend', function () { pill.classList.remove('fc-wobble'); });
})();
