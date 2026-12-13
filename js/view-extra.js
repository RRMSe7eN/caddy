/* Mijn Caddy - view-extra.js
   Kleine onderdelen rond een hole: notitie, je tee, de hole op de kaart corrigeren en de besparingsmodus.
   Notitie, tee en kaart openen als overlay (overlay.js) vanaf één rij knoppen onder de kaart (holeToolsRow).
   Gegevens in mine.js (notities, tee) en ui.saver; knoppen in play-actions.js en events.js. */
"use strict";
// Notitie bij deze hole: zichtbaar bovenaan als je er een hebt
const noteLine=h=>{const n=holeNote(h);return n?`<div class="noteline">📝 ${esc(n)}</div>`:"";};
const holeChanged=h=>!!(h.tfix||h.gfix||(course.flips&&course.flips[h.loop+"|"+h.no]));
// Eén rij knoppen onder de kaart in plaats van drie uitklapblokken
function holeToolsRow(h,a){
  const n=holeNote(h),t=teeAdj(),hz=hazardRows(a).length,gl=greenLabel(h);
  return`<div class="holetools">
    ${hz?`<button type="button" class="pill" data-panel="hazards">⚠ Hindernissen ${hz}</button>`:""}
    ${gl?`<button type="button" class="pill" data-panel="green">${esc(gl)}</button>`:""}
    <button type="button" class="pill" data-panel="note">📝 Notitie${n?" ✓":""}</button>
    <button type="button" class="pill" data-panel="tee">Mijn tee${t?` ${t>0?"+":"−"}${Math.abs(t)} m`:""}</button>
    <button type="button" class="pill" data-panel="holefix">Hole aanpassen${holeChanged(h)?" ✓":""}</button>
    <button type="button" class="pill" data-panel="calc">🧮 Zelf rekenen</button></div>`;
}
function noteBody(h){
  return`<textarea id="holeNote" rows="4" maxlength="500" placeholder="Bijv. green helt sterk naar het water · driver te lang, neem hout 3">${esc(holeNote(h))}</textarea>
    <div class="small">Wordt meteen bewaard, alleen op dit toestel en per baan. Staat de volgende keer bovenaan bij deze hole.</div>
    <button type="button" class="btn" data-act="panelClose">Klaar</button>`;
}
// Je tee: speel je van een andere tee dan die op de kaart, dan kloppen lengtes en het afslagadvies niet
function teeBody(){
  const t=teeAdj(),b=(v,l)=>`<button type="button" class="pill" data-tee="${v}">${l}</button>`;
  return`<div class="teenow">${t?`Holes zijn <b>${Math.abs(t)} m ${t>0?"langer":"korter"}</b> dan op de kaart`:"Je speelt van de tee op de kaart"}</div>
    <div class="row" style="flex-wrap:wrap;gap:6px">${b(-20,"−20 m")}${b(-5,"−5 m")}${b(5,"+5 m")}${b(20,"+20 m")}${t?b(0,"Zoals de kaart"):""}</div>
    <p class="small">Speel je van een andere tee (bijv. rood in plaats van geel)? Geef aan hoeveel langer of korter een hole gemiddeld is. Met GPS op de hole rekent de app altijd vanaf je echte plek. Per hole precies: "Kaart klopt niet?" › tee verplaatsen.</p>`;
}
// Klopt de hole op de kaart niet (tee of green verkeerd, achterstevoren)? Een knop sluit de overlay, daarna tik je op de kaart.
function holeFixBody(h){
  const flip=course.flips&&course.flips[h.loop+"|"+h.no];
  return`<div class="field"><span class="label">Par${h.parTagged===false?" (geschat)":""}</span>${parSeg(h)}</div>
    <div class="small">Staat de tee of de green verkeerd, of is de hole achterstevoren getekend? Kies wat je wilt aanpassen en tik daarna op de kaart. De app onthoudt het voor deze baan.</div>
    <div class="maptools">
      <button type="button" class="pill" data-act="placeTee">▢ Tee verplaatsen</button>
      ${h.tfix?`<button type="button" class="pill" data-act="resetTee">Tee terugzetten</button>`:""}
      <button type="button" class="pill" data-act="placeGreen">◎ Green verplaatsen</button>
      ${h.gfix?`<button type="button" class="pill" data-act="resetGreen">Green terugzetten</button>`:""}
      <button type="button" class="pill" data-act="flipHole">⇅ Tee/green omdraaien${flip?" (aangepast)":""}</button>
    </div>`;
}
// Besparingsmodus (Tas): minder GPS, minder hertekenen, geen luchtfoto
function saverCard(){
  return`<div class="saver"><div><b>Batterij sparen</b><div class="small">Minder GPS, geen luchtfoto</div></div>
    <button type="button" class="pill" data-saver="1" aria-pressed="${!!ui.saver}">${ui.saver?"Aan":"Uit"}</button></div>`;
}
// Par kiezen voor een hole van de baan (coursedata.js setParFix); i = index in course.holes
function parSeg(h,i){
  const idx=i!=null?i:ui.hole;
  return`<div class="seg" role="group">${[3,4,5].map(v=>`<button type="button" data-parfix="${v}" data-pi="${idx}" aria-pressed="${h.par===v}">Par ${v}</button>`).join("")}</div>`;
}
