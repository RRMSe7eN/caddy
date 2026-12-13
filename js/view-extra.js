/* Mijn Caddy - view-extra.js
   Kleine kaarten van fase 2: notitie per hole, je tee en de besparingsmodus.
   Gegevens in mine.js (notities, tee) en ui.saver; knoppen in play-actions.js. */
"use strict";
// Notitie bij deze hole: zichtbaar bovenaan als je er een hebt, bewerken in een uitklapblok
const noteLine=h=>{const n=holeNote(h);return n?`<div class="noteline">📝 ${esc(n)}</div>`:"";};
function noteCard(h){
  const n=holeNote(h);
  return`<details class="why" data-key="note"><summary>📝 Mijn notitie bij deze hole${n?"":" (leeg)"}</summary>
    <textarea id="holeNote" rows="3" maxlength="500" placeholder="Bijv. green helt sterk naar het water · driver te lang, neem hout 3">${esc(n)}</textarea>
    <div class="small">Alleen op dit toestel, per baan bewaard. Staat de volgende keer bovenaan bij deze hole.</div></details>`;
}
// Je tee: speel je van een andere tee dan die op de kaart, dan kloppen lengtes en het afslagadvies niet
function teeCard(){
  const t=teeAdj(),b=(v,l)=>`<button type="button" class="pill" data-tee="${v}">${l}</button>`;
  return`<details class="why" data-key="tee"${t?" open":""}><summary>Mijn tee${t?`: ${t>0?"+":"−"}${Math.abs(t)} m per hole`:""}</summary>
    <p>Speel je van een andere tee dan op de kaart (bijv. rood in plaats van geel)? Geef aan hoeveel langer of korter een hole gemiddeld is. Lengtes en het advies vanaf de tee rekenen dan mee. Met GPS op de hole rekent de app altijd vanaf je echte plek.</p>
    <div class="row" style="flex-wrap:wrap;gap:6px">${b(-20,"−20 m")}${b(-5,"−5 m")}${b(5,"+5 m")}${b(20,"+20 m")}${t?b(0,"Zoals de kaart"):""}</div>
    <div class="small">Per hole precies? Gebruik "Klopt deze hole op de kaart niet?" › tee verplaatsen.</div></details>`;
}
// Besparingsmodus (Tas): minder GPS, minder hertekenen, geen luchtfoto
function saverCard(){
  return`<div class="saver"><div><b>Batterij sparen</b><div class="small">GPS minder vaak (behalve tijdens een slag die je meet), scherm pas bijwerken bij 5 m verplaatsing, en de kaart zonder luchtfoto. Afstanden zijn dan iets minder vers.</div></div>
    <button type="button" class="pill" data-saver="1" aria-pressed="${!!ui.saver}">${ui.saver?"Aan":"Uit"}</button></div>`;
}
