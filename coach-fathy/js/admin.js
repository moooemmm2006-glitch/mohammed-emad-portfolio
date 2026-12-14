/* Admin: the coach edits the public site (texts, settings, packages, photo, sections). Saved with FK.store.saveSite. */
(function () {
  "use strict";
  var ui = FK.ui, store = FK.store, esc = ui.esc;
  var $ = function (id) { return document.getElementById(id); };
  var DEF = JSON.parse(JSON.stringify(window.FK_CONFIG || {})); // defaults from js/config.js
  var saved = {}, draft = {}, defaults = {}; // defaults: data-k -> original text in index.html

  var SECT_NAMES = {
    nav: "القايمة اللي فوق", hero: "أول الصفحة", strip: "الشريط تحت أول الصفحة", services: "الخدمات",
    about: "عن الكوتش", results: "النتايج", tracking: "صفحة المتابعة", how: "خطوات الاشتراك",
    packages: "الباقات", clients: "عملاء الكوتش", portal: "دخول العملاء", cta: "آخر الصفحة", footer: "الفوتر"
  };
  var HIDEABLE = [["services", "الخدمات"], ["about", "عن الكوتش"], ["results", "النتايج"], ["tracking", "صفحة المتابعة"],
    ["how", "خطوات الاشتراك"], ["packages", "الباقات"], ["clients", "عملاء الكوتش"], ["portal", "دخول العملاء بالباسورد"], ["start", "آخر الصفحة (ابدأ النهارده)"]];

  function clone(o) { return JSON.parse(JSON.stringify(o || {})); }
  function norm(site) {
    site = clone(site);
    site.cfg = site.cfg || {}; site.text = site.text || {}; site.hidden = site.hidden || {};
    return site;
  }
  function cfgVal(k) { return draft.cfg[k] != null ? draft.cfg[k] : DEF[k]; }

  /* ---------------- auth ---------------- */
  function show(view) {
    ["loginView", "editView"].forEach(function (v) { $(v).classList.toggle("hide", v !== view); });
    $("logoutBtn").classList.toggle("hide", view === "loginView");
  }
  if (!FK.cloud) {
    $("demoBar").classList.remove("hide");
    $("loginHint").textContent = "وضع تجريبي: دوس دخول على طول. الإيميل والباسورد بيشتغلوا لما تربط قاعدة البيانات.";
    $("lEmail").classList.add("hide"); $("lPass").classList.add("hide");
    $("lBtn").textContent = "دخول تجريبي";
  }
  $("loginForm").addEventListener("submit", function (e) {
    e.preventDefault(); $("lErr").textContent = ""; $("lBtn").disabled = true;
    store.signIn($("lEmail").value.trim(), $("lPass").value).then(boot)
      .catch(function (err) { $("lErr").textContent = err.message === "Invalid login credentials" ? "الإيميل أو الباسورد غلط" : err.message; })
      .then(function () { $("lBtn").disabled = false; });
  });
  $("logoutBtn").addEventListener("click", function () {
    if (isDirty() && !confirm("فيه تعديلات مش محفوظة. تخرج برضه؟")) return;
    store.signOut().then(function () { show("loginView"); });
  });
  store.session().then(function (s) { if (s) boot(); else show("loginView"); })
    .catch(function () { show("loginView"); });

  function boot() {
    return Promise.all([store.getSite(), fetch("index.html", { cache: "no-store" }).then(function (r) { return r.text(); })])
      .then(function (r) {
        saved = norm(r[0]); draft = norm(saved);
        var doc = new DOMParser().parseFromString(r[1], "text/html");
        defaults = {}; var order = [];
        doc.querySelectorAll("[data-k]").forEach(function (el) {
          var k = el.getAttribute("data-k"); defaults[k] = el.textContent.trim().replace(/\s+/g, " ");
          order.push({ k: k, tag: el.tagName.toLowerCase(), cls: el.className || "" });
        });
        renderAll(order); show("editView"); updateDirty();
        return loadClients();
      });
  }

  /* ---------------- clients (saved right away, not with the site save bar) ---------------- */
  var clients = [];
  function loadClients() {
    return store.listClients().then(function (l) { clients = l || []; renderClients(); })
      .catch(function (e) {
        var m = /permission denied/i.test(e.message) ? "قاعدة البيانات محتاجة تحديث صغير: افتح Supabase ← SQL Editor وشغّل ملف supabase/schema.sql تاني." : e.message;
        $("clList").innerHTML = '<p class="hint" style="color:#ff8a8a">' + esc(m) + "</p>";
      });
  }
  function renderClients() {
    if (!clients.length) { $("clList").innerHTML = '<p class="hint">لسه مفيش عملاء. دوس «إضافة عميل».</p>'; return; }
    $("clList").innerHTML = clients.map(function (c) {
      var g = ui.GOALS[c.goal] || ui.GOALS.cut;
      return '<div class="adm-cl" data-id="' + esc(c.id) + '"><div class="adm-cl-info"><b>' + esc(c.name) + "</b><small>" + esc(g.label) +
        (c.status === "paused" ? " · متوقف" : "") + '</small></div><code class="adm-cl-pw" title="الباسورد">' + esc(c.code) + "</code>" +
        '<label class="adm-check"><input type="checkbox" data-pub' + (c.show_public ? " checked" : "") + "> يظهر في الموقع</label>" +
        '<a class="btn btn-ghost btn-sm" href="coach.html#/c/' + encodeURIComponent(c.id) + '">التفاصيل والتعديل</a></div>';
    }).join("");
  }
  $("clList").addEventListener("change", function (e) {
    var box = e.target.closest("[data-pub]"); if (!box) return;
    var id = box.closest(".adm-cl").getAttribute("data-id");
    var c = clients.filter(function (x) { return x.id === id; })[0]; if (!c) return;
    box.disabled = true;
    store.saveClient(Object.assign({}, c, { show_public: box.checked })).then(function (saved) {
      Object.assign(c, saved || { show_public: box.checked });
      ui.toast(box.checked ? "هيظهر في الموقع ✓" : "اتشال من الموقع ✓");
    }).catch(function (err) { box.checked = !box.checked; ui.toast(err.message, true); })
      .then(function () { box.disabled = false; });
  });

  /* ---------------- tabs ---------------- */
  $("tabs").addEventListener("click", function (e) {
    var b = e.target.closest(".tab"); if (!b) return;
    document.querySelectorAll("#tabs .tab").forEach(function (x) { x.classList.toggle("on", x === b); });
    document.querySelectorAll(".tpane").forEach(function (p) { p.classList.toggle("hide", p.id !== "t-" + b.getAttribute("data-t")); });
  });

  function renderAll(order) { renderBasics(); renderTexts(order); renderPkgs(); renderPhoto(); renderSections(); }

  /* ---------------- basics ---------------- */
  function renderBasics() {
    document.querySelectorAll("[data-c]").forEach(function (inp) { inp.value = cfgVal(inp.getAttribute("data-c")) == null ? "" : cfgVal(inp.getAttribute("data-c")); });
    var so = cfgVal("social") || {};
    document.querySelectorAll("[data-s]").forEach(function (inp) { inp.value = so[inp.getAttribute("data-s")] || ""; });
  }
  document.querySelectorAll("[data-c]").forEach(function (inp) {
    inp.addEventListener("input", function () {
      var k = inp.getAttribute("data-c"), v = inp.type === "number" ? (inp.value === "" ? "" : +inp.value) : inp.value.trim();
      if (v === "" || String(v) === String(DEF[k])) delete draft.cfg[k]; else draft.cfg[k] = v;
      updateDirty();
    });
  });
  document.querySelectorAll("[data-s]").forEach(function (inp) {
    inp.addEventListener("input", function () {
      var so = clone(cfgVal("social")); so[inp.getAttribute("data-s")] = inp.value.trim();
      draft.cfg.social = so; updateDirty();
    });
  });

  /* ---------------- texts ---------------- */
  function kind(o) {
    if (/kicker/.test(o.cls)) return "عنوان صغير";
    if (o.tag === "h1" || o.tag === "h2" || (o.tag === "span" && /accent|en/.test(o.cls))) return "عنوان";
    if (o.tag === "h3") return "عنوان كارت";
    if (o.tag === "p") return "فقرة";
    if (o.tag === "li") return "نقطة";
    if (o.tag === "a") return "زرار / لينك";
    if (o.tag === "figcaption") return "تعليق على صورة";
    if (o.tag === "b" || o.tag === "bdi") return "رقم / كلمة بارزة";
    return "نص";
  }
  function renderTexts(order) {
    var groups = {}, keys = [];
    order.forEach(function (o) { var g = o.k.split(".")[0]; if (!groups[g]) { groups[g] = []; keys.push(g); } groups[g].push(o); });
    $("textGroups").innerHTML = keys.map(function (g) {
      return '<details class="adm-grp" open><summary>' + esc(SECT_NAMES[g] || g) + " <small>" + groups[g].length + "</small></summary>" +
        groups[g].map(function (o) {
          var def = defaults[o.k], val = draft.text[o.k] != null ? draft.text[o.k] : def;
          var long = def.length > 60;
          var field = long ? '<textarea rows="3" data-k="' + esc(o.k) + '">' + esc(val) + "</textarea>"
            : '<input data-k="' + esc(o.k) + '" value="' + esc(val) + '">';
          return '<label class="f adm-t" data-search="' + esc(def.toLowerCase()) + '"><span>' + esc(kind(o)) +
            ' <button type="button" class="adm-undo" data-undo="' + esc(o.k) + '" title="رجّع الكلام الأصلي">↺ الأصلي</button></span>' + field + "</label>";
        }).join("") + "</details>";
    }).join("");
    markChanged();
  }
  $("textGroups").addEventListener("input", function (e) {
    var k = e.target.getAttribute("data-k"); if (!k) return;
    var v = e.target.value.trim().replace(/\s+/g, " ");
    if (!v || v === defaults[k]) delete draft.text[k]; else draft.text[k] = e.target.value.trim();
    markChanged(); updateDirty();
  });
  $("textGroups").addEventListener("click", function (e) {
    var k = e.target.getAttribute("data-undo"); if (!k) return;
    e.preventDefault(); delete draft.text[k];
    var inp = $("textGroups").querySelector('[data-k="' + k + '"]'); inp.value = defaults[k];
    markChanged(); updateDirty();
  });
  function markChanged() {
    $("textGroups").querySelectorAll(".adm-t").forEach(function (l) {
      var k = l.querySelector("[data-k]").getAttribute("data-k"); l.classList.toggle("changed", draft.text[k] != null);
    });
  }
  $("tSearch").addEventListener("input", function () {
    var q = this.value.trim().toLowerCase();
    $("textGroups").querySelectorAll(".adm-t").forEach(function (l) {
      var cur = (l.querySelector("[data-k]").value || "").toLowerCase();
      l.classList.toggle("hide", !!q && l.getAttribute("data-search").indexOf(q) < 0 && cur.indexOf(q) < 0);
    });
  });

  /* ---------------- packages ---------------- */
  function pkgs() { return clone(cfgVal("packages") || []); }
  function setPkgs(list) { draft.cfg.packages = list; updateDirty(); }
  function renderPkgs() {
    var list = pkgs();
    $("pkgList").innerHTML = list.map(function (p, i) {
      return '<div class="adm-pkg" data-i="' + i + '">' +
        '<div class="adm-pkg-h"><b>باقة ' + (i + 1) + "</b><span>" +
        '<button type="button" class="btn btn-ghost btn-sm" data-act="up"' + (i ? "" : " disabled") + '>↑</button> ' +
        '<button type="button" class="btn btn-ghost btn-sm" data-act="down"' + (i < list.length - 1 ? "" : " disabled") + '>↓</button> ' +
        '<button type="button" class="btn btn-danger btn-sm" data-act="del">حذف</button></span></div>' +
        '<div class="fgrid">' +
        '<label class="f">اسم الباقة<input data-p="name" value="' + esc(p.name || "") + '"></label>' +
        '<label class="f">المدة (شهور)<input data-p="months" type="number" min="1" max="24" value="' + esc(p.months || 1) + '"></label>' +
        '<label class="f">السعر<input data-p="price" inputmode="numeric" value="' + esc(p.price || "") + '" placeholder="اسأل عن السعر"></label>' +
        '<label class="f adm-check"><input type="checkbox" data-p="featured"' + (p.featured ? " checked" : "") + "> الأكثر طلبًا</label>" +
        "</div>" +
        '<label class="f" style="margin-top:.8rem">المميزات<textarea rows="4" data-p="features">' + esc((p.features || []).join("\n")) + "</textarea></label>" +
        "</div>";
    }).join("");
  }
  $("pkgList").addEventListener("input", function (e) {
    var f = e.target.getAttribute("data-p"); if (!f) return;
    var i = +e.target.closest(".adm-pkg").getAttribute("data-i"), list = pkgs(), p = list[i];
    if (f === "featured") p.featured = e.target.checked;
    else if (f === "months") p.months = Math.max(1, +e.target.value || 1);
    else if (f === "features") p.features = e.target.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
    else p[f] = e.target.value.trim();
    setPkgs(list);
  });
  $("pkgList").addEventListener("click", function (e) {
    var act = e.target.getAttribute("data-act"); if (!act) return;
    var i = +e.target.closest(".adm-pkg").getAttribute("data-i"), list = pkgs();
    if (act === "del") { if (!confirm("تحذف «" + (list[i].name || "الباقة") + "»؟")) return; list.splice(i, 1); }
    if (act === "up" && i > 0) list.splice(i - 1, 0, list.splice(i, 1)[0]);
    if (act === "down" && i < list.length - 1) list.splice(i + 1, 0, list.splice(i, 1)[0]);
    setPkgs(list); renderPkgs();
  });
  $("addPkg").addEventListener("click", function () {
    var list = pkgs(); list.push({ name: "باقة جديدة", months: 1, price: "", features: ["خطة تمرين", "نظام غذائي", "متابعة أسبوعية"] });
    setPkgs(list); renderPkgs();
  });

  /* ---------------- photo ---------------- */
  function renderPhoto() { $("photoPrev").src = draft.photo || "assets/coach.jpg"; }
  $("photoFile").addEventListener("change", function () {
    var f = this.files[0]; this.value = ""; if (!f) return;
    if (!/^image\//.test(f.type)) { ui.toast("الملف ده مش صورة", true); return; }
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function () {
      var W = 900, H = 1125, s = Math.min(1, W / img.width, H / img.height);
      var c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      var q = 0.85, data = c.toDataURL("image/jpeg", q);
      while (data.length > 450000 && q > 0.4) { q -= 0.1; data = c.toDataURL("image/jpeg", q); }
      draft.photo = data; renderPhoto(); updateDirty();
    };
    img.onerror = function () { ui.toast("مش قادر أقرا الصورة دي", true); };
    img.src = url;
  });
  $("photoReset").addEventListener("click", function () { delete draft.photo; renderPhoto(); updateDirty(); });

  /* ---------------- sections ---------------- */
  function renderSections() {
    $("secChecks").innerHTML = HIDEABLE.map(function (s) {
      return '<label class="adm-check"><input type="checkbox" data-sec="' + s[0] + '"' + (draft.hidden[s[0]] ? "" : " checked") + "> " + esc(s[1]) + "</label>";
    }).join("");
  }
  $("secChecks").addEventListener("change", function (e) {
    var id = e.target.getAttribute("data-sec"); if (!id) return;
    if (e.target.checked) delete draft.hidden[id]; else draft.hidden[id] = true;
    updateDirty();
  });

  /* ---------------- save ---------------- */
  function clean(d) {
    var o = clone(d);
    if (o.cfg.social) {
      Object.keys(o.cfg.social).forEach(function (k) { if (!o.cfg.social[k]) delete o.cfg.social[k]; });
      if (!Object.keys(o.cfg.social).length) delete o.cfg.social;
    }
    if (o.cfg.packages && JSON.stringify(o.cfg.packages) === JSON.stringify(DEF.packages)) delete o.cfg.packages;
    if (!o.photo) delete o.photo;
    return o;
  }
  function isDirty() { return JSON.stringify(clean(draft)) !== JSON.stringify(clean(saved)); }
  function updateDirty() {
    var d = isDirty();
    $("dirty").textContent = d ? "فيه تعديلات مش محفوظة" : "كل التعديلات محفوظة";
    $("dirty").classList.toggle("on", d); $("saveBtn").disabled = !d; $("revertBtn").disabled = !d;
  }
  function validate(o) {
    var w = o.cfg.whatsapp;
    if (w != null && !/^\d{10,15}$/.test(String(w))) return "رقم الواتساب لازم يكون أرقام بس (من 10 لـ 15 رقم) من غير + ولا مسافات.";
    var so = o.cfg.social || {};
    for (var k in so) if (!/^https:\/\/[^\s"'<>]+$/.test(so[k])) return "لينك " + k + " لازم يبدأ بـ https://";
    return "";
  }
  $("saveBtn").addEventListener("click", function () {
    var o = clean(draft), err = validate(o);
    if (err) { ui.toast(err, true); return; }
    $("saveBtn").disabled = true;
    store.saveSite(o).then(function () { saved = norm(o); draft = norm(o); updateDirty(); ui.toast("اتحفظ ✓ افتح الموقع وشوف التعديل"); })
      .catch(function (e) { ui.toast("ماتحفظش: " + e.message, true); updateDirty(); });
  });
  $("revertBtn").addEventListener("click", function () {
    if (!confirm("تلغي كل التعديلات اللي ما اتحفظتش؟")) return;
    draft = norm(saved); boot();
  });
  window.addEventListener("beforeunload", function (e) { if ($("editView").classList.contains("hide") || !isDirty()) return; e.preventDefault(); e.returnValue = ""; });
})();
