/* Clients directory: renders a profile card for every client in data/clients.js
   into #clientsGrid. Add hidden: true to a client to keep them out of the list. */
(function () {
  "use strict";
  var D = window.DB, esc = D.esc;
  var grid = document.getElementById("clientsGrid");
  if (!grid) return;
  var all = window.CLIENTS || {};
  var TODAY = D.today();

  function weekNo(c) {
    if (c.demo) return (c.demoCurrentWeek || 0) + 1;
    var st = D.parseDate(c.startDate);
    return st ? Math.floor((D.startOfWeek(TODAY) - D.startOfWeek(st)) / (7 * 864e5)) + 1 : 0;
  }
  function phase(c, wn) {
    var ph = ((c.plan || {}).phases || []);
    for (var i = 0; i < ph.length; i++) if (ph[i].from && ph[i].to && wn >= ph[i].from && wn <= ph[i].to) return ph[i];
    return null;
  }

  // public cards (name only) for locked clients + any loaded, non-hidden client
  (window.CLIENT_LIST || []).forEach(function (x) {
    if (!all[x.id]) all[x.id] = { name: x.name, badge: x.badge, emoji: x.emoji || "", locked: true };
  });
  var ids = Object.keys(all).filter(function (id) { return !all[id].hidden; });
  // real clients first, demo last
  ids.sort(function (a, b) { return (all[a].demo ? 1 : 0) - (all[b].demo ? 1 : 0); });

  var count = document.getElementById("clientsCount");
  if (count) count.textContent = window.CLIENTS_ACTIVE ? String(window.CLIENTS_ACTIVE) : (D.isDe ? String(ids.length) : (ids.length === 1 ? "عميل واحد" : ids.length + " عملاء"));
  grid.innerHTML = ids.map(function (id) {
    var c = all[id], wn = weekNo(c), ph = phase(c, wn);
    var st = D.parseDate(c.startDate);
    var status = c.badge ? c.badge : c.locked ? D.L("عميل حالي", "Aktueller Kunde") : c.demo ? D.L("مثال للعرض", "Beispiel") : (wn > 0 ? D.L("الأسبوع ", "Woche ") + wn : (st ? D.L("بيبدأ ", "Start: ") + D.fmtDay(st) : D.L("قريب", "Bald")));
    var chips = [
      c.age ? "🎂 " + esc(String(c.age)) + (/^\d+$/.test(String(c.age)) ? D.L(" سنة", " Jahre") : "") : "",
      c.city ? "📍 " + esc(c.city) : "",
      c.job ? "💼 " + esc(c.job) : ""
    ].filter(Boolean);
    return '<a class="client-card' + (c.demo ? " is-demo" : "") + '" href="client.html?c=' + encodeURIComponent(id) + '">' +
      '<div class="cc-top">' + (c.emoji ? '<span class="cc-emoji">' + esc(c.emoji) + "</span>" : "") +
        '<span class="cc-status' + (c.badge ? " badge" : (wn > 0 && !c.demo ? " live" : "")) + '">' + esc(status) + "</span></div>" +
      '<h3 class="cc-name">' + esc(c.name || id) + "</h3>" +
      (c.level ? '<div class="cc-level" dir="ltr">' + esc(c.level) + (c.target ? " → " + esc(c.target) : "") + "</div>" : "") +
      (chips.length ? '<div class="cc-chips">' + chips.map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</div>" : "") +
      (c.goal ? '<p class="cc-goal">🎯 ' + esc(c.goal) + "</p>" : "") +
      (ph ? '<div class="cc-phase"><span>' + D.L("المرحلة الحالية", "Aktuelle Phase") + '</span><b>' + esc(ph.title || "") + "</b></div>" : "") +
      (c.locked ? '<p class="cc-lock">' + D.L("🔒 صفحة خاصة — بتفتح بالكود بتاعك بس", "🔒 Private Seite — nur mit deinem Code") + '</p>' : "") +
      '<span class="cc-open">' + D.L("افتح البروفايل ←", "Profil öffnen →") + '</span>' +
      "</a>";
  }).join("") || '<div class="empty-state">' + D.L("لسه مفيش عملاء.", "Noch keine Kunden.") + '</div>';
})();
