/* Landing page: packages, sample dashboard preview, client code login, reveal + subtle 3D tilt. */
(function () {
  "use strict";
  var CFG = window.FK_CONFIG || {}, ui = FK.ui, esc = ui.esc;
  ui.bindConfig();
  document.getElementById("yr").textContent = new Date().getFullYear();

  function renderPkgs() {
    document.getElementById("pkgs").innerHTML = (CFG.packages || []).map(function (p) {
      var price = p.price ? '<div class="price">' + esc(p.price) + ' <small>' + esc(CFG.currency || "") + "</small></div>"
        : '<div class="price ask">اسأل عن السعر</div>';
      return '<div class="pkg reveal' + (p.featured ? " featured" : "") + '">' + (p.featured ? '<span class="tag">الأكثر طلبًا</span>' : "") +
        "<h3>" + esc(p.name) + '</h3><div class="dur">' + esc(p.months) + (p.months > 2 ? " شهور" : " شهر") + "</div>" + price + "<hr>" +
        "<ul>" + (p.features || []).map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" +
        '<a class="btn ' + (p.featured ? "btn-primary" : "btn-ghost") + '" target="_blank" rel="noopener" href="' +
        esc(ui.wa("أهلًا كوتش فتحي، مهتم بـ " + p.name)) + '">اشترك</a></div>';
    }).join("");
  }
  renderPkgs();

  /* Saved edits from admin.html: texts, settings, packages, photo, hidden sections */
  var SECTIONS = ["services", "about", "results", "tracking", "how", "packages", "clients", "portal", "start"];
  var hiddenNow = {}, haveClients = false;
  function applySite(site) {
    FK.applySiteConfig(site);
    var t = site.text || {};
    document.querySelectorAll("[data-k]").forEach(function (el) {
      var v = t[el.getAttribute("data-k")];
      if (typeof v === "string" && v.trim()) el.textContent = v;
    });
    if (typeof site.photo === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(site.photo)) {
      document.querySelectorAll("img[data-photo]").forEach(function (im) { im.src = site.photo; });
    }
    var hidden = site.hidden || {};
    hiddenNow = hidden;
    SECTIONS.forEach(function (id) {
      var off = !!hidden[id] || (id === "clients" && !haveClients), sec = document.getElementById(id);
      if (sec) sec.classList.toggle("hide", off);
      document.querySelectorAll('a[href="#' + id + '"]').forEach(function (a) { a.classList.toggle("hide", off); });
    });
    var so = CFG.social || {}, names = { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok" };
    document.getElementById("socials").innerHTML = Object.keys(names).filter(function (k) { return /^https:\/\//.test(so[k] || ""); })
      .map(function (k) { return '<a href="' + esc(so[k]) + '" target="_blank" rel="noopener">' + names[k] + "</a>"; }).join(" · ");
    ui.bindConfig();
    renderPkgs();
    document.querySelectorAll("#pkgs .reveal").forEach(function (el) { el.classList.add("in"); });
  }
  FK.store.getSite().then(applySite).catch(function () {});

  /* Public clients: cards chosen by the coach; each opens a page that asks for that client's password */
  function weeksSince(d) { return FK.util.weekNo(d); }
  function initials(n) { var p = String(n || "?").trim().split(/\s+/); return (p[0] || "?").charAt(0) + (p[1] ? p[1].charAt(0) : ""); }
  function renderClients(r) {
    var list = (r && r.list) || [];
    haveClients = list.length > 0;
    var off = !haveClients || !!hiddenNow.clients;
    document.getElementById("clients").classList.toggle("hide", off);
    document.querySelectorAll('a[href="#clients"]').forEach(function (a) { a.classList.toggle("hide", off); });
    if (!haveClients) return;
    document.getElementById("clTotal").textContent = "+" + Math.max(r.total || 0, list.length);
    document.getElementById("clGrid").innerHTML = list.map(function (c) {
      var g = ui.GOALS[c.goal] || ui.GOALS.cut, wk = weeksSince(c.start_date), tot = Math.max(1, Math.round((c.months || 1) * 4.35));
      var pct = Math.min(100, Math.round(wk / tot * 100));
      var ch = c.change == null ? "" : '<span class="cl-ch ' + ((c.goal === "bulk" ? c.change > 0 : c.change < 0) ? "good" : "") + '">' +
        (c.change > 0 ? "+" : "") + ui.fmt(c.change, 1) + " كجم</span>";
      return '<a class="cl-card reveal in" href="client.html?c=' + encodeURIComponent(c.id) + '">' +
        '<div class="cl-top"><span class="cl-av">' + esc(initials(c.name)) + "</span><div><b>" + esc(c.name) + "</b><small>" + esc(g.label) + "</small></div>" + ch + "</div>" +
        '<div class="bar-row"><span>الأسبوع ' + Math.min(wk, tot) + " من " + tot + "</span><span>" + pct + "%</span></div>" +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<span class="cl-lock">🔒 صفحة خاصة — بالباسورد</span></a>';
    }).join("");
  }
  if (FK.store.publicClients) FK.store.publicClients().then(renderClients).catch(function () {});

  // Illustrative dashboard preview (sample numbers, not a real client)
  var sample = { start_weight: 98, target_weight: 85, height_cm: 178, start_date: "", months: 5 };
  var cis = [97.1, 96.4, 95.9, 95.0, 94.6, 93.8, 93.3, 92.5].map(function (w, i) { return { week_no: i + 1, weight: w }; });
  document.getElementById("mock").innerHTML =
    '<div class="device-head"><div class="dots"><i></i><i></i><i></i></div><span class="status ok">مثال توضيحي</span></div>' +
    '<div class="device-kpis"><div><small>الوزن الحالي</small><b>92.5</b></div><div><small>التغيير</small><b class="down">‎-5.5</b></div><div><small>الوصول للهدف</small><b>42%</b></div></div>' +
    ui.chartSVG(sample, cis, "weight", { label: "مثال لجراف الوزن" }) +
    '<div class="bar-row" style="margin-top:1rem"><span>الأسبوع 8 من 22</span><span>42%</span></div><div class="bar"><i style="width:42%"></i></div>';

  document.getElementById("codeForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var code = document.getElementById("codeInput").value.replace(/\s+/g, "").toUpperCase();
    if (code) location.href = "client.html?code=" + encodeURIComponent(code);
  });

  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (ents) {
    ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.12 }) : null;
  document.querySelectorAll(".reveal").forEach(function (el) { io ? io.observe(el) : el.classList.add("in"); });

  // Hero: before -> after transformation chart (illustrative numbers)
  (function () {
    var svg = document.getElementById("tfChart"), stage = document.getElementById("stage");
    if (!svg) return;
    var W = 400, H = 170, P = { t: 22, b: 14, l: 6, r: 6 }, N = 21, start = 98, end = 82;
    var pts = [];
    for (var i = 0; i < N; i++) {
      var t = i / (N - 1), eased = 1 - Math.pow(1 - t, 1.6);
      var y = start - (start - end) * eased + (i && i < N - 1 ? Math.sin(i * 1.9) * 0.35 : 0);
      pts.push([P.l + t * (W - P.l - P.r), y]);
    }
    var minY = end - 3, maxY = start + 2;
    function Y(v) { return P.t + (1 - (v - minY) / (maxY - minY)) * (H - P.t - P.b); }
    pts = pts.map(function (p) { return [p[0], Y(p[1])]; });
    var d = "M" + pts[0][0] + " " + pts[0][1];
    for (var k = 0; k < pts.length - 1; k++) {
      var p0 = pts[k - 1] || pts[k], p1 = pts[k], p2 = pts[k + 1], p3 = pts[k + 2] || p2;
      d += " C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + " " + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + " " +
        (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + " " + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + " " + p2[0].toFixed(1) + " " + p2[1].toFixed(1);
    }
    var last = pts[pts.length - 1], first = pts[0], ty = Y(end);
    var grid = "";
    [0.25, 0.5, 0.75].forEach(function (f) { var gy = P.t + f * (H - P.t - P.b); grid += '<line x1="0" x2="' + W + '" y1="' + gy + '" y2="' + gy + '"/>'; });
    svg.innerHTML =
      '<defs><linearGradient id="tfA" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c9f73a" stop-opacity=".28"/><stop offset="1" stop-color="#c9f73a" stop-opacity="0"/></linearGradient></defs>' +
      '<g class="grid">' + grid + "</g>" +
      '<line class="target" x1="0" x2="' + W + '" y1="' + ty + '" y2="' + ty + '"/>' +
      '<path class="area" d="' + d + " L" + last[0] + " " + H + " L" + first[0] + " " + H + ' Z" fill="url(#tfA)"/>' +
      '<path class="line" d="' + d + '"/>' +
      '<circle class="pt pt-start" cx="' + first[0] + '" cy="' + first[1] + '" r="5"/>' +
      '<text class="pt" x="' + (first[0] + 2) + '" y="' + (first[1] - 11) + '" text-anchor="start">قبل</text>' +
      '<circle class="halo" cx="' + last[0] + '" cy="' + last[1] + '" r="5"/>' +
      '<circle class="pt pt-end" cx="' + last[0] + '" cy="' + last[1] + '" r="5.5"/>' +
      '<text class="pt lbl-end" x="' + (last[0] - 2) + '" y="' + (last[1] - 12) + '" text-anchor="end" style="fill:#c9f73a">بعد</text>';
    var line = svg.querySelector(".line");
    svg.style.setProperty("--len", Math.ceil(line.getTotalLength()) + 1);
    // count-up numbers + start animations once visible
    var played = false;
    function play() {
      if (played) return; played = true; stage.classList.add("play");
      stage.querySelectorAll("[data-count]").forEach(function (el) {
        var to = +el.getAttribute("data-count"), from = to === end ? start : to, t0 = performance.now(), dur = 2200;
        if (from === to) return;
        (function tick(now) {
          var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
          el.textContent = Math.round(from + (to - from) * e);
          if (k < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }
    if (io) new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { play(); o.disconnect(); } }).observe(stage); else play();
    // gentle 3D follow on mouse
    var scene = document.getElementById("tfScene");
    if (matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
      window.addEventListener("pointermove", function (e) {
        var x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
        scene.style.transform = "rotateY(" + (-10 + x * 10).toFixed(2) + "deg) rotateX(" + (6 - y * 8).toFixed(2) + "deg)";
      }, { passive: true });
    }
  })();

  // Results: open WhatsApp screenshots in a lightbox
  var lb = document.getElementById("lightbox");
  if (lb && lb.showModal) {
    var lbImg = lb.querySelector("img");
    document.querySelectorAll(".chat-img").forEach(function (b) {
      b.addEventListener("click", function () { var im = b.querySelector("img"); lbImg.src = im.src; lbImg.alt = im.alt; lb.showModal(); });
    });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("lb-close")) lb.close(); });
  }

  // Subtle 3D tilt + spotlight on service cards (mouse devices only)
  if (matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
    document.querySelectorAll(".tilt").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.transform = "rotateX(" + ((0.5 - y) * 7).toFixed(2) + "deg) rotateY(" + ((x - 0.5) * 9).toFixed(2) + "deg)";
        card.style.setProperty("--mx", (x * 100).toFixed(1) + "%"); card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      });
      card.addEventListener("pointerleave", function () { card.style.transform = ""; });
    });
  }
})();
