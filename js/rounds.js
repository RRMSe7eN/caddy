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
// De huidige ronde bewaren in de geschiedenis. Nog een keer bewaren werkt dezelfde ronde bij (geen dubbele).
function archiveRound(){
  const t=roundTotals(round.holes);if(!t.played)return null;
  const hr=hcpRound();
  const entry={id:round.archiveId||("r"+Date.now().toString(36)),date:round.started||new Date().toISOString().slice(0,10),
    course:round.course||(course&&course.name)||"Ronde",loop:course&&course.holes&&course.holes[0]?course.holes[0].loop||"":"",
    cr:hr.cr,slope:hr.slope,hi:hr.hi,
    holes:round.holes.map((h,i)=>({no:String(holeLabel(i)),par:h.par,score:h.score,putts:h.putts,fw:h.fw||null,si:hr.holes[i].si,
      pen:h.pen||0,shots:(h.shots||[]).map(x=>({c:x.name,d:x.d}))})),...t};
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
