/* Coach Fathy Khaled — shared UI helpers: formatting, progress math, plan rendering, SVG chart. */
window.FK = window.FK || {};
(function (FK) {
  "use strict";
  var CFG = window.FK_CONFIG || {};

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(v) { var n = parseFloat(v); return isFinite(n) ? n : null; }
  function fmt(v, d) {
    var n = num(v); if (n === null) return "—";
    return (Math.round(n * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).toString();
  }
  function signed(v, d) { var n = num(v); if (n === null) return "—"; return "\u200E" + (n > 0 ? "+" : "") + fmt(n, d == null ? 1 : d); }
  function fmtDate(s) {
    var d = FK.util.parseDate(s); if (!d) return "—";
    try { return d.toLocaleDateString("ar-EG", { day: "numeric", month: "short" }); } catch (e) { return s; }
  }

  var GOALS = {
    cut: { label: "تنشيف وخسارة دهون", short: "تنشيف", icon: "" },
    bulk: { label: "تضخيم وبناء عضل", short: "تضخيم", icon: "" },
    recomp: { label: "ظبط الفورمة", short: "فورمة", icon: "" },
    fit: { label: "لياقة وصحة عامة", short: "لياقة", icon: "" }
  };
  var ACTIVITY = { low: 1.3, med: 1.5, high: 1.7 };

  /* -------- progress math -------- */
  function latest(checkins, field) {
    for (var i = checkins.length - 1; i >= 0; i--) { var v = num(checkins[i][field]); if (v !== null) return v; }
    return null;
  }
  function stats(client, checkins) {
    checkins = checkins || [];
    var sw = num(client.start_weight), tw = num(client.target_weight);
    var cw = latest(checkins, "weight"); if (cw === null) cw = sw;
    var pct = 0;
    if (sw !== null && tw !== null && sw !== tw && cw !== null) pct = Math.max(0, Math.min(100, ((sw - cw) / (sw - tw)) * 100));
    var h = num(client.height_cm) / 100;
    var bmi = h && cw ? cw / (h * h) : null;
    var wk = FK.util.weekNo(client.start_date);
    var totalWeeks = Math.round((num(client.months) || 5) * 4.345);
    var thisWeek = checkins.filter(function (c) { return c.week_no === wk; })[0] || null;
    var lw = latest(checkins, "waist"), swst = num(client.start_waist);
    var adh = checkins.filter(function (c) { return num(c.adherence) !== null; });
    return {
      startWeight: sw, targetWeight: tw, currentWeight: cw,
      change: (cw !== null && sw !== null) ? cw - sw : null,
      remaining: (cw !== null && tw !== null) ? tw - cw : null,
      pct: Math.round(pct), bmi: bmi, week: wk, totalWeeks: totalWeeks,
      timePct: Math.min(100, Math.round((wk / totalWeeks) * 100)),
      thisWeek: thisWeek, waistChange: (lw !== null && swst !== null) ? lw - swst : null,
      avgAdherence: adh.length ? adh.reduce(function (s, c) { return s + num(c.adherence); }, 0) / adh.length : null,
      lastCheckin: checkins.length ? checkins[checkins.length - 1] : null
    };
  }
  function bmiLabel(b) {
    if (!b) return "";
    if (b < 18.5) return "نحافة"; if (b < 25) return "طبيعي"; if (b < 30) return "وزن زائد"; return "سمنة";
  }
  /* Mifflin-St Jeor → maintenance → goal-adjusted calories & macros */
  function suggestMacros(c) {
    var w = num(c.start_weight), h = num(c.height_cm), a = num(c.age);
    if (!w || !h || !a) return null;
    var bmr = 10 * w + 6.25 * h - 5 * a + (c.gender === "f" ? -161 : 5);
    var tdee = bmr * (ACTIVITY[c.activity] || 1.5);
    var adj = { cut: 0.8, bulk: 1.12, recomp: 0.92, fit: 1 }[c.goal] || 1;
    var cal = Math.round(tdee * adj / 50) * 50;
    var ref = num(c.target_weight) || w;
    var protein = Math.round(Math.min(ref, w) * (c.goal === "bulk" ? 2 : 2.2));
    var fats = Math.round(cal * 0.25 / 9);
    var carbs = Math.max(0, Math.round((cal - protein * 4 - fats * 9) / 4));
    return { calories: cal, protein: protein, carbs: carbs, fats: fats, tdee: Math.round(tdee) };
  }

  /* -------- plan text: "# header" lines start a block, other lines are items ("name | sets | reps") -------- */
  function parsePlan(text) {
    var blocks = [], cur = null;
    String(text || "").split(/\r?\n/).forEach(function (line) {
      line = line.trim(); if (!line) return;
      if (line.charAt(0) === "#") { cur = { title: line.replace(/^#+\s*/, ""), items: [] }; blocks.push(cur); return; }
      if (!cur) { cur = { title: "", items: [] }; blocks.push(cur); }
      cur.items.push(line.split("|").map(function (s) { return s.trim(); }));
    });
    return blocks;
  }
  function trainingHTML(text) {
    var blocks = parsePlan(text);
    if (!blocks.length) return '<p class="empty">لسه مفيش خطة تمرين.</p>';
    return '<div class="plan-grid">' + blocks.map(function (b, i) {
      var rest = !b.items.length;
      return '<div class="plan-day' + (rest ? " rest" : "") + '"><div class="plan-day-h"><span class="plan-num">' + (i + 1) + "</span>" + esc(b.title) + "</div>" +
        (rest ? '<div class="plan-rest">يوم راحة واستشفاء</div>' :
          '<ul class="ex-list">' + b.items.map(function (it) {
            return '<li><span class="ex-name">' + esc(it[0]) + "</span>" +
              (it[1] ? '<span class="ex-meta"><b>' + esc(it[1]) + "</b> × " + esc(it[2] || "") + "</span>" : "") +
              (it[3] ? '<span class="ex-note">' + esc(it[3]) + "</span>" : "") + "</li>";
          }).join("") + "</ul>") + "</div>";
    }).join("") + "</div>";
  }
  function mealsHTML(c) {
    var macros = '<div class="macros">' + [
      ["calories", "سعرات", "kcal", "m-cal"], ["protein", "بروتين", "جم", "m-pro"], ["carbs", "كارب", "جم", "m-carb"], ["fats", "دهون", "جم", "m-fat"]
    ].map(function (m) {
      return '<div class="macro ' + m[3] + '"><b>' + fmt(c[m[0]]) + '</b><small>' + m[2] + "</small><span>" + m[1] + "</span></div>";
    }).join("") + "</div>";
    var blocks = parsePlan(c.meals_plan);
    var meals = blocks.length ? '<div class="meals">' + blocks.map(function (b) {
      return '<div class="meal"><div class="meal-h">' + esc(b.title || "وجبة") + "</div><ul>" +
        b.items.map(function (it) { return "<li>" + esc(it.join(" — ")) + "</li>"; }).join("") + "</ul></div>";
    }).join("") + "</div>" : '<p class="empty">لسه مفيش نظام غذائي.</p>';
    var tips = String(c.tips || "").split(/\r?\n/).filter(function (s) { return s.trim(); });
    var tipsH = tips.length ? '<div class="tips"><h4>قواعد ثابتة</h4><ul>' + tips.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></div>" : "";
    return macros + meals + tipsH;
  }

  /* -------- PDF plan card (diet / workout) -------- */
  var PDF_META = {
    diet: { title: "نظامك الغذائي", sub: "النظام الكامل من الكوتش: الوجبات والكميات والقواعد.", empty: "الكوتش لسه مرفعش النظام الغذائي.", field: "meals_plan" },
    workout: { title: "خطة تمرينك", sub: "الخطة الكاملة من الكوتش: الأيام والتمارين والجولات.", empty: "الكوتش لسه مرفعش خطة التمرين.", field: "training_plan" }
  };
  function planPdfHTML(c, kind) {
    var m = PDF_META[kind], url = c[kind + "_pdf"], name = c[kind + "_pdf_name"] || "ملف PDF";
    if (!url) {
      if (kind === "workout" && String(c.training_plan || "").trim()) return trainingHTML(c.training_plan);
      if (kind === "diet" && String(c.meals_plan || "").trim()) return mealsHTML(c);
      return '<div class="pdf-card empty-pdf"><div class="pdf-ic big" aria-hidden="true">' + PDF_SVG + '</div><div class="pdf-txt"><b>' + m.empty + "</b><small>أول ما يرفعه هيظهر هنا.</small></div></div>";
    }
    var iframe = /^data:/.test(url) ? "" : '<iframe class="pdf-frame" src="' + esc(url) + '#toolbar=0&navpanes=0" title="' + esc(m.title) + '" loading="lazy"></iframe>';
    return '<div class="pdf-card"><div class="pdf-ic big" aria-hidden="true">' + PDF_SVG + "</div>" +
      '<div class="pdf-txt"><b>' + m.title + "</b><small>" + m.sub + '</small><span class="pdf-file">' + esc(name) + "</span></div>" +
      '<div class="pdf-acts"><a class="btn btn-primary" data-pdf="' + esc(url) + '" target="_blank" rel="noopener">افتح الـ PDF <span class="arr">↗</span></a>' +
      '<a class="btn btn-ghost" data-pdf="' + esc(url) + '" data-dl="' + esc(name) + '">تحميل</a></div></div>' + iframe;
  }
  var PDF_SVG = '<svg viewBox="0 0 24 24"><path d="M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M14 2v6h6" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="12" y="18" text-anchor="middle" font-size="5.4" font-weight="800" fill="currentColor" font-family="sans-serif">PDF</text></svg>';
  /* data: URLs (demo mode) can't be opened in a new tab directly: turn them into blob URLs */
  function bindPdfLink(a, url) {
    a.target = "_blank"; a.rel = "noopener";
    if (!/^data:/.test(url)) { a.href = url; if (a.getAttribute("data-dl")) a.setAttribute("download", a.getAttribute("data-dl")); return; }
    try {
      var bin = atob(url.split(",")[1]), arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      a.href = URL.createObjectURL(new Blob([arr], { type: "application/pdf" }));
      if (a.getAttribute("data-dl")) a.setAttribute("download", a.getAttribute("data-dl"));
    } catch (e) { a.href = url; }
  }
  function bindPdfLinks(root) { (root || document).querySelectorAll("[data-pdf]").forEach(function (a) { bindPdfLink(a, a.getAttribute("data-pdf")); }); }

  /* -------- SVG line chart: weight per week + dashed target -------- */
  function chartSVG(client, checkins, field, opts) {
    opts = opts || {};
    field = field || "weight";
    var startVal = num(client[{ weight: "start_weight", body_fat: "start_fat" }[field] || "start_" + field]);
    var pts = [];
    if (startVal !== null) pts.push({ x: 0, y: startVal });
    checkins.forEach(function (c) { var v = num(c[field]); if (v !== null) pts.push({ x: c.week_no, y: v }); });
    if (pts.length < 2) return '<div class="chart-empty">الجراف هيظهر بعد أول متابعة أسبوعية </div>';
    var target = field === "weight" ? num(client.target_weight) : null;
    var W = 640, H = 260, P = { l: 44, r: 16, t: 18, b: 34 };
    var maxX = Math.max(pts[pts.length - 1].x, 4);
    var ys = pts.map(function (p) { return p.y; }); if (target !== null) ys.push(target);
    var minY = Math.floor(Math.min.apply(null, ys) - 1), maxY = Math.ceil(Math.max.apply(null, ys) + 1);
    function X(x) { return P.l + (x / maxX) * (W - P.l - P.r); }
    function Y(y) { return P.t + (1 - (y - minY) / (maxY - minY)) * (H - P.t - P.b); }
    var grid = "", step = Math.max(1, Math.ceil((maxY - minY) / 5));
    for (var gy = minY; gy <= maxY; gy += step) {
      grid += '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + Y(gy) + '" y2="' + Y(gy) + '" class="ch-grid"/>' +
        '<text x="' + (P.l - 8) + '" y="' + (Y(gy) + 4) + '" class="ch-lbl" text-anchor="end">' + gy + "</text>";
    }
    var xstep = Math.max(1, Math.ceil(maxX / 8));
    for (var gx = 0; gx <= maxX; gx += xstep) {
      grid += '<text x="' + X(gx) + '" y="' + (H - 10) + '" class="ch-lbl" text-anchor="middle">' + (gx === 0 ? "البداية" : "W" + gx) + "</text>";
    }
    var line = pts.map(function (p, i) { return (i ? "L" : "M") + X(p.x).toFixed(1) + " " + Y(p.y).toFixed(1); }).join(" ");
    var area = line + " L" + X(pts[pts.length - 1].x).toFixed(1) + " " + (H - P.b) + " L" + X(0) + " " + (H - P.b) + " Z";
    var tgt = target !== null ? '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + Y(target) + '" y2="' + Y(target) + '" class="ch-target"/>' +
      '<text x="' + (W - P.r - 4) + '" y="' + (Y(target) - 6) + '" class="ch-tlbl" text-anchor="end">الهدف ' + target + "</text>" : "";
    var dots = pts.map(function (p, i) {
      var last = i === pts.length - 1;
      return '<circle cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="' + (last ? 6 : 3.5) + '" class="' + (last ? "ch-dot-last" : "ch-dot") + '"><title>' +
        (p.x ? "أسبوع " + p.x : "البداية") + ": " + p.y + "</title></circle>";
    }).join("");
    var gid = "g" + Math.random().toString(36).slice(2, 7);
    return '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(opts.label || "جراف التقدم") + '">' +
      '<defs><linearGradient id="' + gid + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c9f73a" stop-opacity=".22"/><stop offset="1" stop-color="#c9f73a" stop-opacity="0"/></linearGradient>' +
      '</defs>' +
      grid + tgt + '<path d="' + area + '" fill="url(#' + gid + ')"/><path d="' + line + '" class="ch-line"/>' + dots + "</svg>";
  }

  function ring(pct, label) {
    var r = 52, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
    return '<div class="ring"><svg viewBox="0 0 120 120">' +
      '<circle cx="60" cy="60" r="' + r + '" class="ring-bg"/><circle cx="60" cy="60" r="' + r + '" class="ring-fg" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg>' +
      '<div class="ring-txt"><b>' + pct + "%</b><span>" + esc(label || "من الهدف") + "</span></div></div>";
  }

  function toast(msg, bad) {
    document.querySelectorAll(".toast").forEach(function (o) { o.remove(); });
    var t = document.createElement("div");
    t.className = "toast" + (bad ? " bad" : ""); t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add("show"); }, 10);
    setTimeout(function () { t.classList.remove("show"); setTimeout(function () { t.remove(); }, 300); }, 2600);
  }
  function wa(text, phone) {
    return "https://wa.me/" + String(phone != null ? phone : CFG.whatsapp || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(text || "");
  }
  function portalURL(code) {
    var base = location.href.replace(/[^/]*([?#].*)?$/, "");
    return base + "client.html?code=" + encodeURIComponent(code);
  }
  function bindConfig(root) {
    (root || document).querySelectorAll("[data-cfg]").forEach(function (el) {
      var v = CFG[el.getAttribute("data-cfg")]; if (v != null) el.textContent = v;
    });
    (root || document).querySelectorAll("[data-wa]").forEach(function (el) {
      el.href = wa(el.getAttribute("data-wa")); el.target = "_blank"; el.rel = "noopener";
    });
  }

  FK.ui = { esc: esc, num: num, fmt: fmt, signed: signed, fmtDate: fmtDate, GOALS: GOALS, stats: stats, bmiLabel: bmiLabel,
    suggestMacros: suggestMacros, parsePlan: parsePlan, trainingHTML: trainingHTML, mealsHTML: mealsHTML, planPdfHTML: planPdfHTML, bindPdfLink: bindPdfLink, bindPdfLinks: bindPdfLinks, chartSVG: chartSVG,
    ring: ring, toast: toast, wa: wa, portalURL: portalURL, bindConfig: bindConfig };
})(window.FK);
