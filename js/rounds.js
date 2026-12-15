/* Mijn Caddy - rounds.js
   Eerdere rondes: een voltooide ronde bewaren, terugkijken en verwijderen. Opgeslagen op dit apparaat. */
"use strict";
// Naam per score t.o.v. par (sc.m3 … sc.p3 in lang-*.js)
const SCORE_NAMES={};[-3,-2,-1,0,1,2,3].forEach(d=>Object.defineProperty(SCORE_NAMES,String(d),{get:()=>t("sc."+(d<0?"m":"p")+Math.abs(d)),enumerable:true}));
// roundHistory = de lijst afgeronde rondes, nieuwste eerst (opslag en back-up noemen het veld nog "history").
let roundHistory=[];
// Verwijderde rondes onthouden (alleen het id), zodat ze bij synchroniseren niet terugkomen van een ander apparaat
let deletedRounds=[];
function loadHistory(){
  try{const h=storeGet(LS+".history",[]);if(Array.isArray(h))roundHistory=h;}catch(e){roundHistory=[];}
  try{const d=storeGet(LS+".deleted",[]);if(Array.isArray(d))deletedRounds=d;}catch(e){deletedRounds=[];}
}
function saveHistory(){
  storeSet(LS+".history",JSON.stringify(roundHistory),true);storeSet(LS+".deleted",JSON.stringify(deletedRounds),true);
  if(typeof syncSoon==="function")syncSoon("hist");
}

// Slagen, par, gespeelde holes en putts van een lijst holes
function roundTotals(holes){
  let strokes=0,par=0,played=0,putts=0;
  holes.forEach(h=>{if(h.score!=null){strokes+=h.score;par+=h.par;played++;if(h.putts!=null)putts+=h.putts;}});
  return{strokes,par,played,putts,vs:strokes-par};
}
// Holenummer zoals op de scorekaart (bij twee keer rond of twee lussen: doorlopend 1–18)
function holeLabel(i){
  if(course&&course.holes&&course.holes[i]){
    const doorlopend=course.holes.some(x=>x.lap===2)||new Set(course.holes.map(x=>x.loop)).size>1;
    return doorlopend?(course.startPos||1)+i:course.holes[i].no;
  }
  return i+1;
}
/* ---------- Handicap en Stableford (rekenwerk in handicap.js) ---------- */
// Course rating en slope worden per baan + lussen onthouden in de tas (bag.ratings), zodat ze ook naar je andere apparaten gaan
function ratingKey(hs,name){
  hs=hs||(course&&course.holes);
  const loops=hs?[...new Set(hs.map(h=>h.loop).filter(Boolean))].join("+"):"";
  return String(name||round.course||(course&&course.name)||"").trim().toLowerCase().slice(0,80)+"|"+loops.slice(0,38);
}
// Handicap als tekst: een plus-handicap (onder 0) als "+2,4"
const hcpText=v=>v==null?"":v<0?"+"+nlNum(-v):nlNum(v);
const roundRating=()=>(bag.ratings||{})[ratingKey()]||{};
// Moeilijkheid per hole van de huidige ronde (uit de baan als die past, anders op volgorde)
function currentSi(){
  const ok=course&&course.holes&&course.holes.length===round.holes.length;
  return ok?siRanks(course.holes):{ranks:round.holes.map((h,i)=>i+1),estimated:true};
}
// De huidige ronde in de vorm die handicap.js verwacht
function hcpRound(){
  const si=currentSi().ranks,rt=roundRating();
  return{holes:round.holes.map((h,i)=>({par:h.par,score:h.score,si:si[i]})),cr:rt.cr||null,slope:rt.slope||null,hi:bag.hcp!=null?bag.hcp:null};
}
// Lengte van hole i vanaf je tee (meter), als de baan die kent: {len} of {}
const lenOf=i=>{const c=course&&course.holes&&course.holes[i];return c&&c.len>0?{len:Math.round(holeLen(c))}:{};};
// De huidige ronde bewaren in de geschiedenis. Nog een keer bewaren werkt dezelfde ronde bij (geen dubbele).
function archiveRound(){
  const t=roundTotals(round.holes);if(!t.played)return null;
  const hr=hcpRound();
  const entry={id:round.archiveId||("r"+Date.now().toString(36)),date:round.started||new Date().toISOString().slice(0,10),
    course:round.course||(course&&course.name)||"Ronde",loop:course&&course.holes&&course.holes[0]?course.holes[0].loop||"":"",
    cr:hr.cr,slope:hr.slope,hi:hr.hi,
    holes:round.holes.map((h,i)=>({no:String(holeLabel(i)),par:h.par,score:h.score,putts:h.putts,fw:h.fw||null,si:hr.holes[i].si,
      pen:h.pen||0,shots:(h.shots||[]).map(archShot),...(PUTT_D.includes(h.p1)?{p1:h.p1}:{}),...lenOf(i)})),...t,v:ROUND_V}; // p1: eerste putt, len: holelengte vanaf jouw tee (v3, Strokes Gained)
  const gm=typeof gameArchive==="function"?gameArchive():null; // view-game.js: spelvorm en flight mee bewaren
  if(gm){entry.game=gm;bag.mates=matesNext(bag.mates,gm.players);}
  round.archiveId=entry.id;
  if(typeof trailArchive==="function")trailArchive(entry.id); // trail.js: route bewaren voor Strava
  const i=roundHistory.findIndex(x=>x.id===entry.id);
  if(i>=0)roundHistory[i]=entry;else roundHistory.unshift(entry);
  saveHistory();persist(); // rondes worden nooit automatisch weggegooid
  return entry;
}
function deleteRound(id){roundHistory=roundHistory.filter(x=>x.id!==id);deletedRounds=[...deletedRounds.filter(x=>x!==id),id].slice(-500);saveHistory();}
// Lege nieuwe ronde op dezelfde baan en dezelfde holes
function freshRound(){
  return course&&course.holes&&course.holes.length?newRound(course.holes.length,course.name,course.holes.map(h=>h.par)):newRound(18,round.course);
}

