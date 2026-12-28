const {chromium}=require('playwright');const fs=require('fs');const d=process.argv[2];const font_path=__dirname+'/../../fonts/ArefRuqaa-Bold.woff';
const font=fs.readFileSync(font_path).toString('base64');
const L=JSON.parse(fs.readFileSync(d+'/lines.json'));fs.mkdirSync(d+'/out/subs',{recursive:true});
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:220}});
for(let i=0;i<L.length;i++){for(const pill of [0,1]){
const t=L[i][2].replace(/([A-Za-z0-9%][A-Za-z0-9% ]*[A-Za-z0-9%]|[A-Za-z0-9%])/g,'<span class="en">$1</span>');
await p.setContent(`<html><head><style>@font-face{font-family:A;src:url(data:font/woff;base64,${font})}
html,body{margin:0;background:transparent}
.w{width:1080px;height:220px;display:flex;align-items:center;justify-content:center}
.t{font-family:A,'Readex Pro';font-size:${L[i][2].length>20?72:82}px;direction:rtl;unicode-bidi:plaintext;white-space:nowrap;color:#ffd21f;line-height:1.25;
text-shadow:3px 3px 0 #ff8a1f,5px 5px 0 #e0461a,0 8px 22px rgba(0,0,0,.55);${pill?'background:#111;padding:4px 38px 16px;border-radius:28px;box-shadow:0 10px 30px rgba(0,0,0,.25)':''}}
.en{font-family:'Readex Pro';font-weight:700;font-size:.86em}</style></head><body><div class="w"><div class="t">${t}</div></div></body></html>`);
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(60);
await p.screenshot({path:`${d}/out/subs/${pill?'p':'f'}${String(i).padStart(2,'0')}.png`,omitBackground:true});}}
await b.close();})();
