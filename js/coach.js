/* Mijn Caddy - coach.js
   Coach en handicap (rekenwerk, geen scherm):
   - handicapoverzicht: officiële index (zelf ingevuld) · schaduwhandicap (uit je rondes, WHS) · prognose na deze ronde · doel
   - trends over tijd per ronde (score t.o.v. par, putts, differential, Stableford)
   - waar verlies je slagen: score − par is precies te splitsen in
       lange spel (slagen tot op de green boven "par − 2") + putten (boven 2 per hole) + strafslagen.
     Eenvoudig en eerlijk. Strokes Gained (sg.js, sinds 3.3) is preciezer als er genoeg gegevens zijn; trainingTips gebruikt dat dan eerst. */
"use strict";
const TREND_N=20;
// Rondes met ten minste 9 gespeelde holes, oudste eerst
function trendRounds(hist){
  return(hist||[]).filter(x=>x&&Array.isArray(x.holes)&&roundTotals(x.holes).played>=9).slice(0,TREND_N).reverse();
}
// Eén meetreeks: [{id,date,v}] (v omgerekend naar 18 holes waar dat kan)
function trendSeries(hist,metric){
  return trendRounds(hist).map(x=>{
    const t=roundTotals(x.holes),k=18/t.played;let v=null;
    if(metric==="vs")v=t.vs*k;
    else if(metric==="putts"){const hs=x.holes.filter(h=>h.score!=null&&h.putts!=null);v=hs.length>=9?hs.reduce((a,h)=>a+h.putts,0)*18/hs.length:null;}
    else if(metric==="diff")v=scoreDiff(x);
    else if(metric==="sf"){const s=roundStableford(x);v=s&&s.played>=9?s.total*18/s.played:null;}
    return{id:x.id,date:x.date,course:x.course,v:v==null?null:Math.round(v*10)/10};
  }).filter(p=>p.v!=null);
}
// Lopend gemiddelde (laatste n punten), om de richting te zien in plaats van elke uitschieter
function movingAvg(vals,n){return vals.map((_,i)=>{const s=vals.slice(Math.max(0,i-n+1),i+1);return s.reduce((a,b)=>a+b,0)/s.length;});}

/* ---------- Waar verlies je slagen ---------- */
// Over de laatste n rondes, alleen holes met score én putts. Alles per 18 holes.
function strokesLost(hist,n){
  const rs=(hist||[]).filter(x=>x&&Array.isArray(x.holes)).slice(0,n||10);
  let holes=0,lg=0,putt=0,pen=0,three=0;const fw={hit:[],miss:[]};
  rs.forEach(x=>x.holes.forEach(h=>{
    if(h.score==null||h.putts==null)return;
    holes++;const p=h.pen||0;
    pen+=p;putt+=h.putts-2;lg+=(h.score-h.putts-p)-(h.par-2);if(h.putts>=3)three++;
    if(h.par>3&&h.fw)(h.fw==="hit"?fw.hit:fw.miss).push(h.score-h.par);
  }));
  if(holes<9)return null;
  const k=18/holes,avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
  const parts=[
    {key:"long",name:t("coach.long"),v:lg*k},
    {key:"putt",name:t("coach.putt"),v:putt*k},
    {key:"pen",name:t("coach.pen"),v:pen*k}
  ];
  const fwCost=fw.hit.length>=3&&fw.miss.length>=3?avg(fw.miss)-avg(fw.hit):null;
  const worst=parts.slice().sort((a,b)=>b.v-a.v)[0];
  return{holes,rounds:rs.length,parts,total:parts.reduce((a,p)=>a+p.v,0),threePutts:three*k,fwCost,fwMiss:fw.miss.length,worst:worst.v>0.5?worst:null};
}
// Eén concreet trainingsadvies bij het grootste verlies
function lostTip(s){
  if(!s||!s.worst)return null;
  if(s.worst.key==="putt")return s.threePutts>=2?t("coach.tip3putt",{n:Math.round(s.threePutts*10)/10}):t("coach.tipShortPutt");
  if(s.worst.key==="pen")return t("coach.tipPen");
  return s.fwCost!=null&&s.fwCost>=0.5?t("coach.tipFw",{n:Math.round(s.fwCost*10)/10}):t("coach.tipAppr");
}

