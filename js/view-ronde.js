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
      <ul class="shotlist">${ms.map((x,n)=>`<li><span>${n+1}. <b>${esc(x.name)}</b> ${x.d} m${x.q==="bad"?" · mislukt":""}</span><button type="button" class="pill" data-delshot="${x.t}" aria-label="Slag ${n+1} verwijderen">Verwijderen</button></li>`).join("")}</ul>
      <div class="small">Een GPS-meting is een voorstel. Mist er een slag (bijv. niet gemeten), tel hem dan op bij “Slagen naar de green”.</div></details>`:"";
  const vs=tot-par,stand=cnt?`${vs===0?"Even par":(vs>0?"+":"−")+Math.abs(vs)} na ${cnt} hole${cnt>1?"s":""}${sf?` · ${sf.total} Stablefordpunten`:""}`:"";
  const nextLbl=s.to==="stay"?"Opslaan":s.to==null?"Opslaan · ronde afronden":`Opslaan · naar hole ${esc(course&&course.holes[s.to]?(course.holes[s.to].lap===2?(course.startPos||1)+s.to:course.holes[s.to].no):s.to+1)}`;
  return`<div class="sheet-bg" data-act="sheetClose"></div>
  <div class="sheet${ui.sheetAnim?" anim":""}" role="dialog" aria-modal="true" aria-label="Score hole ${esc(label)}">
    <div class="sheet-head"><div><span class="label">Hole ${esc(label)} · par ${h.par}</span><h2>Hoe ging het?</h2></div><button type="button" class="sheet-x" data-act="sheetClose" aria-label="Sluiten">✕</button></div>
    ${ch&&ch.parTagged===false?`<div class="parhint"><span class="small">Par geschat op lengte. Klopt niet?</span>${parSeg(ch,s.from)}</div>`:""}
    <div class="label">Putts</div>
    <div class="seg">${[0,1,2,3,4].map(v=>`<button type="button" data-sheet="putts" data-val="${v}" aria-pressed="${s.putts===v}">${v}</button>`).join("")}</div>
    <div class="sheetcount"><div><span class="label">Slagen naar de green</span>${step("shots",s.shots,0)}${s.measured?`<span class="small">${s.measured} gemeten</span>`:""}</div>
      <div><span class="label">Strafslagen</span>${step("pen",s.pen,0)}</div></div>
    ${shotList}
    <div class="label">Totaal${sf&&sf.strokes[s.from]?` <span class="small">(je krijgt hier ${sf.strokes[s.from]} slag${Math.abs(sf.strokes[s.from])>1?"en":""})</span>`:""}${s.want!=null&&score==null?` <span class="small">– kies nog je putts</span>`:""}</div>
    <div class="scoregrid">${vals.sort((a,b)=>a-b).map(v=>{const d=v-h.par;return`<button type="button" data-sheet="score" data-val="${v}" aria-pressed="${shown===v}" class="${d<0?"under":d>0?"over":"even"}"><b>${v}</b><span>${SCORE_NAMES[d]||("+"+d)}${sf?` · ${stableford(h.par,v,sf.strokes[s.from])}p`:""}</span></button>`;}).join("")}</div>
    ${h.par>3?`<div class="label">Fairway geraakt?</div><div class="seg">${[["left","← Links"],["hit","Fairway"],["right","Rechts →"]].map(([v,t])=>`<button type="button" data-sheet="fw" data-val="${v}" aria-pressed="${s.fw===v}">${t}</button>`).join("")}</div>`:""}
    ${gameHoleHtml(s.from)}
    ${stand?`<div class="small" style="text-align:center">${score!=null?"Stand: ":""}${stand}</div>`:""}
    <button class="btn wide" type="button" data-act="sheetSave" ${score==null&&!(s.to==="stay"&&hasGameDraft(s))?"disabled":""}>${score!=null?`${score} slagen · `:""}${score==null&&s.to==="stay"?"Opslaan":nextLbl}</button>${h.score!=null?`<button type="button" class="linkbtn sheetclr" data-act="sheetClear">Mijn score van deze hole wissen</button>`:""}
    ${s.to==="stay"?"":`<button class="btn ghost wide" type="button" data-act="sheetSkip">${s.to==null?"Nog niet afronden":"Later invullen"}</button>`}
  </div>`;
}
/* ---------- Ronde: je scorekaart ----------
   Invullen gebeurt met "Hole af" op Baan; hier zie je de stand en wijzig je een score (tik op de hole).
   Baan blijft daarbij op de hole waar je bent. Afronden en stoppen: round-flow.js. */
function viewRonde(){
  const H=round.holes,t=roundTotals(H),sf=roundStableford(hcpRound());
  let fwH=0,fwN=0,gir=0;
  H.forEach(x=>{if(x.score!=null){if(x.putts!=null&&x.score-x.putts<=x.par-2)gir++;if(x.par>3&&x.fw){fwN++;if(x.fw==="hit")fwH++;}}});
  const name=round.course||(course&&course.name)||"";
  // Geen ronde bezig: geen lege scorekaart om in te vullen, wel statistieken en eerdere rondes
  if(!roundRunning())return`${summaryCard()}${ui.summary?"":`<section class="card noround"><h2>Nog geen ronde bezig</h2><div>Kies eerst een baan en de holes op <b>Baan</b>, dan verschijnt hier je scorekaart.</div><button type="button" class="btn" data-act="goBaan">Naar Baan</button></section>`}${statsCard()}${coachCard()}${historyCard()}`;
  return`${summaryCard()}
  <section class="card">
    ${course?`<div class="rname"><span class="label">${esc(name)}</span>${course.picked?`<button type="button" class="linkbtn" data-act="pickRound">Wijzig</button>`:""}</div>`:`<label class="field"><span class="label">Baan</span><input id="course" type="text" value="${esc(round.course||"")}" placeholder="Naam van de baan" autocomplete="off"></label>`}
    <div class="stats">
      <div class="stat"><b>${t.played?t.strokes:"–"}</b><span>Slagen</span></div>
      <div class="stat"><b>${!t.played?"–":t.vs===0?"E":(t.vs>0?"+":"−")+Math.abs(t.vs)}</b><span>T.o.v. par</span></div>
      <div class="stat"><b>${t.played?t.putts:"–"}</b><span>Putts</span></div>
      <div class="stat"><b>${sf?(sf.played?sf.total:"–"):t.played?gir+"/"+t.played:"–"}</b><span>${sf?"Punten":"GIR"}</span></div>
    </div>
    <div class="small">${t.played} van ${H.length} holes${fwN?` · fairways ${fwH}/${fwN}`:""}${sf&&t.played?` · GIR ${gir}/${t.played}`:""}</div>
  </section>
  <section class="card"><h2>Scorekaart${gameOf()?`<span class="h2sub"> · ${esc(gameOf().mode==="flight"?"Scores":GAME_MODES[gameOf().mode])}</span>`:""}</h2>${scoreCardHtml(H,sf)}<div class="small">Tik op een score om hem in te vullen of te wijzigen.</div></section>
  ${roundSetupRow(sf)}
  ${roundActions(t.played,H.length)}
  ${statsCard()}
  ${coachCard()}
  ${historyCard()}`;
}
// Scorekaart per 9 holes: hole, par, score (knop) en eventueel Stablefordpunten
function scoreCardHtml(H,sf){
  const cur=roundRunning()?Math.min(ui.hole,H.length-1):-1,sum=a=>a.reduce((s,v)=>s+(v||0),0);let out="";
  for(let a=0;a<H.length;a+=9){
    const idx=H.slice(a,a+9).map((_,j)=>a+j),done=idx.filter(i=>H[i].score!=null);
    const tt=H.length>9?(a?"In":"Uit"):"Tot";
    out+=`<div class="sc" style="--n:${idx.length}">
      <span class="lb">Hole</span>${idx.map(i=>`<span class="hn${i===cur?" cur":""}">${esc(holeLabel(i))}</span>`).join("")}<span class="tt">${tt}</span>
      <span class="lb">Par</span>${idx.map(i=>`<span>${H[i].par}</span>`).join("")}<span class="tt">${sum(idx.map(i=>H[i].par))}</span>
      <span class="lb">Score</span>${idx.map(i=>{const x=H[i],d=x.score!=null?x.score-x.par:null;
        return`<button type="button" data-hole="${i}" class="${d==null?"":d<0?"u":d>0?"o":"e"}${i===cur?" cur":""}" aria-label="Score hole ${esc(holeLabel(i))}">${x.score??"·"}</button>`;}).join("")}<span class="tt">${done.length?sum(done.map(i=>H[i].score)):"–"}</span>
      ${sf?`<span class="lb" title="Stablefordpunten">pt</span>${idx.map(i=>`<span class="pt">${H[i].score!=null?sf.points[i]:""}</span>`).join("")}<span class="tt">${done.length?sum(done.map(i=>sf.points[i])):"–"}</span>`:""}
      ${gameCardRows(idx)}
    </div>`;
  }
  return out;
}
// Handicap, course rating en slope invullen; daarna telt de app Stablefordpunten (rekenwerk in handicap.js)
function hcpBody(sf){
  const rt=roundRating(),si=currentSi();
  const n=round.holes.length,missing=[bag.hcp==null?"je handicap":null,!rt.cr?"de Course Rating":null,!rt.slope?"de slope":null].filter(Boolean);
  const cd=course&&course.holes&&course.holes[0]?courseData(course.name,course.holes[0].loop):null;
  return`${teeColorRow(ratingKey())}${cd?teePills(ratingKey(),cd,rt):""}<button type="button" class="linkbtn more" data-panel="tee">Lengte van je tee aanpassen ›</button>
    <div class="hcpgrid">
      <label class="field"><span class="label">Handicap</span><input id="hcpIdx" type="text" inputmode="decimal" autocomplete="off" value="${esc(hcpText(bag.hcp))}" placeholder="bijv. 24,5"></label>
      <label class="field"><span class="label">Course Rating</span><input id="cr" type="text" inputmode="decimal" autocomplete="off" value="${esc(nlNum(rt.cr))}" placeholder="bijv. 71,2"></label>
      <label class="field"><span class="label">Slope</span><input id="slope" type="text" inputmode="numeric" autocomplete="off" value="${esc(rt.slope||"")}" placeholder="bijv. 128"></label>
    </div>
    ${sf?`<div class="stats" style="grid-template-columns:repeat(2,1fr)">
        <div class="stat"><b>${sf.ph}</b><span>Slagen op deze baan</span></div>
        <div class="stat"><b>${sf.played?sf.total:"–"}</b><span>Punten${sf.played?` na ${sf.played} hole${sf.played>1?"s":""}`:""}</span></div>
      </div>
      <div class="small">Je speelt ${n} holes met ${sf.ph} slagen (playing handicap: handicap × slope ÷ 113 + Course Rating − par${n<=9?", bij 9 holes de halve handicap":""}). De slagen gaan eerst naar de moeilijkste holes${si.estimated?`. <b>Let op:</b> de moeilijkheid per hole (SI) staat niet op de kaart van deze baan; de app schat die op lengte. Wijkt het af van je scorekaart, dan kunnen de punten per hole iets anders zijn`:" (Stroke Index van de baan)"}.</div>`
    :`<div class="small">Vul ${missing.join(", ").replace(/, ([^,]*)$/," en $1")} in, dan telt de app je Stablefordpunten per hole.</div>`}
    <div class="small">Course Rating en slope staan op de scorekaart of de baanhandicaptabel bij jouw tee (geel, rood, …). De app onthoudt ze voor deze baan; 18-holeswaarden mogen ook bij 9 holes.</div>
  `;
}// Spelvorm en handicap: tijdens de ronde zelden nodig, dus twee knoppen die een overlay openen (overlay.js).
// Loopt er een spel of telt Stableford mee, dan staat de stand er kort onder.
function roundSetupRow(sf){
  const g=round.game||{},mode=g.mode;
  return`<section class="card">
    <div class="holetools" style="margin:0">
      <button type="button" class="pill" data-panel="game">Spelvorm: ${mode?esc(GAME_MODES[mode]):"geen"} ›</button>
      <button type="button" class="pill" data-panel="hcp">${sf?`Stableford: ${sf.played?sf.total+" pt":sf.ph+" slagen"}`:"Handicap en Stableford"} ›</button>
    </div>
    ${mode?gameSummary():""}
  </section>`;
}
