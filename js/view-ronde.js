/* Mijn Caddy - view-ronde.js
   Tabblad Ronde: scorekaart, score-overlay bij naar de volgende hole, statistieken en eerdere rondes. */
"use strict";
/* ---------- Score invullen bij naar de volgende hole gaan ---------- */
function scoreSheet(){
  const s=ui.sheet;if(!s)return"";
  const h=round.holes[s.from];if(!h)return"";
  const ch=course&&course.holes[s.from];
  const label=ch?(ch.lap===2?(course.startPos||1)+s.from:ch.no):s.from+1;
  // Totaal = slagen naar de green + putts + strafslagen (holeplay.js). "want" = gekozen totaal, wacht op putts.
  const score=sheetTotal(s),shown=score!=null?score:s.want;
  const vals=[];for(let v=Math.max(1,h.par-2);v<=h.par+4;v++)vals.push(v);
  if(shown!=null&&!vals.includes(shown))vals.push(shown);
  // Stand van de ronde als deze score erbij komt
  let tot=0,par=0,cnt=0;round.holes.forEach((x,i)=>{const sc=i===s.from?score:x.score;if(sc!=null){tot+=sc;par+=x.par;cnt++;}});
  // Stableford erbij als je handicap, course rating en slope hebt ingevuld
  const hr=hcpRound();hr.holes[s.from].score=score;const sf=roundStableford(hr);
  const ms=holeShots(s.from);
  const step=(k,v,lo)=>`<div class="stepper"><button type="button" data-sheet="${k}" data-val="${Math.max(lo,(v||0)-1)}" aria-label="${t("sh.less")}">−</button><output>${v==null?"–":v}</output><button type="button" data-sheet="${k}" data-val="${(v||0)+1}" aria-label="${t("sh.more")}">+</button></div>`;
  const shotList=ms.length?`<details class="why" data-key="sheetshots"><summary>${t("sh.measured",{n:ms.length})}: ${ms.map(x=>esc(clubLbl(x.name))).join(", ")}</summary>
      <ul class="shotlist">${ms.map((x,n)=>`<li><span>${n+1}. <b>${esc(clubLbl(x.name))}</b> ${x.d} m${x.q==="bad"?" · "+t("sh.bad"):""}</span><button type="button" class="pill" data-delshot="${x.t}" aria-label="${t("sh.delAria",{n:n+1})}">${t("sh.del")}</button></li>`).join("")}</ul>
      <div class="small">${t("sh.gpsHint")}</div></details>`:"";
  const vs=tot-par,stand=cnt?`${vs===0?t("sh.even"):(vs>0?"+":"−")+Math.abs(vs)} ${t("sh.after",{n:cnt})}${sf?" · "+t("sh.sfPts",{n:sf.total}):""}`:"";
  const nextLbl=s.to==="stay"?t("sh.save"):s.to==null?t("sh.saveFinish"):t("sh.saveTo")+" "+`${esc(course&&course.holes[s.to]?(course.holes[s.to].lap===2?(course.startPos||1)+s.to:course.holes[s.to].no):s.to+1)}`;
  return`<div class="sheet-bg" data-act="sheetClose"></div>
  <div class="sheet${ui.sheetAnim?" anim":""}" role="dialog" aria-modal="true" aria-label="Score hole ${esc(label)}">
    <div class="sheet-head"><div><span class="label">Hole ${esc(label)} · par ${h.par}</span><h2>${t("sh.how")}</h2></div><button type="button" class="sheet-x" data-act="sheetClose" aria-label="${t("c.close")}">✕</button></div>
    ${ch&&ch.parTagged===false?`<div class="parhint"><span class="small">${t("sh.parGuess")}</span>${parSeg(ch,s.from)}</div>`:""}
    <div class="label">Putts</div>
    <div class="seg">${[0,1,2,3,4].map(v=>`<button type="button" data-sheet="putts" data-val="${v}" aria-pressed="${s.putts===v}">${v}</button>`).join("")}</div>
    ${s.putts>0?`<div class="label">${t("sh.p1Q")}</div><div class="seg p1seg">${PUTT_D.map(v=>`<button type="button" data-sheet="p1" data-val="${v}" aria-pressed="${s.p1===v}">${v===12?"12+":v} m</button>`).join("")}</div>`:""}
    <div class="sheetcount"><div><span class="label">${t("sh.toGreen")}</span>${step("shots",s.shots,0)}${s.measured?`<span class="small">${t("sh.nMeasured",{n:s.measured})}</span>`:""}</div>
      <div><span class="label">${t("sh.pen")}</span>${step("pen",s.pen,0)}</div></div>
    ${shotList}
    <div class="label">${t("sh.total")}${sf&&sf.strokes[s.from]?` <span class="small">(${t("sh.youGet",{n:sf.strokes[s.from]})})</span>`:""}${s.want!=null&&score==null?` <span class="small">– ${t("sh.pickPutts")}</span>`:""}</div>
    <div class="scoregrid">${vals.sort((a,b)=>a-b).map(v=>{const d=v-h.par;return`<button type="button" data-sheet="score" data-val="${v}" aria-pressed="${shown===v}" class="${d<0?"under":d>0?"over":"even"}"><b>${v}</b><span>${SCORE_NAMES[d]||("+"+d)}${sf?` · ${stableford(h.par,v,sf.strokes[s.from])}p`:""}</span></button>`;}).join("")}</div>
    ${h.par>3?`<div class="label">${t("sh.fwQ")}</div><div class="seg">${[["left","← "+t("sh.left")],["hit","Fairway"],["right",t("sh.right")+" →"]].map(([v,l])=>`<button type="button" data-sheet="fw" data-val="${v}" aria-pressed="${s.fw===v}">${l}</button>`).join("")}</div>`:""}
    ${gameHoleHtml(s.from)}
    ${stand?`<div class="small" style="text-align:center">${score!=null?t("sh.stand")+": ":""}${stand}</div>`:""}
    <button class="btn wide" type="button" data-act="sheetSave" ${score==null&&!(s.to==="stay"&&hasGameDraft(s))?offAttr("sh.whyOff"):""}>${score!=null?t("sh.strokes",{n:score})+" · ":""}${score==null&&s.to==="stay"?t("sh.save"):nextLbl}</button>${h.score!=null?`<button type="button" class="linkbtn sheetclr" data-act="sheetClear">${t("sh.clear")}</button>`:""}
    ${s.to==="stay"?"":`<button class="btn ghost wide" type="button" data-act="sheetSkip">${t(s.to==null?"sh.notYet":"sh.later")}</button>`}
  </div>`;
}
/* ---------- Ronde: je scorekaart ----------
   Invullen gebeurt met "Hole af" op Baan; hier zie je de stand en wijzig je een score (tik op de hole).
   Baan blijft daarbij op de hole waar je bent. Afronden en stoppen: round-flow.js. */
