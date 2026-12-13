/* Mijn Caddy - view-settings.js
   Tabblad Instellingen: account, uiterlijk, voorlezen, batterij, opgeslagen banen, back-up en versie.
   Elke regel opent een venster (overlay.js); de inhoud staat in de bestanden die daar genoemd worden. */
"use strict";
function viewSettings(){return settingsCard();}
// Eén kaart met regels; elke regel opent een venster (overlay.js)
function settingsCard(){
  const row=(p,t,v)=>`<button type="button" class="setrow" data-panel="${p}"><span>${t}</span><span class="small">${v} ›</span></button>`;
  const sk=SKINS.find(s=>s.id===loadSkin())||SKINS[0];
  return`<section class="card settings"><h2>Instellingen</h2>
    ${row("account",account?"☁ Account":"☁ Inloggen",account?"ingelogd":"niet verplicht")}
    ${canSpeak()?row("speak","🔊 Voorlezen",ui.speakAuto?"automatisch":"op verzoek"):""}
    ${row("skin","Uiterlijk",esc(sk.name))}
    ${row("pins","Knoppen op de kaart",pinsNow().length?pinsNow().length+" vast":"alles onder Meer")}
    ${saverCard()}
    ${row("storage","Opgeslagen banen",savedCourses().length)}
    ${row("backup","Back-up en herstel","tekst voor Notities")}
    ${row("changelog","Versie "+esc(APP_VERSION),"wat is er nieuw?")}
  </section>`;
}
