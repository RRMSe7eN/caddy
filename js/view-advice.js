/* Mijn Caddy - view-advice.js
   Het advies op Baan en de uitleg erbij. Onderin Baan staat altijd de kop (club, afstand, mikpunt: adviceHead);
   na omhoog vegen de rest (adviceMore). Waarom, alle tips en de hindernissen openen als overlay (overlay.js).
   Rekenwerk in advice.js (holeAdvice); dit bestand maakt er alleen HTML van. */
"use strict";
// Kop van het advies (altijd zichtbaar onderin Baan): club groot, hoe ver hij speelt, mikpunt. a = holeAdvice().
function adviceHead(a){
  if(!a)return"";
  const s0=a.steps[0];
  return`<div class="qa-top"><span class="label">${stepLbl(s0.lbl)} ${a.where}</span><b>${esc(clubLbl(s0.club))+favMark(s0.club)}</b><span class="small">${s0.txt}</span>${canSpeak()?`<button type="button" class="pill speak" data-act="speak" aria-label="${t("more.speak")}">🔊</button>`:""}</div>
    ${aimLine(a.aim)}`;
}
// Pure (getest): tips die alleen een hindernis opsommen staan al bij Hindernissen; die hier weglaten.
// Een tip die de clubkeuze uitlegt ("… daarom Hybride 4") blijft staan.
function adviceTips(tips,hzTips){
  // hzTips (holeAdvice): welke tips een opsomming zijn; werkt in elke taal. Zonder lijst: oude herkenning op tekst (nl/en)
  const list=Array.isArray(hzTips)?x=>hzTips.includes(x):x=>/^(Water|Bunker) (op je lijn|langs je lijn|links|rechts|on your line|along your line|left|right)/.test(x)&&!/daarom|so take/i.test(x);
  const own=(tips||[]).filter(x=>!list(x));
  return{own,hz:(tips||[]).length-own.length};
}
// Venster "Uitleg bij het advies": bovenaan wat je moet weten (plan), daaronder uitklapblokken met een korte regel:
// waarom deze club, het mikpunt, tips, hindernissen (eigen venster) en wat je op de kaart ziet. Onderaan waarvandaan gerekend is.
// Ligging kiezen (alleen onderweg, niet op de tee): verandert het advies en de slag naar je punt
const lieRow=a=>a&&a.onHole&&!a.atTee?`<div class="qa-opt">${seg("lie",lieOpts(["fairway","rough","deep","bunker"]),a.lie)}</div>`:"";
// noLie: de ligging staat al boven (bij een punt op de kaart, view-shot.js)
function adviceMore(a,noLie){
  if(!a)return"";
  const s0=a.steps[0],w=a.why,tp=adviceTips(a.tips,a.hzTips),nh=hazardRows(a).length;
  const plain=x=>String(x).replace(/<[^>]+>/g,"");
  return`${noLie?"":lieRow(a)}<ol class="plan">${a.steps.map((s,i)=>`<li><span class="pn">${i+1}</span><b>${esc(clubLbl(s.club))}</b><span class="small">${s.txt}</span></li>`).join("")}</ol>
    <div class="folds">
    ${w?`<details class="fold" data-fold="why"${foldOpen("why")}><summary><h3>${t(w.club!==s0.club?"am.whyAppr":"am.why",{club:esc(clubLbl(w.club))})}${w.diff?` (${w.diff>0?"+":"−"}${t("am.nClub",{n:Math.abs(w.diff)})})`:""}</h3><span class="small">${esc(w.short||"")}</span></summary>${w.lines.map(l=>`<p>${l}</p>`).join("")}</details>`:""}
    ${a.aim?`<details class="fold" data-fold="aim"${foldOpen("aim")}><summary><h3>${t("am.aim")}</h3>${aimLine(a.aim)}</summary>${aimWhy(a.aim).map(l=>`<p>${l}</p>`).join("")}</details>`:""}
    ${a.aim&&a.aim.mc?mcFold(a.aim.mc,foldOpen("mc")):""}
    ${a.mcTee?teeFold(a.mcTee,foldOpen("mct")):""}
    ${tp.own.length?`<details class="fold" data-fold="tips"${foldOpen("tips")}><summary><h3>${t("am.tips")} <small>${t("am.tipsN",{n:tp.own.length})}</small></h3><span class="small one">${esc(plain(tp.own[0]))}</span></summary><ul class="tips">${tp.own.map(x=>`<li><span>${x}</span></li>`).join("")}</ul></details>`:""}
    ${nh?`<details class="fold" data-fold="hz"${foldOpen("hz")}><summary><h3>⚠ ${t("am.hzHead",{n:nh})}</h3><span class="small">${t("am.hzSub")}</span></summary>${hazardBody(a)}</details>`:""}
    ${mapLegend()}
    </div>
    <p class="small advfoot">${a.onHole?t(a.pin?"am.livePin":"am.liveMid",{m:r(a.d)}):t("am.fromTee")}</p>`;
}
// Uitklapblok "Wat zie je op de kaart?": per lijn een voorbeeldje in dezelfde kleur als op de kaart (map-wind.js, map.js)
function mapLegend(){
  const sw=d=>`<svg class="lgsw" viewBox="0 0 40 24" aria-hidden="true"><rect width="40" height="24" rx="5" fill="#1F4A2C"/>${d}</svg>`;
  const it=[[`<path d="M5 18 35 6" stroke="#7CF29A" stroke-width="2.5" stroke-dasharray="5 4"/><circle cx="33" cy="7" r="3.5" fill="#7CF29A" stroke="#0B3D1E" stroke-width="1.5"/>`,"map.lgAim"],
    [`<path d="M5 19C14 4 26 4 35 12" stroke="#FF9F1C" stroke-width="7" opacity=".25" fill="none" stroke-linecap="round"/><path d="M5 19C14 4 26 4 35 12" stroke="#FF9F1C" stroke-width="2" fill="none"/>`,"map.lgWind"],
    [`<ellipse cx="20" cy="12" rx="14" ry="7" fill="rgba(255,255,255,.15)" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 3"/>`,"map.lgEst"],
    [`<ellipse cx="20" cy="12" rx="14" ry="7" fill="rgba(255,255,255,.15)" stroke="#fff" stroke-width="1.5"/>`,"map.lgOwn"],
    [[[9,9,"#FFFFFF"],[15,15,"#FFFFFF"],[20,8,"#9BE870"],[25,14,"#A8B5A0"],[30,10,"#4FB3FF"],[13,18,"#F3D27A"],[27,19,"#FFFFFF"]].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="2.2" fill="${c}" stroke="rgba(0,0,0,.45)" stroke-width=".6"/>`).join(""),"map.lgCloud"],
    [`<circle cx="10" cy="12" r="5" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="2 2"/><path d="M16 12H32M28 8l4 4-4 4" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>`,"map.lgShift"],
    [`<path d="M4 20C14 16 24 10 36 4" stroke="#fff" stroke-width="1.5" stroke-dasharray="5 5" fill="none"/>`,"map.lgRoute"]];
  return`<details class="fold" data-fold="map"${foldOpen("map")}><summary><h3>${t("map.legend")}</h3><span class="small">${t("map.legendSub")}</span></summary>
    <ul class="legend">${it.map(([d,k])=>`<li>${sw(d)}<span>${t(k)}</span></li>`).join("")}</ul><p class="small">${t("map.lgTap")}</p></details>`;
}
const whyBody=a=>a?adviceMore(a):`<div class="small">${t("shot.noAdvice")}.</div>`; // oude naam (venster "why")
// Hindernissen bij het advies (venster: hazards.js)
// Naast je lijn en vlak bij je (< 40 m): hoort bij een andere hole, niet tonen
const hazardRows=a=>a&&a.hz?a.hz.filter(z=>z.hi>0&&(z.side==="voor"||z.hi>=40)).slice(0,8):[];
