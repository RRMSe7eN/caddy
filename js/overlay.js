/* Mijn Caddy - overlay.js
   Eén manier voor schermen die even over de app heen schuiven (net als de score-overlay): ui.panel = naam.
   Een paneel opent met een knop data-panel="naam" en sluit met ✕, een tik op de achtergrond of een keuze.
   Nieuw paneel? Voeg het toe aan PANELS met een titel en een functie die de inhoud geeft. */
"use strict";
const PANELS={
  holes:{label:()=>live.holesMode==="ronde"?"Ronde":"Hole en ronde",title:()=>live.holesMode==="ronde"?"Ronde wijzigen":"Naar welke hole?",body:()=>holePickHtml()},          // holeplay.js
  tools:{label:()=>"Instellingen",title:()=>"Knoppen op de kaart",body:()=>toolsBody()},             // map-tools.js
  wx:{label:()=>"Baan",title:()=>"Weer · komende 4 uur",body:()=>weatherBody()},
  cinfo:{label:()=>live.cinfo&&live.cinfo.pick?"Baan kiezen":"Over deze baan",title:()=>live.cinfo?live.cinfo.name:"Baan",body:()=>courseInfoBody()}, // view-course.js             // view-baan.js
  changelog:{label:()=>"Mijn Caddy · "+versionLabel(APP_VERSION),title:()=>"Wat is er nieuw?",body:()=>versionTools()+changelogHtml()}, // toast.js (versie controleren) + changelog.js
  note:{label:holeLbl,title:()=>"Mijn notitie",body:()=>noteBody(curHole())},          // view-extra.js
  tee:{label:()=>"Deze ronde",title:()=>"Je tee",body:()=>teeBody()},
  holefix:{label:holeLbl,title:()=>"Klopt de hole niet?",body:()=>holeFixBody(curHole())},
  baancheck:{label:()=>course?course.name:"Baan",title:()=>"Baangegevens per hole",body:()=>baancheckBody()}, // view-extra.js
  gps:{label:()=>"GPS",title:()=>"Locatie aanzetten",body:()=>gpsHelpBody()},
  why:{label:holeLbl,title:()=>"Uitleg bij het advies",body:()=>moreBody()},            // view-advice.js (nu samen met "more")
  hazards:{label:holeLbl,title:()=>"Hindernissen",body:()=>hazardBody(live.adv)},
  green:{label:holeLbl,title:()=>"De green",body:()=>greenBody(curHole(),gpsInfo())},       // view-green.js
  layers:{label:()=>"Kaart",title:()=>"Kaart en lijnen",body:()=>(ui.saver?"":seg("mapStyle",[["photo","Luchtfoto"],["map","Kaart"]],ui.mapStyle==="map"?"map":"photo"))+layerPills()+`<p class="small"><b>Mikpunt</b>: groen gestippeld = waar je op richt om door de wind goed te landen; de lichte oranje boog laat zien hoe de wind de bal meeneemt. <b>Spreiding</b>: ovaal = waar ±8 van de 10 slagen landen. Gestippeld = geschat (nog te weinig eigen slagen met deze club), doorgetrokken = uit je eigen gemeten slagen. De witte stippellijn is de route van de hole. Tik op de kaart om een afstand te meten; sleep de stip om hem te verplaatsen.</p>`},
  game:{label:()=>"Deze ronde",title:()=>"Spelvorm",body:()=>gameBody()},                    // view-game.js
  hcp:{label:()=>"Deze ronde",title:()=>"Handicap en Stableford",body:()=>hcpBody(roundStableford(hcpRound()))}, // view-ronde.js
  speak:{label:()=>"Instellingen",title:()=>"Voorlezen",body:()=>speakBody()},               // speak.js
  strava:{label:()=>"Deze ronde",title:()=>"Naar Strava",body:()=>stravaBody()},           // view-strava.js
  account:{label:()=>"Instellingen",title:()=>account?"Account":"Inloggen",body:()=>accountCard()},  // view-account.js
  skin:{label:()=>"Instellingen",title:()=>"Uiterlijk",body:()=>skinCard()},
  storage:{label:()=>"Instellingen",title:()=>"Opgeslagen banen",body:()=>storageCard()},    // view-settings.js
  backup:{label:()=>"Instellingen",title:()=>"Back-up en herstel",body:()=>backupBody()},     // view-tas.js
  privacy:{label:()=>"Instellingen",title:()=>"Privacy en gegevens",body:()=>privacyBody()}, // view-settings.js
  report:{label:()=>"Instellingen",title:()=>"Probleem melden",body:()=>reportBody()}, // view-settings.js
  overview:{label:()=>"Mijn tas",title:()=>"Afstanden in beeld",body:()=>overviewHtml()},
  more:{label:holeLbl,title:()=>"Uitleg bij het advies",body:()=>moreBody()},
  calc:{label:()=>"Zonder GPS of kaart",title:()=>"Zelf rekenen",body:()=>viewSlag()},              // view-slag.js
};
function panelHtml(){
  const p=PANELS[ui.panel];if(!p)return"";
  return`<div class="sheet-bg" data-close="panel"></div>
  <div class="sheet panel${ui.panelAnim?" anim":""}" role="dialog" aria-modal="true" aria-label="${esc(p.title())}">
    <div class="sheet-head">${(live.panelStack||[]).length?`<button type="button" class="sheet-back" data-act="panelBack" aria-label="Terug">‹</button>`:""}<div class="sheet-ttl"><span class="label">${esc(p.label())}</span><h2>${esc(p.title())}</h2></div>
      <button type="button" class="sheet-x" data-act="panelClose" aria-label="Sluiten">✕</button></div>
    ${p.body()}
  </div>`;
}
function holeLbl(){return"Hole "+holeNoOf(ui.hole);}
// Uitleg als Safari geen locatie mag gebruiken (live.js zet live.gpsErr)
function gpsHelpBody(){
  return`<ol class="steps"><li>Open <b>Instellingen</b> op je iPhone.</li><li>Ga naar <b>Privacy en beveiliging › Locatievoorzieningen</b>.</li>
    <li>Zet Locatievoorzieningen aan en kies <b>Safari-websites</b>.</li><li>Kies <b>Bij gebruik van app</b> en zet <b>Nauwkeurige locatie</b> aan.</li>
    <li>Open Mijn Caddy opnieuw en tik op <b>GPS aan</b>.</li></ol>
    <button type="button" class="btn" data-act="panelClose">Klaar</button>`;
}
const PANEL_CLOSE_ON=["placeTee","placeGreen","placePin"];
// Vanuit een venster een ander venster openen: het vorige onthouden, zodat ‹ Terug ernaar teruggaat (✕ sluit alles)
function openPanel(name){ui.toolsOpen=false;live.panelStack=panelPush(live.panelStack,ui.panel,name);ui.panel=name;ui.panelAnim=true;render();ui.panelAnim=false;}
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
const foldOpen=k=>live.folds&&live.folds[k]?" open":"";
document.addEventListener("toggle",e=>{const d=e.target;if(d&&d.dataset&&d.dataset.fold){live.folds=live.folds||{};live.folds[d.dataset.fold]=d.open;}},true);
