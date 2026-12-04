/* Landing page: packages, sample tracking preview, client code login, scroll reveal. */
(function () {
  "use strict";
  var CFG = window.FK_CONFIG || {}, ui = FK.ui, esc = ui.esc;
  ui.bindConfig();
  document.getElementById("yr").textContent = new Date().getFullYear();

  document.getElementById("pkgs").innerHTML = (CFG.packages || []).map(function (p) {
    var price = p.price ? '<div class="price">' + esc(p.price) + ' <small>' + esc(CFG.currency || "") + "</small></div>"
      : '<div class="price ask grad-text">اسأل عن السعر</div>';
    return '<div class="pkg reveal' + (p.featured ? " featured" : "") + '">' + (p.featured ? '<span class="tag">الأكثر طلبًا</span>' : "") +
      "<h3>" + esc(p.name) + '</h3><div class="dur">' + esc(p.months) + (p.months > 2 ? " شهور" : " شهر") + "</div>" + price +
      "<ul>" + (p.features || []).map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" +
      '<a class="btn ' + (p.featured ? "btn-fire" : "btn-ghost") + '" target="_blank" rel="noopener" href="' +
      esc(ui.wa("أهلًا كوتش فتحي 👋 مهتم بـ " + p.name)) + '">اشترك</a></div>';
  }).join("");

  // Illustrative preview chart (sample numbers, not a real client)
  var sample = { start_weight: 98, target_weight: 85, height_cm: 178, start_date: "", months: 5 };
  var cis = [97.1, 96.4, 95.9, 95.0, 94.6, 93.8, 93.3, 92.5].map(function (w, i) { return { week_no: i + 1, weight: w }; });
  document.getElementById("mock").innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.8rem"><b>📉 جراف الوزن</b><span class="status ok">مثال توضيحي</span></div>' +
    ui.chartSVG(sample, cis, "weight", { label: "مثال لجراف الوزن" }) +
    '<div class="bar-row" style="margin-top:1rem"><span>الوصول للهدف</span><span>42%</span></div><div class="bar"><i style="width:42%"></i></div>';

  document.getElementById("codeForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var code = document.getElementById("codeInput").value.replace(/\s+/g, "").toUpperCase();
    if (code) location.href = "client.html?code=" + encodeURIComponent(code);
  });

  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (ents) {
    ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.12 }) : null;
  document.querySelectorAll(".reveal").forEach(function (el) { io ? io.observe(el) : el.classList.add("in"); });
})();
