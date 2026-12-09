// Renders one Figma sticky-notes part to a 1080x760 mp4 (30fps, no audio).
// node tools/figma-render.js <figma.json> <part-key> <seconds> <out.mp4>
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs'); const path = require('path');
const [cfg, part, secs, out] = process.argv.slice(2);
const parts = JSON.parse(fs.readFileSync(cfg, 'utf8'));
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 760 } });
  await p.goto('file://' + path.join(__dirname, 'figma.html'), { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(([k, v]) => { PARTS[k] = v; build(k); }, [part, parts[part]]);
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'fig-'));
  const N = Math.round(+secs * 30);
  for (let i = 0; i < N; i++) {
    await p.evaluate(t => setT(t), i / 30);
    await p.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 });
  }
  await b.close();
  execSync(`ffmpeg -y -loglevel error -framerate 30 -i ${dir}/%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 18 "${out}"`);
  console.log(out, N, 'frames');
})();