function viewRonde(){
  const H=round.holes,tt=roundTotals(H),sf=roundStableford(hcpRound());
  let fwH=0,fwN=0,gir=0;
  H.forEach(x=>{if(x.score!=null){if(x.putts!=null&&x.score-x.putts<=x.par-2)gir++;if(x.par>3&&x.fw){fwN++;if(x.fw==="hit")fwH++;}}});
  const name=round.course||(course&&course.name)||"";
  // Alleen bekijken (plan.js): geen scorekaart, wel uitleg en een knop om alsnog te starten
  if(ui.viewOnly&&course&&course.picked)return`<section class="card noround"><h2>${ico("eye")} ${t("vo.btn")}</h2><div>${t("vo.ronde")}</div><button type="button" class="btn" data-act="viewGo">${t("vo.start")}</button><button type="button" class="btn ghost" data-act="viewStop">${t("vo.stop")}</button></section>`;
  // Geen ronde bezig: geen lege scorekaart om in te vullen, wel statistieken en eerdere rondes
  if(!roundRunning())return`${summaryCard()}${ui.summary?"":`<section class="card noround"><h2>${t("rd.none")}</h2><div>${t("rd.noneHelp")}</div><button type="button" class="btn" data-act="goBaan">${t("rd.toBaan")}</button></section>`}${statsCard()}${coachCard()}${historyCard()}`;
  return`${summaryCard()}
  <section class="card">
    ${course?`<div class="rname"><span class="label">${esc(name)}</span>${course.picked?`<button type="button" class="linkbtn" data-act="pickRound">${t("rd.change")}</button>`:""}</div>`:`<label class="field"><span class="label">${t("rd.course")}</span><input id="course" type="text" value="${esc(round.course||"")}" placeholder="${t("rd.coursePh")}" autocomplete="off"></label>`}
    <div class="stats">
      <div class="stat"><b>${tt.played?tt.strokes:"–"}</b><span>${t("rd.strokes")}</span></div>
      <div class="stat"><b>${!tt.played?"–":tt.vs===0?"E":(tt.vs>0?"+":"−")+Math.abs(tt.vs)}</b><span>${t("rd.vsPar")}</span></div>
      <div class="stat"><b>${tt.played?tt.putts:"–"}</b><span>Putts</span></div>
      <div class="stat"><b>${sf?(sf.played?sf.total:"–"):tt.played?gir+"/"+tt.played:"–"}</b><span>${sf?t("rd.points"):"GIR"}</span></div>
    </div>
    <div class="small">${t("rd.ofHoles",{a:tt.played,b:H.length})}${fwN?` · fairways ${fwH}/${fwN}`:""}${sf&&tt.played?` · GIR ${gir}/${tt.played}`:""}</div>
  </section>
  <section class="card"><h2>${t("rd.card")}${gameOf()?`<span class="h2sub"> · ${esc(GAME_MODES[gameOf().mode])}</span>`:""}</h2>${scoreCardHtml(H,sf)}<div class="small">${t("rd.tapScore")}</div></section>
  ${roundSetupRow(sf)}
  ${roundActions(tt.played,H.length)}
  ${statsCard()}
  ${coachCard()}
  ${historyCard()}`;
}
// Scorekaart per 9 holes: hole, par, score (knop) en eventueel Stablefordpunten
function scoreCardHtml(H,sf){
  const cur=roundRunning()?Math.min(ui.hole,H.length-1):-1,sum=a=>a.reduce((s,v)=>s+(v||0),0);let out="";
  for(let a=0;a<H.length;a+=9){
    const idx=H.slice(a,a+9).map((_,j)=>a+j),done=idx.filter(i=>H[i].score!=null);
    const tt=t(H.length>9?(a?"rd.in":"rd.out"):"rd.tot");
    out+=`<div class="sc" style="--n:${idx.length}">
      <span class="lb">Hole</span>${idx.map(i=>`<span class="hn${i===cur?" cur":""}">${esc(holeLabel(i))}</span>`).join("")}<span class="tt">${tt}</span>
      <span class="lb">Par</span>${idx.map(i=>`<span>${H[i].par}</span>`).join("")}<span class="tt">${sum(idx.map(i=>H[i].par))}</span>
      <span class="lb">Score</span>${idx.map(i=>{const x=H[i],d=x.score!=null?x.score-x.par:null;
        return`<button type="button" data-hole="${i}" class="${d==null?"":d<0?"u":d>0?"o":"e"}${i===cur?" cur":""}" aria-label="Score hole ${esc(holeLabel(i))}">${x.score??"·"}</button>`;}).join("")}<span class="tt">${done.length?sum(done.map(i=>H[i].score)):"–"}</span>
      ${sf?`<span class="lb" title="${t("rd.sfPts")}">pt</span>${idx.map(i=>`<span class="pt">${H[i].score!=null?sf.points[i]:""}</span>`).join("")}<span class="tt">${done.length?sum(done.map(i=>sf.points[i])):"–"}</span>`:""}
      ${gameCardRows(idx)}
    </div>`;
  }
  return out;
}
// Handicap, course rating en slope invullen; daarna telt de app Stablefordpunten (rekenwerk in handicap.js)
function hcpBody(sf){
  const rt=roundRating(),si=currentSi();
  const n=round.holes.length,missing=[bag.hcp==null?t("hc.missHcp"):null,!rt.cr?t("hc.missCr"):null,!rt.slope?t("hc.missSlope"):null].filter(Boolean);
  const cd=course&&course.holes&&course.holes[0]?courseData(course.name,course.holes[0].loop):null;
  return`${teeColorRow(ratingKey())}${cd?teePills(ratingKey(),cd,rt):""}<button type="button" class="linkbtn more" data-panel="tee">${t("hc.teeLen")} ›</button>
    <div class="hcpgrid">
      <label class="field"><span class="label">Handicap</span><input id="hcpIdx" type="text" inputmode="decimal" autocomplete="off" value="${esc(hcpText(bag.hcp))}" placeholder="${t("hc.ph",{v:24.5})}"></label>
      <label class="field"><span class="label">Course Rating</span><input id="cr" type="text" inputmode="decimal" autocomplete="off" value="${esc(nlNum(rt.cr))}" placeholder="${t("hc.ph",{v:71.2})}"></label>
      <label class="field"><span class="label">Slope</span><input id="slope" type="text" inputmode="numeric" autocomplete="off" value="${esc(rt.slope||"")}" placeholder="${t("hc.ph",{v:128})}"></label>
    </div>
    ${sf?`<div class="stats" style="grid-template-columns:repeat(2,1fr)">
        <div class="stat"><b>${sf.ph}</b><span>${t("hc.strokesHere")}</span></div>
        <div class="stat"><b>${sf.played?sf.total:"–"}</b><span>${sf.played?t("hc.ptsAfter",{n:sf.played}):t("rd.points")}</span></div>
      </div>
      <div class="small">${t("hc.explain",{n,ph:sf.ph})}${n<=9?t("hc.half"):""}). ${t("hc.hardest")}${si.estimated?". "+t("hc.siGuess"):" "+t("hc.siCourse")}.</div>`
    :`<div class="small">${t("hc.fill",{what:missing.join(", ").replace(/, ([^,]*)$/," "+t("hc.and")+" $1")})}</div>`}
    <div class="small">${t("hc.where")}</div>
  `;
}// Spelvorm en handicap: tijdens de ronde zelden nodig, dus twee knoppen die een overlay openen (overlay.js).
// Loopt er een spel of telt Stableford mee, dan staat de stand er kort onder.
function roundSetupRow(sf){
  const g=round.game||{},mode=g.mode;
  return`<section class="card">
    <div class="holetools" style="margin:0">
      <button type="button" class="pill" data-panel="game">${t("rd.game")}: ${mode?esc(GAME_MODES[mode]):t("rd.gameNone")} ›</button>
      <button type="button" class="pill" data-panel="hcp">${sf?`Stableford: ${sf.played?sf.total+" pt":t("sh.strokes",{n:sf.ph})}`:t("rd.hcpSf")} ›</button>
    </div>
    ${mode?gameSummary():""}
  </section>`;
}
