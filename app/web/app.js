/* Quizmas – Ergänzungen nur für die Store-App (Capacitor).
   Wird von tools/build_app.py ans Ende der App-Version eingefügt. Die PWA und die Offline-Datei enthalten das nicht.
   - Vollbild/Bildschirm-an macht die App selbst (nativ), deshalb keine Vollbild-Knöpfe.
   - Teilen über das native Teilen-Menü.
   - Zurück-Taste (Android): „Quiz verlassen?“ → App schließen.
   - Trinkgeld per In-App-Kauf (Verbrauchsartikel), dezent:
     · Knopf unter „Info & Hinweise“ (immer)
     · höchstens 3-mal überhaupt ein freundlicher Hinweis, frühestens nach der 3. fertig gespielten Runde,
       danach frühestens nach 60 Tagen; nie nach einem Trinkgeld, nie auf Spieler-Handys, nie während einer Frage. */
(()=>{"use strict";
const C=window.Capacitor;
const NATIVE=!!(C&&C.isNativePlatform&&C.isNativePlatform());
const PLAT=NATIVE?C.getPlatform():"web";
const call=(p,m,o)=>C.nativePromise(p,m,o||{});
const $=id=>document.getElementById(id);
const KG=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const KS=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};

/* Vollbild: die App läuft immer randlos, die Knöpfe werden nicht gebraucht */
for(const id of ["fsBtn","fsQuick"]){const b=$(id);if(b)b.style.display="none"}

/* Teilen: Android-WebView kennt navigator.share nicht → natives Teilen-Menü */
if(NATIVE&&!navigator.share){
 try{navigator.share=d=>call("Share","share",{title:d.title,text:d.text,url:d.url,dialogTitle:"Quizmas teilen"}).catch(e=>{const m=String(e&&e.message||e);if(/cancel/i.test(m)){const x=new Error(m);x.name="AbortError";throw x}throw e})}catch(e){}
 const g=$("shrGo");if(g)g.style.display="";
}

/* Zurück-Taste: Dialog „Quiz verlassen?“ → App wirklich schließen */
if(PLAT==="android"){const y=$("leaveYes");if(y){const old=y.onclick;y.onclick=e=>{try{old&&old.call(y,e)}catch(_){}call("App","exitApp").catch(()=>{})}}}

/* ===== Trinkgeld ===== */
const TIPS=[
 {id:"tip_zimtstern",e:"⭐",n:"Ein Zimtstern"},
 {id:"tip_lebkuchen",e:"❤️",n:"Ein Lebkuchenherz"},
 {id:"tip_kinderpunsch",e:"☕",n:"Ein Becher Kinderpunsch"},
 {id:"tip_stollen",e:"🎁",n:"Ein ganzer Christstollen"}];
const css=`#tipDlg{position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.6);padding:16px}
#tipDlg.open{display:flex}#tipDlg .tb{background:var(--panel,#123d2f);color:var(--ink,#fff);border:2px solid var(--gold,#f2c14e);border-radius:18px;max-width:440px;width:100%;padding:20px 18px;box-shadow:0 10px 40px rgba(0,0,0,.5);max-height:90vh;overflow:auto}
#tipDlg h2{margin:0 0 8px;font-size:1.3rem}#tipDlg p{margin:6px 0 12px;line-height:1.4}
#tipDlg .tl{display:flex;flex-direction:column;gap:8px;margin:8px 0 12px}
#tipDlg .tl button{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:1.05rem;padding:12px 14px;border-radius:12px;min-height:52px}
#tipDlg .tl b{white-space:nowrap}#tipDlg small{color:var(--mute,#cfd8d3);display:block;margin-top:8px}
#tipDlg .tx{display:flex;justify-content:flex-end;margin-top:6px}`;
const sty=document.createElement("style");sty.textContent=css;document.head.appendChild(sty);
const dlg=document.createElement("div");dlg.id="tipDlg";dlg.setAttribute("role","dialog");dlg.setAttribute("aria-modal","true");dlg.setAttribute("aria-labelledby","tipH");
dlg.innerHTML=`<div class="tb"><h2 id="tipH">🎄 Quizmas unterstützen</h2>
<p id="tipTxt">Quizmas ist kostenlos und werbefrei. Mit einem kleinen Trinkgeld unterstützt du die Weiterentwicklung und neue Fragen. Du bekommst dafür nichts freigeschaltet, alles bleibt für alle gleich.</p>
<div class="tl" id="tipL"><small>Preise werden geladen …</small></div>
<small id="tipMsg" aria-live="polite"></small>
<small>Bezahlt wird über ${PLAT==="ios"?"den App Store":"Google Play"}. Für Kinder gilt: bitte nur mit Erlaubnis der Eltern.</small>
<div class="tx"><button class="ghost" id="tipX">Schließen</button></div></div>`;
document.body.appendChild(dlg);
const tipClose=()=>dlg.classList.remove("open");
$("tipX").onclick=tipClose;
dlg.addEventListener("click",e=>{if(e.target===dlg)tipClose()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&dlg.classList.contains("open"))tipClose()});
let prods=null,busy=false;
async function load(){
 if(prods&&prods.length)return prods;
 const r=await call("NativePurchases","getProducts",{productIdentifiers:TIPS.map(t=>t.id),productType:"inapp"});
 const m={};for(const p of (r&&r.products)||[])m[p.identifier]=p;
 prods=TIPS.filter(t=>m[t.id]).map(t=>({...t,price:m[t.id].priceString,v:m[t.id].price||0})).sort((a,b)=>a.v-b.v);
 return prods;
}
async function draw(){
 const L=$("tipL");$("tipMsg").textContent="";
 if(KG("xqtipped")){$("tipTxt").innerHTML="<b>Danke für dein Trinkgeld! 💛</b> Wenn du magst, kannst du noch einmal etwas geben, nötig ist das aber nicht."}
 try{const p=await load();
  if(!p.length){L.innerHTML="<small>Gerade ist kein Trinkgeld verfügbar. Bitte später noch einmal versuchen.</small>";return}
  L.innerHTML=p.map(t=>`<button class="ghost" data-tip="${t.id}"><span>${t.e} ${t.n}</span><b>${t.price}</b></button>`).join("");
 }catch(e){L.innerHTML="<small>Der Store ist gerade nicht erreichbar. Bitte später noch einmal versuchen.</small>"}
}
$("tipL").addEventListener("click",async e=>{const b=e.target.closest("[data-tip]");if(!b||busy)return;busy=true;
 for(const x of $("tipL").querySelectorAll("button"))x.disabled=true;$("tipMsg").textContent="";
 try{await call("NativePurchases","purchaseProduct",{productIdentifier:b.dataset.tip,productType:"inapp",quantity:1,isConsumable:true});
  KS("xqtipped",String(Date.now()));
  $("tipL").innerHTML="";$("tipTxt").innerHTML="<b>Vielen herzlichen Dank! 💛🎄</b><br>Dein Trinkgeld hilft, Quizmas weiter zu verbessern. Frohe Weihnachten!";
 }catch(err){const m=String(err&&err.message||err);
  $("tipMsg").textContent=/cancel/i.test(m)?"":"Das hat nicht geklappt. Es wurde nichts abgebucht.";
  for(const x of $("tipL").querySelectorAll("button"))x.disabled=false}
 finally{busy=false}});
