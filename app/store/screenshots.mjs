// Store-Screenshots erzeugen (Playwright/Chromium).  Aufruf: python3 tools/build_app.py && node app/store/screenshots.mjs <Zielordner>
// Erzeugt je Gerät 5 Bilder mit Überschrift: iPhone 6,9" (1320×2868), iPad 13" (2752×2064), Android-Handy (1080×1920),
// dazu die Google-Play-Grafik (1024×500).
import {chromium} from 'playwright';
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const APP='file://'+ROOT+'/app/www/index.html';
const OUT=path.resolve(process.argv[2]||'screenshots');fs.mkdirSync(OUT,{recursive:true});
const font=f=>'data:font/woff2;base64,'+fs.readFileSync(ROOT+'/src/fonts/'+f).toString('base64');
const FONTS=`@font-face{font-family:A;src:url(${font('alfa-slab-one-latin.woff2')})}@font-face{font-family:F;src:url(${font('figtree-latin.woff2')})}`;
const DEV=[
 {id:'iphone-6.9',W:1320,H:2868,vw:440,vh:860,land:false},
 {id:'android-phone',W:1080,H:1920,vw:390,vh:600,land:false},
 {id:'ipad-13',W:2752,H:2064,vw:1180,vh:920,land:true},
];
const CAP=['Das Weihnachtsquiz für die ganze Familie','Über 6.000 Fragen in 67 Kategorien','Nach jeder Antwort: „Wusstest du?“','Für Erwachsene, Jugendliche und Kinder','Teams spielen per Handy mit'];
const b=await chromium.launch();
async function scenes(d){
 const ctx=await b.newContext({viewport:{width:d.vw,height:d.vh},deviceScaleFactor:3,locale:'de-DE'});
 await ctx.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios',nativePromise:async()=>({})};Math.random=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(42)});
 const p=await ctx.newPage();await p.goto(APP);await p.waitForTimeout(1200);
 const cl=async s=>{await p.click(s);await p.waitForTimeout(350)};
 // 4 Teams mit Weihnachtsnamen, ein Kinder-Team
 await cl('#setBtn');await cl('#addT');await cl('#addT');await cl('#rndNames');await cl('#setBtn');
 // ein paar Fragen spielen
 for(let i=0;i<7;i++){const c=await p.$$('#board .cell.pts');await c[(i*5+3)%c.length].click();await p.waitForTimeout(300);await cl('#reveal');
  const aw=await p.$('button.award:visible');if(aw&&i!==2)await aw.click();else await cl('button.minus:text-is("Falsch")');await p.waitForTimeout(300)}
 const shots=[];const snap=async()=>{await p.evaluate(()=>{scrollTo(0,0);for(const e of document.querySelectorAll('*'))if(e.scrollTop)e.scrollTop=0});await p.waitForTimeout(150);shots.push(await p.screenshot())};
 await snap();
 {const c=await p.$$('#board .cell.pts');await c[1].click();await p.waitForTimeout(400);await cl('#hint');await snap();await cl('#reveal');await snap();await cl('button.minus:text-is("Falsch")')}
 await cl('#setBtn');await p.evaluate(()=>{const d=document.querySelector('details.lvhelp');if(d)d.open=true});await p.waitForTimeout(300);await snap();await cl('#setBtn');
 await cl('#setBtn');await cl('#netBtn');await p.waitForTimeout(2500);await snap();
 await ctx.close();return shots;
}
for(const d of DEV){
 const shots=await scenes(d);
 const pg=await b.newPage({viewport:{width:d.W,height:d.H}});
 for(let i=0;i<shots.length;i++){
  const img='data:image/png;base64,'+shots[i].toString('base64');const capH=Math.round(d.H*(d.land?.14:.16));
  await pg.setContent(`<style>${FONTS}body{margin:0;width:${d.W}px;height:${d.H}px;background:radial-gradient(circle at 30% 0,#1d5a44,#0d3326 60%);display:flex;flex-direction:column;align-items:center;overflow:hidden}
  h1{font-family:A;color:#f2c14e;font-weight:400;font-size:${Math.round(d.W*(d.land?.034:.068))}px;text-align:center;margin:0;padding:0 6%;height:${capH}px;display:flex;align-items:center;line-height:1.15}
  img{height:${d.H-capH-Math.round(d.H*.03)}px;border-radius:${Math.round(d.W*.03)}px;box-shadow:0 0 0 ${Math.round(d.W*.006)}px #f2c14e55,0 20px 60px #0008}</style><h1>${CAP[i]}</h1><img src="${img}">`);
  await pg.waitForTimeout(200);await pg.screenshot({path:path.join(OUT,`${d.id}-${i+1}.png`)});
 }
 await pg.close();
}
// Google-Play-Grafik 1024×500
{const pg=await b.newPage({viewport:{width:1024,height:500}});const icon=fs.readFileSync(ROOT+'/app/assets/icon-foreground.png').toString('base64');
 await pg.setContent(`<style>${FONTS}body{margin:0;width:1024px;height:500px;background:radial-gradient(circle at 25% 40%,#1d5a44,#0d3326 65%);display:flex;align-items:center;gap:10px;overflow:hidden}
 img{width:430px;margin-left:10px}h1{font-family:A;color:#f2c14e;font-weight:400;font-size:92px;margin:0}p{font-family:F;color:#fff;font-size:34px;margin:8px 0 0;font-weight:600}</style>
 <img src="data:image/png;base64,${icon}"><div><h1>QUIZMAS</h1><p>Das Weihnachtsquiz<br>für die ganze Familie</p></div>`);
 await pg.waitForTimeout(200);await pg.screenshot({path:path.join(OUT,'google-play-grafik-1024x500.png')});await pg.close()}
await b.close();console.log('Screenshots in',OUT);
