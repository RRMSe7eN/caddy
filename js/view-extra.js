/* Mijn Caddy - view-extra.js
   Kleine onderdelen rond een hole: notitie, je tee, de hole op de kaart corrigeren en de besparingsmodus.
   Notitie, tee en kaart openen als overlay (overlay.js) vanaf de knoppen rechtsonder op de kaart (map-tools.js).
   Gegevens in mine.js (notities, tee) en ui.saver; knoppen in play-actions.js en events.js. */
"use strict";
// Notitie bij deze hole: zichtbaar bovenaan als je er een hebt
const noteLine=h=>{const n=holeNote(h);return n?`<div class="noteline">📝 ${esc(n)}</div>`:"";};
const holeChanged=h=>!!(h.tfix||h.gfix||(course.flips&&course.flips[h.loop+"|"+h.no]));
function noteBody(h){
  return`<span class="clearwrap"><textarea id="holeNote" rows="4" maxlength="500" placeholder="Bijv. green helt sterk naar het water · driver te lang, neem hout 3">${esc(holeNote(h))}</textarea><button type="button" class="clearx" data-clearfor="holeNote" aria-label="Veld leegmaken">✕</button></span>
    <div class="small">Wordt meteen bewaard, per baan, en staat de volgende keer bovenaan bij deze hole. Ben je ingelogd, dan gaat hij ook naar je cloud (en dus naar je andere apparaten).</div>
    <button type="button" class="btn" data-act="panelClose">Klaar</button>`;
}
// Je tee: speel je van een andere tee dan die op de kaart, dan kloppen lengtes en het afslagadvies niet
function teeBody(){
  const t=teeAdj(),b=(v,l)=>`<button type="button" class="pill" data-tee="${v}">${l}</button>`;
  // Eerst de kleur (rating, kleur van de kaart onderin), daaronder of de holes langer of korter zijn dan op de kaart
  const col=course&&course.holes&&course.holes.length?teeColorRow(ratingKey()):"";
  return`${col}<div class="label" style="margin-top:12px">Lengte</div><div class="teenow">${t?`Holes zijn <b>${Math.abs(t)} m ${t>0?"langer":"korter"}</b> dan op de kaart`:"Je speelt van de tee op de kaart"}</div>
    <div class="row" style="flex-wrap:wrap;gap:6px">${b(-20,"−20 m")}${b(-5,"−5 m")}${b(5,"+5 m")}${b(20,"+20 m")}${t?b(0,"Zoals de kaart"):""}</div>
    <p class="small">De kleur bepaalt de course rating en de kleur van de kaart onderin. Is jouw tee langer of korter dan de tee op de kaart? Geef aan hoeveel een hole gemiddeld scheelt. Met GPS op de hole rekent de app altijd vanaf je echte plek.</p>
    <div class="fixrow"><span class="fixic" aria-hidden="true">▢</span><div class="fixtxt"><b>Ligt de tee van deze hole ergens anders?</b><span class="small">${curHole()&&curHole().tfix?"Door jou verplaatst":"Zet hem precies op de kaart"}</span></div><div class="fixbtns"><button type="button" class="pill" data-act="placeTee">Verplaatsen</button></div></div>`;
}
// Klopt de hole op de kaart niet (tee of green verkeerd, achterstevoren)? Een knop sluit de overlay, daarna tik je op de kaart.
function holeFixBody(h){
  const flip=course.flips&&course.flips[h.loop+"|"+h.no];
  // Per onderdeel één rij: wat het is, of het aangepast is, en de knoppen. Verplaatsen sluit het venster; daarna tik je op de kaart.
  const row=(ic,name,state,btns)=>`<div class="fixrow"><span class="fixic" aria-hidden="true">${ic}</span><div class="fixtxt"><b>${name}</b><span class="small">${state}</span></div><div class="fixbtns">${btns}</div></div>`;
  const b=(act,l,ghost)=>`<button type="button" class="pill${ghost?" ghost":""}" data-act="${act}">${l}</button>`;
  return`<div class="fixrow"><span class="fixic" aria-hidden="true"><b>P</b></span><div class="fixtxt"><b>Par</b><span class="small">${h.parTagged===false?"Geschat uit de lengte":"Van de kaart"}</span></div><div class="seg mini" role="group" aria-label="Par">${[3,4,5].map(v=>`<button type="button" data-parfix="${v}" data-pi="${ui.hole}" aria-pressed="${h.par===v}" aria-label="Par ${v}">${v}</button>`).join("")}</div></div>
    ${row("▢","Tee",h.tfix?"Door jou verplaatst":"Zoals op de kaart",b("placeTee","Verplaatsen")+(h.tfix?b("resetTee","Terugzetten",1):""))}
    ${row("◎","Green",h.gfix?"Door jou verplaatst":"Zoals op de kaart",b("placeGreen","Verplaatsen")+(h.gfix?b("resetGreen","Terugzetten",1):""))}
    ${row("⇅","Richting",flip?"Omgedraaid":"Tee en green zoals getekend",b("flipHole",flip?"Terugdraaien":"Omdraaien"))}
    <div class="small">Na <b>Verplaatsen</b> gaat dit venster dicht: tik dan op de kaart waar de tee of het midden van de green echt ligt. De app onthoudt het voor deze baan (en zet het in je cloud).</div>`;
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