/* ===== stats.js (samengevoegd) =====
   Statistieken over je bewaarde rondes: gemiddelden, beste ronde, scoreverdeling, per par en de trend.
   Pure rekenlogica (geen scherm), zodat alles te testen is. */

// rounds = lijst bewaarde rondes (zoals in history). Telt alleen holes met een score.
function roundStats(rounds){
  const rs=(rounds||[]).filter(x=>x&&Array.isArray(x.holes)&&x.holes.some(h=>h.score!=null));
  if(!rs.length)return null;
  let holes=0,strokes=0,par=0,putts=0,puttHoles=0,gir=0,girHoles=0,fwHit=0,fwLeft=0,fwRight=0,fwN=0;
  const dist={eagle:0,birdie:0,par:0,bogey:0,double:0}; // eagle = eagle of beter, double = dubbel of slechter
  const byPar={3:{n:0,s:0},4:{n:0,s:0},5:{n:0,s:0}};
  rs.forEach(x=>x.holes.forEach(h=>{
    if(h.score==null)return;
    holes++;strokes+=h.score;par+=h.par;
    const d=h.score-h.par;
    dist[d<=-2?"eagle":d===-1?"birdie":d===0?"par":d===1?"bogey":"double"]++;
    if(byPar[h.par]){byPar[h.par].n++;byPar[h.par].s+=h.score;}
    if(h.putts!=null){putts+=h.putts;puttHoles++;girHoles++;
      // Green in regulation: op de green in (par − 2) slagen of minder
      if(h.score-h.putts<=h.par-2)gir++;}
    if(h.par>3&&h.fw){fwN++;if(h.fw==="hit")fwHit++;else if(h.fw==="left")fwLeft++;else fwRight++;}
  }));
  // Score t.o.v. par omgerekend naar 18 holes, zodat rondes van 9 en 18 holes te vergelijken zijn
  const per18=x=>{const t=roundTotals(x.holes);return t.played?t.vs*18/t.played:null;};
  const full=rs.map(x=>({x,t:roundTotals(x.holes)}));
  const comparable=full.filter(o=>o.t.played>=9);
  const best=comparable.length?comparable.reduce((a,b)=>per18(b.x)<per18(a.x)?b:a).x:null;
  // Trend: gemiddelde van de laatste 5 rondes tegenover de 5 daarvoor (nieuwste staan vooraan in roundHistory)
  const avgOf=list=>{const v=list.map(per18).filter(n=>n!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;};
  const recent=avgOf(rs.slice(0,5)),before=rs.length>=6?avgOf(rs.slice(5,10)):null;
  return{
    rounds:rs.length,holes,
    avgVsPer18:avgOf(rs),
    avgPerHole:strokes/holes,
    puttsPerHole:puttHoles?putts/puttHoles:null,
    puttsPer18:puttHoles?putts/puttHoles*18:null,
    girPct:girHoles?gir/girHoles*100:null,
    fwPct:fwN?fwHit/fwN*100:null,fwLeft,fwRight,fwN,
    dist,
    byPar:Object.fromEntries(Object.entries(byPar).filter(([,v])=>v.n).map(([p,v])=>[p,{n:v.n,avg:v.s/v.n,vs:v.s/v.n-p}])),
    best:best?{id:best.id,date:best.date,course:best.course,strokes:roundTotals(best.holes).strokes,played:roundTotals(best.holes).played,vs:roundTotals(best.holes).vs}:null,
    recent,before,
    trend:recent!=null&&before!=null?recent-before:null,
    last:rs.slice(0,10).map(x=>({id:x.id,date:x.date,vs18:per18(x)})).reverse()
  };
}
// Samenvatting van één afgeronde ronde (entry uit roundHistory): totaal, putts, strafslagen, GIR, fairways, Stableford,
// score differential (alleen met course rating en slope) en de gemiddelde afstand per club van deze ronde
function roundSummary(e){
  if(!e||!Array.isArray(e.holes))return null;
  const st=roundStats([e]);if(!st)return null;
  const pen=e.holes.reduce((a,h)=>a+(h.pen||0),0);
  const sf=roundStableford(e),diff=scoreDiff(e);
  const by={};e.holes.forEach(h=>(h.shots||[]).forEach(s=>{if(!s.c||!(s.d>=20))return;(by[s.c]=by[s.c]||[]).push(s.d);}));
  const clubs=Object.keys(by).map(c=>({name:c,n:by[c].length,avg:Math.round(by[c].reduce((a,b)=>a+b,0)/by[c].length)})).sort((a,b)=>b.avg-a.avg);
  return{strokes:e.strokes,vs:e.vs,played:e.played,holes:e.holes.length,putts:st.puttsPerHole,gir:st.girPct,fw:st.fwPct,pen,
    sf:sf?sf.total:null,diff,clubs};
}
// Baanblad: jouw rondes op deze baan (op naam). Score t.o.v. par, zodat 9 en 18 holes naast elkaar kunnen.
function courseHist(rounds,name){
  const rs=(rounds||[]).filter(x=>x&&x.course===name&&(x.played||0)>0);
  if(!rs.length)return null;
  const vs=rs.map(x=>x.vs),last=rs.map(x=>String(x.date||"")).sort().pop();
  return{n:rs.length,last,best:Math.min(...vs),avg:Math.round(vs.reduce((s,v)=>s+v,0)/vs.length)};
}
// v3: hoeveel slagen van deze ronde details hebben (ligging en afstand tot de vlag). Oudere rondes: zonder slagdetails
function detailLine(x){const H=x.holes||[],n=H.reduce((s,h)=>s+(h.shots||[]).filter(k=>k&&k.toPin!=null).length,0),p=H.filter(h=>h&&h.p1!=null).length;
  return n||p?[n?t("hi.detailed",{n}):"",p?t("hi.p1",{n:p}):""].filter(Boolean).join(" · "):t("hi.noDetail");}
