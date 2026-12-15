/* Mijn Caddy - view-history.js
   Tabblad Ronde, onderste deel: statistieken over je bewaarde rondes (met handicap) en de lijst eerdere rondes. */
"use strict";
// Statistieken over alle bewaarde rondes (rekenwerk in rounds.js)
function statsCard(){
  const s=roundStats(roundHistory);
  if(!s)return"";
  const vs=v=>v==null?"–":(Math.abs(v)<0.05?"E":(v>0?"+":"−")+fmtFix(Math.abs(v),1));
  const n1=v=>v==null?"–":fmtFix(v,1);
  const pct=v=>v==null?"–":Math.round(v)+"%";
  const D=s.dist,tot=s.holes;
  const parts=[["e",t("st.eagle"),D.eagle],["b","Birdie",D.birdie],["p","Par",D.par],["o","Bogey",D.bogey],["d",t("st.double"),D.double]];
  const fmt=d=>fmtYmd(d);
  return`<section class="card"><h2>${t("st.title")}</h2>
    <div class="small">${t("st.rounds",{n:s.rounds})} · ${s.holes} holes. ${t("st.per18")}</div>
    <div class="stats">
      <div class="stat"><b>${vs(s.avgVsPer18)}</b><span>${t("st.avg18")}</span></div>
      <div class="stat"><b>${n1(s.puttsPer18)}</b><span>${t("st.putts18")}</span></div>
      <div class="stat"><b>${pct(s.girPct)}</b><span>Greens (GIR)</span></div>
      <div class="stat"><b>${pct(s.fwPct)}</b><span>Fairways</span></div>
    </div>
    ${s.fwN?`<div class="small">${t("st.fwMiss",{l:s.fwLeft,r:s.fwRight})}${s.fwLeft>s.fwRight*1.5&&s.fwLeft>=3?" — "+t("st.moreL"):s.fwRight>s.fwLeft*1.5&&s.fwRight>=3?" — "+t("st.moreR"):"."}</div>`:""}
    <div class="label">${t("st.dist")}</div>
    <div class="dist" role="img" aria-label="${parts.map(p=>`${p[1]} ${p[2]}`).join(", ")}">${parts.filter(p=>p[2]).map(p=>`<i class="${p[0]}" style="flex:${p[2]}"></i>`).join("")}</div>
    <div class="legend">${parts.map(p=>`<span><i class="${p[0]}"></i>${p[1]} ${Math.round(p[2]/tot*100)}%</span>`).join("")}</div>
    ${Object.keys(s.byPar).length?`<div class="label">${t("st.byPar")}</div>
    <div class="breakdown">${Object.entries(s.byPar).map(([p,v])=>`<span>Par ${p} <span class="small">(${v.n}×)</span></span><span>${n1(v.avg)} <span class="small">(${vs(v.vs)})</span></span>`).join("")}</div>`:""}
    ${s.best?`<div class="label">${t("st.best")}</div><div>${esc(s.best.course)} · ${esc(fmt(s.best.date))}: ${t("st.bestLine",{n:s.best.strokes,vs:vs(s.best.vs),h:s.best.played})}</div>`:""}
    ${sgStatsHtml()}
    <div class="small">${t("st.seeCoach")}</div>
  </section>`;
}
// Eerdere rondes: datum, baan, score; uitklappen voor de scorekaart; verwijderen met twee keer tikken
function historyCard(){
  if(!roundHistory.length)return`<section class="card"><h2>${t("hi.title")}</h2><div class="small">${t("hi.none")}</div></section>`;
  const fmt=d=>fmtYmd(d,true);
  const vsTxt=v=>v===0?"E":(v>0?"+":"−")+Math.abs(v);
  return`<section class="card"><h2>${t("hi.title")} (${roundHistory.length})</h2>
    <div class="hist">${roundHistory.map(x=>{const open=ui.histOpen===x.id,armed=ui.armedRound===x.id,sf=roundStableford(x);
      return`<div class="hist-row">
        <button type="button" class="hist-main" data-hist="${esc(x.id)}" aria-expanded="${open}">
          <span><b>${esc(x.course)}</b>${x.loop?` <span class="small">· ${esc(x.loop)}</span>`:""}<br><span class="small">${esc(fmt(x.date))} · ${x.played} hole${x.played>1?"s":""}${x.putts?` · ${x.putts} putts`:""}${sf&&sf.played?` · ${sf.total} pt`:""}</span></span>
          <span class="hist-score"><b>${x.strokes}</b><span class="${x.vs<0?"under":x.vs>0?"over":""}">${vsTxt(x.vs)}</span></span>
        </button>
        ${open?`<div class="hist-card">${x.holes.map((h,i)=>`<div class="hc ${h.score==null?"":h.score<h.par?"u":h.score>h.par?"o":""}"><span>${esc(h.no)}</span><b>${h.score??"–"}</b><small>par ${h.par}${sf&&sf.points[i]!=null?` · ${sf.points[i]}p`:""}</small></div>`).join("")}</div>
          ${sf?`<div class="small">${t("hi.played",{hi:x.hi<0?"+"+fmtNum(-x.hi):fmtNum(x.hi),cr:fmtNum(x.cr),slope:x.slope,ph:sf.ph,pts:sf.total})}</div>`:""}
          ${x.game?`<div class="small"><b>${esc(gameLine(x.game))}</b></div>`:""}
          <div class="small">${detailLine(x)}</div>
          ${sgHtml(x)}
          ${trailOf(x.id)?`<button type="button" class="btn ghost" data-gpx="${esc(x.id)}">${t("hi.gpx")}</button>`:""}
          <button type="button" class="btn ${armed?"warn":"ghost"}" data-delround="${esc(x.id)}">${t(armed?"hi.delSure":"hi.del")}</button>`:""}
      </div>`;}).join("")}</div>
  </section>`;
}
// Na de laatste hole: samenvatting van de ronde die net is bewaard (rounds.js › roundSummary)
function summaryCard(){
  if(!ui.summary)return"";
  const e=roundHistory.find(x=>x.id===round.archiveId)||roundHistory[0];const s=roundSummary(e);if(!s)return"";
  const vs=s.vs===0?t("sh.even"):(s.vs>0?"+":"−")+Math.abs(s.vs);
  const pct=v=>v==null?"–":Math.round(v)+"%";
  return`<section class="card summary" aria-live="polite"><div class="row" style="justify-content:space-between"><h2>${t("su.saved")}</h2><button type="button" class="pill" data-act="summaryClose">${t("su.done")}</button></div>
    <div class="small">${esc(e.course)} · ${esc(fmtYmd(e.date,true))} · ${t("rd.ofHoles",{a:s.played,b:s.holes})}</div>
    <div class="big"><div><b>${s.strokes}</b><span class="small">${t("su.strokes")}</span></div><div><b>${vs}</b><span class="small">${t("su.vsPar")}</span></div><div><b>${s.sf!=null?s.sf:"–"}</b><span class="small">Stableford</span></div></div>
    <ul>
      <li>Putts: ${s.putts!=null?fmtNum(Math.round(s.putts*10)/10)+" "+t("su.perHole"):"–"} · Greens in Regulation (GIR): ${pct(s.gir)} · Fairways: ${pct(s.fw)}</li>
      <li>${t("sh.pen")}: ${s.pen}</li>
      <li>${s.diff!=null?t("su.diff",{d:fmtNum(s.diff)}):t("su.noDiff")}</li>
      ${s.clubs.length?`<li>${t("su.measured")}: ${s.clubs.slice(0,6).map(c=>`${esc(clubLbl(c.name))} ${c.avg} m${c.n>1?` (${c.n}×)`:""}`).join(" · ")}</li>`:""}
    </ul>
    ${e.game?`<div class="small"><b>${esc(gameLine(e.game))}</b></div>`:""}
    ${trailOf(e.id)?`<button type="button" class="btn ghost" data-gpx="${esc(e.id)}">${t("hi.gpx")}</button>`:""}
  </section>`;
}
