/* Mijn Caddy - overlay.js
   Eén manier voor schermen die even over de app heen schuiven (net als de score-overlay): ui.panel = naam.
   Een paneel opent met een knop data-panel="naam" en sluit met ✕, een tik op de achtergrond of een keuze.
   Nieuw paneel? Voeg het toe aan PANELS met een titel en een functie die de inhoud geeft. */
"use strict";
const PANELS={
  holes:{label:()=>"Hole kiezen",title:()=>"Naar welke hole?",body:()=>holePickHtml()},          // holepick.js
  changelog:{label:()=>"Mijn Caddy · versie "+APP_VERSION,title:()=>"Wat is er nieuw?",body:()=>changelogHtml()}, // changelog.js
  note:{label:holeLbl,title:()=>"Mijn notitie",body:()=>noteBody(curHole())},          // view-extra.js
  tee:{label:()=>"Voor alle holes",title:()=>"Mijn tee",body:()=>teeBody()},
  holefix:{label:holeLbl,title:()=>"Klopt de kaart niet?",body:()=>holeFixBody(curHole())},
  gps:{label:()=>"GPS",title:()=>"Locatie aanzetten",body:()=>gpsHelpBody()}
};
function panelHtml(){
  const p=PANELS[ui.panel];if(!p)return"";
  return`<div class="sheet-bg" data-close="panel"></div>
  <div class="sheet panel${ui.panelAnim?" anim":""}" role="dialog" aria-modal="true" aria-label="${esc(p.title())}">
    <div class="sheet-head"><div><span class="label">${esc(p.label())}</span><h2>${esc(p.title())}</h2></div>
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
    <button type="button" class="btn" data-act="panelClose">Begrepen</button>`;
}
function openPanel(name){ui.panel=name;ui.panelAnim=true;render();ui.panelAnim=false;}
function closePanel(){ui.panel=null;render();}
// Klikken: true = afgehandeld (play-actions.js roept dit als eerste aan)
function panelClick(t){
  if(t.dataset.panel){openPanel(t.dataset.panel);return true;}
  if(t.dataset.act==="panelClose"){closePanel();return true;}
  // Een actie in een paneel die op de kaart verdergaat (bijv. tee verplaatsen): paneel dicht, events.js doet de rest
  if(ui.panel&&t.dataset.act&&t.closest(".sheet.panel"))ui.panel=null;
  return false;
}
