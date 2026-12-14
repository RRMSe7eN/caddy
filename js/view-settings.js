/* Mijn Caddy - view-settings.js
   Tabblad Meer (instellingen): account, uiterlijk, voorlezen, batterij, opgeslagen banen, back-up en versie.
   Elke regel opent een venster (overlay.js); de inhoud staat in de bestanden die daar genoemd worden. */
"use strict";
function viewSettings(){return settingsCard();}
// Eén kaart met regels; elke regel opent een venster (overlay.js)
function settingsCard(){
  const row=(p,t,v)=>`<button type="button" class="setrow" data-panel="${p}"><span>${t}</span><span class="small">${v} ›</span></button>`;
  const sk=SKINS.find(s=>s.id===loadSkin())||SKINS[0],n=savedCourses().length;
  return`<section class="card settings"><h2>Instellingen</h2>
    ${row("account",account?"Account":"Inloggen",account?"ingelogd":"niet verplicht")}
    ${canSpeak()?row("speak","Voorlezen",ui.speakAuto?"automatisch":"als je erom vraagt"):""}
    ${row("skin","Uiterlijk",esc(sk.name))}
    <div class="setrow setseg"><span>Onderbalk</span><div class="seg" role="group" aria-label="Onderbalk">${[["both","Met icoon"],["labels","Alleen woord"]].map(([v,t])=>`<button type="button" data-act="navStyle" data-val="${v}" aria-pressed="${(ui.navStyle==="labels")===(v==="labels")}">${t}</button>`).join("")}</div></div>
    ${row("tools","Knoppen op de kaart",(()=>{const s=sidesNow();return`${s.L.length} links · ${s.R.length} rechts`;})())}
    ${saverCard()}
    ${row("storage","Opgeslagen banen",n===1?"1 baan":n+" banen")}
    ${row("backup","Back-up en herstel","als tekst bewaren")}
    ${row("changelog","Versie "+esc(versionLabel(APP_VERSION)),"wat is er nieuw?")}
    <div class="madeby">Mijn Caddy · gemaakt door R.M. · © 2026</div>
  </section>`;
}

/* ===== Voorheen view-storage.js (samengevoegd zodat de upload onder 100 bestanden blijft) ===== */
/* Mijn Caddy - view-storage.js
   Kaart "Opgeslagen banen" op Tas: welke banen staan op dit apparaat (offline te gebruiken), hoeveel ruimte,
   en verwijderen. Rondes, je tas en je eigen tee/green-aanpassingen blijven altijd bewaard (store.js). */
function storageCard(){
  const list=savedCourses();
  const rows=list.length?list.map(c=>`<li><div><b>${esc(c.name)}</b><span class="small">${c.holes} holes · ±${c.kb} kB${c.current?" · nu in gebruik":""}</span></div>
      ${c.current?"":`<button type="button" class="pill" data-forget="${esc(c.id)}">Verwijderen</button>`}</li>`).join("")
    :`<li><span class="small">Nog geen banen opgeslagen.</span></li>`;
  return`<section class="card"><h2>Opgeslagen banen</h2>
    <div class="small">Een baan die je hebt geopend staat op dit apparaat, zodat je hem zonder internet kunt spelen. Verwijderen maakt ruimte vrij; je rondes, je tas en je eigen tee/green-aanpassingen blijven bewaard. Totaal in gebruik: ±${storeKb()} kB.</div>
    <ul class="courses">${rows}</ul>
  </section>`;
}
