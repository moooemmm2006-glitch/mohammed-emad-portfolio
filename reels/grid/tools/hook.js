const {chromium}=require('playwright');const fs=require('fs');const d=process.argv[2];const cfg=JSON.parse(fs.readFileSync(d+'/config.json'));const H=cfg.hook_text||{};
const font=fs.readFileSync(__dirname+'/../../fonts/ArefRuqaa-Bold.woff').toString('base64');
const css=`@font-face{font-family:A;src:url(data:font/woff;base64,${font})}html,body{margin:0;width:1080px;height:1920px;background:transparent;overflow:hidden}
.g{position:absolute;inset:0;background:#fff;background-image:linear-gradient(rgba(0,0,0,.30) 1.5px,transparent 1.5px),linear-gradient(90deg,rgba(0,0,0,.30) 1.5px,transparent 1.5px);background-size:60px 60px;background-position:30px 30px}
.box{position:absolute;font-family:A;font-size:84px;color:#111;background:#fff;border:5px solid #111;border-radius:26px;padding:6px 48px 22px;box-shadow:10px 10px 0 #111;white-space:nowrap;transform:translateX(-50%)}
.en{font-family:'Readex Pro';font-weight:700;font-size:70px;padding:18px 44px 24px}
.hl{background:#ffd21f}.red{background:#ff5a4e;color:#fff}`;
const parts={
 grid:`<div class="g"></div>`,
 prob:`<div class="box red" style="left:540px;top:1110px">${H.top||"مشكلة"}</div>`,
 arr:`<svg width="1080" height="1920" style="position:absolute;left:0;top:0" fill="none" stroke="#111" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
 <path d="M470 1270 C 380 1330, 300 1380, 280 1470"/><path d="M250 1440 L280 1478 L318 1448"/>
 <path d="M610 1270 C 700 1330, 780 1380, 800 1470"/><path d="M762 1448 L800 1478 L830 1440"/></svg>`,
 content:`<div class="box en hl" style="left:280px;top:1520px">${H.left||"Content"}</div>`,
 service:`<div class="box en hl" style="left:800px;top:1520px">${H.right||"Service"}</div>`,
 or:`<div style="position:absolute;left:540px;top:1560px;transform:translateX(-50%);font-family:A;font-size:80px;color:#111">${H.mid||"أو"}</div>`};
fs.mkdirSync(d+'/out',{recursive:true});(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
for(const [k,v] of Object.entries(parts)){await p.setContent(`<html><head><style>${css}</style></head><body>${v}</body></html>`);
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(80);await p.screenshot({path:`${d}/out/h_${k}.png`,omitBackground:true});}
await b.close();})();
