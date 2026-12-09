// Reel cover 1080x1920: site (laptop) on top, 2 lines of text in the middle, face below.
// node tools/thumbnail.js <reel folder>     (reads "thumbnail" from config.json)
// config.thumbnail = { site: "in/hero.jpg", face: "in/face-frame.jpg", white: "أكتر موقع", yellow: "تعبت فيه", output: "out/thumbnail.jpg" }
// Make the frames with:  ffmpeg -ss <sec> -i face.mp4 -frames:v 1 -vf "crop=1080:1160:0:330,eq=contrast=1.08:saturation=1.1:brightness=0.02,unsharp=5:5:0.5" face-frame.jpg
//   and the site image with a 1080x860 viewport at deviceScaleFactor 2 (laptop layout).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const reel = path.resolve(process.argv[2]); const T = JSON.parse(fs.readFileSync(path.join(reel, 'config.json'))).thumbnail;
const b64 = f => fs.readFileSync(path.resolve(reel, f)).toString('base64');
const font = fs.readFileSync(path.join(__dirname, '../fonts/ArefRuqaa-Bold.woff')).toString('base64');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(`<html><head><style>@font-face{font-family:A;src:url(data:font/woff;base64,${font})}
body{margin:0;width:1080px;height:1920px;position:relative;overflow:hidden;background:#000}
.site{position:absolute;top:0;left:0;width:1080px;height:760px;background:url(data:image/jpeg;base64,${b64(T.site)}) center top/cover}
.face{position:absolute;top:760px;left:0;width:1080px;height:1160px;background:url(data:image/jpeg;base64,${b64(T.face)}) center top/cover}
.fade{position:absolute;left:0;right:0;top:400px;height:480px;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.82) 40%,rgba(0,0,0,.82) 62%,rgba(0,0,0,0))}
.t{position:absolute;left:0;right:0;text-align:center;font-family:A;font-weight:700;direction:rtl;white-space:nowrap;text-shadow:0 4px 0 rgba(0,0,0,.35),0 8px 30px rgba(0,0,0,.8)}
.w{top:395px;font-size:180px;color:#fff}.y{top:580px;font-size:200px;color:#ffd21f}
</style></head><body><div class="site"></div><div class="face"></div><div class="fade"></div><div class="t w">${T.white}</div><div class="t y">${T.yellow}</div></body></html>`);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  const out = path.resolve(reel, T.output || 'out/thumbnail.jpg'); fs.mkdirSync(path.dirname(out), { recursive: true });
  await p.screenshot({ path: out, type: 'jpeg', quality: 93 }); await b.close(); console.log(out);
})();
