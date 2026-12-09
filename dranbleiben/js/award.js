/* Dranbleiben — badges (3D medals) and the motivational completion certificate
   (drawn on a canvas, downloadable as PNG or printable as PDF). */
window.DBA = (function () {
  "use strict";
  var D = window.DB, esc = D.esc;
  function ar(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }

  /* ---------------- badges ----------------
     b = { id, ic, title, sub, have, need, tier: "mint"|"gold"|"forest"|"fire" } */
  function badge(id, ic, title, sub, have, need, tier) {
    return { id: id, ic: ic, title: title, sub: sub, have: Math.min(have || 0, need), need: need, on: (have || 0) >= need, tier: tier || "mint" };
  }
  function medal(b) {
    var pct = Math.round(b.have / b.need * 100);
    return '<div class="medal tier-' + b.tier + (b.on ? " on" : "") + '" title="' + esc(b.sub) + '">' +
      '<div class="medal-coin" aria-hidden="true"><div class="medal-face"><span>' + b.ic + '</span></div><div class="medal-back"><span>✓</span></div></div>' +
      '<b class="medal-title">' + esc(b.title) + "</b>" +
      '<small class="medal-sub">' + esc(b.sub) + "</small>" +
      (b.on ? '<span class="medal-state">✓ اتفتحت</span>'
        : '<span class="medal-prog"><i style="width:' + pct + '%"></i></span><span class="medal-state lock">🔒 ' + ar(b.have) + " / " + ar(b.need) + "</span>") +
    "</div>";
  }
  function grid(list) {
    var on = list.filter(function (b) { return b.on; }).length;
    var sorted = list.slice().sort(function (a, b) { return (b.on - a.on); });
    return { on: on, total: list.length, html: '<div class="medals">' + sorted.map(medal).join("") + "</div>" };
  }

  /* ---------------- certificate ---------------- */
  var W = 1600, H = 1131;
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function txt(ctx, s, x, y, font, color, dir, align) {
    ctx.font = font; ctx.fillStyle = color; ctx.direction = dir || "rtl"; ctx.textAlign = align || "center";
    ctx.fillText(s, x, y);
  }
  function fit(ctx, s, font, max, size) {
    var f = font.replace("{s}", size);
    ctx.font = f;
    while (ctx.measureText(s).width > max && size > 30) { size -= 4; f = font.replace("{s}", size); ctx.font = f; }
    return f;
  }
  function serial(o) {
    var s = (o.name || "") + "|" + (o.reason || "") + "|" + (o.date || ""), h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return "DB-" + new Date().getFullYear() + "-" + String(h % 100000).padStart(5, "0");
  }
  function loadFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('700 90px "Readex Pro"'), document.fonts.load('600 40px "Readex Pro"'),
      document.fonts.load('500 34px "IBM Plex Sans Arabic"'), document.fonts.load('400 30px "IBM Plex Sans Arabic"'),
      document.fonts.load('600 54px "Caveat"')
    ]).catch(function () {});
  }

  function gold(c, x0, y0, x1, y1) {
    var g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "#9c6f1e"); g.addColorStop(.25, "#f7dc8b"); g.addColorStop(.5, "#c99632");
    g.addColorStop(.75, "#fbe7a6"); g.addColorStop(1, "#a87a24");
    return g;
  }
  function corner(c, x, y, sx, sy, G) {
    c.save(); c.translate(x, y); c.scale(sx, sy);
    c.strokeStyle = G; c.lineWidth = 3; c.lineCap = "round";
    c.beginPath(); c.moveTo(0, 120); c.lineTo(0, 0); c.lineTo(120, 0); c.stroke();
    c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(14, 90); c.lineTo(14, 14); c.lineTo(90, 14); c.stroke();
    c.beginPath(); c.arc(14, 14, 26, 0, Math.PI / 2); c.stroke();
    c.fillStyle = G; c.save(); c.translate(14, 14); c.rotate(Math.PI / 4); c.fillRect(-7, -7, 14, 14); c.restore();
    [[120, 0], [0, 120]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 4, 0, Math.PI * 2); c.fill(); });
    c.restore();
  }
  function guilloche(c, cx, cy, R, color) {
    c.save(); c.strokeStyle = color; c.lineWidth = 1;
    for (var k = 0; k < 14; k++) {
      c.beginPath();
      for (var t = 0; t <= 360; t += 2) {
        var a = t * Math.PI / 180, r = R + 26 * Math.sin(9 * a + k * .45) + k * 7;
        var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * .62;
        if (t) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.stroke();
    }
    c.restore();
  }
  function splitStat(s) {
    var m = String(s).match(/^\s*([0-9٠-٩.,٪%]+)\s*(.*)$/);
    return m ? [m[1], m[2]] : [String(s), ""];
  }

  /* o = { name, title, reason, stats:[string,string,string], date (string), note } */
  function draw(canvas, o) {
    canvas.width = W; canvas.height = H;
    var c = canvas.getContext("2d"), cx = W / 2;
    var IVORY = "#f4efe1", MUTE = "rgba(244,239,225,.58)";
    // deep black with a forest glow
    c.fillStyle = "#0a0c0b"; c.fillRect(0, 0, W, H);
    var g1 = c.createRadialGradient(cx, 470, 60, cx, 470, 900);
    g1.addColorStop(0, "rgba(29,115,87,.42)"); g1.addColorStop(.55, "rgba(11,58,44,.18)"); g1.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g1; c.fillRect(0, 0, W, H);
    var g2 = c.createLinearGradient(0, 0, W, H);
    g2.addColorStop(0, "rgba(242,193,78,.07)"); g2.addColorStop(.5, "rgba(0,0,0,0)"); g2.addColorStop(1, "rgba(242,193,78,.06)");
    c.fillStyle = g2; c.fillRect(0, 0, W, H);
    // diagonal fine pattern
    c.save(); c.strokeStyle = "rgba(242,193,78,.035)"; c.lineWidth = 1;
    for (var d = -H; d < W; d += 14) { c.beginPath(); c.moveTo(d, 0); c.lineTo(d + H, H); c.stroke(); }
    c.restore();
    guilloche(c, cx, 560, 360, "rgba(242,193,78,.06)");
    // frames
    var G = gold(c, 0, 0, W, H);
    c.strokeStyle = G; c.lineWidth = 6; c.strokeRect(40, 40, W - 80, H - 80);
    c.lineWidth = 1.5; c.strokeRect(58, 58, W - 116, H - 116);
    c.strokeStyle = "rgba(242,193,78,.25)"; c.lineWidth = 1; c.strokeRect(74, 74, W - 148, H - 148);
    corner(c, 74, 74, 1, 1, G); corner(c, W - 74, 74, -1, 1, G); corner(c, 74, H - 74, 1, -1, G); corner(c, W - 74, H - 74, -1, -1, G);
    // brand line
    rr(c, cx - 30, 108, 60, 60, 16); c.fillStyle = gold(c, cx - 30, 108, cx + 30, 168); c.fill();
    c.strokeStyle = "#0a0c0b"; c.lineWidth = 6.5; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); c.moveTo(cx - 15, 139); c.lineTo(cx - 4, 150); c.lineTo(cx + 16, 127); c.stroke();
    c.save(); if ("letterSpacing" in c) c.letterSpacing = "8px";
    txt(c, "DRANBLEIBEN  ·  GERMAN ACCOUNTABILITY COACHING", cx, 206, '500 19px "Readex Pro"', "#d9b25c", "ltr");
    c.restore();
    // title
    txt(c, o.title || "شهادة إتمام", cx, 300, '700 92px "Readex Pro"', gold(c, cx - 300, 222, cx + 300, 312));
    txt(c, "Urkunde", cx, 364, '600 50px "Caveat"', "#8fe0b5", "ltr");
    // divider
    function divider(y, w) {
      c.strokeStyle = gold(c, cx - w, y, cx + w, y); c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(cx - w, y); c.lineTo(cx - 18, y); c.moveTo(cx + 18, y); c.lineTo(cx + w, y); c.stroke();
      c.save(); c.translate(cx, y); c.rotate(Math.PI / 4); c.fillStyle = "#f2c14e"; c.fillRect(-6, -6, 12, 12); c.restore();
    }
    divider(392, 240);
    txt(c, "تُمنح هذه الشهادة بكل فخر إلى", cx, 450, '400 30px "IBM Plex Sans Arabic"', MUTE);
    // name
    var nf = fit(c, o.name, '700 {s}px "Readex Pro"', 1100, 112);
    c.save(); c.shadowColor = "rgba(242,193,78,.35)"; c.shadowBlur = 30;
    txt(c, o.name, cx, 562, nf, IVORY); c.restore();
    var nw = Math.min(c.measureText(o.name).width / 2 + 80, 560);
    divider(600, nw);
    // reason
    var rf = fit(c, o.reason, '500 {s}px "IBM Plex Sans Arabic"', 1180, 36);
    txt(c, o.reason, cx, 656, rf, IVORY);
    // stats: number + label columns with gold separators
    var stats = (o.stats || []).slice(0, 3), colW = 300, sx0 = cx + colW;
    stats.forEach(function (s, i) {
      var p = splitStat(s), x = sx0 - i * colW;
      txt(c, p[0], x, 734, '700 54px "Readex Pro"', gold(c, x - 60, 690, x + 60, 740));
      txt(c, p[1], x, 770, '500 24px "IBM Plex Sans Arabic"', MUTE);
      if (i) { c.strokeStyle = "rgba(242,193,78,.35)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x + colW / 2, 694); c.lineTo(x + colW / 2, 778); c.stroke(); }
    });
    // seal with ribbons (3D look)
    var sx = cx, sy = 912;
    [[-1, "#0f4a37"], [1, "#145c45"]].forEach(function (r) {
      c.fillStyle = r[1]; c.beginPath();
      c.moveTo(sx + r[0] * 20, sy + 40); c.lineTo(sx + r[0] * 54, sy + 112); c.lineTo(sx + r[0] * 36, sy + 102);
      c.lineTo(sx + r[0] * 24, sy + 120); c.lineTo(sx + r[0] * -8, sy + 52); c.closePath(); c.fill();
      c.strokeStyle = "rgba(242,193,78,.6)"; c.lineWidth = 1.5; c.stroke();
    });
    c.save(); c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = 24; c.shadowOffsetY = 10;
    c.fillStyle = gold(c, sx - 100, sy - 100, sx + 100, sy + 100); c.beginPath();
    for (var k = 0; k < 48; k++) { var an = k * Math.PI / 24, rad = k % 2 ? 90 : 98; c.lineTo(sx + Math.cos(an) * rad, sy + Math.sin(an) * rad); }
    c.closePath(); c.fill(); c.restore();
    var sg = c.createRadialGradient(sx - 25, sy - 30, 10, sx, sy, 80);
    sg.addColorStop(0, "#1d7357"); sg.addColorStop(1, "#06261c");
    c.fillStyle = sg; c.beginPath(); c.arc(sx, sy, 76, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#f2c14e"; c.lineWidth = 1.5; c.beginPath(); c.arc(sx, sy, 66, 0, Math.PI * 2); c.stroke();
    c.setLineDash([2, 6]); c.beginPath(); c.arc(sx, sy, 58, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    txt(c, "Bleib dran", sx, sy - 12, '600 30px "Caveat"', "#f6d27a", "ltr");
    c.strokeStyle = "#8fe0b5"; c.lineWidth = 7; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); c.moveTo(sx - 20, sy + 16); c.lineTo(sx - 6, sy + 30); c.lineTo(sx + 22, sy + 2); c.stroke();
    // signature (right) + date (left)
    var rx = W - 390, lx = 390, by = 910;
    txt(c, "Mohammed Emad", rx, by, '600 60px "Caveat"', IVORY, "ltr");
    c.strokeStyle = G; c.lineWidth = 1.5; c.beginPath(); c.moveTo(rx - 170, by + 22); c.lineTo(rx + 170, by + 22); c.stroke();
    txt(c, "محمد عماد · German Coach", rx, by + 60, '500 24px "IBM Plex Sans Arabic"', MUTE);
    txt(c, o.date || "", lx, by - 4, '600 34px "Readex Pro"', IVORY);
    c.beginPath(); c.moveTo(lx - 170, by + 22); c.lineTo(lx + 170, by + 22); c.stroke();
    txt(c, "التاريخ", lx, by + 60, '500 24px "IBM Plex Sans Arabic"', MUTE);
    // footer note + serial
    txt(c, o.note || "(شهادة تحفيزية للاحتفال بإنجازك ومجهودك، مش شهادة رسمية معتمدة)", cx, H - 78, '400 22px "IBM Plex Sans Arabic"', "rgba(244,239,225,.42)");
    txt(c, "Nr. " + serial(o), 116, 124, '400 17px "Readex Pro"', "rgba(242,193,78,.55)", "ltr", "left");
  }

  var modal;
  function open(o) {
    close();
    modal = document.createElement("div");
    modal.className = "cert-modal";
    modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true"); modal.setAttribute("aria-label", "شهادة الإتمام");
    modal.innerHTML =
      '<div class="cert-box">' +
        '<button type="button" class="cert-x" aria-label="اقفل">✕</button>' +
        '<div class="cert-head"><span class="chip">🎓 شهادتك جاهزة</span><h3>مبروك يا ' + esc(o.name) + " 🎉</h3>" +
        '<p class="muted">دي شهادة <b>تحفيزية</b> عشان نحتفل بيك وبمجهودك (مش شهادة رسمية). نزّلها، اطبعها، أو شاركها.</p></div>' +
        '<div class="cert-stage"><canvas aria-label="الشهادة"></canvas><div class="cert-loading">بنجهّز شهادتك…</div></div>' +
        '<div class="cert-actions">' +
          '<button type="button" class="btn btn-primary btn-sm" data-act="png">⬇️ نزّل الشهادة (صورة)</button>' +
          '<button type="button" class="btn btn-sm" data-act="print">🖨️ اطبع / احفظ PDF</button>' +
          '<button type="button" class="btn btn-sm" data-act="wa">💬 قول لمحمد</button>' +
        "</div>" +
      "</div>";
    document.body.appendChild(modal);
    document.body.classList.add("cert-open");
    var canvas = modal.querySelector("canvas");
    loadFonts().then(function () { draw(canvas, o); modal.classList.add("ready"); });
    modal.addEventListener("click", function (e) {
      if (e.target === modal || e.target.closest(".cert-x")) { close(); return; }
      var b = e.target.closest("[data-act]"); if (!b) return;
      var url = canvas.toDataURL("image/png");
      if (b.dataset.act === "png") {
        var a = document.createElement("a");
        a.href = url; a.download = "Dranbleiben-Urkunde-" + String(o.name).replace(/\s+/g, "-") + ".png";
        document.body.appendChild(a); a.click(); a.remove();
        D.toast("✓ الشهادة اتنزّلت");
      } else if (b.dataset.act === "print") {
        var wrap = document.createElement("div");
        wrap.className = "cert-print";
        wrap.innerHTML = '<img alt="" src="' + url + '">';
        document.body.appendChild(wrap);
        document.body.classList.add("printing-cert");
        var img = wrap.querySelector("img");
        var go = function () {
          window.print();
          setTimeout(function () { wrap.remove(); document.body.classList.remove("printing-cert"); }, 400);
        };
        if (img.complete) go(); else img.onload = go;
      } else {
        window.open(D.waLink(o.wa || ("محمد! خلّصت وطلعت شهادتي 🎓🎉 — " + (o.reason || ""))), "_blank", "noopener");
      }
    });
    document.addEventListener("keydown", esc_);
    setTimeout(function () { var x = modal && modal.querySelector(".cert-x"); if (x) x.focus(); }, 30);
  }
  function esc_(e) { if (e.key === "Escape") close(); }
  function close() {
    if (!modal) return;
    modal.remove(); modal = null;
    document.body.classList.remove("cert-open");
    document.removeEventListener("keydown", esc_);
  }

  function today() {
    try { return new Date().toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" }); }
    catch (e) { return D.iso(new Date()); }
  }

  return { badge: badge, medal: medal, grid: grid, open: open, draw: draw, ar: ar, today: today, loadFonts: loadFonts };
})();
