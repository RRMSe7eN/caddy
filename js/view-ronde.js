/* Mijn Caddy - view-ronde.js
   Tabblad Ronde: scorekaart, score-overlay bij naar de volgende hole, statistieken en eerdere rondes. */
"use strict";
/* ---------- Score invullen bij naar de volgende hole gaan ---------- */
const SCORE_NAMES={"-3":"Albatros","-2":"Eagle","-1":"Birdie","0":"Par","1":"Bogey","2":"Dubbel","3":"Triple"};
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
  const step=(k,v,lo)=>`<div class="stepper"><button type="button" data-sheet="${k}" data-val="${Math.max(lo,(v||0)-1)}" aria-label="Minder">−</button><output>${v==null?"–":v}</output><button type="button" data-sheet="${k}" data-val="${(v||0)+1}" aria-label="Meer">+</button></div>`;
  const shotList=ms.length?`<details class="why" data-key="sheetshots"><summary>${ms.length} gemeten slag${ms.length>1?"en":""}: ${ms.map(x=>esc(x.name)).join(", ")}</summary>
      <ul class="shotlist">${ms.map((x,n)=>`<li><span>${n+1}. <b>${esc(x.name)}</b> ${x.d} m${x.q==="bad"?" · mislukt":""}</span><button type="button" class="pill" data-delshot="${x.t}" aria-label="Slag ${n+1} weghalen">Weghalen</button></li>`).join("")}</ul>
      <div class="small">Een GPS-meting is een voorstel. Mist er een slag (bijv. niet gemeten), tel hem dan op bij “Slagen naar de green”.</div></details>`:"";
  const vs=tot-par,stand=cnt?`${vs===0?"Even par":(vs>0?"+":"−")+Math.abs(vs)} na ${cnt} hole${cnt>1?"s":""}${sf?` · ${sf.total} Stablefordpunten`:""}`:"";
  const nextLbl=s.to==null?"Opslaan · ronde afronden":`Opslaan · naar hole ${esc(course&&course.holes[s.to]?(course.holes[s.to].lap===2?(course.startPos||1)+s.to:course.holes[s.to].no):s.to+1)}`;
  return`<div class="sheet-bg" data-act="sheetClose"></div>
  <div class="sheet${ui.sheetAnim?" anim":""}" role="dialog" aria-modal="true" aria-label="Score hole ${esc(label)}">
    <div class="sheet-head"><div><span class="label">Hole ${esc(label)} · par ${h.par}</span><h2>Hoe ging het?</h2></div><button type="button" class="sheet-x" data-act="sheetClose" aria-label="Sluiten">✕</button></div>
    <div class="label">Putts</div>
    <div class="seg">${[0,1,2,3,4].map(v=>`<button type="button" data-sheet="putts" data-val="${v}" aria-pressed="${s.putts===v}">${v}</button>`).join("")}</div>
    <div class="sheetcount"><div><span class="label">Slagen naar de green</span>${step("shots",s.shots,0)}${s.measured?`<span class="small">${s.measured} gemeten</span>`:""}</div>
      <div><span class="label">Strafslagen</span>${step("pen",s.pen,0)}</div></div>
    ${shotList}
    <div class="label">Totaal${sf&&sf.strokes[s.from]?` <span class="small">(je krijgt hier ${sf.strokes[s.from]} slag${Math.abs(sf.strokes[s.from])>1?"en":""})</span>`:""}${s.want!=null&&score==null?` <span class="small">– kies nog je putts</span>`:""}</div>
    <div class="scoregrid">${vals.sort((a,b)=>a-b).map(v=>{const d=v-h.par;return`<button type="button" data-sheet="score" data-val="${v}" aria-pressed="${shown===v}" class="${d<0?"under":d>0?"over":"even"}"><b>${v}</b><span>${SCORE_NAMES[d]||("+"+d)}${sf?` · ${stableford(h.par,v,sf.strokes[s.from])}p`:""}</span></button>`;}).join("")}</div>
    ${h.par>3?`<div class="label">Afslag</div><div class="seg">${[["left","← Links"],["hit","Fairway"],["right","Rechts →"]].map(([v,t])=>`<button type="button" data-sheet="fw" data-val="${v}" aria-pressed="${s.fw===v}">${t}</button>`).join("")}</div>`:""}
    ${stand?`<div class="small" style="text-align:center">${score!=null?"Stand: ":""}${stand}</div>`:""}
    <button class="btn wide" type="button" data-act="sheetSave" ${score==null?"disabled":""}>${score!=null?`${score} slagen · `:""}${nextLbl}</button>
    <button class="btn ghost wide" type="button" data-act="sheetSkip">${s.to==null?"Nog niet afronden":"Later invullen"}</button>
  </div>`;
}
/* ---------- Ronde ---------- */
function viewRonde(){
  const H=round.holes,hi=Math.min(ui.hole,H.length-1),h=H[hi];
  let strokes=0,par=0,putts=0,fwH=0,fwN=0,gir=0,played=0;
  H.forEach(x=>{if(x.score!=null){played++;strokes+=x.score;par+=x.par;if(x.putts!=null){putts+=x.putts;if(x.score-x.putts<=x.par-2)gir++;}if(x.par>3&&x.fw){fwN++;if(x.fw==="hit")fwH++;}}});
  const vs=strokes-par;
  const label=holeLabel;
  const sf=roundStableford(hcpRound());
  const holeBtns=H.map((x,i)=>{const d=x.score!=null?x.score-x.par:null;return`<button type="button" data-hole="${i}" class="${i===hi?"cur ":""}${d!=null?(d<0?"u":d>0?"o":""):""}" aria-label="Hole ${esc(label(i))}">${esc(label(i))}<small>${x.score!=null?x.score:"·"}</small></button>`;}).join("");
  const saved=round.archiveId&&history.some(x=>x.id===round.archiveId);
  const conf=ui.confirmNew?`<div class="confirm" style="flex-direction:column;align-items:stretch"><span>Nieuwe ronde beginnen?${played?" Wil je deze ronde eerst bewaren?":""}</span>
      ${played?`<button class="btn" type="button" data-act="newRoundSave">Bewaren en nieuwe ronde</button><button class="btn warn" type="button" data-act="newRoundYes">Niet bewaren, scores wissen</button>`:`<button class="btn" type="button" data-act="newRoundYes">Ja, nieuwe ronde</button>`}
      <button class="btn ghost" type="button" data-act="newRoundNo">Annuleer</button></div>`
    :`<div class="row">${played?`<button class="btn" type="button" data-act="saveRound" style="flex:1">${saved?"✓ Bewaard · opnieuw bewaren":"Ronde bewaren"}</button>`:""}<button class="btn ghost" type="button" data-act="newRound" style="flex:1">Nieuwe ronde</button></div>
      ${ui.roundMsg?`<div class="small">✓ ${esc(ui.roundMsg)}</div>`:""}`;
  return `${summaryCard()}
  <section class="card">
    ${course?`<span class="label">${esc(round.course||course.name)}</span>`:`<label class="field"><span class="label">Baan</span><input id="course" type="text" value="${esc(round.course||"")}" placeholder="Naam van de baan" autocomplete="off"></label>`}
    <div class="stats">
      <div class="stat"><b>${played?strokes:"–"}</b><span>Slagen</span></div>
      <div class="stat"><b>${!played?"–":vs===0?"E":(vs>0?"+":"−")+Math.abs(vs)}</b><span>T.o.v. par</span></div>
      <div class="stat"><b>${played?putts:"–"}</b><span>Putts</span></div>
      <div class="stat"><b>${played?gir+"/"+played:"–"}</b><span>GIR</span></div>
    </div>
    <div class="small">${fwN?`Fairways ${fwH}/${fwN}`:""}${played?` · ${played} van ${H.length} holes`:""}${sf&&played?` · <b>${sf.total} Stablefordpunten</b>`:""}</div>
  </section>
  <section class="card">
    <div class="holes">${holeBtns}</div>
    <div class="row" style="justify-content:space-between"><h2>Hole ${esc(label(hi))}</h2><div style="flex:0 0 190px">${seg("par",[[3,"Par 3"],[4,"4"],[5,"5"]],h.par)}</div></div>
    <div class="score-ctl">
      <div class="field"><span class="label">Score</span><div class="mini"><button type="button" data-inc="score:-1" aria-label="Score min">−</button><output class="num">${h.score??"–"}</output><button type="button" data-inc="score:1" aria-label="Score plus">+</button></div></div>
      <div class="field"><span class="label">Putts</span><div class="mini"><button type="button" data-inc="putts:-1" aria-label="Putts min">−</button><output class="num">${h.putts??"–"}</output><button type="button" data-inc="putts:1" aria-label="Putts plus">+</button></div></div>
      <div class="field"><span class="label">Straf</span><div class="mini"><button type="button" data-inc="pen:-1" aria-label="Strafslag min">−</button><output class="num">${h.pen||0}</output><button type="button" data-inc="pen:1" aria-label="Strafslag plus">+</button></div></div>
    </div>
    ${h.par>3?`<div class="field"><span class="label">Afslag</span>${seg("fw",[["left","← Links"],["hit","Fairway"],["right","Rechts →"]],h.fw)}</div>`:""}
    ${gameHoleHtml(hi)}
    ${sf?`<div class="small">Je krijgt op deze hole <b>${sf.strokes[hi]} slag${Math.abs(sf.strokes[hi])===1?"":"en"}</b>${h.score!=null?` · <span class="pts">${sf.points[hi]}</span> punt${sf.points[hi]===1?"":"en"}`:` · netto par = ${h.par+sf.strokes[hi]}`}</div>`:""}
    <div class="row"><button class="btn ghost" type="button" data-act="prevHole" ${hi===0?"disabled":""}>← Vorige</button><button class="btn" style="flex:1" type="button" data-act="nextHole" ${hi>=H.length-1?"disabled":""}>Volgende hole →</button></div>
  </section>
  ${roundSetupRow(sf)}
  <section class="card">${conf}</section>
  ${statsCard()}
  ${coachCard()}
  ${historyCard()}`;
}
// Handicap, course rating en slope invullen; daarna telt de app Stableford-punten (rekenwerk in handicap.js)
function hcpBody(sf){
  const rt=roundRating(),si=currentSi();
  const n=round.holes.length,missing=[bag.hcp==null?"je handicap":null,!rt.cr?"de course rating":null,!rt.slope?"de slope":null].filter(Boolean);
  return`
    <div class="hcpgrid">
      <label class="field"><span class="label">Handicap</span><input id="hcpIdx" type="text" inputmode="decimal" autocomplete="off" value="${esc(hcpText(bag.hcp))}" placeholder="bijv. 24,5"></label>
      <label class="field"><span class="label">Course rating</span><input id="cr" type="text" inputmode="decimal" autocomplete="off" value="${esc(nlNum(rt.cr))}" placeholder="bijv. 71,2"></label>
      <label class="field"><span class="label">Slope</span><input id="slope" type="text" inputmode="numeric" autocomplete="off" value="${esc(rt.slope||"")}" placeholder="bijv. 128"></label>
    </div>
    ${sf?`<div class="stats" style="grid-template-columns:repeat(2,1fr)">
        <div class="stat"><b>${sf.ph}</b><span>Slagen op deze baan</span></div>
        <div class="stat"><b>${sf.played?sf.total:"–"}</b><span>Punten${sf.played?` na ${sf.played} hole${sf.played>1?"s":""}`:""}</span></div>
      </div>
      <div class="small">Je speelt ${n} holes met ${sf.ph} slagen (playing handicap: handicap × slope ÷ 113 + course rating − par${n<=9?", bij 9 holes de halve handicap":""}). De slagen gaan eerst naar de moeilijkste holes${si.estimated?`. <b>Let op:</b> de moeilijkheid per hole (SI) staat niet op de kaart van deze baan; de app schat die op lengte. Wijkt het af van je scorekaart, dan kunnen de punten per hole iets anders zijn`:" (strokeindex van de baan)"}.</div>`
    :`<div class="small">Vul ${missing.join(", ").replace(/, ([^,]*)$/," en $1")} in, dan telt de app je Stablefordpunten per hole.</div>`}
    <div class="small">Course rating en slope staan op de scorekaart of de baanhandicaptabel bij jouw tee (geel, rood, …). De app onthoudt ze voor deze baan; 18-holeswaarden mogen ook bij 9 holes.</div>
  `;
}// Spelvorm en handicap: tijdens de ronde zelden nodig, dus twee knoppen die een overlay openen (overlay.js).
// Loopt er een spel of telt Stableford mee, dan staat de stand er kort onder.
function roundSetupRow(sf){
  const g=round.game||{},mode=g.mode;
  return`<section class="card">
    <div class="holetools" style="margin:0">
      <button type="button" class="pill" data-panel="game">Spelvorm: ${mode?esc(GAME_MODES[mode]):"geen"} ›</button>
      <button type="button" class="pill" data-panel="hcp">${sf?`Stableford: ${sf.played?sf.total+" pt":sf.ph+" slagen"}`:"Handicap en slope"} ›</button>
      <button type="button" class="pill" data-panel="strava">Strava ›</button>
    </div>
    ${mode?gameSummary():""}
  </section>`;
}
