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
    ${a.aim?`<h3>Het mikpunt</h3>${aimWhy(a.aim).map(l=>`<p>${l}</p>`).join("")}`:""}
    ${a.tips.length?`<h3>Tips</h3><ul class="tips">${a.tips.map(t=>`<li><span>${t}</span></li>`).join("")}</ul>`:""}
    <p class="small">${a.onHole?`Live vanaf jouw plek: ${r(a.d)} m tot ${a.pin?"de vlag":"het midden van de green"}.`:"Gerekend vanaf de tee. Sta je met GPS op de hole, dan rekent het advies vanaf jouw plek."}</p>`;
}
// Overlay "Hindernissen": tot waar je kunt slaan en hoe ver je moet om eroverheen te komen. "Speelt" telt wind en temperatuur mee.
const hazardRows=a=>a&&a.hz?a.hz.filter(z=>z.hi>0).slice(0,8):[];
function hazardBody(a){
  const rows=hazardRows(a);
  if(!rows.length)return`<div class="small">Geen water of bunkers op of naast je lijn.</div>`;
  const corr=Math.abs(a.k-1)>=0.02;
  return`<div class="hzgrid"><span class="label">Wat</span><span class="label">Tot</span><span class="label">Over</span>
    ${rows.map(z=>`<span>${z.t==="water"?"💧 Water":"⛱ Bunker"} <span class="small">${z.green?"bij de green":z.side==="voor"?"op je lijn":z.side}</span></span>
      <b class="num">${r(z.lo)}</b><b class="num">${r(z.hi)}${corr?`<small> · speelt ${r(z.hi*a.k)}</small>`:""}</b>`).join("")}</div>
    <div class="small">Meters ${a.where} langs de speellijn. <b>Tot</b> = waar de hindernis begint, <b>Over</b> = hoe ver je bal moet vliegen.${corr?" \"Speelt\" telt wind en temperatuur mee.":""}</div>`;
}
// De gele regel onderin Baan: je advies, of (als je een punt op de kaart tikte) het advies naar dat punt
function adviceLine(a){
  if(!a)return"";
  const t=live.tap&&a.tap,s0=a.steps[0];
  if(t)return`<div class="pline tapped"><span><b>${t.club?esc(t.club):"–"}</b> · ${Math.round(t.d)} m naar je punt${Math.round(t.plays)!==Math.round(t.d)?` · speelt ${Math.round(t.plays)}`:""}${t.short?" · te ver":""}</span><button type="button" data-act="clearTap" aria-label="Mikpunt weghalen">✕</button></div>`;
  const pl=/speelt als (\d+) m/.exec(s0.txt||""),aim=a.aim?shortAim(a.aim.txt.head):"";
  const rest=esc([pl?`speelt ${pl[1]}`:String(s0.txt||"").replace(/<[^>]+>/g,""),aim].filter(Boolean).join(" · "));
  return`<div class="pline conf-${a.aim?a.aim.conf.lvl:"hoog"}"><span><i class="pe">🎯 </i><b>${esc(s0.club)}</b>${rest?` · ${rest}`:""}</span>${canSpeak()?`<button type="button" data-act="speak" aria-label="Advies voorlezen">🔊</button>`:""}</div>`;
}
