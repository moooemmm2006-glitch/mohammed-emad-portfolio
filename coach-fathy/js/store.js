/* Coach Fathy Khaled — data layer.
   Two backends with the same API:
   - Local (demo): localStorage on this device, seeded with sample clients.
   - Supabase: shared cloud data. Coach signs in; clients reach their page with a secret code
     through two security-definer RPCs (see supabase/schema.sql). */
window.FK = window.FK || {};
(function (FK) {
  "use strict";
  var CFG = window.FK_CONFIG || {};
  var CLOUD = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);

  /* ---------------- helpers ---------------- */
  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "id-" + Date.now().toString(36) + Math.random().toString(36).slice(2);
  }
  function newCode() {
    var abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", out = "", buf = new Uint32Array(8);
    crypto.getRandomValues(buf);
    for (var i = 0; i < 8; i++) out += abc[buf[i] % abc.length];
    return out;
  }
  function isoDate(d) {
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function parseDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || "");
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function weekNo(startDate, onDate) {
    var s = parseDate(startDate); if (!s) return 1;
    var d = onDate ? parseDate(onDate) : new Date();
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.max(1, Math.floor((d - s) / 86400000 / 7) + 1);
  }
  FK.util = { uid: uid, newCode: newCode, isoDate: isoDate, parseDate: parseDate, weekNo: weekNo };
  FK.cloud = CLOUD;

  /* ---------------- local (demo) backend ---------------- */
  var KEY = "fk_coach_db_v1", SITE_KEY = "fk_site_v1";
  function loadDB() {
    try { var raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) {}
    var db = seed(); saveDB(db); return db;
  }
  function saveDB(db) { localStorage.setItem(KEY, JSON.stringify(db)); }
  function sortDaily(list) { return list.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }); }
  function sortCheckins(list) { return list.sort(function (a, b) { return a.week_no - b.week_no; }); }
  // What the public "clients" section may show: no full name, no weights — only the change.
  function publicCard(c, checkins) {
    var mine = sortCheckins(checkins.filter(function (k) { return k.client_id === c.id && k.weight != null; }));
    var last = mine.length ? mine[mine.length - 1].weight : null;
    var nm = String(c.public_name || "").trim() || String(c.name || "").trim().split(/\s+/)[0];
    return { id: c.id, name: nm, goal: c.goal, start_date: c.start_date, months: c.months,
      change: last != null && c.start_weight != null ? Math.round((last - c.start_weight) * 10) / 10 : null };
  }

  var Local = {
    mode: "local",
    session: function () { return Promise.resolve(sessionStorage.getItem("fk_demo_in") ? { email: "demo" } : null); },
    signIn: function () { sessionStorage.setItem("fk_demo_in", "1"); return Promise.resolve({ email: "demo" }); },
    signOut: function () { sessionStorage.removeItem("fk_demo_in"); return Promise.resolve(); },
    listClients: function () { return Promise.resolve(loadDB().clients.slice()); },
    listAllCheckins: function () { return Promise.resolve(loadDB().checkins.slice()); },
    saveClient: function (c) {
      var db = loadDB();
      c.code = String(c.code || "").replace(/\s+/g, "").toUpperCase() || newCode();
      if (c.code.length < 6) return Promise.reject(new Error("الباسورد لازم يكون 6 حروف أو أرقام على الأقل."));
      if (db.clients.some(function (x) { return x.code === c.code && x.id !== c.id; })) return Promise.reject(new Error("الباسورد ده مستخدم لعميل تاني. اختار واحد تاني."));
      if (!c.id) { c.id = uid(); c.created_at = new Date().toISOString(); db.clients.push(c); }
      else db.clients = db.clients.map(function (x) { return x.id === c.id ? c : x; });
      saveDB(db); return Promise.resolve(c);
    },
    deleteClient: function (id) {
      var db = loadDB();
      db.clients = db.clients.filter(function (x) { return x.id !== id; });
      db.checkins = db.checkins.filter(function (x) { return x.client_id !== id; });
      db.daily = (db.daily || []).filter(function (x) { return x.client_id !== id; });
      saveDB(db); return Promise.resolve();
    },
    listCheckins: function (clientId) {
      return Promise.resolve(sortCheckins(loadDB().checkins.filter(function (x) { return x.client_id === clientId; })));
    },
    saveCheckin: function (ci) {
      var db = loadDB();
      var ex = db.checkins.filter(function (x) { return x.client_id === ci.client_id && x.week_no === ci.week_no; })[0];
      if (ex) { Object.assign(ex, ci); ci = ex; }
      else { ci.id = ci.id || uid(); db.checkins.push(ci); }
      saveDB(db); return Promise.resolve(ci);
    },
    deleteCheckin: function (id) {
      var db = loadDB();
      db.checkins = db.checkins.filter(function (x) { return x.id !== id; });
      saveDB(db); return Promise.resolve();
    },
    portal: function (code) {
      var db = loadDB();
      var c = db.clients.filter(function (x) { return x.code === String(code).toUpperCase(); })[0];
      if (!c) return Promise.resolve(null);
      var pub = Object.assign({}, c); delete pub.private_notes; delete pub.phone;
      return Promise.resolve({ client: pub, checkins: sortCheckins(db.checkins.filter(function (x) { return x.client_id === c.id; })) });
    },
    portalCheckin: function (code, data) {
      var db = loadDB();
      var c = db.clients.filter(function (x) { return x.code === String(code).toUpperCase(); })[0];
      if (!c) return Promise.reject(new Error("كود غير صحيح"));
      var ci = Object.assign({}, data, { client_id: c.id, week_no: weekNo(c.start_date), date: isoDate(new Date()), source: "client" });
      var ex = db.checkins.filter(function (x) { return x.client_id === c.id && x.week_no === ci.week_no; })[0];
      if (ex) { var note = ex.coach_note; Object.assign(ex, ci); ex.coach_note = note; }
      else { ci.id = uid(); db.checkins.push(ci); }
      saveDB(db); return Promise.resolve();
    },
    portalDaily: function (code) {
      var db = loadDB();
      var c = db.clients.filter(function (x) { return x.code === String(code).toUpperCase(); })[0];
      if (!c) return Promise.resolve([]);
      return Promise.resolve(sortDaily((db.daily || []).filter(function (x) { return x.client_id === c.id; })).slice(0, 30));
    },
    portalDailySave: function (code, data) {
      var db = loadDB(); db.daily = db.daily || [];
      var c = db.clients.filter(function (x) { return x.code === String(code).toUpperCase(); })[0];
      if (!c) return Promise.reject(new Error("كود غير صحيح"));
      var row = Object.assign({}, data, { client_id: c.id, date: data.date || isoDate(new Date()), updated_at: new Date().toISOString() });
      delete row.name;
      var ex = db.daily.filter(function (x) { return x.client_id === c.id && x.date === row.date; })[0];
      if (ex) Object.assign(ex, row); else { row.id = uid(); row.created_at = row.updated_at; db.daily.push(row); }
      saveDB(db); return Promise.resolve();
    },
    listDaily: function (clientId) {
      return Promise.resolve(sortDaily((loadDB().daily || []).filter(function (x) { return x.client_id === clientId; })));
    },
    publicClients: function () {
      var db = loadDB();
      var list = db.clients.filter(function (c) { return c.show_public; }).map(function (c) { return publicCard(c, db.checkins); });
      return Promise.resolve({ total: db.clients.filter(function (c) { return c.status !== "paused"; }).length, list: list });
    },
    getSite: function () {
      try { return Promise.resolve(JSON.parse(localStorage.getItem(SITE_KEY)) || {}); } catch (e) { return Promise.resolve({}); }
    },
    saveSite: function (d) { localStorage.setItem(SITE_KEY, JSON.stringify(d)); return Promise.resolve(d); },
    reset: function () { localStorage.removeItem(KEY); },
    exportJSON: function () { return JSON.stringify(loadDB(), null, 2); },
    importJSON: function (txt) {
      var db = JSON.parse(txt);
      if (!db || !Array.isArray(db.clients) || !Array.isArray(db.checkins)) throw new Error("ملف غير صالح");
      saveDB(db);
    }
  };

  /* ---------------- Supabase backend (plain fetch, no SDK) ---------------- */
  var SB = (CFG.supabaseUrl || "").replace(/\/+$/, "");
  var AKEY = CFG.supabaseAnonKey;
  var SKEY = "fk_sb_session";
  function getSess() { try { return JSON.parse(localStorage.getItem(SKEY)); } catch (e) { return null; } }
  function setSess(s) { if (s) localStorage.setItem(SKEY, JSON.stringify(s)); else localStorage.removeItem(SKEY); }
  function storeAuth(r) {
    var s = { access_token: r.access_token, refresh_token: r.refresh_token,
      expires_at: Date.now() + (r.expires_in || 3600) * 1000, email: r.user && r.user.email, uid: r.user && r.user.id };
    setSess(s); return s;
  }
  function authFetch(path, body) {
    return fetch(SB + "/auth/v1/" + path, {
      method: "POST", headers: { apikey: AKEY, "Content-Type": "application/json" }, body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw new Error(j.error_description || j.msg || j.message || "فشل تسجيل الدخول");
        return j;
      });
    });
  }
  function token() {
    var s = getSess();
    if (!s) return Promise.resolve(null);
    if (s.expires_at - Date.now() > 60000) return Promise.resolve(s.access_token);
    return authFetch("token?grant_type=refresh_token", { refresh_token: s.refresh_token })
      .then(function (r) { return storeAuth(r).access_token; })
      .catch(function () { setSess(null); return null; });
  }
  function api(method, path, body, extraHeaders) {
    return token().then(function (t) {
      var h = { apikey: AKEY, "Content-Type": "application/json", Authorization: "Bearer " + (t || AKEY) };
      Object.keys(extraHeaders || {}).forEach(function (k) { h[k] = extraHeaders[k]; });
      return fetch(SB + "/rest/v1/" + path, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined });
    }).then(function (r) {
      if (r.status === 204) return null;
      return r.text().then(function (txt) {
        var j = txt ? JSON.parse(txt) : null;
        if (!r.ok) throw new Error((j && (j.message || j.hint)) || ("خطأ " + r.status));
        return j;
      });
    });
  }
  var CLIENT_COLS = ["id", "code", "name", "phone", "gender", "age", "height_cm", "start_date", "months", "goal",
    "start_weight", "target_weight", "start_waist", "start_chest", "start_arm", "start_hips", "start_fat",
    "activity", "status", "training_plan", "meals_plan", "tips", "calories", "protein", "carbs", "fats", "private_notes", "show_public", "public_name",
    "diet_pdf", "diet_pdf_name", "workout_pdf", "workout_pdf_name"];
  var CI_COLS = ["id", "client_id", "week_no", "date", "weight", "waist", "chest", "arm", "hips", "body_fat",
    "workouts", "adherence", "energy", "sleep", "client_note", "coach_note", "source"];
  function pick(o, cols) { var r = {}; cols.forEach(function (k) { if (o[k] !== undefined) r[k] = o[k] === "" ? null : o[k]; }); return r; }

  var Cloud = {
    mode: "cloud",
    session: function () { return token().then(function (t) { return t ? getSess() : null; }); },
    signIn: function (email, password) {
      return authFetch("token?grant_type=password", { email: email, password: password }).then(storeAuth);
    },
    signOut: function () { setSess(null); return Promise.resolve(); },
    listClients: function () { return api("GET", "clients?select=*&order=created_at.asc"); },
    listAllCheckins: function () { return api("GET", "checkins?select=*&order=week_no.asc"); },
    saveClient: function (c) {
      var row = pick(c, CLIENT_COLS);
      if (!row.id) delete row.id;
      row.code = String(row.code || "").replace(/\s+/g, "").toUpperCase() || newCode();
      if (row.code.length < 6) return Promise.reject(new Error("الباسورد لازم يكون 6 حروف أو أرقام على الأقل."));
      return api("POST", "clients?on_conflict=id", row, { Prefer: "resolution=merge-duplicates,return=representation" })
        .then(function (r) { return r[0]; })
        .catch(function (e) {
          if (/duplicate|code_key|unique/i.test(e.message)) throw new Error("الباسورد ده مستخدم لعميل تاني. اختار واحد تاني.");
          if (/show_public|public_name|column/i.test(e.message)) throw new Error("لازم تشغّل تحديث قاعدة البيانات الأول (supabase/schema.sql).");
          throw e;
        });
    },
    deleteClient: function (id) { return api("DELETE", "clients?id=eq." + encodeURIComponent(id)); },
    listCheckins: function (clientId) {
      return api("GET", "checkins?select=*&client_id=eq." + encodeURIComponent(clientId) + "&order=week_no.asc");
    },
    saveCheckin: function (ci) {
      var row = pick(ci, CI_COLS); delete row.id;
      return api("POST", "checkins?on_conflict=client_id,week_no", row, { Prefer: "resolution=merge-duplicates,return=representation" })
        .then(function (r) { return r[0]; });
    },
    deleteCheckin: function (id) { return api("DELETE", "checkins?id=eq." + encodeURIComponent(id)); },
    portal: function (code) {
      return fetch(SB + "/rest/v1/rpc/portal_get", {
        method: "POST", headers: { apikey: AKEY, Authorization: "Bearer " + AKEY, "Content-Type": "application/json" },
        body: JSON.stringify({ p_code: String(code).toUpperCase() })
      }).then(function (r) { if (!r.ok) throw new Error("تعذّر الاتصال"); return r.json(); });
    },
    portalCheckin: function (code, data) {
      return fetch(SB + "/rest/v1/rpc/portal_checkin", {
        method: "POST", headers: { apikey: AKEY, Authorization: "Bearer " + AKEY, "Content-Type": "application/json" },
        body: JSON.stringify({ p_code: String(code).toUpperCase(), p_data: data })
      }).then(function (r) {
        if (!r.ok) return r.json().then(function (j) { throw new Error(j.message || "تعذّر الإرسال"); });
      });
    }
  };

  /* ---------- daily follow-up ---------- */
  function rpc(name, body) {
    return fetch(SB + "/rest/v1/rpc/" + name, {
      method: "POST", headers: { apikey: AKEY, Authorization: "Bearer " + AKEY, "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.text().then(function (txt) {
        var j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
        if (!r.ok) {
          var e = new Error((j && j.message) || "تعذّر الاتصال");
          e.missing = r.status === 404 || (j && j.code === "PGRST202");
          throw e;
        }
        return j;
      });
    });
  }
  Cloud.portalDaily = function (code) {
    return rpc("portal_daily_get", { p_code: String(code).toUpperCase() }).then(function (j) { return j || []; });
  };
  Cloud.portalDailySave = function (code, data) {
    var d = Object.assign({}, data); delete d.name;
    return rpc("portal_daily_save", { p_code: String(code).toUpperCase(), p_data: d });
  };
  Cloud.listDaily = function (clientId) {
    return api("GET", "daily_logs?select=*&client_id=eq." + encodeURIComponent(clientId) + "&order=date.desc&limit=60")
      .catch(function (e) { if (/daily_logs|does not exist|schema cache/i.test(e.message)) { e.missing = true; } throw e; });
  };

  /* site content (texts, prices, photo) edited from admin.html — anyone can read, only the coach can write */
  Cloud.publicClients = function () {
      return fetch(SB + "/rest/v1/rpc/public_clients", {
        method: "POST", headers: { apikey: AKEY, Authorization: "Bearer " + AKEY, "Content-Type": "application/json" }, body: "{}"
      }).then(function (r) { if (!r.ok) return { total: 0, list: [] }; return r.json(); })
        .then(function (j) { return j && j.list ? j : { total: 0, list: [] }; })
        .catch(function () { return { total: 0, list: [] }; });
  };
  Cloud.getSite = function () {
    return fetch(SB + "/rest/v1/site_content?id=eq.1&select=data", { headers: { apikey: AKEY, Authorization: "Bearer " + AKEY } })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (r) { return (r && r[0] && r[0].data) || {}; })
      .catch(function () { return {}; });
  };
  Cloud.saveSite = function (d) {
    return api("POST", "site_content?on_conflict=id", { id: 1, data: d, updated_at: new Date().toISOString() },
      { Prefer: "resolution=merge-duplicates,return=minimal" }).then(function () { return d; });
  };

  /* ---------- PDF plans (diet / workout) ---------- */
  function rand() {
    var a = new Uint8Array(10); (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  }
  function jwtSub(t) {
    try { return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub; } catch (e) { return null; }
  }
  Local.uploadPdf = function (file) {
    if (file.size > 3 * 1024 * 1024) return Promise.reject(new Error("في الوضع التجريبي الملف لازم يكون أقل من 3 ميجا."));
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(fr.result); };
      fr.onerror = function () { rej(new Error("تعذّر قراءة الملف")); };
      fr.readAsDataURL(file);
    });
  };
  Cloud.uploadPdf = function (file, kind) {
    return token().then(function (t) {
      if (!t) throw new Error("سجّل دخول الأول.");
      var uid = (getSess() || {}).uid || jwtSub(t);
      var path = uid + "/" + (kind || "plan") + "-" + rand() + ".pdf";
      return fetch(SB + "/storage/v1/object/plans/" + path, {
        method: "POST",
        headers: { apikey: AKEY, Authorization: "Bearer " + t, "Content-Type": "application/pdf", "x-upsert": "false" },
        body: file
      }).then(function (r) {
        if (r.ok) return SB + "/storage/v1/object/public/plans/" + path;
        return r.text().then(function (txt) {
          if (/bucket/i.test(txt) && /not.?found/i.test(txt)) throw new Error("لازم تشغّل تحديث قاعدة البيانات الأول (مخزن ملفات PDF).");
          if (/security|policy|unauthor/i.test(txt) || r.status === 403) throw new Error("مفيش صلاحية رفع ملفات. شغّل تحديث قاعدة البيانات الأول.");
          if (r.status === 413 || /too large|size/i.test(txt)) throw new Error("الملف كبير أوي.");
          throw new Error("فشل رفع الملف. جرّب تاني.");
        });
      });
    });
  };

  FK.store = CLOUD ? Cloud : Local;

  /* merge saved site settings into FK_CONFIG (same object everywhere) */
  FK.applySiteConfig = function (site) {
    var c = (site && site.cfg) || {};
    Object.keys(c).forEach(function (k) { if (c[k] !== "" && c[k] != null) CFG[k] = c[k]; });
    return site || {};
  };

  /* ---------------- demo seed ---------------- */
  function seed() {
    var today = new Date();
    function daysAgo(n) { return isoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - n)); }
    var people = [
      { name: "أحمد سمير", gender: "m", age: 27, h: 178, sw: 104, tw: 88, weeks: 9, goal: "cut", rate: -0.75 },
      { name: "محمد علي", gender: "m", age: 31, h: 172, sw: 96, tw: 82, weeks: 6, goal: "cut", rate: -0.8 },
      { name: "كريم حسن", gender: "m", age: 22, h: 181, sw: 64, tw: 72, weeks: 7, goal: "bulk", rate: 0.35 },
      { name: "يوسف عادل", gender: "m", age: 25, h: 175, sw: 82, tw: 78, weeks: 4, goal: "recomp", rate: -0.3 },
      { name: "سارة محمود", gender: "f", age: 29, h: 163, sw: 78, tw: 64, weeks: 11, goal: "cut", rate: -0.6 },
      { name: "عمر طارق", gender: "m", age: 35, h: 176, sw: 112, tw: 92, weeks: 2, goal: "cut", rate: -1.1 }
    ];
    var db = { clients: [], checkins: [] };
    people.forEach(function (p, i) {
      var id = "demo-" + (i + 1);
      var cal = p.goal === "bulk" ? 2900 : p.goal === "recomp" ? 2300 : (p.gender === "f" ? 1550 : 2100);
      db.clients.push({
        id: id, code: i === 0 ? "DEMO2026" : "DEMO000" + (i + 1), name: p.name, show_public: i < 5, phone: "", gender: p.gender, age: p.age,
        height_cm: p.h, start_date: daysAgo(p.weeks * 7 - 3), months: 5, goal: p.goal, start_weight: p.sw, target_weight: p.tw,
        start_waist: Math.round(p.sw * 1.02), start_chest: Math.round(p.sw * 1.1), start_arm: 36, start_hips: Math.round(p.sw * 1.08), start_fat: p.goal === "bulk" ? 13 : 28,
        activity: "med", status: "active", training_plan: "", meals_plan: "", tips: "",
        calories: cal, protein: Math.round(p.tw * 2), carbs: Math.round(cal * 0.4 / 4), fats: Math.round(cal * 0.25 / 9),
        private_notes: "", created_at: daysAgo(p.weeks * 7 - 3)
      });
      for (var w = 1; w <= p.weeks; w++) {
        if (i === 1 && w === p.weeks) continue; // one client hasn't checked in this week
        var wiggle = Math.sin(w * 1.7 + i) * 0.4;
        var wt = Math.round((p.sw + p.rate * w + wiggle) * 10) / 10;
        db.checkins.push({
          id: id + "-w" + w, client_id: id, week_no: w, date: daysAgo(Math.max(0, p.weeks * 7 - 3 - (w - 1) * 7 - 6)),
          weight: wt, waist: Math.round((p.sw * 1.02 + p.rate * w * 0.8) * 10) / 10, chest: null, arm: null, hips: null,
          body_fat: null, workouts: 4 + (w % 2), adherence: 7 + (w % 3), energy: 6 + ((w + i) % 4), sleep: 7,
          client_note: w === p.weeks ? "الأسبوع ده كان حلو والطاقة عالية 💪" : "",
          coach_note: w === p.weeks - 1 ? "ممتاز، كمّل كده وزوّد الميه شوية" : "", source: "client"
        });
      }
    });
    return db;
  }
})(window.FK);
