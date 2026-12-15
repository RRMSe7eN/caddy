/* Mijn Caddy - coach.js
   Coach en handicap (rekenwerk, geen scherm):
   - handicapoverzicht: officiële index (zelf ingevuld) · schaduwhandicap (uit je rondes, WHS) · prognose na deze ronde · doel
   - trends over tijd per ronde (score t.o.v. par, putts, differential, Stableford)
   - waar verlies je slagen: score − par is precies te splitsen in
       lange spel (slagen tot op de green boven "par − 2") + putten (boven 2 per hole) + strafslagen.
     Eenvoudig en eerlijk: geen Strokes Gained (daarvoor zijn afstanden per slag van álle slagen nodig). */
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
    {key:"long",name:"Lang spel (tot op de green)",v:lg*k},
    {key:"putt",name:"Putten",v:putt*k},
    {key:"pen",name:"Strafslagen",v:pen*k}
  ];
  const fwCost=fw.hit.length>=3&&fw.miss.length>=3?avg(fw.miss)-avg(fw.hit):null;
  const worst=parts.slice().sort((a,b)=>b.v-a.v)[0];
  return{holes,rounds:rs.length,parts,total:parts.reduce((a,p)=>a+p.v,0),threePutts:three*k,fwCost,fwMiss:fw.miss.length,worst:worst.v>0.5?worst:null};
}
// Eén concreet trainingsadvies bij het grootste verlies
function lostTip(s){
  if(!s||!s.worst)return null;
  if(s.worst.key==="putt")return s.threePutts>=2?`Je hebt ±${nlNum(Math.round(s.threePutts*10)/10)} drie-putts per 18 holes. Oefen vooral lange putts (8–15 m) op lengte: de eerste putt binnen een meter van de hole.`:"Oefen korte putts (1–2 m): daar liggen voor jou de meeste slagen.";
  if(s.worst.key==="pen")return"Strafslagen kosten je het meest. Speel bij water en out-of-bounds de veilige kant (het mikpunt houdt daar al rekening mee) en kies vaker een kortere club van de tee.";
  return s.fwCost!=null&&s.fwCost>=0.5?`Mis je de fairway, dan kost dat je gemiddeld ${nlNum(Math.round(s.fwCost*10)/10)} slag. Kies van de tee vaker de club waarmee je de fairway raakt, ook als die korter is.`
    :"Je verliest de meeste slagen op weg naar de green. Oefen je approaches (100–150 m) en kies bij twijfel de club die het midden van de green haalt.";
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
