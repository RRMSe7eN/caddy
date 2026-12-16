/* Mijn Caddy - view-shots.js
   Tabblad Tas: je met GPS gemeten slagen (gemiddelde afstanden) en de spreiding per club (rekenwerk in spread.js). */
"use strict";
function measuredCard(){
  if(!(bag.shots||[]).length)return""; // nog niets gemeten: kaart weg (uitleg staat bij "Ik sla nu" op Baan)
  const rows=bag.clubs.map(c=>({c,st:clubStats(c)})).filter(x=>x.st.n);
  return`<section class="card">
    <div class="row" style="justify-content:space-between"><h2>${t("ms.title")}</h2>
      <button class="pill" type="button" data-act="autoLearn" aria-pressed="${bag.autoLearn!==false}">${t(bag.autoLearn!==false?"ms.learnOn":"ms.learnOff")}</button></div>
    ${rows.length?`<div class="breakdown" style="grid-template-columns:1fr auto auto;gap:6px 12px">
      ${rows.map(({c,st})=>`<span>${esc(clubLbl(c.name))}</span><span class="small">${t("ms.goodBad",{g:st.good,b:st.bad})}</span><span>${st.avg?r(st.avg)+" m":"–"}</span>`).join("")}</div>
      <div class="small">${t("ms.avgInfo")} ${t(bag.autoLearn!==false?"ms.autoOn":"ms.autoOff")}</div>
      <button class="btn ghost" type="button" data-act="clearShots">${t(ui.confirmShots?"ms.clearAgain":"ms.clear")}</button>`
    :""}
  </section>`;
}
// Spreiding per club (rekenwerk in spread.js): plaatje met je slagen en in woorden hoe ver en hoe recht
function spreadCard(){
  const rows=bag.clubs.filter(c=>!/putter/i.test(c.name)).map(c=>({c,sp:clubSpread(c)})).filter(x=>x.sp.n>=SPREAD_SHOW);
  const intro=t("sp.intro",{a:SPREAD_SHOW,b:SPREAD_USE});
  if(!rows.length)return(bag.shots||[]).length?`<section class="card"><h2>${t("sp.title")}</h2><div class="small">${intro} ${t("sp.old")}</div></section>`:"";
  const m=v=>r(Math.abs(v));
  const side=v=>Math.abs(v)<3?t("sp.straight"):t(v>0?"sp.mR":"sp.mL",{m:m(v)});
  return`<section class="card"><h2>${t("sp.title")}</h2>
    <div class="small">${t("sp.legend")}</div>
    <div class="spread">${rows.map(({c,sp})=>`<div class="spread-row">${spreadPlot(sp)}<div>
      <b>${esc(clubLbl(c.name))}</b> <span class="small">${t("sp.shots",{n:sp.n})}</span>
      <div class="small">${t("sp.len",{lo:r(sp.dLo),hi:r(sp.dHi),avg:r(sp.avgD)})}</div>
      <div class="small">${t("sp.width",{a:side(sp.latLo),b:side(sp.latHi)})}${Math.abs(sp.avgOff)>=5?t("sp.mostly",{side:t(sp.avgOff>0?"side.rechts":"side.links")}):""}</div>
    </div></div>`).join("")}</div>
    <div class="small">${intro}</div>
  </section>`;
}
function spreadPlot(sp){
  const M=Math.max(20,...sp.shots.map(s=>Math.max(Math.abs(s.off),Math.abs(s.d-sp.avgD))))*1.15;
  const y=v=>-(v-sp.avgD); // boven = verder
  return`<svg class="spreadsvg" viewBox="${-M} ${-M} ${2*M} ${2*M}" role="img" aria-label="${t("sp.aria",{lo:r(sp.dLo),hi:r(sp.dHi)})}">
    <line x1="0" y1="${-M}" x2="0" y2="${M}" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>
    <line x1="${-M}" y1="0" x2="${M}" y2="0" stroke="var(--muted)" stroke-width="1" stroke-dasharray="1 3" vector-effect="non-scaling-stroke" opacity=".6"/>
    <rect x="${sp.latLo}" y="${y(sp.dHi)}" width="${Math.max(1,sp.latHi-sp.latLo)}" height="${Math.max(1,sp.dHi-sp.dLo)}" rx="${M*0.08}" fill="var(--green)" opacity=".45"/>
    ${sp.shots.map(s=>`<circle cx="${s.off}" cy="${y(s.d)}" r="${M*0.075}" fill="${s.q==="bad"?"var(--warn)":"var(--ink)"}" stroke="var(--surface)" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join("")}
  </svg>`;
}
/* Tasadvies (verplaatst uit view-tas.js in 3.16.0): ingeklapt, met in de kop wat er verandert.
   Ingedeeld naar wat je moet doen: erbij pakken, eruit halen, en ingeklapt wat blijft. Plus "ruimte over": nuttige extra's (bag.js). */
// Geplande ronde op deze baan met weer (plan.js)? Dan rekent het advies met de verwachte wind en temperatuur
function bagAdvNow(){const ps=ui.plan&&course&&planSame(ui.plan.c,course)?planSumNow():null;return{ps,adv:bagAdvice(planWxOf(ps))};}
function bagAdviceCard(){
  const{ps,adv}=bagAdvNow();
  if(!adv)return`<section class="card"><details class="fold" data-fold="tasAdv"${foldOpen("tasAdv")}><summary><h2>${t("tas.advTitle")}</h2></summary><div class="small">${t("tas.advNone")}</div></details></section>`;
  const g=bagAdvGroups(adv),n=g.add.length+g.out.length;
  const rows=(l,k)=>`<div class="breakdown advlist">${l.map(x=>`<span><b>${cN(x.c)}</b></span><span class="small">${esc(x[k])}</span>`).join("")}</div>`;
  const sub=(key,l,k)=>l.length?`<details class="fold advsub" data-fold="${key}"${foldOpen(key)}><summary><span class="label">${t(key==="tasStay"?"tas.stay":"tas.home",{n:l.length})}</span></summary>${rows(l,k)}</details>`:"";
  return`<section class="card"><details class="fold" data-fold="tasAdv"${foldOpen("tasAdv")}>
    <summary><h2>${t("tas.advTitle")}</h2><span class="small">${n?t("tas.nChanges",{n}):t("tas.advOk")}</span></summary>
    <div class="small">${t("tas.advSub",{course:esc(course.name),n:adv.holes})}${ps?` ${t("rp.tasNote",{when:esc(dayLbl(ui.plan.at)+" "+hhmm(ui.plan.at))})}`:""}</div>
    ${g.add.length?`<div class="label">${t("tas.addIn",{n:g.add.length})}</div>${rows(g.add,"why")}`:""}
    ${g.out.length?`<div class="label">${t("tas.takeOut",{n:g.out.length})}</div>${rows(g.out,"reason")}`:""}
    ${n?`<button class="btn" type="button" data-act="applyBagAdvice">${t("tas.apply")}</button>`:`<div class="small">${t("tas.ready")}</div>`}
    ${g.room.length?`<div class="label">${t("tas.room",{n:adv.room})}</div>${rows(g.room,"why")}`:""}
    ${sub("tasStay",g.stay,"why")}${sub("tasHome",g.home,"reason")}
  </details></section>`;
}