/* ---------- Handicap: officieel, schaduw, prognose, doel ---------- */
// current: de lopende ronde (hcpRound()); telt als prognose alleen mee als hij compleet is en nog niet in roundHistory staat
function hcpOverview(hist,official,target,current,currentId){
  const prev=(hist||[]).filter(x=>x.id!==currentId);
  const shadow=hcpEstimate(prev);
  let forecast=null;
  if(current){const d=scoreDiff(current);if(d!=null){const after=hcpEstimate([current].concat(prev));forecast={diff:d,index:after.index,change:after.index!=null&&shadow.index!=null?Math.round((after.index-shadow.index)*10)/10:null};}}
  const now=shadow.index!=null?shadow.index:official;
  const toGo=target!=null&&now!=null?Math.round((now-target)*10)/10:null;
  return{official,shadow,forecast,target,now,toGo};
}
// Hoeveel slagen (bruto, 18 holes) heb je op deze baan nodig om een differential gelijk aan je doel te spelen
function grossForDiff(diff,cr,slope){return cr&&slope&&diff!=null?Math.round(diff*slope/113+cr):null;}
// Voortgang naar je doel: 0..1 tussen startwaarde (toen je het doel zette) en het doel
function targetProgress(start,now,target){
  if(start==null||now==null||target==null||start<=target)return null;
  return Math.max(0,Math.min(1,(start-now)/(start-target)));
}

// ── Training (was training.js): hooguit 3 oefeningen uit je eigen gegevens, belangrijkste eerst:
//   waar je de meeste slagen verliest (strokesLost), een club die vaak naar één kant gaat (spread.js),
//   een club met grote verschillen in lengte, een gat tussen twee clubs, gemiste fairways aan één kant.
//   Elk advies heeft een concrete oefening met aantallen voor op de driving range.
function trainingTips(hist,clubs,shots){
  const out=[],lost=strokesLost(hist,10),sg=typeof sgSummary==="function"?sgSummary(hist,sgRef(),10):null;
  // Strokes Gained (sg.js) weet het preciezer: putlengte, rond de green, afslag. Anders het eenvoudige model hieronder.
  if(sg&&sg.worst){const w=sg.worst,id=w.key==="putt"?(w.band==="l"?"putt":"puttShort"):w.key==="arg"?"chip":w.key==="tee"?"tee":"appr";
    out.push({w:-w.v,t:t("tr."+id),d:t("tr."+id+".d",{n:fmtNum(Math.round(-w.v*10)/10)})});}
  else if(lost&&lost.worst){
    const k=lost.worst.key;
    const v=Math.round(lost.worst.v*10)/10,id=k==="putt"?"putt":k==="pen"?"pen":"appr";
    out.push({w:lost.worst.v,t:t("tr."+id),d:t("tr."+id+".d",{n:v})});
  }
  const sp=clubs.map(c=>({c,s:clubSpread(c,shots)})).filter(x=>x.s.n>=SPREAD_USE);
  const side=sp.filter(x=>Math.abs(x.s.avgOff)>=6).sort((a,b)=>Math.abs(b.s.avgOff)-Math.abs(a.s.avgOff))[0];
  if(side){const lr=sideName(side.s.avgOff>0?"rechts":"links");
    out.push({w:Math.abs(side.s.avgOff)/8,t:t("tr.dir",{club:clubLbl(side.c.name)}),d:t("tr.dir.d",{club:clubLbl(side.c.name),m:Math.round(Math.abs(side.s.avgOff)),side:lr,n:side.s.n})});}
  const len=sp.map(x=>({...x,w:x.s.dHi-x.s.dLo})).filter(x=>x.w>=30).sort((a,b)=>b.w-a.w)[0];
  if(len)out.push({w:len.w/30,t:t("tr.len",{club:clubLbl(len.c.name)}),d:t("tr.len.d",{club:clubLbl(len.c.name),lo:Math.round(len.s.dLo),hi:Math.round(len.s.dHi),m:Math.round(len.w)})});
  const bagC=clubs.filter(c=>c.inBag!==false&&+c.carry>0&&!/putter/i.test(c.name)).sort((a,b)=>a.carry-b.carry);
  for(let i=1;i<bagC.length;i++){const g=bagC[i].carry-bagC[i-1].carry;
    if(g>=25){out.push({w:g/25,t:t("tr.gap"),d:t("tr.gap.d",{a:clubLbl(bagC[i-1].name),am:bagC[i-1].carry,b:clubLbl(bagC[i].name),bm:bagC[i].carry,g,mid:Math.round((bagC[i].carry+bagC[i-1].carry)/2)})});break;}}
  const st=roundStats(hist);
  if(st&&st.fwN>=10){const L=st.fwLeft,R=st.fwRight;
    if(Math.max(L,R)>=4&&Math.max(L,R)>=2*Math.min(L,R))out.push({w:Math.max(L,R)/st.fwN*3,t:t("tr.fw"),d:t(L>R?"tr.fw.dL":"tr.fw.dR",{a:Math.max(L,R),b:Math.min(L,R)})});}
  return out.sort((a,b)=>b.w-a.w).slice(0,3);
}
