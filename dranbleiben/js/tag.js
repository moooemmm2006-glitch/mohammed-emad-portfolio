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
    if (arc) arc.setAttribute("stroke", p >= 100 ? "#0b0b0a" : "#f2c14e");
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

  /* ---------- hour strips: a normal day vs a full German day ---------- */
  var strips = document.getElementById("strips");
  if (strips) {
    strips.querySelectorAll(".tg-cells").forEach(function (row) {
      var on = +row.getAttribute("data-on"), at = +row.getAttribute("data-at"), h = "";
      for (var i = 0; i < 16; i++) {
        var lit = i >= at && i < at + on;
        h += '<i class="' + (lit ? "on" : "") + (lit && on === 1 ? " half" : "") + '" style="--d:' + (i * 0.06).toFixed(2) + 's"></i>';
      }
      row.innerHTML = h;
    });
    var nums = strips.querySelectorAll("[data-count]");
    var run = function () {
      strips.classList.add("go");
      nums.forEach(function (n) {
        var target = parseFloat(n.getAttribute("data-count")), t0 = null;
        var step = function (ts) {
          if (!t0) t0 = ts;
          var p = Math.min(1, (ts - t0) / 1300), v = target * (1 - Math.pow(1 - p, 3));
          n.textContent = arNum(target < 1 ? (Math.round(v * 10) / 10).toString().replace(".", "٫") : Math.round(v));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    };
    var reduceM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceM || !("IntersectionObserver" in window)) { run(); }
    else {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { run(); io.disconnect(); } }, { threshold: .35 });
      io.observe(strips);
    }
  }
})();
