/* Mijn Caddy - view-history.js
   Tabblad Ronde, onderste deel: statistieken over je bewaarde rondes (met handicap) en de lijst eerdere rondes. */
"use strict";
// Statistieken over alle bewaarde rondes (rekenwerk in stats.js)
function statsCard(){
  const s=roundStats(history);
  if(!s)return"";
  const vs=v=>v==null?"–":(Math.abs(v)<0.05?"E":(v>0?"+":"−")+Math.abs(v).toFixed(1).replace(".",","));
  const n1=v=>v==null?"–":v.toFixed(1).replace(".",",");
  const pct=v=>v==null?"–":Math.round(v)+"%";
  const D=s.dist,tot=s.holes;
  const parts=[["e","Eagle of beter",D.eagle],["b","Birdie",D.birdie],["p","Par",D.par],["o","Bogey",D.bogey],["d","Dubbel of meer",D.double]];
  const maxAbs=Math.max(1,...s.last.map(x=>Math.abs(x.vs18||0)));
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
    ${(()=>{const e=hcpEstimate(history),pts=history.map(roundStableford).filter(x=>x&&x.played>=9);
      const avgPts=pts.length?pts.reduce((a,x)=>a+x.total*18/x.played,0)/pts.length:null;
      return`<div class="label">Handicap</div>
      ${e.index!=null?`<div>Geschatte handicap: <b>${nlNum(e.index)}</b> <span class="small">(beste ${e.used} van je laatste ${e.n} rondes, volgens WHS)</span></div>`
        :`<div class="small">Een geschatte handicap verschijnt na 3 complete rondes (9 of 18 holes) met course rating en slope${bag.hcp==null?" en je huidige handicap (nodig voor 9 holes)":""}. Nu: ${e.n}.</div>`}
      ${avgPts!=null?`<div class="small">Gemiddeld ${n1(avgPts)} Stablefordpunten per 18 holes (${pts.length} ronde${pts.length>1?"s":""}). 36 punten = je speelt precies je handicap.</div>`:""}
      <div class="small">Een schatting voor jezelf; je officiële handicap komt van de NGF.</div>`;})()}
    ${s.best?`<div class="label">Beste ronde</div><div>${esc(s.best.course)} · ${esc(fmt(s.best.date))}: <b>${s.best.strokes}</b> slagen (${vs(s.best.vs)}) over ${s.best.played} holes</div>`:""}
    ${s.last.length>=2?`<div class="label">Laatste ${s.last.length} rondes (t.o.v. par, per 18)</div>
    <div class="trend">${s.last.map(x=>`<span class="${(x.vs18||0)>0?"over":""}" style="height:${Math.max(4,Math.abs(x.vs18||0)/maxAbs*100)}%" title="${esc(fmt(x.date))}: ${vs(x.vs18)}"></span>`).join("")}</div>
    <div class="small">Lager is beter.${s.trend!=null?` Je laatste 5 rondes zijn gemiddeld <b>${Math.abs(s.trend).toFixed(1).replace(".",",")} slag${Math.abs(s.trend)>=1.05?"en":""} ${s.trend<0?"beter":"slechter"}</b> dan de 5 daarvoor.`:""}</div>`:""}
  </section>`;
}
// Eerdere rondes: datum, baan, score; uitklappen voor de scorekaart; verwijderen met twee keer tikken
function historyCard(){
  if(!history.length)return`<section class="card"><h2>Eerdere rondes</h2><div class="small">Nog geen bewaarde rondes. Een ronde wordt bewaard als je op de laatste hole je score invult en afrondt, of met de knop <b>Ronde bewaren</b>.</div></section>`;
  const fmt=d=>{const p=String(d).split("-");return p.length===3?`${p[2]}-${p[1]}-${p[0]}`:d;};
  const vsTxt=v=>v===0?"E":(v>0?"+":"−")+Math.abs(v);
  return`<section class="card"><h2>Eerdere rondes (${history.length})</h2>
    <div class="hist">${history.map(x=>{const open=ui.histOpen===x.id,armed=ui.armedRound===x.id,sf=roundStableford(x);
      return`<div class="hist-row">
        <button type="button" class="hist-main" data-hist="${esc(x.id)}" aria-expanded="${open}">
          <span><b>${esc(x.course)}</b>${x.loop?` <span class="small">· ${esc(x.loop)}</span>`:""}<br><span class="small">${esc(fmt(x.date))} · ${x.played} hole${x.played>1?"s":""}${x.putts?` · ${x.putts} putts`:""}${sf&&sf.played?` · ${sf.total} pt`:""}</span></span>
          <span class="hist-score"><b>${x.strokes}</b><span class="${x.vs<0?"under":x.vs>0?"over":""}">${vsTxt(x.vs)}</span></span>
        </button>
        ${open?`<div class="hist-card">${x.holes.map((h,i)=>`<div class="hc ${h.score==null?"":h.score<h.par?"u":h.score>h.par?"o":""}"><span>${esc(h.no)}</span><b>${h.score??"–"}</b><small>par ${h.par}${sf&&sf.points[i]!=null?` · ${sf.points[i]}p`:""}</small></div>`).join("")}</div>
          ${sf?`<div class="small">Gespeeld met handicap ${x.hi<0?"+"+nlNum(-x.hi):nlNum(x.hi)}, course rating ${nlNum(x.cr)}, slope ${x.slope}: ${sf.ph} slagen, ${sf.total} Stablefordpunten.</div>`:""}
          <button type="button" class="btn ${armed?"warn":"ghost"}" data-delround="${esc(x.id)}">${armed?"Tik nogmaals om deze ronde te verwijderen":"Verwijder deze ronde"}</button>`:""}
      </div>`;}).join("")}</div>
  </section>`;
}
