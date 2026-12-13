/* Mijn Caddy - view-storage.js
   Kaart "Opgeslagen banen" op Tas: welke banen staan op deze telefoon (offline te gebruiken), hoeveel ruimte,
   en verwijderen. Rondes, je tas en je eigen tee/green-aanpassingen blijven altijd bewaard (store.js). */
"use strict";
function storageCard(){
  const list=savedCourses();
  const rows=list.length?list.map(c=>`<li><div><b>${esc(c.name)}</b><span class="small">${c.holes} holes · ±${c.kb} kB${c.current?" · nu in gebruik":""}</span></div>
      ${c.current?"":ui.armedForget===c.id?`<button type="button" class="btn warn" data-forget="${esc(c.id)}" style="min-height:36px;padding:4px 10px">Zeker?</button>`
        :`<button type="button" class="pill" data-forget="${esc(c.id)}">Verwijderen</button>`}</li>`).join("")
    :`<li><span class="small">Nog geen banen opgeslagen.</span></li>`;
  return`<details class="card" data-key="storage"><summary><h2 style="display:inline">Opgeslagen banen</h2> <span class="small">(${list.length})</span></summary>
    <div class="small">Een baan die je hebt geopend staat op je telefoon, zodat je hem zonder internet kunt spelen. Verwijderen maakt ruimte vrij; je rondes, je tas en je eigen tee/green-aanpassingen blijven bewaard. Totaal in gebruik: ±${storeKb()} kB.</div>
    <ul class="courses">${rows}</ul>
  </details>`;
}
