/* Mijn Caddy - view-advice.js
   Het adviesblok op Baan (eerste slag, slagenplan, ligging/vlag, waarom, tips) en de lijst met hindernissen.
   Rekenwerk in advice.js (holeAdvice); dit bestand maakt er alleen HTML van. Losgehaald uit view-baan.js. */
"use strict";
// Het adviesblok: eerste slag, slagenplan, ligging/vlag kiezen, "Waarom …?" en tips (gegevens uit holeAdvice)
function adviceHtml(a){
  if(!a)return"";
  const s0=a.steps[0];
  const why=a.why?`<details class="why" data-key="why"><summary>Waarom ${esc(a.why.club)}${a.why.club!==s0.club?" bij de approach":""}${a.why.diff?` (${a.why.diff>0?"+":"−"}${Math.abs(a.why.diff)} club${Math.abs(a.why.diff)>1?"s":""})`:""}?</summary>${a.why.lines.map(l=>`<p>${l}</p>`).join("")}</details>`:"";
  return`<div class="qa">
    <div class="qa-top"><span class="label">${s0.lbl} ${a.where}</span><b>${esc(s0.club)}</b><span class="small">${s0.txt}</span>${canSpeak()?`<button type="button" class="pill speak" data-act="speak" aria-label="Advies voorlezen">🔊</button>`:""}</div>
    ${aimHtml(a.aim)}
    ${a.steps.length>1?`<ol class="plan">${a.steps.map((s,i)=>`<li><span class="pn">${i+1}</span><span><b>${esc(s.club)}</b> <span class="small">${s.lbl}</span></span><span class="small">${s.txt}</span></li>`).join("")}</ol>`:""}
    ${a.onHole&&!a.atTee?`<div class="qa-opt"><span class="label">Ligging</span>${seg("lie",lieOpts(["fairway","rough","deep","bunker"]),a.lie)}</div>`:""}
    ${s0.lbl==="Approach"&&!a.pin?`<div class="qa-opt"><span class="label">Vlag</span>${seg("pin",[["front","Voor"],["mid","Midden"],["back","Achter"]],ui.pin||"mid")}</div>
      <div class="small">Precies weten? Tik onder de kaart op <b>⚑ Vlag plaatsen</b>.</div>`:""}
    ${why}
    <div class="qa-gps">${a.onHole?`📍 Live vanaf jouw plek: ${r(a.d)} m tot ${a.pin?"de vlag":"het midden van de green"}. Past zich aan terwijl je loopt.`:live.pos?"Ben je op deze hole, dan rekent het advies vanaf jouw GPS-positie.":"Zet GPS aan, dan rekent het advies na je afslag vanaf jouw plek."}</div>
    ${a.tips.length?`<ul class="tips">${a.tips.slice(0,2).map(t=>`<li><span>${t}</span></li>`).join("")}</ul>`:""}
    ${a.tips.length>2?`<details class="why" data-key="moretips"><summary>Meer tips (${a.tips.length-2})</summary><ul class="tips">${a.tips.slice(2).map(t=>`<li><span>${t}</span></li>`).join("")}</ul></details>`:""}
  </div>`;
}
// Hindernissen op deze hole met afstanden vanaf jou (of de tee): tot waar je kunt slaan en hoe ver je moet om eroverheen te
// komen. "Speelt als" telt wind en temperatuur mee. Uitklapbaar, zodat het scherm rustig blijft.
function hazardList(a){
  if(!a||!a.hz.length)return"";
  const rows=a.hz.filter(z=>z.hi>0).slice(0,8);
  if(!rows.length)return"";
  const corr=Math.abs(a.k-1)>=0.02;
  return`<details class="why hzlist" data-key="hazards"><summary>Hindernissen op deze hole (${rows.length})</summary>
    <div class="hzgrid"><span class="label">Wat</span><span class="label">Tot</span><span class="label">Over</span>
    ${rows.map(z=>`<span>${z.t==="water"?"💧 Water":"⛱ Bunker"} <span class="small">${z.green?"bij de green":z.side==="voor"?"op je lijn":z.side}</span></span>
      <b class="num">${r(z.lo)}</b><b class="num">${r(z.hi)}${corr?`<small> · speelt ${r(z.hi*a.k)}</small>`:""}</b>`).join("")}</div>
    <div class="small">Meters ${a.where} langs de speellijn. <b>Tot</b> = waar de hindernis begint, <b>Over</b> = hoe ver je bal moet vliegen om eroverheen te zijn.${corr?" \"Speelt\" telt wind en temperatuur mee.":""}</div>
  </details>`;
}
