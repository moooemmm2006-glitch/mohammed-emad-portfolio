// Renders caption band images: black band, Aref Ruqaa, yellow #ffd21f with orange 3D shadow.
// node tools/captions.js <list.json> <bandHeight>   list = [{html, out}]; hidden words use <span class="h">
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const font = fs.readFileSync(path.join(__dirname, '../fonts/ArefRuqaa-Bold.woff')).toString('base64');
const list = JSON.parse(fs.readFileSync(process.argv[2])); const H = +(process.argv[3] || 160);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: H } });
  const sh = []; for (let i = 1; i <= 6; i++) sh.push(`${i}px ${i}px 0 ${i < 4 ? '#ff8a1f' : '#e0461a'}`);
  await p.setContent(`<html><head><style>@font-face{font-family:A;src:url(data:font/woff;base64,${font})}
body{margin:0;width:1080px;height:${H}px;background:#000;display:flex;align-items:center;justify-content:center}
#d{font-family:A;font-weight:700;font-size:72px;color:#ffd21f;direction:rtl;text-align:center;line-height:1.05;padding:0 40px;margin-top:-22px;white-space:nowrap;
text-shadow:${sh.join(',')},7px 9px 12px rgba(0,0,0,.6)}#d .h{opacity:0}</style></head><body><div id="d"></div></body></html>`);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
  for (const it of list) {
    await p.evaluate(h => { const d = document.getElementById('d'); d.innerHTML = h; let fs = 72; d.style.fontSize = fs + 'px';
      while (d.scrollWidth > 1040 && fs > 40) { fs -= 4; d.style.fontSize = fs + 'px'; } }, it.html);
    await p.screenshot({ path: it.out });
  }
  await b.close(); console.log(list.length, 'captions');
})();
