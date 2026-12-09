// Records a smooth scroll of a page at LAPTOP width (1280x901) -> 1080x760 mp4 (30fps).
// node tools/record-site.js <url> <fromY> <toY> <seconds> <holdSeconds> <out.mp4>
// Serve the site first, e.g.  (cd dranbleiben && python3 -m http.server 8765)
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs'); const path = require('path');
const [url, from, to, secs, hold, out] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 901 }, deviceScaleFactor: 1.25 });
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.evaluate(y => scrollTo(0, y), +from); await p.waitForTimeout(1500);
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'site-'));
  let n = 0;
  const shot = async () => p.screenshot({ path: `${dir}/${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 90 });
  for (let i = 0; i < Math.round(+hold * 30); i++) await shot();
  const N = Math.round((+secs - +hold) * 30);
  for (let i = 1; i <= N; i++) {
    const t = i / N; const u = t < .1 ? (t * t) / .2 : (t - .05) / .95; // soft start, then steady speed
    await p.evaluate(y => scrollTo(0, y), +from + (+to - +from) * Math.min(1, u)); await shot();
  }
  await b.close();
  execSync(`ffmpeg -y -loglevel error -framerate 30 -i ${dir}/%04d.jpg -vf "scale=1080:760:flags=lanczos" -c:v libx264 -pix_fmt yuv420p -crf 17 "${out}"`);
  console.log(out, n, 'frames');
})();
