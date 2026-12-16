/* Mijn Caddy - overlay.js
   Eén manier voor schermen die even over de app heen schuiven (net als de score-overlay): ui.panel = naam.
   Een paneel opent met een knop data-panel="naam" en sluit met ✕, een tik op de achtergrond of een keuze.
   Nieuw paneel? Voeg het toe aan PANELS met een titel en een functie die de inhoud geeft. */
"use strict";
// Titel en kopje in de gekozen taal: pn.<naam> (titel) en pl.* (kopje erboven), zie lang-*.js
const PANELS={
  holes:{label:()=>t(live.holesMode==="ronde"?"nav.round":"pl.holeRound"),title:()=>t(live.holesMode==="ronde"?"pn.holesRound":"pn.holes"),body:()=>holePickHtml()},          // holeplay.js
  tools:{label:()=>t("pl.settings"),title:()=>t("pn.tools"),body:()=>toolsBody()},             // map-tools.js
  wx:{label:()=>t("nav.course"),title:()=>t("pn.wx"),body:()=>weatherBody()},                  // view-baan.js
  cinfo:{label:()=>t(live.cinfo&&live.cinfo.pick?"pl.pickCourse":"pl.aboutCourse"),title:()=>live.cinfo?live.cinfo.name:t("nav.course"),body:()=>courseInfoBody()}, // view-course.js
  changelog:{label:()=>"Mijn Caddy · "+versionLabel(APP_VERSION),title:()=>t("pn.changelog"),body:()=>versionTools()+changelogHtml()}, // toast.js (versie controleren) + changelog.js
  note:{label:holeLbl,title:()=>t("pn.note"),body:()=>noteBody(curHole())},          // view-extra.js
  tee:{label:()=>t("pl.thisRound"),title:()=>t("pn.tee"),body:()=>teeBody()},
  holefix:{label:holeLbl,title:()=>t("pn.holefix"),body:()=>holeFixBody(curHole())},
  baancheck:{label:()=>course?course.name:t("nav.course"),title:()=>t("pn.baancheck"),body:()=>baancheckBody()}, // view-extra.js
  gps:{label:()=>"GPS",title:()=>t("pn.gps"),body:()=>gpsHelpBody()},
  why:{label:holeLbl,title:()=>t("tool.advice"),body:()=>moreBody()},            // view-advice.js (nu samen met "more")

  green:{label:holeLbl,title:()=>t("pn.green"),body:()=>greenBody(curHole(),gpsInfo())},       // view-green.js
  game:{label:()=>t("pl.thisRound"),title:()=>t("pn.game"),body:()=>gameBody()},                    // view-game.js
  hcp:{label:()=>t("pl.thisRound"),title:()=>t("pn.hcp"),body:()=>hcpBody(roundStableford(hcpRound()))}, // view-ronde.js
  // Uitleg en rondleidingen (tour.js, pas geladen als je dit venster opent)
  tours:{label:()=>t("pl.settings"),title:()=>t("set.tours"),body:()=>typeof toursBody==="function"?toursBody():(loadScript(tourSrc()).then(ok=>{if(ok&&ui.panel==="tours")render();else if(!ok)toast(t("set.langFail"),{kind:"warn"});}),`<div class="small">${t("pv.busy")}</div>`)},
  lang:{label:()=>t("pl.settings"),title:()=>t("set.language"),body:()=>langBody()},                 // view-settings.js

  strava:{label:()=>t("pl.thisRound"),title:()=>t("pn.strava"),body:()=>stravaBody()},           // trail.js
  account:{label:()=>t("pl.settings"),title:()=>t(account?"pn.account":"pn.login"),body:()=>accountCard()},  // view-account.js
  plan:{label:()=>course?course.name:t("nav.course"),title:()=>t("rp.btn"),body:()=>planBody()}, // plan.js
  rules:{label:()=>t("pl.settings"),title:()=>t("pn.rules"),body:()=>rulesBody()}, // view-settings.js
  storage:{label:()=>t("pl.settings"),title:()=>t("pn.storage"),body:()=>storageCard()},    // store.js
  courses:{label:()=>t("pl.settings"),title:()=>t("pn.courses"),body:()=>coursesCard()},    // store.js (3.18.0: los venster)
  backup:{label:()=>t("pl.settings"),title:()=>t("pn.backup"),body:()=>backupBody()},     // view-tas.js
  privacy:{label:()=>t("pl.settings"),title:()=>t("pn.privacy"),body:()=>privacyBody()}, // view-settings.js
  report:{label:()=>t("pl.settings"),title:()=>t("pn.report"),body:()=>reportBody()}, // view-settings.js
  overview:{label:()=>t("pl.myBag"),title:()=>t("pn.overview"),body:()=>overviewHtml()},
  more:{label:holeLbl,title:()=>t("tool.advice"),body:()=>moreBody()},
  calc:{label:()=>t("pl.noGps"),title:()=>t("tool.calc"),body:()=>viewSlag()},              // view-slag.js
};
function panelHtml(){
  const p=PANELS[ui.panel];if(!p)return"";
  return`<div class="sheet-bg" data-close="panel"></div>
  <div class="sheet panel${ui.panelAnim?" anim":""}" role="dialog" aria-modal="true" aria-label="${esc(p.title())}">
    <div class="sheet-head">${(live.panelStack||[]).length?`<button type="button" class="sheet-back" data-act="panelBack" aria-label="${t("c.back")}">‹</button>`:""}<div class="sheet-ttl"><span class="label">${esc(p.label())}</span><h2>${esc(p.title())}</h2></div>
      <button type="button" class="sheet-x" data-act="panelClose" aria-label="${t("c.close")}">✕</button></div>
    ${p.body()}
  </div>`;
}
function holeLbl(){return t("c.holeN",{no:String(holeNoOf(ui.hole))});}
// Uitleg als Safari geen locatie mag gebruiken (live.js zet live.gpsErr)
function gpsHelpBody(){
  return`<ol class="steps">${[1,2,3,4,5].map(i=>`<li>${t("gps.step"+i)}</li>`).join("")}</ol>
    <button type="button" class="btn" data-act="panelClose">${t("c.done")}</button>`;
}
const PANEL_CLOSE_ON=["placeTee","placeGreen","placePin"];
// Vanuit een venster een ander venster openen: het vorige onthouden, zodat ‹ Terug ernaar teruggaat (✕ sluit alles)
// "hazards" is geen eigen venster meer: Uitleg bij het advies met het blok Hindernissen uitgeklapt, en daarheen schuiven
function openPanel(name){ui.toolsOpen=false;const hz=name==="hazards";if(hz){live.folds=Object.assign({},live.folds,{hz:true});name="why";}live.panelStack=panelPush(live.panelStack,ui.panel,name);ui.panel=name;ui.panelAnim=true;render();ui.panelAnim=false;
  if(hz)sheetScrollTo(document.querySelector('details[data-fold="hz"]'));}
