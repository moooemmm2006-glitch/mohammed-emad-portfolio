/* 8-day calendar: a fixed start date (data-start on the grid) counted as day 1, plus 7 days. */
(function () {
  "use strict";
  var D = window.DB, LENGTH = 8;
  var grid = document.getElementById("c8Grid");
  var start = D.parseDate(grid.dataset.start);
  var MONTHS_DE = ["Jan", "Feb", "März", "Apr", "Mai", "Juni", "Juli", "Aug", "Sept", "Okt", "Nov", "Dez"];
  var shown = "";

  function render() {
    var today = D.today(), html = "";
    if (shown === D.iso(today)) return;
    shown = D.iso(today);
    for (var i = 0; i < LENGTH; i++) {
      var d = D.addDays(start, i);
      var isToday = d.getTime() === today.getTime();
      var month = i === 0 || d.getDate() === 1 ? '<span class="mname">' + MONTHS_DE[d.getMonth()] + "</span> " : "";
      html += '<div class="cal-day' + (isToday ? " today" : d < today ? " past" : "") + '"' + (isToday ? ' aria-current="date"' : "") + ">" +
        '<div class="c8-top"><span>' + D.dayName(d) + '</span><span class="cal-num">' + month + d.getDate() + "</span></div>" +
        '<span class="cal-ev ' + (isToday ? "ev-start" : "ev-day") + '">يوم ' + (i + 1).toLocaleString("ar-EG") + "</span></div>";
    }
    grid.innerHTML = html;
  }
  document.getElementById("c8Range").textContent = "من " + D.fmtDay(start) + " لـ " + D.fmtDay(D.addDays(start, LENGTH - 1));
  render();
  setInterval(render, 60000); // move "today" along past midnight
})();
