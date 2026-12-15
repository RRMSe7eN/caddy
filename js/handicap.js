/* Mijn Caddy - handicap.js
   Stableford-punten en een geschatte handicap volgens het World Handicap System (WHS). Pure rekenlogica (geen scherm),
   zodat alles te testen is. Een ronde ziet er hier zo uit:
   {holes:[{par,score,si}], cr, slope, hi}  — si = moeilijkheid van de hole in deze ronde (1 = moeilijkste),
   cr/slope = course rating en slope van de scorekaart, hi = je handicap (index) toen je speelde.
   Let op: dit is een schatting voor jezelf. Je officiële handicap komt van de NGF (via je club of golf.nl). */
"use strict";
// Verwachte lengte per par, om de moeilijkheid te schatten als de baan geen strokeindex (SI) op OpenStreetMap heeft
const SI_EXP={3:150,4:340,5:450,6:520};
// Volgorde van moeilijkheid: met SI van de baan als die bekend is, anders: hoe langer dan normaal voor de par, hoe moeilijker
function siRanks(holes){
  const known=holes.length&&holes.every(h=>h&&h.hcp);
  const key=(h,i)=>known?[h.hcp,i]:[-((h.len||0)-(SI_EXP[h.par]||340)),i];
  const order=holes.map((h,i)=>({i,k:key(h,i)})).sort((a,b)=>a.k[0]-b.k[0]||a.k[1]-b.k[1]);
  const ranks=[];order.forEach((o,n)=>{ranks[o.i]=n+1;});
  return{ranks,estimated:!known};
}
// Op de scorekaart staat meestal een 18-holeswaarde, soms een 9-holeswaarde. Welke het is zien we aan de par:
// de course rating ligt dicht bij de par. Daarna omrekenen naar het aantal gespeelde holes (n).
// Zonder par: de oude vuistregel (onder 50 = 9 holes).
function ratingFor(cr,n,par){
  const card=par>0?(Math.abs(cr-par*18/n)<=Math.abs(cr-par*9/n)?18:9):cr<50?9:18;
  return cr*n/card;
}
// Playing handicap: hoeveel slagen je krijgt op deze baan. WHS: index × slope/113 + (course rating − par).
// Minder of meer dan 18 holes: index en course rating naar verhouding (9 holes = de helft, 12 holes = twee derde).
function playingHcp(hi,cr,slope,par,n){
  if(hi==null||!cr||!slope||!n)return null;
  return Math.round(hi*n/18*slope/113+(ratingFor(cr,n,par)-par));
}
// Slagen per hole: eerst op de moeilijkste holes. Plushandicap (negatief): slagen inleveren op de makkelijkste holes.
function strokesPerHole(ph,ranks){
  const n=ranks.length;if(!n)return[];
  if(ph>=0)return ranks.map(k=>Math.floor(ph/n)+(k<=ph%n?1:0));
  const g=-ph;return ranks.map(k=>-(Math.floor(g/n)+(k>n-g%n?1:0)));
}
// Stableford: 2 punten voor netto par, 1 meer per slag beter, 1 minder per slag slechter, nooit onder 0
const stableford=(par,score,strokes)=>score==null?null:Math.max(0,par+strokes+2-score);
function holeRanks(rd){
  const n=rd.holes.length,si=rd.holes.map(h=>h.si);
  // Alleen gebruiken als het een nette volgorde 1..n is; anders gewoon op volgorde van de holes
  const ok=si.every(v=>Number.isInteger(v)&&v>=1&&v<=n)&&new Set(si).size===n;
  return ok?si:rd.holes.map((h,i)=>i+1);
}
// Alles voor één ronde: playing handicap, slagen en punten per hole, totaal
function roundStableford(rd){
  if(!rd||!Array.isArray(rd.holes)||!rd.holes.length)return null;
  const n=rd.holes.length,par=rd.holes.reduce((a,h)=>a+h.par,0);
  const ph=playingHcp(rd.hi,rd.cr,rd.slope,par,n);if(ph==null)return null;
  const st=strokesPerHole(ph,holeRanks(rd));
  const points=rd.holes.map((h,i)=>stableford(h.par,h.score,st[i]));
  const got=points.filter(p=>p!=null);
  return{ph,strokes:st,points,total:got.reduce((a,b)=>a+b,0),played:got.length};
}
// Score differential (WHS) voor een complete ronde van 9 of 18 holes. Per hole telt hooguit netto double bogey.
function scoreDiff(rd){
  const n=rd&&rd.holes?rd.holes.length:0;
  if(!(n===9||n===18)||!rd.cr||!rd.slope||rd.holes.some(h=>h.score==null))return null;
  if(n===9&&rd.hi==null)return null; // 9 holes kan alleen met een bekende handicap (zie hieronder)
  const par=rd.holes.reduce((a,h)=>a+h.par,0);
  // Zonder handicap (nog geen index) telt per hole hooguit par + 5 (WHS); anders netto double bogey
  const sf=rd.hi!=null?roundStableford(rd):null;
  const ags=rd.holes.reduce((a,h,i)=>a+Math.min(h.score,sf?h.par+2+sf.strokes[i]:h.par+5),0);
  const diff=(113/rd.slope)*(ags-ratingFor(rd.cr,n,par));
  // 9 holes: aangevuld met de verwachte score voor de andere 9 holes (WHS-regel sinds 2024)
  return Math.round((n===18?diff:diff+0.52*rd.hi+1.197)*10)/10;
}
// Hoeveel van je beste rondes tellen (WHS): bij 3 rondes de beste 1 (−2), … , bij 20 rondes de beste 8
const WHS_TABLE={3:[1,-2],4:[1,-1],5:[1,0],6:[2,-1],7:[2,0],8:[2,0],9:[3,0],10:[3,0],11:[3,0],12:[4,0],13:[4,0],14:[4,0],
  15:[5,0],16:[5,0],17:[6,0],18:[6,0],19:[7,0],20:[8,0]};
// Geschatte handicap uit je laatste 20 rondes met course rating en slope (rounds: nieuwste eerst, zoals roundHistory)
function hcpEstimate(rounds){
  const diffs=(rounds||[]).map(scoreDiff).filter(v=>v!=null).slice(0,20);
  const n=diffs.length;if(n<3)return{n,index:null};
  const[k,adj]=WHS_TABLE[n];
  const best=diffs.slice().sort((a,b)=>a-b).slice(0,k);
  const idx=best.reduce((a,b)=>a+b,0)/k+adj;
  return{n,used:k,index:Math.min(54,Math.round(idx*10)/10)};
}
// Getal met komma, zoals op een Nederlandse scorekaart
const nlNum=v=>v==null?"":fmtNum(v); // i18n.js: komma of punt volgens de taal (naam blijft voor bestaande code)
