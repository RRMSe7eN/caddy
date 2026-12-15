/* Mijn Caddy - view-coach.js
   Tabblad Ronde › Coach: handicap (officieel / schaduw / prognose / doel), waar je slagen verliest, en trends.
   Rekenwerk in coach.js. */
"use strict";
const nl1=v=>v==null?"–":nlNum(Math.round(v*10)/10);
// Per grafiek: naam, uitleg (trend.<code> en trend.<code>.sub in lang-*.js) en of hoger beter is
const TREND_M={vs:false,putts:false,diff:false,sf:true};
const trendInfo=m=>[t("trend."+m),t("trend."+m+".sub"),TREND_M[m]];
function coachCard(){
  if(!roundHistory.length)return""; // zonder eerdere rondes valt er nog niets te coachen
  return`<section class="card coach"><h2>Coach</h2>${hcpBlock()}${lostBlock()}${trainBlock()}${trendBlock()}
    <div class="small">${t("co.estimates")}</div></section>`;
}
function hcpBlock(){
  const cur=hcpRound(),o=hcpOverview(roundHistory,bag.hcp,bag.hcpTarget,cur,round.archiveId);
  const sh=o.shadow,f=o.forecast,rt=roundRating();
  const tile=(v,l,s)=>`<div class="stat"><b>${v}</b><span>${l}</span>${s?`<span class="small">${s}</span>`:""}</div>`;
  const prog=targetProgress(bag.hcpStart,o.now,o.target),need=grossForDiff(o.target,rt.cr,rt.slope);
  return`<div class="label">Handicap</div>
    <div class="stats" style="grid-template-columns:repeat(3,1fr)">
      ${tile(o.official!=null?nl1(o.official):"–",t("co.official"),t("co.own"))}
      ${tile(sh.index!=null?nl1(sh.index):"–",t("co.shadow"),sh.index!=null?t("co.bestOf",{a:sh.used,b:sh.n}):t("co.ofThree",{n:sh.n}))}
      ${tile(f&&f.index!=null?nl1(f.index):"–",t("co.after"),f?t("co.diff",{d:nl1(f.diff)}):t("co.incomplete"))}
    </div>
    ${f&&f.change!=null&&Math.abs(f.change)>=0.1?`<div class="small">${t(f.change<0?"co.down":"co.up",{n:nl1(Math.abs(f.change))})}</div>`:""}
    <div class="small">${t("co.shadowHelp")}</div>
    <div class="hcpgrid" style="grid-template-columns:1fr 2fr;align-items:end">
      <label class="field"><span class="label">${t("co.goal")}</span><input id="hcpTarget" type="text" inputmode="decimal" autocomplete="off" value="${esc(bag.hcpTarget!=null?nlNum(bag.hcpTarget):"")}" placeholder="${t("co.goalPh")}"></label>
      <div>${o.toGo!=null?(o.toGo<=0?t("co.reached",{n:nl1(-o.toGo)}):t("co.toGo",{n:nl1(o.toGo),now:nl1(o.now)})):`<span class="small">${t("co.setGoal")}</span>`}
        ${prog!=null?`<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(prog*100)}"><i style="width:${Math.round(prog*100)}%"></i></div>`:""}</div>
    </div>
    ${need?`<div class="small">${t("co.need",{n:need,cr:nlNum(rt.cr),slope:rt.slope})}</div>`:""}`;
}
function lostBlock(){
  const s=strokesLost(roundHistory,10);
  if(!s)return`<div class="label">${t("co.lost")}</div><div class="small">${t("co.lostEmpty")}</div>`;
  const max=Math.max(1,...s.parts.map(p=>Math.abs(p.v))),tip=lostTip(s);
  return`<div class="label">${t("co.lost")} <span class="small">(${t("co.lostSub",{n:s.rounds})})</span></div>
    <div class="lost">${s.parts.map(p=>`<span>${esc(p.name)}</span><span class="bar"><i style="width:${Math.max(2,Math.abs(p.v)/max*100).toFixed(0)}%"${s.worst&&s.worst.key===p.key?' class="worst"':""}></i></span><b>${p.v>=0?"+":"−"}${nl1(Math.abs(p.v))}</b>`).join("")}</div>
    <div class="small">${t("co.total",{n:(s.total>=0?"+":"−")+nl1(Math.abs(s.total))})}</div>
    ${tip?`<div class="noteline">💡 ${esc(tip)}</div>`:""}`;
}
function trendBlock(){
  const m=ui.trendM in TREND_M?ui.trendM:"vs",[lbl,sub,up]=trendInfo(m),pts=trendSeries(roundHistory,m);
  const head=`<div class="label">Trend</div>${seg("trendM",[["vs","Score"],["putts","Putts"],["diff","Diff."],["sf","Stableford"]],m)}`;
  if(pts.length<2)return head+`<div class="small">${t(m==="diff"?"co.trendEmptyDiff":"co.trendEmpty")}</div>`;
  const W=320,H=130,L=30,R=34,T=10,B=18,vs=pts.map(p=>p.v),avg=movingAvg(vs,5);
  let lo=Math.min(...vs),hi=Math.max(...vs);if(m==="vs"){lo=Math.min(lo,0);hi=Math.max(hi,0);}if(hi-lo<2){hi+=1;lo-=1;}
  const X=i=>L+(pts.length===1?0:i*(W-L-R)/(pts.length-1)),Y=v=>T+(hi-v)/(hi-lo)*(H-T-B);
  const line=a=>a.map((v,i)=>(i?"L":"M")+X(i).toFixed(1)+" "+Y(v).toFixed(1)).join("");
  const last=pts[pts.length-1],fmt=d=>fmtYmd(d);
  const ticks=[hi,lo].map(v=>`<text x="${L-4}" y="${(Y(v)+3).toFixed(1)}" text-anchor="end">${nl1(v)}</text>`).join("");
  const svg=`<svg class="trendchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("co.chartAria",{what:lbl,n:pts.length}))}">
    <line x1="${L}" x2="${W-R}" y1="${Y(hi)}" y2="${Y(hi)}" class="grid"/><line x1="${L}" x2="${W-R}" y1="${Y(lo)}" y2="${Y(lo)}" class="grid"/>
    ${m==="vs"?`<line x1="${L}" x2="${W-R}" y1="${Y(0)}" y2="${Y(0)}" class="zero"/><text x="${L+3}" y="${Y(0)-3}">par</text>`:""}${ticks}
    <path d="${line(avg)}" class="avg"/><path d="${line(vs)}" class="val"/>
    ${pts.map((p,i)=>`<g class="pt${ui.trendPick===i?" on":""}" data-pt="${i}"><circle cx="${X(i).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="12" class="hit"/><circle cx="${X(i).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="4"/><title>${esc(fmt(p.date))} · ${esc(p.course||"")}: ${nl1(p.v)}</title></g>`).join("")}
    <text x="${X(pts.length-1)+6}" y="${(Y(last.v)-6).toFixed(1)}" class="lastv">${nl1(last.v)}</text>
    <text x="${L}" y="${H-3}">${esc(fmt(pts[0].date))}</text><text x="${W-R}" y="${H-3}" text-anchor="end">${esc(fmt(last.date))}</text></svg>`;
  const a0=avg[avg.length-1],first=vs.slice(0,Math.min(5,vs.length)),f0=first.reduce((x,y)=>x+y,0)/first.length,better=up?a0>f0:a0<f0;
  const pk=pts[ui.trendPick];
  return head+svg+(pk?`<div class="noteline">${esc(fmt(pk.date))} · ${esc(pk.course||"")}: <b>${nl1(pk.v)}</b> ${esc(lbl.toLowerCase())}</div>`:"")+`<div class="small">${esc(lbl)} ${esc(sub)}. ${t("co.lines",{avg:nl1(a0)})}${pts.length>=6?", "+t(better?"co.better":"co.notBetter",{f:nl1(f0)}):""}). ${t("co.tapPoint")}</div>`;
}
// Training: hooguit 3 oefeningen uit je eigen gegevens (coach.js)
function trainBlock(){
  const tt=trainingTips(roundHistory,bag.clubs,bag.shots);
  if(!tt.length)return`<div class="label">Training</div><div class="small">${t("co.trainEmpty")}</div>`;
  return`<div class="label">${t("co.trainWeek")}</div><ol class="train">${tt.map(x=>`<li><b>${esc(x.t)}</b><div class="small">${esc(x.d)}</div></li>`).join("")}</ol>`;
}
