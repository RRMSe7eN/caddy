/* Mijn Caddy - view-extra.js
   Kleine kaarten van fase 2: notitie per hole, je tee, besparingsmodus en het balkje "Nu op de baan" op Tas.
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
// Op Tas tijdens een ronde: welke hole, hoe ver, en welke club (zodat je niet terug hoeft naar Baan)
function tasContext(){
  if(!course||course.picked===false||!round||!round.holes||!round.holes.length)return"";
  const h=curHole();if(!h)return"";
  const g=gpsInfo(),a=holeAdvice(h,g);if(!a)return"";
  const s0=a.steps[0],m=a.aim,far=g&&!g.far?r(g.pin!=null?g.pin:g.center):null;
  const alt=m&&s0.lbl==="Approach"?pickClub(m.plays,1):null;
  return`<section class="card tascontext"><div class="row" style="justify-content:space-between"><span class="label">Nu op de baan · hole ${esc(h.no)} · par ${h.par}</span><button type="button" class="pill" data-goto="baan">Naar Baan</button></div>
    <div><b class="big">${far!=null?far+" m":r(holeLen(h))+" m"}</b> ${far!=null?"tot de green":"holelengte"}</div>
    <div>${esc(s0.lbl)}: <b>${esc(s0.club)}</b>${m?` · speelt als ${r(m.plays)} m`:""}${alt&&alt.alt?` · alternatief ${esc(alt.alt.name)}`:""}</div>
    ${m?`<div class="small">🎯 ${esc(m.txt.head)}</div>`:""}</section>`;
}
