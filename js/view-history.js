/* Mijn Caddy - view-history.js
   Tabblad Ronde, onderste deel: statistieken over je bewaarde rondes (met handicap) en de lijst eerdere rondes. */
"use strict";
// Statistieken over alle bewaarde rondes (rekenwerk in stats.js)
function statsCard(){
  const s=roundStats(roundHistory);
  if(!s)return"";
  const vs=v=>v==null?"–":(Math.abs(v)<0.05?"E":(v>0?"+":"−")+Math.abs(v).toFixed(1).replace(".",","));
  const n1=v=>v==null?"–":v.toFixed(1).replace(".",",");
  const pct=v=>v==null?"–":Math.round(v)+"%";
  const D=s.dist,tot=s.holes;
  const parts=[["e","Eagle of beter",D.eagle],["b","Birdie",D.birdie],["p","Par",D.par],["o","Bogey",D.bogey],["d","Dubbel of meer",D.double]];
  const fmt=d=>{const p=String(d).split("-");return p.length===3?`${p[2]}-${p[1]}`:d;};
  return`<section class="card"><h2>Statistieken</h2>
    <div class="small">${s.rounds} ronde${s.rounds>1?"s":""} · ${s.holes} holes. Scores omgerekend naar 18 holes, zodat 9 en 18 holes te vergelijken zijn.</div>
    <div class="stats">
      <div class="stat"><b>${vs(s.avgVsPer18)}</b><span>Gem. per 18</span></div>
      <div class="stat"><b>${n1(s.puttsPer18)}</b><span>Putts per 18</span></div>
      <div class="stat"><b>${pct(s.girPct)}</b><span>Greens (GIR)</span></div>
      <div class="stat"><b>${pct(s.fwPct)}</b><span>Fairways</span></div>
    </div>
    ${s.fwN?`<div class="small">Fairway gemist: ${s.fwLeft}× links, ${s.fwRight}× rechts${s.fwLeft>s.fwRight*1.5&&s.fwLeft>=3?" — je mist vaker links.":s.fwRight>s.fwLeft*1.5&&s.fwRight>=3?" — je mist vaker rechts.":"."}</div>`:""}
    <div class="label">Scoreverdeling per hole</div>
    <div class="dist" role="img" aria-label="${parts.map(p=>`${p[1]} ${p[2]}`).join(", ")}">${parts.filter(p=>p[2]).map(p=>`<i class="${p[0]}" style="flex:${p[2]}"></i>`).join("")}</div>
    <div class="legend">${parts.map(p=>`<span><i class="${p[0]}"></i>${p[1]} ${Math.round(p[2]/tot*100)}%</span>`).join("")}</div>
    ${Object.keys(s.byPar).length?`<div class="label">Gemiddeld per soort hole</div>
    <div class="breakdown">${Object.entries(s.byPar).map(([p,v])=>`<span>Par ${p} <span class="small">(${v.n}×)</span></span><span>${n1(v.avg)} <span class="small">(${vs(v.vs)})</span></span>`).join("")}</div>`:""}
    ${s.best?`<div class="label">Beste ronde</div><div>${esc(s.best.course)} · ${esc(fmt(s.best.date))}: <b>${s.best.strokes}</b> slagen (${vs(s.best.vs)}) over ${s.best.played} holes</div>`:""}
    <div class="small">Handicap en trend over tijd: zie Coach hieronder.</div>
  </section>`;
}
// Eerdere rondes: datum, baan, score; uitklappen voor de scorekaart; verwijderen met twee keer tikken
function historyCard(){
  if(!roundHistory.length)return`<section class="card"><h2>Eerdere rondes</h2><div class="small">Nog geen. Een ronde wordt bewaard als je de laatste hole afrondt.</div></section>`;
  const fmt=d=>{const p=String(d).split("-");return p.length===3?`${p[2]}-${p[1]}-${p[0]}`:d;};
  const vsTxt=v=>v===0?"E":(v>0?"+":"−")+Math.abs(v);
  return`<section class="card"><h2>Eerdere rondes (${roundHistory.length})</h2>
    <div class="hist">${roundHistory.map(x=>{const open=ui.histOpen===x.id,armed=ui.armedRound===x.id,sf=roundStableford(x);
      return`<div class="hist-row">
        <button type="button" class="hist-main" data-hist="${esc(x.id)}" aria-expanded="${open}">
          <span><b>${esc(x.course)}</b>${x.loop?` <span class="small">· ${esc(x.loop)}</span>`:""}<br><span class="small">${esc(fmt(x.date))} · ${x.played} hole${x.played>1?"s":""}${x.putts?` · ${x.putts} putts`:""}${sf&&sf.played?` · ${sf.total} pt`:""}</span></span>
          <span class="hist-score"><b>${x.strokes}</b><span class="${x.vs<0?"under":x.vs>0?"over":""}">${vsTxt(x.vs)}</span></span>
        </button>
        ${open?`<div class="hist-card">${x.holes.map((h,i)=>`<div class="hc ${h.score==null?"":h.score<h.par?"u":h.score>h.par?"o":""}"><span>${esc(h.no)}</span><b>${h.score??"–"}</b><small>par ${h.par}${sf&&sf.points[i]!=null?` · ${sf.points[i]}p`:""}</small></div>`).join("")}</div>
          ${sf?`<div class="small">Gespeeld met handicap ${x.hi<0?"+"+nlNum(-x.hi):nlNum(x.hi)}, Course Rating ${nlNum(x.cr)}, slope ${x.slope}: ${sf.ph} slagen, ${sf.total} Stablefordpunten.</div>`:""}
          ${x.game?`<div class="small"><b>${esc(gameLine(x.game))}</b></div>`:""}
          ${trailOf(x.id)?`<button type="button" class="btn ghost" data-gpx="${esc(x.id)}">Route naar Strava (GPX)</button>`:""}
          <button type="button" class="btn ${armed?"warn":"ghost"}" data-delround="${esc(x.id)}">${armed?"Tik nogmaals: ronde definitief verwijderen":"Ronde verwijderen"}</button>`:""}
      </div>`;}).join("")}</div>
  </section>`;
}
// Na de laatste hole: samenvatting van de ronde die net is bewaard (stats.js › roundSummary)
function summaryCard(){
  if(!ui.summary)return"";
  const e=roundHistory.find(x=>x.id===round.archiveId)||roundHistory[0];const s=roundSummary(e);if(!s)return"";
  const vs=s.vs===0?"Even par":(s.vs>0?"+":"−")+Math.abs(s.vs);
  const pct=v=>v==null?"–":Math.round(v)+"%";
  return`<section class="card summary" aria-live="polite"><div class="row" style="justify-content:space-between"><h2>Ronde opgeslagen</h2><button type="button" class="pill" data-act="summaryClose">Klaar</button></div>
    <div class="small">${esc(e.course)} · ${esc(String(e.date).split("-").reverse().join("-"))} · ${s.played} van ${s.holes} holes</div>
    <div class="big"><div><b>${s.strokes}</b><span class="small">slagen</span></div><div><b>${vs}</b><span class="small">t.o.v. par</span></div><div><b>${s.sf!=null?s.sf:"–"}</b><span class="small">Stableford</span></div></div>
    <ul>
      <li>Putts: ${s.putts!=null?nlNum(Math.round(s.putts*10)/10)+" per hole":"–"} · Greens in Regulation (GIR): ${pct(s.gir)} · Fairways: ${pct(s.fw)}</li>
      <li>Strafslagen: ${s.pen}</li>
      <li>${s.diff!=null?`Score differential: <b>${nlNum(s.diff)}</b> (een schatting; de officiële handicap berekent je golfclub of de NGF)`:"Geen handicapberekening: vul Course Rating en slope in (Ronde › Handicap en Stableford), en speel 9 of 18 holes."}</li>
      ${s.clubs.length?`<li>Gemeten deze ronde: ${s.clubs.slice(0,6).map(c=>`${esc(c.name)} ${c.avg} m${c.n>1?` (${c.n}×)`:""}`).join(" · ")}</li>`:""}
    </ul>
    ${e.game?`<div class="small"><b>${esc(gameLine(e.game))}</b></div>`:""}
    ${trailOf(e.id)?`<button type="button" class="btn ghost" data-gpx="${esc(e.id)}">Route naar Strava (GPX)</button>`:""}
  </section>`;
}