// Alleen het venster schuiven (niet de pagina eronder), zodat el bovenaan in beeld staat
function sheetScrollTo(el,pad){const sh=el&&el.closest(".sheet");if(!sh)return;const hd=sh.querySelector(".sheet-head"); // de vaste kop (3.21.0) niet over el heen
  sh.scrollTop+=el.getBoundingClientRect().top-sh.getBoundingClientRect().top-(hd?hd.offsetHeight:0)-(pad==null?8:pad);}
function panelBack(){if(ui.panel==="game"&&typeof gamePrune==="function")gamePrune();const s=live.panelStack||[];ui.panel=s.length?s[s.length-1]:null;live.panelStack=s.slice(0,-1);render();}
// Pure (getest): nieuwe stapel na openen. Zelfde venster of geen venster open = geen stap terug erbij
function panelPush(stack,from,to){const s=(stack||[]).filter(n=>n!==to);return from&&from!==to?[...s.filter(n=>n!==from),from].slice(-5):from?s:[];}
function closePanel(){if(ui.panel==="game"&&typeof gamePrune==="function")gamePrune();ui.panel=null;live.panelStack=[];render();}
// Klikken: true = afgehandeld (play-actions.js roept dit als eerste aan)
function panelClick(t){
  if(t.dataset.panel){openPanel(t.dataset.panel);return true;}
  if(t.dataset.act==="panelClose"){closePanel();return true;}
  if(t.dataset.act==="panelBack"){panelBack();return true;}
  // Acties die op de kaart verdergaan (tee/green/vlag plaatsen): paneel dicht, events.js doet de rest. Andere knoppen laten het paneel open.
  if(ui.panel&&PANEL_CLOSE_ON.includes(t.dataset.act)){ui.panel=null;live.panelStack=[];}
  return false;
}
// Uitklapblokken (<details data-fold="naam">) blijven open of dicht als het scherm ververst (GPS, een tik op een knop)
// Blokken op Tas ("tas…") en op Meer ("set-…", 3.20.0) onthouden het ook na herstarten (ui.tasFold); de rest alleen zolang de app open is.
// FOLD_DEF: wat open staat zolang je het nooit zelf hebt dichtgeklapt (Account en In de baan)
const FOLD_DEF={"set-acct":1,"set-play":1},keepFold=k=>/^(tas|set-)/.test(k);
const foldOpen=k=>{if(keepFold(k)){const f=ui.tasFold||{};return(k in f?f[k]:FOLD_DEF[k])?" open":"";}return live.folds&&live.folds[k]?" open":"";};
document.addEventListener("toggle",e=>{const d=e.target,k=d&&d.dataset&&d.dataset.fold;if(!k)return;
  if(keepFold(k)){if(!!foldOpen(k)!==d.open){ui.tasFold=Object.assign({},ui.tasFold,{[k]:d.open});persist();}}else{live.folds=live.folds||{};live.folds[k]=d.open;}},true);
