/* Mijn Caddy - spread.js
   Spreiding per club: hoe ver en hoe recht je gemeten slagen gingen, en hoe groot de kans is dat een slag in een
   hindernis eindigt. Pure rekenlogica (geen scherm), zodat alles te testen is.
   Een gemeten slag (bag.shots) heeft d = afstand in meters en off = meters naast de bedoelde lijn (+ = rechts, − = links).
   Slagen van vóór deze versie hebben geen off; die tellen wel voor de afstand, niet voor de spreiding. */
"use strict";
const SPREAD_SHOW=3;  // vanaf zoveel slagen met richting tonen we de spreiding
const SPREAD_USE=5;   // vanaf zoveel slagen gebruikt het advies de spreiding
const RISK_MAX=0.2;   // meer dan 2 op de 10 slagen in een hindernis = te riskant

// Laatste 20 slagen met richting van deze club (goede én mislukte: een misser hoort bij je spreiding)
function spreadShots(c,shots){
  return(shots||bag.shots||[]).filter(s=>s.club===c.id&&sameName(s.name,c.name)&&typeof s.off==="number"&&isFinite(s.off)).slice(-20);
}
function clubSpread(c,shots){
  const all=spreadShots(c,shots),n=all.length;
  if(n<SPREAD_SHOW)return{n};
  const ds=all.map(s=>s.d).sort((a,b)=>a-b),os=all.map(s=>s.off).sort((a,b)=>a-b);
  const avgOff=os.reduce((a,b)=>a+b,0)/n;
  return{n,shots:all,
    avgD:ds.reduce((a,b)=>a+b,0)/n,dLo:pctl(ds,0.1),dHi:pctl(ds,0.9),  // 8 van de 10 slagen tussen dLo en dHi
    avgOff,latLo:pctl(os,0.1),latHi:pctl(os,0.9),
    left:all.filter(s=>s.off<-10).length,right:all.filter(s=>s.off>10).length};
}
// Meters naast de bedoelde lijn: hoek tussen de richting waarin je mikte en waar de bal lag
function lateralOff(start,end,aim){
  const d=dist(start,end);
  return d*Math.sin((brg(start,end)-aim)*DEG);
}
// Kans dat een slag met deze club in een van de hindernissen eindigt, volgens je eigen gemeten slagen.
// hz = hindernissen langs de speellijn (uit hazardsAlong). f = hoeveel korter de slag uitkomt door ligging, wind en
// temperatuur (1 = normaal, 0.9 = 10% korter). Een hindernis "voor" (op je lijn) telt als ±20 m breed.
function shotRisk(c,hz,f,shots){
  const all=spreadShots(c,shots),n=all.length;
  if(n<SPREAD_USE)return{n,pct:null};
  f=f||1;let hits=0;const where={};
  all.forEach(s=>{
    const along=s.d*f,lat=s.off*f;
    const z=hz.find(z=>!z.green&&along>=z.lo-5&&along<=z.hi+5&&(z.side==="voor"?Math.abs(lat)<20:z.side==="links"?lat<=-Math.max(5,z.close):lat>=Math.max(5,z.close)));
    if(z){hits++;const k=z.t+"|"+z.side;where[k]=(where[k]||0)+1;}
  });
  const top=Object.entries(where).sort((a,b)=>b[1]-a[1])[0];
  return{n,hits,pct:hits/n,worst:top?{t:top[0].split("|")[0],side:top[0].split("|")[1]}:null};
}
// "3 van de 10" in gewone taal
const outOf10=p=>Math.max(0,Math.min(10,Math.round(p*10)));
// Spreidingsovaal voor de kaart: halve lengte (a, langs de slag) en halve breedte (b) in meters waarbinnen ±8 van de
// 10 slagen landen. Met genoeg eigen slagen (SPREAD_SHOW) uit je metingen, anders een geschatte vuistregel voor
// een recreatieve golfer (±7% in lengte, ±8% opzij) - dat staat er dan ook bij ("geschat").
function shotSpread(c,d,shots){
  const s=c?clubSpread(c,shots):{n:0};
  if(s.n>=SPREAD_SHOW&&s.dHi>s.dLo)return{own:true,n:s.n,a:Math.max(3,(s.dHi-s.dLo)/2),b:Math.max(3,(s.latHi-s.latLo)/2)};
  return{own:false,n:s.n||0,a:Math.max(4,0.07*d),b:Math.max(4,0.08*d)};
}
