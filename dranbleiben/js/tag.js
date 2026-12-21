/* "Ein Tag auf Deutsch" page: 3D day chart, timeline with pronunciation, checklist */
(function () {
  "use strict";
  var D = window.DB;
  if (D) { D.applyConfig(); D.navToggle(); D.reveal(); }
  var yr = document.getElementById("yr"); if (yr) yr.textContent = new Date().getFullYear();

  function arNum(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- pronunciation (browser speech, German voice) ---------- */
  var canSpeak = "speechSynthesis" in window;
  var deVoice = null;
  function pickVoice() {
    var v = canSpeak ? speechSynthesis.getVoices() : [];
    deVoice = v.filter(function (x) { return /^de(-|_|$)/i.test(x.lang); })[0] || null;
  }
  if (canSpeak) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function say(text, btn) {
    if (!canSpeak) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "de-DE"; u.rate = 0.9;
    if (deVoice) u.voice = deVoice;
    if (btn) { btn.classList.add("on"); u.onend = u.onerror = function () { btn.classList.remove("on"); }; }
    speechSynthesis.speak(u);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-say]");
    if (b) { e.preventDefault(); say(b.getAttribute("data-say"), b); }
  });
  function sayBtn(de) {
    return canSpeak ? '<button class="tg-say" type="button" data-say="' + esc(de) + '" aria-label="اسمع النطق: ' + esc(de) + '">🔊</button>' : "";
  }

  /* ---------- the day ---------- */
  var DAY = [
    { t: "07:00", ic: "☀️", h: "الصحيان", de: "Guten Morgen! Ich stehe jetzt auf.", ar: "صباح الخير! أنا هقوم دلوقتي.", task: "قلت «Guten Morgen» أول ما صحيت" },
    { t: "07:30", ic: "☕", h: "الفطار", de: "Ich trinke Kaffee und esse Brot mit Käse.", ar: "بشرب قهوة وباكل عيش بجبنة.", task: "وصفت فطاري بالألماني" },
    { t: "08:00", ic: "🗓️", h: "خطة اليوم", de: "Heute möchte ich drei Dinge machen: …", ar: "النهارده عايز أعمل ٣ حاجات: …", task: "كتبت خطة اليوم بالألماني" },
    { t: "09:00", ic: "📖", h: "المذاكرة", de: "Ich lerne jetzt eine Stunde Deutsch.", ar: "هذاكر ألماني ساعة دلوقتي.", task: "ذاكرت وأنا بفكّر بالألماني" },
    { t: "11:00", ic: "🎧", h: "الاستماع", de: "Ich höre ein Video von Easy German.", ar: "بسمع فيديو من Easy German.", task: "سمعت فيديو أو بودكاست ألماني" },
    { t: "13:00", ic: "🍽️", h: "الغدا", de: "Was esse ich heute? Ich koche Reis mit Hähnchen.", ar: "هاكل إيه النهارده؟ هطبخ رز بفراخ.", task: "اتكلمت مع نفسي وأنا بعمل الأكل" },
    { t: "15:00", ic: "🧹", h: "شغل البيت", de: "Ich räume mein Zimmer auf.", ar: "بنضّف أوضتي.", task: "وصفت اللي بعمله بصوت عالي" },
    { t: "17:00", ic: "👥", h: "مع الصحاب", de: "Wie war dein Tag? Erzähl mal!", ar: "يومك كان عامل إزاي؟ احكيلي!", task: "اتكلمت ألماني مع صاحب (أو في ڤويس)" },
    { t: "19:00", ic: "✍️", h: "الكتابة", de: "Ich schreibe fünf Sätze über meinen Tag.", ar: "بكتب ٥ جمل عن يومي.", task: "كتبت ٥ جمل عن يومي" },
    { t: "21:00", ic: "🎙️", h: "ڤويس اليوم", de: "Heute habe ich den ganzen Tag Deutsch gesprochen!", ar: "النهارده اتكلمت ألماني طول اليوم!", task: "سجّلت ڤويس ٣ دقايق عن يومي" },
    { t: "22:00", ic: "✅", h: "تاسكات بكرة", de: "Morgen muss ich … machen.", ar: "بكرة لازم أعمل …", task: "كتبت تاسكات بكرة بالألماني" },
    { t: "23:00", ic: "🌙", h: "النوم", de: "Gute Nacht! Bis morgen.", ar: "تصبح على خير! أشوفك بكرة.", task: "قلت «Gute Nacht» قبل ما أنام" }
  ];

  var tl = document.getElementById("timeline");
  if (tl) {
    tl.innerHTML = DAY.map(function (d, i) {
      return '<li class="tg-slot reveal" style="--i:' + i + '">' +
        '<div class="tg-time-k"><b dir="ltr">' + d.t + '</b><span>' + d.ic + '</span></div>' +
        '<div class="card tg-slot-card"><h3>' + esc(d.h) + '</h3>' +
        '<p class="de" lang="de" dir="ltr">' + esc(d.de) + sayBtn(d.de.replace(/…/g, "")) + '</p>' +
        '<p class="ar">' + esc(d.ar) + '</p></div></li>';
    }).join("");
    if (D) D.reveal();
  }

  var SOS = [
    { de: "Wie sagt man … auf Deutsch?", ar: "بيقولوا … بالألماني إزاي؟" },
    { de: "Ich weiß das Wort nicht.", ar: "مش عارف الكلمة." },
    { de: "Kannst du das bitte wiederholen?", ar: "ممكن تعيدها لو سمحت؟" },
    { de: "Langsamer, bitte.", ar: "أبطأ شوية لو سمحت." },
    { de: "Was bedeutet das?", ar: "يعني إيه دي؟" },
    { de: "Moment, ich denke nach.", ar: "ثانية، بفكّر." }
  ];
  var sg = document.getElementById("sosGrid");
  if (sg) {
    sg.innerHTML = SOS.map(function (s) {
      return '<div class="card tg-sos-card reveal"><p class="de" lang="de" dir="ltr">' + esc(s.de) + sayBtn(s.de.replace(/…/g, "")) + '</p><p class="ar">' + esc(s.ar) + '</p></div>';
    }).join("");
    if (D) D.reveal();
  }

  /* ---------- checklist (saved on this device only) ---------- */
  var KEY = "db_ganzer_tag_v1";
  var state = {};
  try { state = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { state = {}; }
  if (state.date && state.date !== new Date().toDateString()) state = {};
  var list = document.getElementById("checklist");
  function save() { state.date = new Date().toDateString(); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function renderList() {
    if (!list) return;
    list.innerHTML = DAY.map(function (d, i) {
      var on = !!state["t" + i];
      return '<li><label class="tg-item' + (on ? " done" : "") + '"><input type="checkbox" data-i="' + i + '"' + (on ? " checked" : "") + '>' +
        '<span class="tg-box" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
        '<span class="tg-item-t"><small dir="ltr">' + d.t + '</small>' + esc(d.task) + '</span></label></li>';
    }).join("");
  }
  var arc = document.getElementById("gaugeArc"), pctEl = document.getElementById("pct"), lbl = document.getElementById("pctLbl"), share = document.getElementById("shareDay");
  function update() {
    var n = DAY.filter(function (_, i) { return state["t" + i]; }).length;
    var p = Math.round(n / DAY.length * 100);
    if (arc) arc.setAttribute("stroke-dasharray", (314 * p / 100).toFixed(1) + " 314");
    if (arc) arc.setAttribute("stroke", p >= 100 ? "#e2aa2c" : "#138a55");
    if (pctEl) pctEl.textContent = arNum(p) + "٪";
    if (lbl) {
      lbl.innerHTML = p === 0 ? 'لسه مابدأتش. <bdi lang="de" dir="ltr">Los geht\'s!</bdi>'
        : p < 50 ? 'بداية حلوة، كمّل. <bdi lang="de" dir="ltr">Weiter so!</bdi>'
        : p < 100 ? 'عدّيت النص! <bdi lang="de" dir="ltr">Fast geschafft!</bdi>'
        : '🎉 يوم كامل بالألماني! <bdi lang="de" dir="ltr">Geschafft!</bdi>';
    }
    if (share && D) {
      var msg = "Hallo Mohamed 👋\nعملت تحدي «يوم كامل بالألماني» 🇩🇪\nخلّصت " + n + " من " + DAY.length + " مهمة (" + p + "%).";
      share.href = D.waLink(msg);
    }
    document.body.classList.toggle("tg-complete", p >= 100);
  }
  if (list) {
    list.addEventListener("change", function (e) {
      var c = e.target; if (!c.matches("input[data-i]")) return;
      state["t" + c.getAttribute("data-i")] = c.checked;
      c.closest(".tg-item").classList.toggle("done", c.checked);
      save(); update();
    });
  }
  var reset = document.getElementById("resetDay");
  if (reset) reset.addEventListener("click", function () { state = {}; save(); renderList(); update(); });
  renderList(); update();

  /* ---------- 3D isometric chart: German minutes per part of the day ---------- */
  var svg = document.getElementById("day3d");
  if (!svg) return;
  var NS = "http://www.w3.org/2000/svg";
  var S = 34, CX = 372, CY = 150;
  // hours of German per part of the day (illustrative)
  var full = [1.6, 2.6, 3.6, 2.8, 3.2, 2.2];
  var normal = [0, 0.15, 0.5, 0, 0, 0.1];
  var parts = ["الصبح", "المذاكرة", "الضهر", "العصر", "بالليل", "قبل النوم"];
  var W = 0.9, Dd = 0.9, GAP = 1.3, YG = 0, YR = 1.45;
  var C = { g: ["#b5efcf", "#1fa36a", "#0e5a3d"], r: ["#f6c4bf", "#d6544d", "#8f2b27"] };
  function P(x, y, z) { return [CX + (y - x) * 0.866 * S, CY + (x + y) * 0.5 * S - z * S]; }
  function pts(a) { return a.map(function (p) { var q = P(p[0], p[1], p[2]); return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" "); }
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); (parent || svg).appendChild(e); return e; }

  var X0 = -0.45, X1 = 5 * GAP + W + 0.45, Y0 = -0.45, Y1 = YR + Dd + 0.55;
  el("polygon", { points: pts([[X0, Y0, 0], [X1, Y0, 0], [X1, Y1, 0], [X0, Y1, 0]]), fill: "#f4f1e8", stroke: "#e2ddcf" });
  el("polygon", { points: pts([[X0, Y1, 0], [X1, Y1, 0], [X1, Y1, -0.35], [X0, Y1, -0.35]]), fill: "#e6e0d0" });
  el("polygon", { points: pts([[X1, Y0, 0], [X1, Y1, 0], [X1, Y1, -0.35], [X1, Y0, -0.35]]), fill: "#d8d1bf" });
  for (var gx = 0; gx <= 8; gx++) { var xx = X0 + (X1 - X0) * gx / 8; el("polyline", { points: pts([[xx, Y0, 0], [xx, Y1, 0]]), stroke: "rgba(11,58,44,.08)", fill: "none" }); }
  for (var gy = 0; gy <= 3; gy++) { var yy = Y0 + (Y1 - Y0) * gy / 3; el("polyline", { points: pts([[X0, yy, 0], [X1, yy, 0]]), stroke: "rgba(11,58,44,.08)", fill: "none" }); }

  var bars = [], order = [];
  for (var i = 0; i < 6; i++) {
    order.push({ x: i * GAP, y: YG, h: full[i], c: C.g });
    order.push({ x: i * GAP, y: YR, h: Math.max(normal[i], 0.04), c: C.r });
  }
  order.sort(function (a, b) { return (a.x + a.y) - (b.x + b.y); });
  order.forEach(function (o) {
    var g = el("g", {});
    var f = [el("polygon", { fill: o.c[1] }, g), el("polygon", { fill: o.c[2] }, g), el("polygon", { fill: o.c[0] }, g)];
    bars.push({ x0: o.x, y0: o.y, h: o.h, f: f });
  });
  function draw(b, h) {
    var x0 = b.x0, y0 = b.y0, x1 = x0 + W, y1 = y0 + Dd;
    b.f[0].setAttribute("points", pts([[x0, y1, 0], [x1, y1, 0], [x1, y1, h], [x0, y1, h]]));
    b.f[1].setAttribute("points", pts([[x1, y0, 0], [x1, y1, 0], [x1, y1, h], [x1, y0, h]]));
    b.f[2].setAttribute("points", pts([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]]));
  }
  parts.forEach(function (m, k) {
    var p = P(k * GAP + W / 2, Y1 + 0.55, 0);
    el("text", { x: p[0], y: p[1] + 14, "text-anchor": "middle", "font-size": "12", fill: "#66746d", "font-family": "Readex Pro, sans-serif" }).textContent = m;
  });
  function note(x, y, z, dx, dy, txt, color) {
    var p = P(x, y, z);
    el("line", { x1: p[0], y1: p[1], x2: p[0] + dx, y2: p[1] + dy, stroke: color, "stroke-width": 1.5, "stroke-dasharray": "3 3" });
    el("circle", { cx: p[0], cy: p[1], r: 3.5, fill: color });
    el("text", { x: p[0] + dx, y: p[1] + dy - 6, "text-anchor": "middle", "font-size": "13", "font-weight": "700", fill: color, stroke: "#fff", "stroke-width": 4, "paint-order": "stroke", "font-family": "Readex Pro, sans-serif" }).textContent = txt;
  }
  note(1 * GAP + W / 2, YR + Dd, normal[1] + 0.1, 110, 70, "يوم عادي: نص ساعة وخلاص", "#c8453f");
  note(2 * GAP + W / 2, YG + Dd / 2, full[2] + 0.1, -40, -14, "ألماني طول اليوم", "#0e5a3d");

  function frame(t) { bars.forEach(function (b) { draw(b, b.h * t); }); }
  frame(1);
  try { var bb = svg.getBBox(), pad = 14; svg.setAttribute("viewBox", [bb.x - pad, bb.y - pad, bb.width + pad * 2, bb.height + pad * 2].map(function (n) { return n.toFixed(1); }).join(" ")); } catch (e) {}
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) {
    frame(0.02);
    var start = null;
    var tick = function (ts) { if (!start) start = ts; var p = Math.min(1, (ts - start) / 1400); frame(1 - Math.pow(1 - p, 3)); if (p < 1) requestAnimationFrame(tick); };
    setTimeout(function () { requestAnimationFrame(tick); }, 350);
  }
  var card = document.getElementById("dayCard");
  if (card && window.matchMedia("(hover: hover)").matches && !reduce) {
    card.addEventListener("mousemove", function (e) {
      var r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = "perspective(900px) rotateY(" + (px * 10).toFixed(2) + "deg) rotateX(" + (-py * 8).toFixed(2) + "deg)";
    });
    card.addEventListener("mouseleave", function () { card.style.transform = ""; });
  }
})();
