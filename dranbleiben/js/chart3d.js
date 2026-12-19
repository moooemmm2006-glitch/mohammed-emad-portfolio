/* Isometric 3D bar chart for the hero: content-only vs content + system + follow-up. */
(function () {
  "use strict";
  var svg = document.getElementById("chart3d");
  if (!svg) return;
  var NS = "http://www.w3.org/2000/svg";
  var S = 34, CX = 372, CY = 150;
  var green = [2.0, 2.8, 3.6, 4.4, 5.3, 6.2];
  var red = [3.0, 2.5, 1.5, 0.7, 0.35, 0.18];
  var W = 0.9, D = 0.9, GAP = 1.3, YG = 0, YR = 1.45;
  var C = {
    g: ["#b5efcf", "#1fa36a", "#0e5a3d"],
    r: ["#f6c4bf", "#d6544d", "#8f2b27"]
  };
  function P(x, y, z) { return [CX + (y - x) * 0.866 * S, CY + (x + y) * 0.5 * S - z * S]; }
  function pts(a) { return a.map(function (p) { var q = P(p[0], p[1], p[2]); return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" "); }
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(e);
    return e;
  }

  // floor
  var X0 = -0.45, X1 = 5 * GAP + W + 0.45, Y0 = -0.45, Y1 = YR + D + 0.55;
  el("polygon", { points: pts([[X0, Y0, 0], [X1, Y0, 0], [X1, Y1, 0], [X0, Y1, 0]]), fill: "#f4f1e8", stroke: "#e2ddcf" });
  el("polygon", { points: pts([[X0, Y1, 0], [X1, Y1, 0], [X1, Y1, -0.35], [X0, Y1, -0.35]]), fill: "#e6e0d0" });
  el("polygon", { points: pts([[X1, Y0, 0], [X1, Y1, 0], [X1, Y1, -0.35], [X1, Y0, -0.35]]), fill: "#d8d1bf" });
  for (var gx = 0; gx <= 8; gx++) {
    var xx = X0 + (X1 - X0) * gx / 8;
    el("polyline", { points: pts([[xx, Y0, 0], [xx, Y1, 0]]), stroke: "rgba(11,58,44,.08)", fill: "none" });
  }
  for (var gy = 0; gy <= 3; gy++) {
    var yy = Y0 + (Y1 - Y0) * gy / 3;
    el("polyline", { points: pts([[X0, yy, 0], [X1, yy, 0]]), stroke: "rgba(11,58,44,.08)", fill: "none" });
  }

  // bars (drawn back to front)
  var bars = [];
  function bar(x0, y0, col) {
    var g = el("g", {});
    var faces = [el("polygon", { fill: col[1] }, g), el("polygon", { fill: col[2] }, g), el("polygon", { fill: col[0] }, g)];
    return { x0: x0, y0: y0, g: g, f: faces };
  }
  function draw(b, h) {
    var x0 = b.x0, y0 = b.y0, x1 = x0 + W, y1 = y0 + D;
    b.f[0].setAttribute("points", pts([[x0, y1, 0], [x1, y1, 0], [x1, y1, h], [x0, y1, h]]));
    b.f[1].setAttribute("points", pts([[x1, y0, 0], [x1, y1, 0], [x1, y1, h], [x1, y0, h]]));
    b.f[2].setAttribute("points", pts([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]]));
  }
  var order = [];
  for (var i = 0; i < 6; i++) {
    order.push({ x: i * GAP, y: YG, h: green[i], c: C.g });
    order.push({ x: i * GAP, y: YR, h: red[i], c: C.r });
  }
  order.sort(function (a, b) { return (a.x + a.y) - (b.x + b.y); });
  order.forEach(function (o) { var b = bar(o.x, o.y, o.c); b.h = o.h; bars.push(b); });

  // month labels along the front edge
  var IS_DE = document.documentElement.lang === "de";
  var months = IS_DE ? ["M1", "M2", "M3", "M4", "M5", "M6"] : ["شهر ١", "شهر ٢", "شهر ٣", "شهر ٤", "شهر ٥", "شهر ٦"];
  months.forEach(function (m, k) {
    var p = P(k * GAP + W / 2, Y1 + 0.55, 0);
    el("text", { x: p[0], y: p[1] + 14, "text-anchor": "middle", "font-size": "12", fill: "#66746d", "font-family": "Readex Pro, sans-serif" }).textContent = m;
  });

  // annotations
  function note(x, y, z, dx, dy, txt, color) {
    var p = P(x, y, z);
    el("line", { x1: p[0], y1: p[1], x2: p[0] + dx, y2: p[1] + dy, stroke: color, "stroke-width": 1.5, "stroke-dasharray": "3 3" });
    el("circle", { cx: p[0], cy: p[1], r: 3.5, fill: color });
    var t = el("text", { x: p[0] + dx, y: p[1] + dy - 6, "text-anchor": "middle", "font-size": "13", "font-weight": "700", fill: color, stroke: "#fff", "stroke-width": 4, "paint-order": "stroke", "font-family": "Readex Pro, sans-serif" });
    t.textContent = txt;
  }
  note(3 * GAP + W / 2, YR + D, red[3] + 0.1, 120, 66, IS_DE ? "Hier hören die meisten auf" : "هنا أغلب الناس بتقف", "#c8453f");
  note(5 * GAP + W / 2, YG + D / 2, green[5] + 0.1, -60, -8, IS_DE ? "Du bleibst dran und wächst" : "بتكمّل وبتكبر", "#0e5a3d");

  // grow animation
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame(t) {
    bars.forEach(function (b, k) { draw(b, b.h * t); });
  }
  // fit the viewBox to the finished drawing
  frame(1);
  try {
    var bb = svg.getBBox(), pad = 14;
    svg.setAttribute("viewBox", [bb.x - pad, bb.y - pad, bb.width + pad * 2, bb.height + pad * 2].map(function (n) { return n.toFixed(1); }).join(" "));
  } catch (e) {}
  if (reduce) return;
  frame(0.02);
  var start = null, DUR = 1400;
  function tick(ts) {
    if (!start) start = ts;
    var p = Math.min(1, (ts - start) / DUR);
    frame(1 - Math.pow(1 - p, 3));
    if (p < 1) requestAnimationFrame(tick);
  }
  setTimeout(function () { requestAnimationFrame(tick); }, 350);

  // gentle 3D tilt following the pointer
  var card = document.getElementById("chart3dCard");
  if (card && window.matchMedia("(hover: hover)").matches) {
    card.addEventListener("mousemove", function (e) {
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = "perspective(900px) rotateY(" + (px * 10).toFixed(2) + "deg) rotateX(" + (-py * 8).toFixed(2) + "deg)";
    });
    card.addEventListener("mouseleave", function () { card.style.transform = ""; });
  }
})();
