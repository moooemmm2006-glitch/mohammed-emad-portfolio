/* Free 7-day challenge: open to everyone, progress kept in this browser (localStorage).
   30 minutes a day · words with flip cards + German audio · tasks · streak · charts · badges · certificate. */
(function () {
  "use strict";
  var D = window.DB, V = window.DBV, A = window.DBA, CH = window.CHALLENGE, esc = D.esc, ar = A.ar;
  D.applyConfig();
  D.navToggle();
  var yr = document.getElementById("yr");
  if (yr) yr.textContent = new Date().getFullYear();

  var root = document.getElementById("ch");
  var KEY = "dranbleiben:challenge:v1";
  var TODAY = D.today();
  var N = CH.days.length;
  var S = load();

  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.name && s.start) { s.t = s.t || {}; s.notes = s.notes || {}; return s; } } catch (e) {}
    return null;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { D.toast("⚠ مش قادر أحفظ على الجهاز ده"); } }

  /* ---------------- content ---------------- */
  function tasksFor(i) {
    var d = CH.days[i];
    if (d.final) return [
      { t: "راجع كلمات الأسبوع كلها: اقلب كل كارت واسمع نطقه", min: 10, tag: "Wortschatz" },
      { t: d.write + " (اكتبها في دفترك تحت)", min: 10, tag: "Schreiben" },
      { t: "سجّل ڤويس دقيقتين تعرّف فيه نفسك بكل اللي اتعلمته، وابعته لمحمد", min: 5, tag: "Sprechen" },
      { t: "ابعت تقرير التحدي لمحمد، واطلع شهادتك 🎓", min: 5, tag: "Review" }
    ];
    return [
      { t: "احفظ الـ ٥ كلمات: اقلب الكروت واسمع نطق كل كلمة", min: 5, tag: "Wortschatz" },
      { t: "اسمع جملة اليوم والكلمات ٣ مرات، وكرّرهم بصوت عالي", min: 10, tag: "Hören" },
      { t: d.write + " (اكتبهم في دفترك تحت)", min: 10, tag: "Schreiben" },
      { t: "سجّل ڤويس دقيقة بالجمل اللي كتبتها، وابعته لمحمد على الواتساب", min: 5, tag: "Sprechen" }
    ];
  }
  var TASKS = CH.days.map(function (d, i) { return tasksFor(i); });
  var TOTAL = 0, TOTAL_MIN = 0, TOTAL_WORDS = 0;
  TASKS.forEach(function (ts, i) { TOTAL += ts.length; ts.forEach(function (t) { TOTAL_MIN += t.min; }); TOTAL_WORDS += i < N - 1 ? CH.days[i].words.length : 0; });
  function tid(i, k) { return "d" + i + "-" + k; }

  /* ---------------- dates ---------------- */
  function startDate() { return D.parseDate(S.start) || TODAY; }
  function dayDate(i) { return D.addDays(startDate(), i); }
  function todayIdx() { return Math.round((TODAY - startDate()) / 864e5); }
  function unlocked(i) { return i <= todayIdx(); }

  /* ---------------- stats ---------------- */
  function dayStat(i) {
    var done = 0, min = 0, missed = 0;
    TASKS[i].forEach(function (t, k) {
      var st = S.t[tid(i, k)] || {};
      if (st.s === "done") { done++; min += t.min; }
      if (st.s === "missed") missed++;
    });
    return { done: done, total: TASKS[i].length, min: min, missed: missed, pct: done / TASKS[i].length };
  }
  function stats() {
    var s = { done: 0, min: 0, perfect: 0, active: 0, reasons: 0, words: 0, tags: {}, tagTotal: {}, days: [], notes: 0 };
    TASKS.forEach(function (ts, i) {
      var ds = dayStat(i); s.days.push(ds);
      s.done += ds.done; s.min += ds.min;
      if (ds.done === ds.total) s.perfect++;
      if (ds.done > 0) s.active++;
      ts.forEach(function (t, k) {
        var st = S.t[tid(i, k)] || {};
        s.tagTotal[t.tag] = (s.tagTotal[t.tag] || 0) + 1;
        if (st.s === "done") {
          s.tags[t.tag] = (s.tags[t.tag] || 0) + 1;
          if (t.tag === "Wortschatz" && i < N - 1) s.words += CH.days[i].words.length;
        }
        if (st.s === "missed" && st.r && st.r.trim()) s.reasons++;
      });
      if ((S.notes[i] || "").trim()) s.notes++;
    });
    s.pct = Math.round(s.done / TOTAL * 100);
    // streak (today with nothing yet doesn't break it) + best run
    var ti = Math.min(todayIdx(), N - 1), n = 0;
    for (var i = ti; i >= 0; i--) {
      if (s.days[i].done > 0) n++;
      else if (i !== ti) break;
    }
    s.streak = n;
    var best = 0, run = 0;
    for (var j = 0; j < N; j++) { if (s.days[j].done > 0) { run++; best = Math.max(best, run); } else run = 0; }
    s.best = best;
    return s;
  }

  /* ---------------- little helpers ---------------- */
  var voice = null;
  function pickVoice() {
    if (!("speechSynthesis" in window)) return;
    var vs = speechSynthesis.getVoices() || [];
    voice = vs.filter(function (v) { return /^de(-|_|$)/i.test(v.lang); })[0] || null;
  }
  if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function say(text) {
    if (!("speechSynthesis" in window)) { D.toast("المتصفح ده مش بيدعم النطق 🙏"); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "de-DE"; u.rate = 0.82;
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  }
  function ring(pct, size, light) {
    var r = (size - 12) / 2, c = 2 * Math.PI * r;
    return '<svg class="ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + " " + size + '" aria-hidden="true">' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + (light ? "rgba(255,255,255,.14)" : "#eceae4") + '" stroke-width="9"/>' +
      '<circle class="ring-fg" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + (light ? "#f2c14e" : "#17864a") + '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - pct / 100)).toFixed(1) + '" transform="rotate(-90 ' + size / 2 + " " + size / 2 + ')"/>' +
      '<text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-family="Readex Pro" font-weight="700" font-size="' + Math.round(size / 4.2) + '" fill="' + (light ? "#fff" : "#10201a") + '">' + pct + "%</text></svg>";
  }
  function confetti() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var box = document.createElement("div");
    box.className = "confetti";
    var cols = ["#f2c14e", "#8fe0b5", "#1d7357", "#fff", "#e2aa2c", "#d9d2f5"];
    for (var i = 0; i < 46; i++) {
      var s = document.createElement("i");
      s.style.left = (Math.random() * 100) + "%";
      s.style.background = cols[i % cols.length];
      s.style.animationDelay = (Math.random() * 0.4) + "s";
      s.style.animationDuration = (1.6 + Math.random() * 1.2) + "s";
      s.style.transform = "rotate(" + (Math.random() * 360) + "deg)";
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 3400);
  }
  function wa(text) { window.open(D.waLink(text), "_blank", "noopener"); }
  function shareChallenge() {
    var url = location.origin + location.pathname;
    var text = "بعمل تحدي ٧ أيام ألماني مجاني، ٣٠ دقيقة كل يوم 🔥 تعالى اعمله معايا:";
    if (navigator.share) { navigator.share({ title: CH.title, text: text, url: url }).catch(function () {}); return; }
    window.open("https://wa.me/?text=" + encodeURIComponent(text + " " + url), "_blank", "noopener");
  }

  /* =====================================================================
     INTRO (not started yet)
     ===================================================================== */
  function renderIntro() {
    document.body.classList.remove("ch-started");
    var days = CH.days.map(function (d, i) {
      return '<li class="ch-tl-item reveal"><span class="ch-tl-n">' + ar(i + 1) + '</span><div><b lang="de" dir="ltr">' + esc(d.de) + "</b><span>" + esc(d.ar) + '</span><q lang="de" dir="ltr">' + esc(d.phrase.de) + "</q></div></li>";
    }).join("");
    root.innerHTML =
      '<section class="ch-hero mat">' +
        '<div class="wrap ch-hero-grid">' +
          "<div>" +
            '<span class="eyebrow"><span class="dot"></span> مجاني ١٠٠٪ · <bdi dir="ltr">7-Tage-Challenge</bdi></span>' +
            '<h1>تحدي الـ <span class="ch-seven">٧</span> أيام.<span class="line2">٣٠ دقيقة ألماني… <mark>كل يوم</mark>.</span></h1>' +
            '<p class="lead">جرّب نظام Dranbleiben بنفسك ببلاش: كل يوم موضوع جديد، ٥ كلمات بالنطق، جملة اليوم، كتابة وڤويس. وتقدّمك بيتحسب بالأرقام والرسومات، ولما تخلّص تطلعلك <b>شهادة إتمام باسمك</b>.</p>' +
            '<form class="ch-start glass" id="startForm" novalidate>' +
              '<label for="chName">اسمك <small>(هيتكتب على شهادتك)</small></label>' +
              '<input id="chName" name="name" maxlength="40" autocomplete="name" placeholder="مثلًا: محمد علي" required>' +
              '<span class="f-lbl-s">مستواك دلوقتي</span>' +
              '<div class="lvl-chips" role="radiogroup" aria-label="مستواك">' +
                ["لسه ببدأ", "A1", "A2", "B1+"].map(function (l, i) { return '<label><input type="radio" name="level" value="' + l + '"' + (i === 0 ? " checked" : "") + "><span>" + l + "</span></label>"; }).join("") +
              "</div>" +
              '<button class="btn btn-gold ch-go" type="submit">🔥 ابدأ التحدي دلوقتي</button>' +
              '<small class="ch-privacy">من غير تسجيل ولا إيميل. تقدّمك بيتحفظ على جهازك بس.</small>' +
            "</form>" +
          "</div>" +
          '<div class="ch-hero-visual">' +
            '<div class="card ch-stairs-card"><div class="c3-head"><b>٧ درجات… وتوصل للشهادة</b><span class="chip">3D</span></div><svg id="stairs" viewBox="0 0 640 420" role="img" aria-label="رسم ثلاثي الأبعاد: سلم من ٧ درجات، كل درجة يوم من التحدي، وفي آخره علم"></svg></div>' +
            '<span class="float-tag f1 chip" style="background:var(--gold-soft)">🎓 شهادة باسمك</span>' +
            '<span class="float-tag f2 chip" style="background:var(--mint-soft)">🔥 Streak</span>' +
          "</div>" +
        "</div>" +
      "</section>" +

      '<section class="section" id="how"><div class="wrap">' +
        '<div class="section-head center reveal"><span class="eyebrow">🎁 هتطلع بإيه؟</span><h2>أسبوع واحد. <mark>نتيجة تتقاس</mark>.</h2></div>' +
        '<div class="ch-gets">' +
          get("⏱️", ar(CH.minutesPerDay), "دقيقة في اليوم", "مش ساعات. نص ساعة بس، بس كل يوم.") +
          get("📚", ar(TOTAL_WORDS + 5), "كلمة ألماني", "بكروت بتتقلب ونطق ألماني حقيقي.") +
          get("🎙️", ar(N), "ڤويس بصوتك", "بتسجّل وتبعت. الكلام بيبدأ من أول يوم.") +
          get("🎓", "١", "شهادة إتمام", "باسمك، تنزّلها وتشاركها.") +
        "</div>" +
      "</div></section>" +

      '<section class="section band"><div class="wrap">' +
        '<div class="section-head center reveal"><span class="eyebrow">🔬 العلم ورا التحدي</span><h2>ليه <mark>٧ أيام</mark>؟ وليه <mark>كل يوم</mark>؟</h2>' +
        '<p class="lead">مش كلام تحفيزي. دي أرقام من أبحاث عن العادات والذاكرة.</p></div>' +
        '<div class="ch-science">' +
          '<figure class="card ch-chart reveal"><figcaption><b>📈 قوة العادة مع الأيام</b><span>العادة بتتبني بسرعة في الأول، وبعدين بتثبت. أول أسبوع هو أسرع جزء في الطريق.</span></figcaption>' +
            '<svg id="habitChart" viewBox="0 0 520 250" role="img" aria-label="منحنى قوة العادة: بيطلع بسرعة في أول أسبوع وبيوصل للتلقائية حوالي اليوم ٦٦"></svg>' +
            '<small class="src">المصدر: Lally وزملاؤه (2010)، European Journal of Social Psychology: في المتوسط العادة بتبقى تلقائية بعد ٦٦ يوم. الرسم تقريبي.</small></figure>' +
          '<figure class="card ch-chart reveal"><figcaption><b>🧠 منحنى النسيان</b><span>اللي بتتعلمه بيتنسي بسرعة لو ما رجعتلوش. مراجعة صغيرة كل يوم بترجّع الذاكرة لفوق.</span></figcaption>' +
            '<svg id="forgetChart" viewBox="0 0 520 250" role="img" aria-label="منحنى النسيان: من غير مراجعة الذاكرة بتقع بسرعة، ومع مراجعة يومية بتفضل عالية"></svg>' +
            '<small class="src">مبني على تجارب Ebbinghaus عن الذاكرة (1885) وأبحاث التكرار المتباعد. الرسم توضيحي.</small></figure>' +
        "</div>" +
      "</div></section>" +

      '<section class="section"><div class="wrap">' +
        '<div class="section-head center reveal"><span class="eyebrow">🗓️ خطة الأسبوع</span><h2>كل يوم <mark>موضوع</mark>، وكل يوم أقرب.</h2></div>' +
        '<ol class="ch-timeline">' + days + "</ol>" +
      "</div></section>" +

      '<section class="section mat-black ch-cta"><div class="wrap section-head center">' +
        '<h2>جاهز؟ <mark>النهارده</mark> هو يوم ١.</h2>' +
        '<p class="lead">٣٠ دقيقة بس. ولو فوّت يوم، عادي، المهم متفوّتش اتنين ورا بعض.</p>' +
        '<div class="hero-cta" style="justify-content:center"><a class="btn btn-gold" href="#startForm" id="toForm">🔥 ابدأ التحدي مجانًا</a><button type="button" class="btn btn-ghost-light" id="shareIntro">📣 ابعته لصاحبك</button></div>' +
      "</div></section>";

    V.stairs(document.getElementById("stairs"));
    if (location.hash === "#how") setTimeout(function () { var h = document.getElementById("how"); if (h) h.scrollIntoView({ behavior: "smooth" }); }, 300);
    V.habit(document.getElementById("habitChart"));
    V.forgetting(document.getElementById("forgetChart"));
    D.reveal();

    document.getElementById("toForm").addEventListener("click", function (e) {
      e.preventDefault();
      document.getElementById("startForm").scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(function () { document.getElementById("chName").focus(); }, 500);
    });
    document.getElementById("shareIntro").addEventListener("click", shareChallenge);
    document.getElementById("startForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var name = this.name.value.trim().replace(/\s+/g, " ");
      if (name.length < 2) { D.toast("اكتب اسمك الأول ✍️"); this.name.focus(); return; }
      var lvl = (this.querySelector("[name=level]:checked") || {}).value || "";
      S = { name: name, level: lvl, start: D.iso(TODAY), t: {}, notes: {} };
      save();
      window.scrollTo({ top: 0 });
      renderDash();
      confetti();
      D.toast("🔥 يلا بينا يا " + name + "! يوم ١ بدأ");
    });
  }
  function get(ic, num, lbl, sub) {
    return '<div class="ch-get card reveal"><span class="ic">' + ic + '</span><b>' + num + "</b><span class=\"lbl\">" + lbl + "</span><p>" + sub + "</p></div>";
  }

  /* =====================================================================
     DASHBOARD (started)
     ===================================================================== */
  var sel = 0;
  function renderDash() {
    document.body.classList.add("ch-started");
    var ti = todayIdx();
    sel = Math.max(0, Math.min(ti, N - 1));
    var ended = ti > N - 1;
    root.innerHTML =
      '<section class="ch-top mat"><div class="wrap">' +
        '<div class="ch-top-row">' +
          "<div>" +
            '<span class="ch-tag" lang="de" dir="ltr">' + (ended ? "Challenge geschafft?" : "Tag " + (ti + 1) + " von " + N) + "</span>" +
            "<h1>تحدي " + esc(S.name) + ' <button type="button" class="ch-edit" id="editName" aria-label="غيّر الاسم">✏️</button></h1>' +
            '<p class="ch-sub">بدأت ' + esc(D.fmtDay(startDate())) + " · " + (ended ? "التحدي خلص، كمّل اللي فاتك واطلع شهادتك" : "النهارده يوم " + ar(ti + 1) + " من " + ar(N)) + (S.level ? " · المستوى: " + esc(S.level) : "") + "</p>" +
          "</div>" +
          '<div class="ch-top-actions"><button type="button" class="btn btn-ghost-light btn-sm" id="share">📣 ادعي صاحبك</button><button type="button" class="btn btn-ghost-light btn-sm" id="reset">↺ ابدأ من جديد</button></div>' +
        "</div>" +
        '<div class="ch-kpis" id="kpis"></div>' +
      "</div></section>" +

      '<section class="section ch-sec"><div class="wrap">' +
        '<div class="ch-charts">' +
          '<figure class="card ch-chart ch-chart-wide"><figcaption><b>📊 تقدّمك يوم بيوم <span class="chip">3D</span></b><span>طول كل عمود = نسبة اللي خلّصته في اليوم ده.</span></figcaption><svg id="isoDays" viewBox="0 0 640 320" role="img" aria-label="أعمدة ثلاثية الأبعاد لنسبة إنجاز كل يوم"></svg></figure>' +
          '<figure class="card ch-chart"><figcaption><b>🎯 مهاراتك</b><span>إنت ماشي في أنهي مهارة أكتر؟</span></figcaption><svg id="radar" viewBox="0 0 340 300" role="img" aria-label="رسم رادار للمهارات"></svg></figure>' +
          '<figure class="card ch-chart"><figcaption><b>📈 قوة العادة</b><span>كل يوم بتذاكر فيه بيقرّبك من إن المذاكرة تبقى تلقائية.</span></figcaption><svg id="habitYou" viewBox="0 0 520 250" role="img" aria-label="منحنى قوة العادة وإنت فين عليه"></svg><small class="src">تقريب مبني على Lally وزملاؤه (2010).</small></figure>' +
        "</div>" +
      "</div></section>" +

      '<section class="section band ch-days-sec" id="days"><div class="wrap">' +
        '<div class="ch-pills" id="pills" role="tablist" aria-label="أيام التحدي"></div>' +
        '<div id="dayPanel"></div>' +
      "</div></section>" +

      '<section class="section"><div class="wrap">' +
        '<div class="section-head reveal in"><span class="eyebrow">🏅 الشارات والإنجازات</span><h2>كل خطوة ليها <mark>شارة</mark>.</h2><p class="lead" id="badgeLead"></p></div>' +
        '<div id="badges"></div>' +
        '<div class="card ch-cert" id="certCard"></div>' +
      "</div></section>" +

      '<section class="section mat-black ch-cta"><div class="wrap section-head center">' +
        '<span class="eyebrow">🤝 بعد التحدي</span>' +
        '<h2>عجبك النظام؟ <mark>كمّل</mark> مع متابعة شخصية.</h2>' +
        '<p class="lead">خطة على مقاسك، وصفحة خاصة بيك، ومتابعة يومية وأسبوعية لحد ما توصل لمستواك.</p>' +
        '<div class="hero-cta" style="justify-content:center"><button type="button" class="btn btn-gold" id="joinCoach">💬 كمّل مع محمد على واتساب</button><a class="btn btn-ghost-light" href="index.html#pricing">شوف الباقة والسعر</a></div>' +
      "</div></section>";

    document.getElementById("share").addEventListener("click", shareChallenge);
    document.getElementById("reset").addEventListener("click", function () {
      if (!confirm("متأكد؟ كل علاماتك في التحدي هتتمسح وتبدأ من يوم ١.")) return;
      localStorage.removeItem(KEY); S = null; window.scrollTo({ top: 0 }); renderIntro();
    });
    document.getElementById("editName").addEventListener("click", function () {
      var n = prompt("اكتب اسمك زي ما تحب يظهر على الشهادة:", S.name);
      if (n && n.trim().length >= 2) { S.name = n.trim().slice(0, 40); save(); renderDash(); }
    });
    document.getElementById("joinCoach").addEventListener("click", function () {
      var s = stats();
      wa("أهلًا محمد 👋 أنا " + S.name + " وعملت تحدي الـ ٧ أيام (" + s.pct + "% · " + s.min + " دقيقة · 🔥 " + s.best + " أيام ورا بعض). حابب أكمّل معاك في المتابعة. مستوايا: " + (S.level || ""));
    });
    renderPills();
    renderDay();
    refresh(true);
  }

  function renderPills() {
    var ti = todayIdx();
    document.getElementById("pills").innerHTML = CH.days.map(function (d, i) {
      var ds = dayStat(i), lock = !unlocked(i);
      var cls = "ch-pill" + (i === sel ? " on" : "") + (lock ? " lock" : "") + (ds.done === ds.total ? " full" : ds.done ? " part" : "") + (i === ti ? " today" : "");
      return '<button type="button" role="tab" aria-selected="' + (i === sel) + '" class="' + cls + '" data-day="' + i + '">' +
        '<span class="n">' + (lock ? "🔒" : ds.done === ds.total ? "✓" : ar(i + 1)) + "</span>" +
        '<span class="t"><b>يوم ' + ar(i + 1) + "</b><small>" + esc(d.ar) + "</small></span>" +
        '<i style="width:' + Math.round(ds.pct * 100) + '%"></i></button>';
    }).join("");
    document.querySelectorAll("#pills [data-day]").forEach(function (b) {
      b.addEventListener("click", function () { sel = +b.dataset.day; renderPills(); renderDay(); });
    });
  }

  function renderDay() {
    var i = sel, d = CH.days[i], date = dayDate(i), lock = !unlocked(i), panel = document.getElementById("dayPanel");
    var head = '<div class="ch-day-head"><div><span class="ch-day-n">يوم ' + ar(i + 1) + '</span><h3><span lang="de" dir="ltr">' + esc(d.de) + "</span> · " + esc(d.ar) + "</h3>" +
      '<span class="muted">' + esc(D.dayName(date)) + " " + esc(D.fmtDay(date)) + " · ⏱ " + ar(CH.minutesPerDay) + " دقيقة</span></div>" +
      '<span class="ch-day-pct" id="dayPct"></span></div>';
    if (lock) {
      panel.innerHTML = '<div class="card ch-day ch-locked">' + head +
        '<div class="ch-lock-box"><span>🔒</span><b>اليوم ده بيتفتح ' + esc(D.dayName(date)) + " " + esc(D.fmtDay(date)) + "</b>" +
        '<p class="muted">التحدي يوم بيوم، عشان العادة تتبني صح. خلّص النهارده الأول 💪</p>' +
        '<p class="ch-peek" lang="de" dir="ltr">' + esc(d.phrase.de) + "</p></div></div>";
      return;
    }
    var words = d.words.map(function (w, k) {
      return '<button type="button" class="flip" data-say="' + esc(w[0]) + '" aria-label="' + esc(w[0]) + " = " + esc(w[1]) + '"><span class="flip-in">' +
        '<span class="flip-f"><b lang="de" dir="ltr">' + esc(w[0]) + '</b><small>اقلب الكارت ↺</small></span>' +
        '<span class="flip-b"><b>' + esc(w[1]) + '</b><small lang="de" dir="ltr">🔊 ' + esc(w[0]) + "</small></span>" +
      "</span></button>";
    }).join("");
    var tasks = TASKS[i].map(function (t, k) { var id = tid(i, k); return D.taskHTML(t, id, S.t[id], { overdue: i < todayIdx() }); }).join("");
    panel.innerHTML = '<div class="card ch-day">' + head +
      '<div class="ch-day-grid">' +
        '<div class="ch-learn">' +
          '<div class="ch-phrase"><span class="chip">💬 جملة اليوم</span><p class="de" lang="de" dir="ltr">' + esc(d.phrase.de) + '</p><p class="ar">' + esc(d.phrase.ar) + "</p>" +
            '<button type="button" class="btn btn-sm btn-gold" data-say="' + esc(d.phrase.de) + '">🔊 اسمعها بالألماني</button></div>' +
          '<div class="ch-words-h"><b>📚 كلمات النهارده</b><button type="button" class="link-btn" id="sayAll">🔊 اسمع الكل</button></div>' +
          '<div class="flips">' + words + "</div>" +
        "</div>" +
        '<div class="ch-do">' +
          '<b class="ch-do-h">✅ تاسكات النهارده</b>' +
          '<div class="ch-tasks" id="tasks">' + tasks + "</div>" +
          '<label class="ch-note-l" for="note">✍️ دفترك <small>(' + esc(d.write) + ")</small></label>" +
          '<textarea id="note" class="f-in" rows="4" maxlength="1200" dir="auto" placeholder="Ich heiße … und ich komme aus …">' + esc(S.notes[i] || "") + "</textarea>" +
          '<div class="ch-actions">' +
            '<button type="button" class="btn btn-primary btn-sm" id="sendVoice">🎙️ ابعت الڤويس لمحمد</button>' +
            '<button type="button" class="btn btn-sm" id="sendDay">📤 ابعت تقرير اليوم</button>' +
            (d.final ? '<button type="button" class="btn btn-sm btn-gold" id="sendAll">🏁 ابعت تقرير التحدي كله</button>' : "") +
          "</div>" +
        "</div>" +
      "</div></div>";

    panel.querySelectorAll(".flip").forEach(function (f) {
      f.addEventListener("click", function () { f.classList.toggle("flipped"); if (f.classList.contains("flipped")) say(f.dataset.say); });
    });
    panel.querySelector(".ch-phrase [data-say]").addEventListener("click", function () { say(this.dataset.say); });
    document.getElementById("sayAll").addEventListener("click", function () { say(d.words.map(function (w) { return w[0]; }).join(". ") + ". " + d.phrase.de); });
    var tbox = document.getElementById("tasks");
    D.bindTasks(tbox, {
      get: function (id) { return S.t[id]; },
      set: function (id, v) { if (v) S.t[id] = v; else delete S.t[id]; },
      changed: function () {
        var before = refresh._lastPct;
        save(); refresh();
        var ds = dayStat(i);
        if (ds.done === ds.total && !refresh["cele" + i]) { refresh["cele" + i] = true; confetti(); D.toast("🎉 يوم " + ar(i + 1) + " خلص! Sehr gut!"); }
        if (before != null && before < CH.certificateAt && stats().pct >= CH.certificateAt) { confetti(); D.toast("🎓 شهادتك اتفتحت! انزل تحت واطلعها"); }
      }
    });
    document.getElementById("note").addEventListener("input", function () {
      if (this.value.trim()) S.notes[i] = this.value; else delete S.notes[i];
      clearTimeout(this._t); var me = this; this._t = setTimeout(function () { save(); refresh(); }, 400);
    });
    document.getElementById("sendVoice").addEventListener("click", function () {
      wa("🎙️ ده الڤويس بتاع يوم " + (i + 1) + " من تحدي الـ ٧ أيام (" + d.de + ") — " + S.name + "\n(هبعت الڤويس دلوقتي 👇)");
    });
    document.getElementById("sendDay").addEventListener("click", function () { wa(dayReport(i)); });
    var sa = document.getElementById("sendAll");
    if (sa) sa.addEventListener("click", function () { wa(fullReport()); });
    paintDayPct();
  }
  function paintDayPct() {
    var el = document.getElementById("dayPct"); if (!el) return;
    var ds = dayStat(sel);
    el.innerHTML = ring(Math.round(ds.pct * 100), 58);
  }

  function dayReport(i) {
    var d = CH.days[i], lines = ["📅 تحدي الـ ٧ أيام — يوم " + (i + 1) + ": " + d.de + " (" + d.ar + ")", "👤 " + S.name, ""];
    TASKS[i].forEach(function (t, k) {
      var st = S.t[tid(i, k)] || {};
      lines.push((st.s === "done" ? "✅ " : st.s === "missed" ? "❌ " : "⬜ ") + t.t + (st.s === "missed" && st.r ? " — السبب: " + st.r : ""));
    });
    if ((S.notes[i] || "").trim()) lines.push("", "✍️ اللي كتبته:", S.notes[i].trim());
    var s = stats();
    lines.push("", "🔥 " + s.streak + " أيام ورا بعض · الإجمالي " + s.pct + "%");
    return lines.join("\n");
  }
  function fullReport() {
    var s = stats(), lines = ["🏁 تقرير تحدي الـ ٧ أيام — " + S.name, ""];
    CH.days.forEach(function (d, i) { lines.push("يوم " + (i + 1) + " (" + d.ar + "): " + s.days[i].done + "/" + s.days[i].total + (s.days[i].done === s.days[i].total ? " ✅" : "")); });
    lines.push("", "الإنجاز: " + s.pct + "% · ⏱ " + s.min + " دقيقة · 📚 " + s.words + " كلمة · 🔥 أطول سلسلة: " + s.best + " أيام");
    lines.push("", "حابب أكمّل المتابعة معاك 💪");
    return lines.join("\n");
  }

  /* ---------- stats-driven parts (KPIs, charts, pills, badges, certificate) ---------- */
  function refresh(first) {
    var s = stats();
    refresh._lastPct = s.pct;
    var ti = Math.min(todayIdx(), N - 1);
    document.getElementById("kpis").innerHTML =
      '<div class="kpi glass kpi-ring">' + ring(s.pct, 92, true) + '<span>الإنجاز الكلي<small>' + ar(s.done) + " / " + ar(TOTAL) + " تاسك</small></span></div>" +
      kpi("🔥", ar(s.streak), "يوم ورا بعض", "أطول سلسلة: " + ar(s.best)) +
      kpi("⏱️", ar(s.min), "دقيقة مذاكرة", "من " + ar(TOTAL_MIN)) +
      kpi("📚", ar(s.words), "كلمة اتعلمتها", "من " + ar(TOTAL_WORDS)) +
      kpi("✅", ar(s.perfect), "يوم كامل", "من " + ar(N));

    V.isoBars(document.getElementById("isoDays"), {
      values: s.days.map(function (d) { return d.pct; }),
      states: s.days.map(function (d, i) { return !unlocked(i) ? "lock" : d.done === d.total ? "done" : d.done ? "part" : "todo"; }),
      labels: CH.days.map(function (d, i) { return "يوم " + ar(i + 1); }),
      today: todayIdx() <= N - 1 ? todayIdx() : -1
    });
    var tg = function (k) { return s.tagTotal[k] ? (s.tags[k] || 0) / s.tagTotal[k] : 0; };
    V.radar(document.getElementById("radar"), { axes: [
      { label: "Wortschatz", v: tg("Wortschatz") }, { label: "Hören", v: tg("Hören") }, { label: "Schreiben", v: tg("Schreiben") },
      { label: "Sprechen", v: tg("Sprechen") }, { label: "الالتزام", v: s.active / N }
    ] });
    V.habit(document.getElementById("habitYou"), { you: s.active });
    renderPills();
    paintDayPct();
    renderBadges(s);
    renderCert(s);
  }
  function kpi(ic, num, lbl, sub) {
    return '<div class="kpi glass"><span class="kpi-ic">' + ic + '</span><b>' + num + "</b><span>" + lbl + "<small>" + sub + "</small></span></div>";
  }

  function renderBadges(s) {
    var B = A.badge, list = [
      B("first", "🌱", "أول خطوة", "خلّص أول تاسك", s.done, 1, "mint"),
      B("perfect", "✅", "يوم كامل", "خلّص الـ ٤ تاسكات في يوم", s.perfect, 1, "mint"),
      B("streak3", "🔥", "٣ أيام ورا بعض", "اعمل ٣ أيام من غير ما تقف", s.best, 3, "fire"),
      B("streak7", "⚡", "٧ من ٧", "كل يوم من غير ولا يوم وقفة", s.best, 7, "gold"),
      B("words", "📚", ar(TOTAL_WORDS) + " كلمة", "خلّص كلمات الأيام كلها", s.words, TOTAL_WORDS, "forest"),
      B("voice", "🎙️", "صوتك وصل", "ابعت ٥ ڤويسات", s.tags.Sprechen || 0, 5, "forest"),
      B("ear", "🎧", "ودن ألماني", "خلّص ٥ تمارين Hören", s.tags["Hören"] || 0, 5, "forest"),
      B("writer", "✍️", "دفتر مليان", "اكتب في دفترك ٥ أيام", s.notes, 5, "mint"),
      B("min", "⏱️", "١٠٠ دقيقة", "ذاكر ١٠٠ دقيقة في التحدي", s.min, 100, "gold"),
      B("honest", "🤝", "Ehrlichkeit", "تاسك فاتك؟ اكتب السبب بصراحة", s.reasons, 1, "mint"),
      B("finish", "🏆", "خلّصت التحدي", "خلّص " + ar(CH.certificateAt) + "٪ من التحدي", s.pct, CH.certificateAt, "gold")
    ];
    var g = A.grid(list);
    document.getElementById("badges").innerHTML = g.html;
    document.getElementById("badgeLead").innerHTML = "فتحت <b>" + ar(g.on) + "</b> من <b>" + ar(g.total) + "</b> شارة. لفّ على أي شارة مفتوحة 👆";
  }

  var certThumbDone = "";
  function certOpts(s) {
    return {
      name: S.name,
      title: "شهادة إتمام",
      reason: "علشان خلّص «تحدي الـ ٧ أيام» في الألماني، ٣٠ دقيقة كل يوم",
      stats: [ar(s.active) + " أيام مذاكرة", ar(s.min) + " دقيقة", ar(s.words) + " كلمة جديدة"],
      date: A.today(),
      wa: "محمد! خلّصت تحدي الـ ٧ أيام وطلعت شهادتي 🎓🎉\n" + fullReport()
    };
  }
  function renderCert(s) {
    var on = s.pct >= CH.certificateAt;
    var card = document.getElementById("certCard");
    var key = on + "|" + S.name + "|" + s.active + "|" + s.min + "|" + s.words;
    if (certThumbDone === key) return;
    certThumbDone = key;
    card.classList.toggle("on", on);
    card.innerHTML =
      '<div class="ch-cert-txt">' +
        '<span class="chip">🎓 شهادة الإتمام</span>' +
        "<h3>" + (on ? "مبروك! شهادتك جاهزة 🎉" : "شهادة باسمك… مستنياك") + "</h3>" +
        '<p class="muted">' + (on ? "نزّلها صورة، أو اطبعها PDF، وشاركها في الستوري." : "خلّص " + ar(CH.certificateAt) + "٪ من تاسكات التحدي وهتتفتح لك.") + "</p>" +
        '<div class="ch-cert-prog"><div class="progress"><i style="width:' + Math.min(100, Math.round(s.pct / CH.certificateAt * 100)) + '%"></i></div><b>' + ar(s.pct) + "٪ / " + ar(CH.certificateAt) + "٪</b></div>" +
        '<button type="button" class="btn ' + (on ? "btn-primary" : "") + '" id="openCert"' + (on ? "" : " disabled") + ">" + (on ? "🎓 اطلع شهادتك" : "🔒 لسه مقفولة") + "</button>" +
        '<small class="muted ch-cert-note">(الشهادة دي تحفيزية عشان نحتفل بيك وبمجهودك، مش شهادة رسمية معتمدة)</small>' +
      "</div>" +
      '<div class="ch-cert-thumb"><canvas aria-hidden="true"></canvas>' + (on ? "" : '<span class="lock">🔒</span>') + "</div>";
    var cv = card.querySelector("canvas");
    A.loadFonts().then(function () { A.draw(cv, certOpts(stats())); });
    var b = document.getElementById("openCert");
    if (on) b.addEventListener("click", function () { A.open(certOpts(stats())); confetti(); });
  }

  /* ---------------- go ---------------- */
  if (S) renderDash(); else renderIntro();
})();
