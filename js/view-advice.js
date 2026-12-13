/* Mijn Caddy - view-advice.js
   Het advies op Baan en de uitleg erbij. Onderin Baan staat altijd de kop (club, afstand, mikpunt: adviceHead);
   na omhoog vegen de rest (adviceMore). Waarom, alle tips en de hindernissen openen als overlay (overlay.js).
   Rekenwerk in advice.js (holeAdvice); dit bestand maakt er alleen HTML van. */
"use strict";
// Kop van het advies (altijd zichtbaar onderin Baan): club groot, hoe ver hij speelt, mikpunt. a = holeAdvice().
function adviceHead(a){
  if(!a)return"";
  const s0=a.steps[0];
  return`<div class="qa-top"><span class="label">${s0.lbl} ${a.where}</span><b>${esc(s0.club)}</b><span class="small">${s0.txt}</span>${canSpeak()?`<button type="button" class="pill speak" data-act="speak" aria-label="Advies voorlezen">🔊</button>`:""}</div>
    ${aimLine(a.aim)}`;
}
// De rest (na omhoog vegen): plan, ligging, vlag, eerste tip en de link naar Waarom
function adviceMore(a){
  if(!a)return"";
  const s0=a.steps[0],more=a.tips.length>1||a.why||a.aim;
  return`${a.steps.length>1?`<ol class="plan">${a.steps.map((s,i)=>`<li><span class="pn">${i+1}</span><b>${esc(s.club)}</b><span class="small">${s.txt}</span></li>`).join("")}</ol>`:""}
    ${a.onHole&&!a.atTee?`<div class="qa-opt">${seg("lie",lieOpts(["fairway","rough","deep","bunker"]),a.lie)}</div>`:""}
    ${s0.lbl==="Approach"&&!a.pin?`<div class="qa-opt"><span class="label">Vlag</span>${seg("pin",[["front","Voor"],["mid","Midden"],["back","Achter"]],ui.pin||"mid")}</div>`:""}
    ${a.tips.length?`<div class="tip1">${a.tips[0]}</div>`:""}
    ${more?`<button type="button" class="linkbtn more" data-panel="why">Waarom ${esc(a.why?a.why.club:s0.club)}?${a.tips.length>1?` · nog ${a.tips.length-1} tip${a.tips.length>2?"s":""}`:""} ›</button>`:""}`;
}
// Overlay "Waarom": clubkeuze, mikpunt en alle tips
function whyBody(a){
  if(!a)return`<div class="small">Geen advies voor deze hole.</div>`;
  const s0=a.steps[0],w=a.why;
  return`${w?`<h3>Waarom ${esc(w.club)}${w.club!==s0.club?" bij de approach":""}${w.diff?` (${w.diff>0?"+":"−"}${Math.abs(w.diff)} club${Math.abs(w.diff)>1?"s":""})`:""}</h3>${w.lines.map(l=>`<p>${l}</p>`).join("")}`:""}
    ${a.aim?`<h3>Het mikpunt</h3>${aimLine(a.aim)}${aimWhy(a.aim).map(l=>`<p>${l}</p>`).join("")}`:""}
    ${a.tips.length?`<h3>Tips</h3><ul class="tips">${a.tips.map(t=>`<li><span>${t}</span></li>`).join("")}</ul>`:""}
    <p class="small">${a.onHole?`Live vanaf jouw plek: ${r(a.d)} m tot ${a.pin?"de vlag":"het midden van de green"}.`:"Gerekend vanaf de tee. Sta je met GPS op de hole, dan rekent het advies vanaf jouw plek."}</p>`;
}
// Hindernissen bij het advies (venster: hazard-view.js)
// Naast je lijn en vlak bij je (< 40 m): hoort bij een andere hole, niet tonen
const hazardRows=a=>a&&a.hz?a.hz.filter(z=>z.hi>0&&(z.side==="voor"||z.hi>=40)).slice(0,8):[];
