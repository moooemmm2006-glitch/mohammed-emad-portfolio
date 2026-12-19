/* Dranbleiben — small SVG chart kit (no libraries): isometric 3D bars, 3D stairs,
   radar, habit-strength curve and forgetting curve. Used by the challenge, the home page
   and the achievements tab. */
window.DBV = (function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var FONT = "Readex Pro, IBM Plex Sans Arabic, sans-serif";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(parent, x, y, s, a) {
    a = a || {};
    var t = el("text", {
      x: x, y: y, "text-anchor": a.anchor || "middle", "font-size": a.size || 12, "font-weight": a.weight || 600,
      fill: a.fill || "#66746d", "font-family": a.font || FONT, direction: a.dir || "ltr",
      stroke: a.halo ? "#fff" : null, "stroke-width": a.halo ? 4 : null, "paint-order": a.halo ? "stroke" : null
    }, parent);
    t.textContent = s;
    return t;
  }
  function clear(svg) { while (svg.firstChild) svg.removeChild(svg.firstChild); }
  function fit(svg, pad) {
    try {
      var bb = svg.getBBox(); pad = pad == null ? 12 : pad;
      if (bb.width && bb.height) svg.setAttribute("viewBox", [bb.x - pad, bb.y - pad, bb.width + pad * 2, bb.height + pad * 2].map(function (n) { return n.toFixed(1); }).join(" "));
    } catch (e) {}
  }
  function animate(dur, fn, delay) {
    if (reduce) { fn(1); return; }
    fn(0.001);
    var start = null;
    function tick(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      fn(1 - Math.pow(1 - p, 3));
      if (p < 1) requestAnimationFrame(tick);
    }
    setTimeout(function () { requestAnimationFrame(tick); }, delay || 0);
  }
  function whenVisible(node, fn) {
    if (!("IntersectionObserver" in window)) { fn(); return; }
    var io = new IntersectionObserver(function (en) {
      if (en.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); }
    }, { threshold: 0.25 });
    io.observe(node);
  }
  function ar(n) { if (document.documentElement.lang === "de") return String(n); return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }

  /* ---------- isometric helpers ---------- */
  function iso(S, CX, CY) {
    var P = function (x, y, z) { return [CX + (y - x) * 0.866 * S, CY + (x + y) * 0.5 * S - z * S]; };
    return {
      P: P,
      pts: function (a) { return a.map(function (p) { var q = P(p[0], p[1], p[2]); return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" "); }
    };
  }
  var PAL = {
    done: ["#b5efcf", "#1fa36a", "#0e5a3d"],
    part: ["#fbe3a0", "#e9b235", "#a87a12"],
    todo: ["#f1eee4", "#ddd7c6", "#c4bca7"],
    lock: ["#f6f4ee", "#e9e5da", "#d9d3c4"],
    gold: ["#fde7a6", "#f2c14e", "#b98a1c"]
  };
  function box(g, I, x0, y0, W, Dp) {
    var f = [el("polygon", {}, g), el("polygon", {}, g), el("polygon", {}, g)];
    return {
      set: function (h, col) {
        var x1 = x0 + W, y1 = y0 + Dp;
        f[0].setAttribute("points", I.pts([[x0, y1, 0], [x1, y1, 0], [x1, y1, h], [x0, y1, h]])); f[0].setAttribute("fill", col[1]);
        f[1].setAttribute("points", I.pts([[x1, y0, 0], [x1, y1, 0], [x1, y1, h], [x1, y0, h]])); f[1].setAttribute("fill", col[2]);
        f[2].setAttribute("points", I.pts([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]])); f[2].setAttribute("fill", col[0]);
      }
    };
  }

  /* 3D bars, one per day. o = { values:[0..1], states:["done"|"part"|"todo"|"lock"], labels:[], today: index, hMax } */
  function isoBars(svg, o) {
    clear(svg);
    var n = o.values.length, I = iso(30, 300, 90), W = 0.95, Dp = 0.95, GAP = 1.32, H = o.hMax || 3.6;
    var root = el("g", {}, svg);
    var X0 = -0.5, X1 = (n - 1) * GAP + W + 0.5, Y0 = -0.5, Y1 = Dp + 0.5;
    el("polygon", { points: I.pts([[X0, Y0, 0], [X1, Y0, 0], [X1, Y1, 0], [X0, Y1, 0]]), fill: "#f4f1e8", stroke: "#e2ddcf" }, root);
    el("polygon", { points: I.pts([[X0, Y1, 0], [X1, Y1, 0], [X1, Y1, -0.3], [X0, Y1, -0.3]]), fill: "#e6e0d0" }, root);
    el("polygon", { points: I.pts([[X1, Y0, 0], [X1, Y1, 0], [X1, Y1, -0.3], [X1, Y0, -0.3]]), fill: "#d8d1bf" }, root);
    var bars = [];
    for (var i = 0; i < n; i++) {
      var g = el("g", { "class": "iso-bar" }, root);
      var st = o.states[i] || "todo";
      bars.push({ b: box(g, I, i * GAP, 0, W, Dp), h: 0.18 + (o.values[i] || 0) * H, col: PAL[st] || PAL.todo, i: i, st: st });
    }
    var labels = el("g", {}, svg);
    for (var k = 0; k < n; k++) {
      var p = I.P(k * GAP + W / 2, Y1 + 0.55, 0);
      text(labels, p[0], p[1] + 12, o.labels ? o.labels[k] : String(k + 1), { size: 12, fill: k === o.today ? "#0b3a2c" : "#66746d", weight: k === o.today ? 700 : 600 });
    }
    var tops = el("g", {}, svg);
    bars.forEach(function (b) { b.b.set(b.h, b.col); });
    bars.forEach(function (b) {
      var tp = I.P(b.i * GAP + W / 2, Dp / 2, b.h);
      b.t = text(tops, tp[0], tp[1] - 10, b.st === "lock" ? "🔒" : Math.round((o.values[b.i] || 0) * 100) + "%", { size: 12, fill: b.st === "done" ? "#0e5a3d" : "#66746d", halo: true, weight: 700 });
      if (b.i === o.today) {
        var tp2 = I.P(b.i * GAP + W / 2, Dp / 2, b.h);
        text(tops, tp2[0], tp2[1] - 28, document.documentElement.lang === "de" ? "Heute" : "النهارده", { size: 11, fill: "#b98a1c", halo: true, weight: 700 });
      }
    });
    fit(svg, 10);
    whenVisible(svg, function () {
      animate(1100, function (t) {
        bars.forEach(function (b) {
          var h = Math.max(0.05, b.h * t);
          b.b.set(h, b.col);
          var tp = I.P(b.i * GAP + W / 2, Dp / 2, h);
          b.t.setAttribute("y", (tp[1] - 10).toFixed(1));
        });
      }, 120);
    });
  }

  /* 3D stairs: 7 steps rising away from the viewer, a number on each step, a flag on the last one */
  function stairs(svg, o) {
    o = o || {};
    clear(svg);
    var n = o.steps || 7, I = iso(34, 300, 60), W = 1.15, Dp = 2.2;
    var root = el("g", {}, svg);
    var X1 = n * W + 0.6;
    el("polygon", { points: I.pts([[-0.6, -0.6, 0], [X1, -0.6, 0], [X1, Dp + 0.6, 0], [-0.6, Dp + 0.6, 0]]), fill: "rgba(255,255,255,.06)", stroke: "rgba(255,255,255,.14)" }, root);
    var steps = [];
    // day k sits at x = (n-1-k)*W, so day 7 (tallest) is at the back; draw back to front
    for (var k = n - 1; k >= 0; k--) {
      steps.push({ b: box(el("g", {}, root), I, (n - 1 - k) * W, 0, W, Dp), h: 0.42 * (k + 1), col: k === n - 1 ? PAL.gold : PAL.done, k: k });
    }
    steps.forEach(function (s) { s.b.set(s.h, s.col); });
    var lab = el("g", {}, svg);
    steps.forEach(function (s) {
      var p = I.P((n - 1 - s.k) * W + W / 2, Dp / 2, s.h);
      s.t = text(lab, p[0], p[1] + 6, ar(s.k + 1), { size: 17, fill: "#0b3a2c", weight: 700 });
    });
    var last = steps[0];
    var top = I.P(W / 2, Dp / 2, last.h);
    var flag = el("g", { transform: "translate(" + top[0].toFixed(1) + "," + (top[1] - 10).toFixed(1) + ")" }, svg);
    el("line", { x1: 0, y1: 0, x2: 0, y2: -58, stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round" }, flag);
    el("path", { d: "M0 -58 L34 -48 L0 -38 Z", fill: "#f2c14e" }, flag);
    text(flag, 0, -66, o.flag || "🏆", { size: 18 });
    var st = I.P(n * W - W / 2, Dp + 0.9, 0);
    text(svg, st[0], st[1] + 10, document.documentElement.lang === "de" ? "Heute" : "النهارده", { size: 13, fill: "#8fe0b5", weight: 700 });
    fit(svg, 14);
    whenVisible(svg, function () {
      animate(1400, function (t) {
        steps.forEach(function (s) {
          var local = Math.min(1, Math.max(0, t * 1.7 - s.k * 0.1));
          var h = Math.max(0.04, s.h * local);
          s.b.set(h, s.col);
          var p = I.P((n - 1 - s.k) * W + W / 2, Dp / 2, h);
          s.t.setAttribute("y", (p[1] + 6).toFixed(1));
          s.t.style.opacity = local > 0.6 ? "1" : "0";
        });
        flag.style.opacity = t > 0.85 ? String((t - 0.85) / 0.15) : "0";
      }, 150);
    });
  }

  /* radar. o = { axes:[{label, v:0..1}] } */
  function radar(svg, o) {
    clear(svg);
    var cx = 170, cy = 150, R = 105, n = o.axes.length;
    function pt(i, r) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }
    var g = el("g", {}, svg);
    [0.25, 0.5, 0.75, 1].forEach(function (k) {
      var ps = []; for (var i = 0; i < n; i++) ps.push(pt(i, R * k).map(function (v) { return v.toFixed(1); }).join(","));
      el("polygon", { points: ps.join(" "), fill: k === 1 ? "#faf8f2" : "none", stroke: "#e5e1d6", "stroke-width": 1 }, g);
    });
    for (var i = 0; i < n; i++) { var e = pt(i, R); el("line", { x1: cx, y1: cy, x2: e[0], y2: e[1], stroke: "#e5e1d6" }, g); }
    var poly = el("polygon", { fill: "rgba(29,115,87,.22)", stroke: "#1d7357", "stroke-width": 2.5, "stroke-linejoin": "round" }, g);
    var dots = o.axes.map(function () { return el("circle", { r: 4.5, fill: "#0b3a2c", stroke: "#fff", "stroke-width": 2 }, g); });
    o.axes.forEach(function (a, i) {
      var p = pt(i, R + 26);
      text(g, p[0], p[1] + 4, a.label, { size: 12.5, fill: "#10201a", weight: 700, font: "Readex Pro, sans-serif" });
      text(g, p[0], p[1] + 19, Math.round(a.v * 100) + "%", { size: 11, fill: "#1d7357" });
    });
    function draw(t) {
      var ps = o.axes.map(function (a, i) { return pt(i, R * Math.max(0.04, a.v) * t); });
      poly.setAttribute("points", ps.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "));
      ps.forEach(function (p, i) { dots[i].setAttribute("cx", p[0].toFixed(1)); dots[i].setAttribute("cy", p[1].toFixed(1)); });
    }
    draw(1);
    fit(svg, 8);
    whenVisible(svg, function () { animate(900, draw, 100); });
  }

  /* line-chart frame */
  function frame(svg, o) {
    var W = 520, H = 250, L = 44, Rm = 16, T = 18, B = 40;
    var g = el("g", {}, svg);
    var x = function (v) { return L + (W - L - Rm) * (v - o.x0) / (o.x1 - o.x0); };
    var y = function (v) { return T + (H - T - B) * (1 - (v - o.y0) / (o.y1 - o.y0)); };
    (o.yTicks || []).forEach(function (v) {
      el("line", { x1: L, x2: W - Rm, y1: y(v), y2: y(v), stroke: "#eeebe2" }, g);
      text(g, L - 8, y(v) + 4, v + "%", { anchor: "end", size: 10.5 });
    });
    (o.xTicks || []).forEach(function (v) { text(g, x(v), H - B + 18, o.xFmt ? o.xFmt(v) : v, { size: 10.5 }); });
    el("line", { x1: L, x2: W - Rm, y1: y(o.y0), y2: y(o.y0), stroke: "#cfc9b9" }, g);
    if (o.xLabel) text(g, (L + W - Rm) / 2, H - 6, o.xLabel, { size: 11, fill: "#9aa59f" });
    return { g: g, x: x, y: y, W: W, H: H, L: L, R: Rm, T: T, B: B };
  }
  function path(fn, x0, x1, steps, X, Y) {
    var d = "";
    for (var i = 0; i <= steps; i++) { var v = x0 + (x1 - x0) * i / steps; d += (i ? "L" : "M") + X(v).toFixed(1) + "," + Y(fn(v)).toFixed(1); }
    return d;
  }
  function drawIn(p, dur, delay) {
    if (reduce || !p.getTotalLength) return;
    var len = p.getTotalLength();
    p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
    p.getBoundingClientRect();
    setTimeout(function () { p.style.transition = "stroke-dashoffset " + dur + "ms cubic-bezier(.2,.8,.2,1)"; p.style.strokeDashoffset = "0"; }, delay || 0);
  }
  var uid = 0;

  /* Habit strength (Lally et al., 2010): automaticity rises fast at first, then levels off.
     Modelled as 1 - e^(-t/22) so that ~95% is reached around day 66 (the study's average). */
  function habit(svg, o) {
    o = o || {};
    clear(svg);
    var f = frame(svg, { x0: 0, x1: 70, y0: 0, y1: 100, yTicks: [0, 25, 50, 75, 100], xTicks: [0, 7, 21, 42, 66], xFmt: function (v) { return "يوم " + ar(v); }, xLabel: "" });
    var A = function (t) { return 100 * (1 - Math.exp(-t / 22)); };
    var id = "hg" + (++uid);
    var defs = el("defs", {}, svg);
    var lg = el("linearGradient", { id: id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: "0", "stop-color": "#1fa36a", "stop-opacity": ".28" }, lg);
    el("stop", { offset: "1", "stop-color": "#1fa36a", "stop-opacity": "0" }, lg);
    el("path", { d: path(A, 0, 70, 70, f.x, f.y) + "L" + f.x(70) + "," + f.y(0) + "L" + f.x(0) + "," + f.y(0) + "Z", fill: "url(#" + id + ")" }, f.g);
    el("rect", { x: f.x(0), y: f.T, width: f.x(7) - f.x(0), height: f.y(0) - f.T, fill: "rgba(242,193,78,.16)" }, f.g);
    text(f.g, (f.x(0) + f.x(7)) / 2, f.T + 14, "التحدي", { size: 10.5, fill: "#b98a1c", weight: 700 });
    var line = el("path", { d: path(A, 0, 70, 70, f.x, f.y), fill: "none", stroke: "#1d7357", "stroke-width": 3, "stroke-linecap": "round" }, f.g);
    var hot = el("path", { d: path(A, 0, 7, 14, f.x, f.y), fill: "none", stroke: "#e2aa2c", "stroke-width": 5, "stroke-linecap": "round" }, f.g);
    el("circle", { cx: f.x(66), cy: f.y(A(66)), r: 5, fill: "#0b3a2c" }, f.g);
    text(f.g, f.x(58), f.y(A(66)) + 24, "العادة بقت تلقائية", { size: 11.5, fill: "#0b3a2c", halo: true, weight: 700 });
    if (o.you != null) {
      var yd = Math.max(0, Math.min(7, o.you));
      var c = el("g", {}, f.g);
      el("circle", { cx: f.x(yd), cy: f.y(A(yd)), r: 8, fill: "#f2c14e", stroke: "#fff", "stroke-width": 3 }, c);
      text(c, f.x(yd) + 12, f.y(A(yd)) - 10, "إنت هنا", { anchor: "start", size: 12, fill: "#0b3a2c", halo: true, weight: 700 });
    } else {
      el("circle", { cx: f.x(7), cy: f.y(A(7)), r: 6, fill: "#f2c14e", stroke: "#fff", "stroke-width": 2.5 }, f.g);
      text(f.g, f.x(7) + 12, f.y(A(7)) + 4, "أول أسبوع = " + ar(Math.round(A(7))) + "٪ من الطريق", { anchor: "start", size: 11.5, fill: "#0b3a2c", halo: true, weight: 700 });
    }
    whenVisible(svg, function () { drawIn(line, 1400, 0); drawIn(hot, 700, 200); });
  }

  /* Forgetting curve (Ebbinghaus): memory fades fast without review; short daily reviews reset it. */
  function forgetting(svg) {
    clear(svg);
    var f = frame(svg, { x0: 0, x1: 7, y0: 0, y1: 100, yTicks: [0, 50, 100], xTicks: [0, 1, 2, 3, 4, 5, 6, 7], xFmt: function (v) { return v ? "يوم " + ar(v) : "النهارده"; } });
    var noRev = function (t) { return 100 * Math.exp(-t / 1.4); };
    var reviews = [1, 2, 3, 4, 5, 6];
    var withRev = function (t) {
      var last = 0, k = 0;
      reviews.forEach(function (r) { if (t >= r) { last = r; k++; } });
      var s = 1.4 * Math.pow(1.9, k);
      return 100 * Math.exp(-(t - last) / s);
    };
    var dRev = "";
    for (var i = 0; i <= 140; i++) { var t = 7 * i / 140; dRev += (i ? "L" : "M") + f.x(t).toFixed(1) + "," + f.y(withRev(t)).toFixed(1); }
    var a = el("path", { d: path(noRev, 0, 7, 70, f.x, f.y), fill: "none", stroke: "#d6544d", "stroke-width": 3, "stroke-dasharray": "6 5", "stroke-linecap": "round" }, f.g);
    var b = el("path", { d: dRev, fill: "none", stroke: "#1d7357", "stroke-width": 3, "stroke-linejoin": "round" }, f.g);
    text(f.g, f.x(2.2), f.y(noRev(2.2)) + 22, "من غير مراجعة", { size: 11.5, fill: "#c8453f", halo: true, weight: 700 });
    text(f.g, f.x(5.6), f.y(withRev(5.6)) - 12, "مع ٣٠ دقيقة كل يوم", { size: 11.5, fill: "#0e5a3d", halo: true, weight: 700 });
    whenVisible(svg, function () { drawIn(a, 1200, 0); drawIn(b, 1600, 250); });
  }

  return { isoBars: isoBars, stairs: stairs, radar: radar, habit: habit, forgetting: forgetting, ar: ar };
})();
