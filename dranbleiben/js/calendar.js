/* Home page month calendar (Notion Calendar style). Today is always marked "ابدأ النهارده";
   the following days are numbered as plan days, with weekly and monthly review markers. */
(function () {
  "use strict";
  var D = window.DB;
  var grid = document.getElementById("calGrid");
  if (!grid || !D) return;
  var MONTHS_DE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  var AR_DIG = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
  var IS_DE = document.documentElement.lang === "de";
  function ar(n) { if (IS_DE) return String(n); return String(n).replace(/\d/g, function (d) { return AR_DIG[d]; }); }
  var TODAY = D.today();
  var view = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1);
  var WEEK_START = (D.CFG && D.CFG.weekStartsOn) || 0;
  var REVIEW_DAY = (WEEK_START + 6) % 7;           // last day of the week (Saturday)
  var joinHref = D.waLink((D.CFG && (IS_DE && D.CFG.joinMessageDe ? D.CFG.joinMessageDe : D.CFG.joinMessage)) || "");

  function render() {
    var y = view.getFullYear(), m = view.getMonth();
    var monthName;
    try { monthName = view.toLocaleDateString(IS_DE ? "de-DE" : "ar-EG", { month: "long", year: "numeric" }); } catch (e) { monthName = (m + 1) + "/" + y; }
    document.getElementById("calMonth").textContent = monthName;
    document.getElementById("calMonthDe").textContent = IS_DE ? "" : MONTHS_DE[m] + " " + y;
    var first = new Date(y, m, 1);
    var start = D.addDays(first, -((first.getDay() - WEEK_START + 7) % 7));
    var html = "";
    for (var i = 0; i < 42; i++) {
      var d = D.addDays(start, i);
      if (i === 35 && d.getMonth() !== m) break;     // drop an empty 6th row
      var inMonth = d.getMonth() === m;
      var diff = Math.round((d - TODAY) / 864e5);    // 0 = today
      var cls = ["cal-day"];
      if (!inMonth) cls.push("out");
      if (diff < 0) cls.push("past");
      if (diff === 0) cls.push("today");
      var num = d.getDate();
      var label = (num === 1 ? '<span class="mname">' + MONTHS_DE[d.getMonth()].slice(0, 3) + "</span> " : "") + num;
      var body = "";
      if (diff === 0) {
        body = '<a class="cal-start" href="' + joinHref + '" target="_blank" rel="noopener">' + (IS_DE ? "Heute starten 🚀" : "ابدأ النهارده 🚀") + '</a>';
      } else if (diff > 0 && diff < 90) {
        if (diff === 29) body = '<span class="cal-ev ev-month">' + (IS_DE ? "🏁 Monatsreview" : "🏁 مراجعة شهرية") + '</span>';
        else if (d.getDay() === REVIEW_DAY) body = '<span class="cal-ev ev-review">' + (IS_DE ? "🔁 Wochenreview" : "🔁 مراجعة أسبوعية") + '</span>';
        else body = '<span class="cal-ev ev-day">' + (IS_DE ? "Tag " : "يوم ") + ar(diff + 1) + "</span>";
      }
      html += '<div class="' + cls.join(" ") + '"' + (diff === 0 ? ' aria-current="date"' : "") + '><span class="cal-num">' + label + "</span>" + body + "</div>";
    }
    grid.innerHTML = html;
    var isNow = y === TODAY.getFullYear() && m === TODAY.getMonth();
    document.getElementById("calToday").disabled = isNow;
  }
  document.getElementById("calPrev").addEventListener("click", function () { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); });
  document.getElementById("calNext").addEventListener("click", function () { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); });
  document.getElementById("calToday").addEventListener("click", function () { view = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1); render(); });
  render();

  // if the page stays open past midnight, move "today" along with it
  setInterval(function () {
    var t = D.today();
    if (t.getTime() !== TODAY.getTime()) { TODAY = t; view = new Date(t.getFullYear(), t.getMonth(), 1); render(); }
  }, 60000);
})();
