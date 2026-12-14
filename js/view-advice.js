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
// Pure (getest): tips die alleen een hindernis opsommen staan al bij Hindernissen; die hier weglaten.
// Een tip die de clubkeuze uitlegt ("… daarom Hybride 4") blijft staan.
function adviceTips(tips){
  const list=t=>/^(Water|Bunker) (op je lijn|langs je lijn|links|rechts)/.test(t)&&!/daarom/i.test(t);
  const own=(tips||[]).filter(t=>!list(t));
  return{own,hz:(tips||[]).length-own.length};
}
// Venster "Uitleg advies" (één venster, voorheen Advies en tips + Waarom): plan, ligging, vlag, waarom, mikpunt, tips
function adviceMore(a){
  if(!a)return"";
  const s0=a.steps[0],w=a.why,t=adviceTips(a.tips),nh=hazardRows(a).length;
  return`<ol class="plan">${a.steps.map((s,i)=>`<li><span class="pn">${i+1}</span><b>${esc(s.club)}</b><span class="small">${s.txt}</span></li>`).join("")}</ol>
    ${a.onHole&&!a.atTee?`<div class="qa-opt">${seg("lie",lieOpts(["fairway","rough","deep","bunker"]),a.lie)}</div>`:""}
    ${s0.lbl==="Approach"&&!a.pin?`<div class="qa-opt"><span class="label">Vlag</span>${seg("pin",[["front","Voor"],["mid","Midden"],["back","Achter"]],ui.pin||"mid")}</div>`:""}
    ${w?`<details class="fold" data-fold="why"${foldOpen("why")}><summary><h3>Waarom ${esc(w.club)}${w.club!==s0.club?" bij de approach":""}${w.diff?` (${w.diff>0?"+":"−"}${Math.abs(w.diff)} club${Math.abs(w.diff)>1?"s":""})`:""}</h3><span class="small">${esc(w.short||"")}</span></summary>${w.lines.map(l=>`<p>${l}</p>`).join("")}</details>`:""}
    ${a.aim?`<details class="fold" data-fold="aim"${foldOpen("aim")}><summary><h3>Het mikpunt</h3>${aimLine(a.aim)}</summary>${aimWhy(a.aim).map(l=>`<p>${l}</p>`).join("")}</details>`:""}
    ${t.own.length?`<h3>Tips</h3><ul class="tips">${t.own.map(x=>`<li><span>${x}</span></li>`).join("")}</ul>`:""}
    ${nh?`<button type="button" class="linkbtn more" data-panel="hazards">⚠ ${nh} hindernis${nh>1?"sen":""} bij je lijn: welke club erover of ervoor ›</button>`:""}
    <p class="small">${a.onHole?`Live vanaf jouw plek: ${r(a.d)} m tot ${a.pin?"de vlag":"het midden van de green"}.`:"Gerekend vanaf de tee. Sta je met GPS op de hole, dan rekent het advies vanaf jouw plek."}</p>`;
}
const whyBody=a=>a?adviceMore(a):`<div class="small">Geen advies voor deze hole.</div>`; // oude naam (venster "why")
// Hindernissen bij het advies (venster: hazards.js)
// Naast je lijn en vlak bij je (< 40 m): hoort bij een andere hole, niet tonen
const hazardRows=a=>a&&a.hz?a.hz.filter(z=>z.hi>0&&(z.side==="voor"||z.hi>=40)).slice(0,8):[];
