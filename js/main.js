/* Mijn Caddy - main.js
   Opstarten: gegevens laden, scherm-aan-knop, periodiek bijwerken en GPS starten. Wordt als laatste geladen. */
"use strict";
/* Scherm aan houden (iPhone gaat niet op slot tijdens de ronde). De tekst blijft gelijk zodat er niets verschuift;
   het bolletje laat zien of het aan staat: grijs = uit, groen = aan. */
let lock=null;const wb=document.getElementById("wakeBtn"),wd=document.getElementById("wakeDot");
function wakeShow(on){wb.setAttribute("aria-pressed",String(on));wd.classList.toggle("ok",on);wb.setAttribute("aria-label",t(on?"hdr.wakeOn":"hdr.wakeOff"));}
async function wake(on,quiet){
  try{if(on){lock=await Plat.wakeOn();wakeShow(true);if(!quiet)toast(t("hdr.wakeOnToast"),{sub:t("hdr.wakeOnSub")});}
    else{if(lock)await lock.release();lock=null;wakeShow(false);if(!quiet)toast(t("hdr.wakeOffToast"),{sub:t("hdr.wakeOffSub")});}}
  catch(err){wakeShow(false);toast(t("hdr.wakeFail"),{sub:t("hdr.wakeFailSub")});}
}
if(!Plat.canWake())wb.hidden=true;
wb.addEventListener("click",()=>wake(wb.getAttribute("aria-pressed")!=="true"));
document.getElementById("gpsBtn").addEventListener("click",gpsInfoToast);
{const hb=document.getElementById("hdrBeta");if(hb)hb.addEventListener("click",()=>{ui.panel=null;ui.tab="set";ui.tasFold=Object.assign({},ui.tasFold,{"set-beta":true});render();const g=document.getElementById("sg-beta");if(g)g.scrollIntoView({block:"start"});});} // BÈTA: naar Meer › Bèta
{const hv=document.getElementById("hdrVer");if(hv){hv.textContent=versionLabel(APP_VERSION);hv.addEventListener("click",()=>openPanel("changelog"));}} // klein versienummer achter het logo
// Terug in de app: weer bijwerken en zo nodig synchroniseren (ophalen hooguit elk kwartier, zie sync.js)
document.addEventListener("visibilitychange",()=>{if(document.hidden)return;if(wb.getAttribute("aria-pressed")==="true")wake(true,true);ensureWeather();autoSync();});
setInterval(()=>{gpsPill();ensureWeather();},60000);
window.addEventListener("resize",()=>{if(ui.tab==="baan")softRender();});

// Geopend via de inloglink uit de mail (gebeurt in gewone Safari): inloggen afmaken en het adres weer opschonen
async function finishLinkFromUrl(){
  const p=parseOobCode(location.href);if(!p)return;
  window.history.replaceState(null,"",appUrl());
  ui.tab="set";
  const email=storedLoginEmail();
  if(!email){ui.acctStep="sent";ui.acctLink=location.href;ui.acctMsg={t:t("msg.emailThenLogin")};render();return;}
  ui.acctBusy=true;render();
  try{await signInWithCode(email,p.code);const m=afterSignIn();ui.acctStep=null;ui.acctMsg={t:m};
    if(syncMeta.switchFrom)openPanel("account"); // ander account: de vraag meteen laten zien
    syncNow();}
  catch(err){ui.acctMsg={err:true,t:netMsg(err)};}
  ui.acctBusy=false;persist();render();
}

/* Start: bij openen meteen GPS vragen (iPhone toont de toestemmingsvraag de eerste keer) */
loadLang(); // i18n.js: bewaarde taal (anders Nederlands), vaste teksten en html lang
loadLocal();
parDataInit(); // coursedata.js: par en SI van de scorekaart op een opgeslagen baan
ui.shotClub=null; // een clubkeuze van de vorige keer geldt niet meer: de keuzelijst volgt weer het advies
loadHistory();
loadAccount();
if(account&&!lastAcct())rememberAcct(); // al ingelogd van vóór 2.10.0: dit account is de vorige gebruiker
initSync();
if(bag.needsClubSort){delete bag.needsClubSort;bag.manual=false;sortByClub();persist();}
render();
startGps();
if(course){ensureWeather(true);refreshFeats();}
if(location.href.includes("oobCode"))finishLinkFromUrl();
else autoSync();
// Offline: de service worker (sw.js) bewaart de app-bestanden, zodat Mijn Caddy ook zonder internet opent.
// Alleen via https (GitHub Pages; niet op de testcomputer, daar zou hij oude bestanden tonen). Mislukt het, dan werkt de app gewoon online.
// Pas na het laden: anders haalt de service worker alle bestanden nog eens op terwijl de app start
if("serviceWorker" in navigator&&location.protocol==="https:")window.addEventListener("load",()=>setTimeout(()=>
  navigator.serviceWorker.register("sw.js").catch(()=>{}),1500));
