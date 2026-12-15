/* Mijn Caddy - toast.js
   Korte melding bovenin die vanzelf verdwijnt (zoals bij iPhone-apps). Tik erop = meteen weg.
   Eén korte regel (msg), eventueel een klein tweede regeltje (sub) en een knop "Herstel" (undo).
   Staat buiten #view, zodat opnieuw tekenen hem niet weghaalt.
   Onderaan: een klein foutlogboek op dit apparaat en de tekst voor "Probleem melden" (view-settings.js). */
"use strict";
let toastTimer=null,toastUndo=null;
// opt: {kind:"ok"|"warn"|"info", sub:"tweede regel", undo:functie, btn:"knoptekst" (standaard Herstel)}
function toast(msg,opt){
  opt=opt||{};let el=document.getElementById("toast");
  if(!el){el=document.createElement("div");el.id="toast";el.className="toast";el.setAttribute("role","status");el.setAttribute("aria-live","polite");document.body.appendChild(el);
    el.addEventListener("click",e=>{const f=e.target.closest("[data-undo]")&&toastUndo;toastUndo=null;hideToast();if(f)f();});}
  toastUndo=opt.undo||null;
  const kind=opt.kind||(opt.undo?"undo":"info"),icon={ok:"✓",warn:"!",undo:"✕",info:"i"}[kind];
  const ms=opt.undo?5000:Math.min(6000,Math.max(2600,(msg.length+(opt.sub||"").length)*60));
  el.className="toast "+kind;el.style.setProperty("--t",ms+"ms");
  el.innerHTML=`<i class="ti" aria-hidden="true">${icon}</i><span class="tx"><b>${esc(msg)}</b>${opt.sub?`<small>${esc(opt.sub)}</small>`:""}</span>${toastUndo?`<button type="button" data-undo>${esc(opt.btn||t("msg.undo"))}</button>`:""}<s class="tbar" aria-hidden="true"></s>`;
  void el.offsetWidth;el.classList.add("show"); // opnieuw laten inschuiven, ook als er al een melding stond
  clearTimeout(toastTimer);toastTimer=setTimeout(hideToast,ms);
}
function hideToast(){const el=document.getElementById("toast");if(el)el.classList.remove("show");clearTimeout(toastTimer);}
// Na het invullen van een score: "Hole 3 · 4 slagen" met "par · 2 punten" eronder
function scoreToast(i){
  const h=round.holes[i];if(!h||h.score==null)return;
  const d=h.score-h.par,sf=typeof roundStableford==="function"?roundStableford(hcpRound()):null,pt=sf&&sf.points?sf.points[i]:null;
  toast(`Hole ${holeLabel(i)} · ${t("sh.strokes",{n:h.score})}`,{kind:"ok",sub:`${(SCORE_NAMES[d]||("+"+d)).toLowerCase()}${pt!=null?" · "+t("sh.points",{n:pt}):""}`});
}
/* ===== Voorheen version-check.js (eerst in changelog.js; hier omdat het de melding "Nieuwe versie · Bijwerken" gebruikt) ===== */
/* Mijn Caddy - version-check.js
   Staat er online een nieuwere versie? We lezen het versienummer uit index.html op de website (?v=…).
   - Zelf: Instellingen › Versie › Controleren op nieuwe versie.
   - Vanzelf: bij openen en als je de app weer in beeld haalt, hooguit eens per uur. Alleen een melding als er
     echt iets nieuws is ("Nieuwe versie · Bijwerken"); bijwerken = de pagina opnieuw laden. */