function tipOpen(hint){
 if(hint)$("tipTxt").innerHTML="Schön, dass ihr mit Quizmas spielt! 🎄 Quizmas ist kostenlos und werbefrei. Wenn es euch gefällt, könnt ihr die Weiterentwicklung mit einem kleinen Trinkgeld unterstützen. Freiwillig, alles bleibt für alle gleich.";
 else $("tipTxt").textContent="Quizmas ist kostenlos und werbefrei. Mit einem kleinen Trinkgeld unterstützt du die Weiterentwicklung und neue Fragen. Du bekommst dafür nichts freigeschaltet, alles bleibt für alle gleich.";
 $("tipX").textContent=hint?"Nein danke, weiterspielen":"Schließen";
 const s=$("settings");if(s&&s.classList.contains("open")){s.classList.remove("open");const sb=$("setBtn");if(sb)sb.setAttribute("aria-expanded",false)}
 dlg.classList.add("open");draw();setTimeout(()=>$("tipX").focus(),50);
}
if(!NATIVE)return; /* ohne Store (z. B. Test im Browser) kein Trinkgeld */
/* Knopf unter „Info & Hinweise“ und Anbieterhinweis */
/* Nur anzeigen, wenn im Store wirklich Trinkgeld-Produkte aktiv sind */
let tipOk=false;
load().then(p=>{if(!p.length)return;tipOk=true;
 const sb=$("shrBtn2");if(sb&&sb.parentNode){const el=document.createElement("p");el.innerHTML='<button class="ghost" id="tipBtn">💛 Quizmas unterstützen (Trinkgeld)</button>';sb.parentNode.after(el);$("tipBtn").onclick=()=>tipOpen(false)}}).catch(()=>{});
/* Seltener Hinweis nach fertig gespielten Runden (nur Quizmaster-Gerät) */
const isPlayer=()=>{try{return (typeof NET!=="undefined"&&NET.role==="player")||KG("xqrole")==="player"}catch(e){return false}};
const busyUi=()=>!!document.querySelector(".open")||document.hidden;
const DAY=864e5;
function hintDue(){
 if(!tipOk||KG("xqtipped")||isPlayer())return false;
 const n=+(KG("xqapprounds")||0),shown=+(KG("xqtipshown")||0),last=+(KG("xqtiplast")||0);
 return n>=3&&shown<3&&Date.now()-last>60*DAY;
}
let open=-1,wait=0;
setInterval(()=>{
 const b=$("board");if(!b||isPlayer())return;
 const o=b.querySelectorAll(".cell.pts").length,any=b.querySelectorAll(".cell").length;
 if(open>0&&o===0&&any>0){KS("xqapprounds",String(+(KG("xqapprounds")||0)+1));if(hintDue())wait=Date.now()}
 open=o;
 if(wait){if(Date.now()-wait>120e3){wait=0;return}
  if(Date.now()-wait>5000&&!busyUi()&&b.querySelectorAll(".cell.pts").length===0){wait=0;
   KS("xqtipshown",String(+(KG("xqtipshown")||0)+1));KS("xqtiplast",String(Date.now()));tipOpen(true)}}
},1500);
window.QZ_TIP=tipOpen;
})();
