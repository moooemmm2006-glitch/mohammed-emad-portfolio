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

  /* o = { name, title, reason, stats:[string,string,string], date (string), note } */
  function draw(canvas, o) {
    canvas.width = W; canvas.height = H;
    var c = canvas.getContext("2d");
    // paper + grid
    c.fillStyle = "#faf8f2"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(11,58,44,.05)"; c.lineWidth = 1;
    for (var gx = 0; gx < W; gx += 32) { c.beginPath(); c.moveTo(gx + .5, 0); c.lineTo(gx + .5, H); c.stroke(); }
    for (var gy = 0; gy < H; gy += 32) { c.beginPath(); c.moveTo(0, gy + .5); c.lineTo(W, gy + .5); c.stroke(); }
    // soft glow
    var rg = c.createRadialGradient(W / 2, 420, 40, W / 2, 420, 760);
    rg.addColorStop(0, "rgba(242,193,78,.18)"); rg.addColorStop(1, "rgba(242,193,78,0)");
    c.fillStyle = rg; c.fillRect(0, 0, W, H);
    // frames
    c.strokeStyle = "#0b3a2c"; c.lineWidth = 18; c.strokeRect(30, 30, W - 60, H - 60);
    c.strokeStyle = "#f2c14e"; c.lineWidth = 3; c.strokeRect(58, 58, W - 116, H - 116);
    c.strokeStyle = "rgba(11,58,44,.25)"; c.lineWidth = 1; c.strokeRect(70, 70, W - 140, H - 140);
    [[58, 58], [W - 58, 58], [58, H - 58], [W - 58, H - 58]].forEach(function (p) {
      c.save(); c.translate(p[0], p[1]); c.rotate(Math.PI / 4); c.fillStyle = "#f2c14e"; c.fillRect(-13, -13, 26, 26);
      c.fillStyle = "#0b3a2c"; c.fillRect(-6, -6, 12, 12); c.restore();
    });
    // logo
    rr(c, W / 2 - 44, 104, 88, 88, 24); c.fillStyle = "#f2c14e"; c.fill();
    c.strokeStyle = "#0b3a2c"; c.lineWidth = 9; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); c.moveTo(W / 2 - 22, 150); c.lineTo(W / 2 - 6, 166); c.lineTo(W / 2 + 24, 132); c.stroke();
    txt(c, "Dranbleiben", W / 2, 236, '600 34px "Readex Pro"', "#0b3a2c", "ltr");
    txt(c, "German Accountability Coaching", W / 2, 266, '400 20px "Readex Pro"', "#66746d", "ltr");
    // title
    txt(c, o.title || "شهادة إتمام", W / 2, 362, '700 88px "Readex Pro"', "#0b3a2c");
    txt(c, "Urkunde", W / 2, 420, '600 56px "Caveat"', "#d99c18", "ltr");
    txt(c, "بنحتفل بـ", W / 2, 488, '400 32px "IBM Plex Sans Arabic"', "#66746d");
    // name
    var nf = fit(c, o.name, '700 {s}px "Readex Pro"', 1100, 104);
    txt(c, o.name, W / 2, 590, nf, "#10201a");
    var nw = Math.min(c.measureText(o.name).width + 80, 1180);
    c.strokeStyle = "#f2c14e"; c.lineWidth = 12; c.lineCap = "round";
    c.beginPath(); c.moveTo(W / 2 - nw / 2, 624); c.bezierCurveTo(W / 2 - nw / 4, 606, W / 2 + nw / 4, 642, W / 2 + nw / 2, 618); c.stroke();
    // reason
    var rf = fit(c, o.reason, '500 {s}px "IBM Plex Sans Arabic"', 1240, 36);
    txt(c, o.reason, W / 2, 690, rf, "#33433c");
    // stat pills
    var stats = (o.stats || []).slice(0, 3);
    var pw = 330, ph = 74, gap = 34, total = stats.length * pw + (stats.length - 1) * gap, x0 = W / 2 + total / 2 - pw;
    var fills = ["#e2f5ea", "#fbf0cf", "#ece9f8"];
    stats.forEach(function (s, i) {
      var x = x0 - i * (pw + gap);
      rr(c, x, 728, pw, ph, 37); c.fillStyle = fills[i % 3]; c.fill();
      c.strokeStyle = "rgba(11,58,44,.12)"; c.lineWidth = 2; c.stroke();
      txt(c, s, x + pw / 2, 776, fit(c, s, '600 {s}px "Readex Pro"', pw - 40, 30), "#0b3a2c");
    });
    // seal
    var sx = W / 2, sy = 935;
    c.fillStyle = "#f2c14e"; c.beginPath();
    for (var k = 0; k < 40; k++) { var a = k * Math.PI / 20, r = k % 2 ? 92 : 100; c.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); }
    c.closePath(); c.fill();
    c.fillStyle = "#0b3a2c"; c.beginPath(); c.arc(sx, sy, 78, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#f2c14e"; c.lineWidth = 2; c.beginPath(); c.arc(sx, sy, 68, 0, Math.PI * 2); c.stroke();
    txt(c, "Bleib dran", sx, sy - 14, '600 36px "Caveat"', "#f2c14e", "ltr");
    c.strokeStyle = "#8fe0b5"; c.lineWidth = 8; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); c.moveTo(sx - 22, sy + 18); c.lineTo(sx - 6, sy + 34); c.lineTo(sx + 26, sy + 2); c.stroke();
    // signature (right) + date (left)
    var rx = W - 380, lx = 380, by = 930;
    txt(c, "Mohammed Emad", rx, by, '600 58px "Caveat"', "#0b3a2c", "ltr");
    c.strokeStyle = "#0b3a2c"; c.lineWidth = 2; c.beginPath(); c.moveTo(rx - 170, by + 22); c.lineTo(rx + 170, by + 22); c.stroke();
    txt(c, "محمد عماد · German Coach", rx, by + 60, '500 26px "IBM Plex Sans Arabic"', "#66746d");
    txt(c, o.date || "", lx, by - 4, '600 34px "Readex Pro"', "#0b3a2c");
    c.beginPath(); c.moveTo(lx - 170, by + 22); c.lineTo(lx + 170, by + 22); c.stroke();
    txt(c, "التاريخ", lx, by + 60, '500 26px "IBM Plex Sans Arabic"', "#66746d");
    // footer note + serial
    txt(c, o.note || "(شهادة تحفيزية للاحتفال بإنجازك ومجهودك، مش شهادة رسمية معتمدة)", W / 2, H - 92, '400 24px "IBM Plex Sans Arabic"', "#9aa59f");
    txt(c, "Nr. " + serial(o), 104, 112, '400 18px "Readex Pro"', "#9aa59f", "ltr", "left");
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