const VC_GAP=3600000;let vcAt=0;
// Pure (getest): is versie a nieuwer dan b? Vorm 2026.12.13-22 (datum, dan volgnummer)
function versionNewer(a,b){
  const p=v=>String(v||"").split(/[.-]/).map(Number);const x=p(a),y=p(b);
  const old=v=>v[0]>=1000; // datumversie van vóór 2.0.0 (2026.12.14-57): altijd ouder
  if(old(x)!==old(y))return old(y);
  for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0;}
  return false;
}
async function onlineVersion(){
  const res=await fetchT("./index.html?vc="+Date.now(),{cache:"no-store"},10000);if(!res.ok)throw new Error("http");
  const m=/config\.js\?v=([0-9.-]+)"/.exec(await res.text());return m?m[1]:null;
}
async function checkVersion(manual){
  // In de echte app zit de code in de app zelf: nieuwe versies komen via TestFlight of de App Store, niet door herladen
  if(Plat.isApp()){if(manual)toast(t("msg.appUpdates"),{kind:"info",sub:versionLabel(APP_VERSION)});return;}
  if(!manual&&Date.now()-vcAt<VC_GAP)return;
  vcAt=Date.now();
  try{
    const v=await onlineVersion();
    if(v&&versionNewer(v,APP_VERSION))toast(t("msg.newVersion"),{kind:"info",sub:versionLabel(v),btn:t("msg.update"),undo:()=>Plat.reload()});
    else if(manual)toast(t("msg.latest"),{kind:"ok",sub:versionLabel(APP_VERSION)});
  }catch(e){if(manual)toast(t("wx.noConn"),{kind:"warn",sub:t("msg.tryLater")});}
}
function versionTools(){
  return`<div class="row" style="flex-wrap:wrap;gap:8px;margin:0 0 12px"><button type="button" class="btn ghost" data-act="checkVersion">${t("msg.checkVer")}</button>
    <a class="pill" href="tests.html" target="_blank" rel="noopener">${t("msg.testPage")} ›</a></div>`;
}
if(document.getElementById("view")){ // alleen in de app, niet op de testpagina
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")checkVersion(false);});
  setTimeout(()=>checkVersion(false),4000); // even na het openen, als GPS en weer al bezig zijn
}

/* Foutlogboek: de laatste 20 fouten van de app, alleen op dit apparaat. Gaat nooit vanzelf weg; alleen mee als je
   zelf een probleem meldt en het vinkje aan laat. Alleen bestandsnaam, regel en foutmelding: geen gegevens van jou. */
const ERRLOG_MAX=20;
function errLogAdd(list,msg,src,line,now){
  const file=String(src||"").split("/").pop().split("?")[0];
  const e={at:now,msg:String(msg||"onbekende fout").replace(/^Uncaught /,"").slice(0,150),src:file?file+(line?":"+line:""):""};
  const l=(Array.isArray(list)?list:[]).filter(x=>!(x.msg===e.msg&&x.src===e.src)); // dezelfde fout niet 20 keer
  return l.concat([e]).slice(-ERRLOG_MAX);
}
const errLog=()=>typeof storeGet==="function"?storeGet(LS+".errlog",[]):[];
function logError(msg,src,line){try{storeSet(LS+".errlog",JSON.stringify(errLogAdd(errLog(),msg,src,line,Date.now())),false);}catch(e){}}
window.addEventListener("error",e=>{if(e&&e.message)logError(e.message,e.filename,e.lineno);});
window.addEventListener("unhandledrejection",e=>{const r=e&&e.reason;logError(r&&r.message||String(r),r&&r.stack&&(/\/([\w.-]+\.js)/.exec(r.stack)||[])[1],null);});
// Tekst voor Probleem melden. o: {v,kind,where,course,hole,device,note,errs:[…]|null}
function reportText(o){
  const t=at=>fmtDayTime(at);
  const L=["Mijn Caddy · probleem melden","Versie: "+o.v,"Soort: "+o.kind,"Scherm: "+o.where];
  if(o.course)L.push("Baan: "+o.course+(o.hole?" · "+o.hole:""));
  if(o.device)L.push("Apparaat: "+o.device);
  L.push("","Wat er gebeurde:",String(o.note||"").trim()||"(nog niets ingevuld)");
  if(o.errs)L.push("",o.errs.length?`Laatste fouten (${o.errs.length}):`:"Geen fouten in het logboek.",...o.errs.slice(-5).map(e=>"- "+[t(e.at),e.src,e.msg].filter(Boolean).join(" ")));
  return L.join("\n");
}
