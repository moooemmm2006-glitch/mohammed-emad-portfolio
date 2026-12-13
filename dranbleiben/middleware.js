/* Vercel Routing Middleware — every real client's page is locked with their own code.
   The codes live ONLY in Vercel → Settings → Environment Variables, one per client:
     PASS_AMIR = 8 digits
   (the name is PASS_ + the client id in capitals). Never put a code in this repo.
   Without the right code nobody can open client.html?c=<id> or data/clients/<id>.js.
   The demo page stays open for everyone.
   OPEN_UNTIL_PASS: a new client's page stays open only until their code exists.
   The moment PASS_<ID> is added in Vercel (and redeployed), it locks by itself. */

export const config = { matcher: ["/client", "/client.html", "/data/clients/:path*"] };

const PUBLIC = new Set(["demo"]);
const OPEN_UNTIL_PASS = new Set(["reem", "sily"]);
const YEAR = 60 * 60 * 24 * 365;

function cleanId(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9_-]/g, ""); }
function passFor(id) {
  const v = process.env["PASS_" + id.toUpperCase().replace(/[^A-Z0-9]/g, "_")];
  return v ? String(v).trim() : "";
}
async function tokenFor(id, pass) {
  const data = new TextEncoder().encode("dranbleiben|" + id + "|" + pass);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function cookie(req, name) {
  const all = req.headers.get("cookie") || "";
  for (const part of all.split(";")) {
    const i = part.indexOf("=");
    if (i > -1 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return "";
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function allowed(req, id) {
  const pass = passFor(id);
  if (!pass) return OPEN_UNTIL_PASS.has(id);
  return same(cookie(req, "dbk_" + id), await tokenFor(id, pass));
}
const next = () => new Response(null, { headers: { "x-middleware-next": "1" } });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function loginPage(id, msg, status) {
  const action = "/client.html?c=" + encodeURIComponent(id);
  const html = `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>صفحتك الخاصة — Dranbleiben</title>
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=Readex+Pro:wght@500;700&display=swap">
<link rel="stylesheet" href="/css/style.css">
<style>
  body{min-height:100vh;display:grid;place-items:center;margin:0;padding:20px}
  .lock{width:100%;max-width:400px;background:#fff;border:1px solid var(--line);border-radius:22px;padding:34px 26px;text-align:center;box-shadow:var(--shadow-lg)}
  .lock .ic{width:64px;height:64px;margin:0 auto 14px;border-radius:18px;display:grid;place-items:center;font-size:1.9rem;background:var(--forest);color:var(--gold)}
  .lock h1{font-size:1.5rem;margin:0 0 6px;color:var(--ink)}
  .lock p{color:var(--muted);margin:0 0 20px;line-height:1.8}
  .lock .err{color:var(--red)}
  .lock input{width:100%;box-sizing:border-box;text-align:center;letter-spacing:.5em;font:700 1.6rem "Readex Pro",sans-serif;padding:14px 10px;border:2px solid var(--line);border-radius:14px;background:var(--paper);direction:ltr}
  .lock input:focus{outline:none;border-color:var(--forest)}
  .lock button{width:100%;margin-top:14px;justify-content:center}
  .lock .err{color:var(--red);font-weight:600;margin:12px 0 0}
  .lock .home{display:inline-block;margin-top:18px;color:var(--muted);font-size:.9rem}
</style></head>
<body class="mat">
<form class="lock" method="post" action="${esc(action)}">
  <div class="ic">🔒</div>
  <h1>صفحتك الخاصة</h1>
  <p>اكتب الكود اللي محمد بعتهولك (٨ أرقام)<br>عشان تفتح صفحتك.</p>
  <input name="code" type="password" inputmode="numeric" autocomplete="current-password" pattern="[0-9]*" maxlength="12" required autofocus aria-label="الكود">
  <button class="btn btn-yellow" type="submit">افتح صفحتي ←</button>
  ${msg ? `<p class="err">${esc(msg)}</p>` : ""}
  <a class="home" href="/index.html">→ الرئيسية</a>
</form>
</body></html>`;
  return new Response(html, {
    status: status || 401,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" }
  });
}

export default async function middleware(req) {
  const url = new URL(req.url);

  // the client's data file
  if (url.pathname.startsWith("/data/clients/")) {
    const id = cleanId(url.pathname.split("/").pop().replace(/\.js$/, ""));
    if (await allowed(req, id)) return next();
    return new Response("/* locked */", { status: 403, headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" } });
  }

  // the client's page
  const id = cleanId(url.searchParams.get("c"));
  if (!id || PUBLIC.has(id)) return next();
  const pass = passFor(id);

  if (req.method === "POST") {
    let code = "";
    try { code = String((await req.formData()).get("code") || "").replace(/\s+/g, ""); } catch (e) {}
    if (pass && same(code, pass)) {
      const tok = await tokenFor(id, pass);
      return new Response(null, {
        status: 303,
        headers: {
          location: "/client.html?c=" + encodeURIComponent(id),
          "set-cookie": `dbk_${id}=${tok}; Path=/; Max-Age=${YEAR}; HttpOnly; Secure; SameSite=Lax`,
          "cache-control": "no-store"
        }
      });
    }
    await new Promise((r) => setTimeout(r, 1200)); // slow down guessing
    return loginPage(id, pass ? "الكود ده مش صح، جرّب تاني." : "الصفحة دي لسه مقفولة. كلّم محمد.");
  }

  if (await allowed(req, id)) return next();
  return loginPage(id, pass ? "" : "الصفحة دي لسه مقفولة. كلّم محمد.");
}
