/* Mijn Caddy - picker-options.js
   De lijst onder het zoekveld bij Club toevoegen / Reserveclub toevoegen / wisselen. Elke regel heeft een duidelijke
   knop; een club die je al hebt staat er ook, met "verplaatsen" in plaats van een stille "niets gevonden". */
"use strict";
function pickOptions(){
  const q=(ui.pickQ||"").toLowerCase().replace(/[-°]/g," ").trim();
  const toks=q.split(/\s+/).filter(Boolean),adding=String(ui.picking).startsWith("new"),out=ui.picking==="new-out";
  const verb=adding?"＋ Toevoegen":"Kiezen";
  const own=o=>bag.clubs.find(c=>sameName(c.name,o.name)||nameKey(c.name)===nameKey(o.name));
  const hits=CATALOG.filter(o=>toks.every(t=>o.hay.includes(t)));
  let html=hits.map(o=>{const c=own(o);
    if(c){ // heb je al: bij toevoegen meteen naar de goede sectie kunnen verplaatsen
      const wrong=adding&&(out?c.inBag!==false:c.inBag===false);
      return wrong?`<button type="button" role="option" data-move="${esc(c.id)}"><span>${esc(c.name)} <small>${out?"zit in je tas":"staat niet in je tas"}</small></span><b class="pk-go">${out?"Uit je tas":"In je tas"}</b></button>`
        :`<div class="pk-have"><span>${esc(c.name)}</span><span>heb je al</span></div>`;}
    const e=estimate(o);
    return`<button type="button" role="option" data-pick="${esc(o.name)}"><span>${esc(o.name)}${e.carry?` <small>± ${e.carry} m</small>`:""}</span><b class="pk-go">${verb}</b></button>`;}).join("");
  const raw=(ui.pickQ||"").trim();
  if(raw&&!CATALOG.some(o=>nameKey(o.name)===nameKey(raw))&&!bag.clubs.some(c=>nameKey(c.name)===nameKey(raw)))
    html+=`<button type="button" role="option" data-pickcustom="1"><span>“${esc(raw.slice(0,24))}” <small>eigen club, afstand zelf invullen</small></span><b class="pk-go">${verb}</b></button>`;
  if(!html)html=`<div class="small" style="padding:8px">Geen club gevonden.</div>`;
  return html;
}
// Op iPhone: tik op een regel niet laten "opeten" door het toetsenbord dat dichtgaat (zoekveld houdt de focus)
view.addEventListener("pointerdown",e=>{if(e.target.closest(".picklist button"))e.preventDefault();});
