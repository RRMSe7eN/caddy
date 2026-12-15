/* Mijn Caddy - view-advice.js
   Het advies op Baan en de uitleg erbij. Onderin Baan staat altijd de kop (club, afstand, mikpunt: adviceHead);
   na omhoog vegen de rest (adviceMore). Waarom, alle tips en de hindernissen openen als overlay (overlay.js).
   Rekenwerk in advice.js (holeAdvice); dit bestand maakt er alleen HTML van. */
"use strict";
// Kop van het advies (altijd zichtbaar onderin Baan): club groot, hoe ver hij speelt, mikpunt. a = holeAdvice().
function adviceHead(a){
  if(!a)return"";
  const s0=a.steps[0];
  return`<div class="qa-top"><span class="label">${stepLbl(s0.lbl)} ${a.where}</span><b>${esc(clubLbl(s0.club))}</b><span class="small">${s0.txt}</span>${canSpeak()?`<button type="button" class="pill speak" data-act="speak" aria-label="${t("more.speak")}">🔊</button>`:""}</div>
    ${aimLine(a.aim)}`;
}
// Pure (getest): tips die alleen een hindernis opsommen staan al bij Hindernissen; die hier weglaten.
// Een tip die de clubkeuze uitlegt ("… daarom Hybride 4") blijft staan.
function adviceTips(tips){
  // Herkent de opsomming in beide talen (tip.hzLine/hzAlong/hzSide in lang-*.js)
  const list=x=>/^(Water|Bunker) (op je lijn|langs je lijn|links|rechts|on your line|along your line|left|right)/.test(x)&&!/daarom|so take/i.test(x);
  const own=(tips||[]).filter(x=>!list(x));
  return{own,hz:(tips||[]).length-own.length};
}
// Venster "Uitleg bij het advies" (één venster, voorheen Advies en tips + Waarom): plan, ligging, vlag, waarom, mikpunt, tips
// Ligging kiezen (alleen onderweg, niet op de tee): verandert het advies en de slag naar je punt
const lieRow=a=>a&&a.onHole&&!a.atTee?`<div class="qa-opt">${seg("lie",lieOpts(["fairway","rough","deep","bunker"]),a.lie)}</div>`:"";
// noLie: de ligging staat al boven (bij een punt op de kaart, view-shot.js)
function adviceMore(a,noLie){
  if(!a)return"";
  const s0=a.steps[0],w=a.why,tp=adviceTips(a.tips),nh=hazardRows(a).length;
  return`<ol class="plan">${a.steps.map((s,i)=>`<li><span class="pn">${i+1}</span><b>${esc(clubLbl(s.club))}</b><span class="small">${s.txt}</span></li>`).join("")}</ol>
    ${noLie?"":lieRow(a)}
    ${w?`<details class="fold" data-fold="why"${foldOpen("why")}><summary><h3>${t(w.club!==s0.club?"am.whyAppr":"am.why",{club:esc(clubLbl(w.club))})}${w.diff?` (${w.diff>0?"+":"−"}${t("am.nClub",{n:Math.abs(w.diff)})})`:""}</h3><span class="small">${esc(w.short||"")}</span></summary>${w.lines.map(l=>`<p>${l}</p>`).join("")}</details>`:""}
    ${a.aim?`<details class="fold" data-fold="aim"${foldOpen("aim")}><summary><h3>${t("am.aim")}</h3>${aimLine(a.aim)}</summary>${aimWhy(a.aim).map(l=>`<p>${l}</p>`).join("")}</details>`:""}
    ${tp.own.length?`<h3>${t("am.tips")}</h3><ul class="tips">${tp.own.map(x=>`<li><span>${x}</span></li>`).join("")}</ul>`:""}
    ${nh?`<button type="button" class="linkbtn more" data-panel="hazards">⚠ ${t("am.hz",{n:nh})} ›</button>`:""}
    <p class="small">${a.onHole?t(a.pin?"am.livePin":"am.liveMid",{m:r(a.d)}):t("am.fromTee")}</p>`;
}
const whyBody=a=>a?adviceMore(a):`<div class="small">${t("shot.noAdvice")}.</div>`; // oude naam (venster "why")
// Hindernissen bij het advies (venster: hazards.js)
// Naast je lijn en vlak bij je (< 40 m): hoort bij een andere hole, niet tonen
const hazardRows=a=>a&&a.hz?a.hz.filter(z=>z.hi>0&&(z.side==="voor"||z.hi>=40)).slice(0,8):[];
