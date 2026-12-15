/* Mijn Caddy - wind.js
   Eén berekening voor wind, temperatuur en mikpunt. Het advies (advice.js), de foto én de kaart (map-wind.js)
   gebruiken allemaal deze uitkomst, zodat ze nooit iets anders zeggen.

   Model (vuistregels uit balvluchtmetingen, bewust eenvoudig):
   - Lengte: tegenwind +0,6% per km/u, meewind −0,35% per km/u, temperatuur 0,15% per °C onder/boven 20 °C.
   - Zijwind: hoe langer de bal in de lucht is, hoe verder hij wegwaait. Vluchttijd ≈ 2,2 s + 0,022 s per meter
     (wedge ±4 s, 7-ijzer ±5,5 s, driver ±7 s). Drift ≈ zijwind (m/s) × vluchttijd × 0,12.
     Voorbeeld: 18 km/u zijwind op 145 m ≈ 3 m.
   - Geen schijnnauwkeurigheid: alles op hele meters, en bij vlagen, oud weer of slechte GPS een betrouwbaarheid
     "laag" met een marge (band) in plaats van één exacte lijn. */
"use strict";
/* ===== dogleg.js (samengevoegd) =====
   Holes met een bocht (dogleg). De gestippelde lijn van de hole (OpenStreetMap) is de route die de baan bedoelt.
   Buigt die duidelijk af van de rechte lijn naar de green, en staan er bomen op die rechte lijn (of is de bocht groot),
   dan slaat het advies niet recht over de bomen maar legt het op naar de bocht. Rekenwerk, geen scherm. */
const DOGLEG_DEV=20;     // zoveel meter wijkt de route minstens af van de rechte lijn
const DOGLEG_BIG=35;     // zo'n grote bocht volg je altijd, ook zonder bomen op de kaart
// Bocht in de route van from naar target: {dev, side (kant waar de hole naartoe draait), corner, cornerM} of null
function doglegInfo(path,target){
  if(!path||path.length<3)return null;
  const a=path[0],b0=brg(a,target);
  let best=null,cum=0;
  for(let i=1;i<path.length-1;i++){
    cum+=dist(path[i-1],path[i]);
    const p=path[i],dp=dist(a,p),along=dp*Math.cos((brg(a,p)-b0)*DEG),dev=dp*Math.sin((brg(a,p)-b0)*DEG);
    if(along<40||dist(p,target)<30)continue; // bochtjes vlak bij de tee of de green tellen niet
    // De bocht: de laatste flinke afwijking (daarna loopt de route naar de green)
    if(Math.abs(dev)>=DOGLEG_DEV&&(!best||Math.abs(dev)>=0.8*Math.abs(best.dev)))best={dev,corner:p,cornerM:cum};
  }
  if(!best)return null;
  // Ligt de bocht rechts van de rechte lijn, dan draait de hole daarna naar links (en andersom)
  return Object.assign(best,{side:best.dev>0?"links":"rechts"});
}
// Staan er bomen (bos, bomenrij of losse boom op de kaart) op de rechte lijn van a naar b? Begin en eind tellen niet mee.
function treesBetween(a,b,feats){
  const L=dist(a,b);if(L<60||!feats)return false;
  const trees=feats.filter(f=>f.t==="wood"||f.t==="treerow"||f.t==="tree");if(!trees.length)return false;
  const kx=M_DEG*Math.cos(a[0]*DEG),ky=M_DEG,xy=p=>[(p[1]-a[1])*kx,(p[0]-a[0])*ky];
  const segD=(p,q,r)=>{const dx=r[0]-q[0],dy=r[1]-q[1],l=dx*dx+dy*dy;let t=l?((p[0]-q[0])*dx+(p[1]-q[1])*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-q[0]-t*dx,p[1]-q[1]-t*dy);};
  for(let m=30;m<=L-30;m+=5){
    const p=[a[0]+(b[0]-a[0])*m/L,a[1]+(b[1]-a[1])*m/L],P=xy(p);
    for(const f of trees){
      if(f.t==="wood"&&f.pts.length>2&&pip(p,f.pts))return true;
      if(f.t==="treerow"){const Q=f.pts.map(xy);for(let i=1;i<Q.length;i++)if(segD(P,Q[i-1],Q[i])<8)return true;}
      if(f.t==="tree"&&Math.hypot(...(()=>{const T=xy(f.pts[0]);return[T[0]-P[0],T[1]-P[1]];})())<6)return true;
    }
  }
  return false;
}
// Moet je deze bocht volgen? Dan {…info, trees}, anders null
function doglegToFollow(path,target,feats){
  const dl=doglegInfo(path,target);if(!dl)return null;
  const trees=treesBetween(path[0],target,feats);
  return trees||Math.abs(dl.dev)>=DOGLEG_BIG?Object.assign(dl,{trees}):null;
}
// De langste club die niet voorbij de bocht vliegt (marge 10 m). Gedeeld door het advies per hole (advice.js)
// en het tasadvies (bag.js), zodat die twee altijd hetzelfde zeggen. lenOf = afstand van een club (met correcties).
function cornerClub(pool,dl,lenOf,k){
  const cap=dl.cornerM*(k||1)+10,fit=pool.filter(x=>lenOf(x)<=cap);
  return fit.length?fit[fit.length-1]:pool[0];
}
const WIND={HEAD:0.006,TAIL:0.0035,TEMP:0.0015,SIDE:0.12};
const flightTime=m=>Math.max(3,Math.min(7.5,2.2+0.022*Math.max(0,m)));
// Wind ten opzichte van de slagrichting. head>0 = tegenwind, side>0 = wind van links (bal waait naar rechts).
function windParts(wx,bearing){
  if(!wx||!(wx.spd>0))return{head:0,side:0,spd:0,gust:0};
  const rel=((wx.dir+180)-bearing)*DEG;
  return{head:-Math.cos(rel)*wx.spd,side:Math.sin(rel)*wx.spd,spd:wx.spd,gust:wx.gust||wx.spd};
}
// Hoeveel langer (+) of korter (−) een slag speelt, als fractie van de afstand
const lengthPct=(head,temp)=>(head>0?head*WIND.HEAD:head*WIND.TAIL)+(20-temp)*WIND.TEMP;
// Zijwaartse verplaatsing van de bal in meters (+ = naar rechts)
const windDrift=(side,m)=>side/3.6*flightTime(m)*WIND.SIDE;
// Hoe zeker is het windadvies? ageMin: hoe oud het weer is; acc: GPS-nauwkeurigheid in meters (null = geen GPS)
function windConf(wx,ageMin,acc){
  if(!wx)return{lvl:"geen",why:[t("conf.noWx")]};
  const why=[];let low=false,mid=false;
  const gusty=(wx.gust||wx.spd)-wx.spd;
  if(gusty>15){low=true;why.push(t("conf.gusts",{kmh:Math.round(wx.gust)}));}else if(gusty>8){mid=true;why.push(t("conf.variable"));}
  if(ageMin>90){low=true;why.push(t("conf.old",{min:Math.round(ageMin)}));}else if(ageMin>30){mid=true;why.push(t("conf.old",{min:Math.round(ageMin)}));}
  if(acc!=null&&acc>20){low=true;why.push(t("conf.gpsBad",{m:Math.round(acc)}));}else if(acc!=null&&acc>10){mid=true;why.push(t("conf.gps",{m:Math.round(acc)}));}
  if(wx.spd>=30){mid=true;why.push(t("conf.strong"));}
  return{lvl:low?"laag":mid?"middel":"hoog",why};
}
const confName=lvl=>t("conf.lvl."+lvl); // lvl: vaste code hoog/middel/laag/geen
// Punt m meter naar rechts (+) of links (−) van een punt, haaks op de slagrichting
const sidePt=(p,bearing,m)=>Math.abs(m)<0.01?p:destPt(p,bearing+90,m);

/* Eén slag doorrekenen.
   from, target: [lat,lon]. o: {wx, temp, elev, ageMin, acc, strat, spread}
   - strat: waar je strategisch wilt landen t.o.v. het doel (m, + = rechts), bijv. weg van water
   - spread: je eigen gemiddelde afwijking met deze club (m, + = rechts)
   Uitkomst: afstand, speelt-als, drift, betrouwbaarheid, landingsplek, mikpunt en de balvlucht (punten). */
function shotModel(from,target,o){
  o=o||{};
  const d=dist(from,target),b=brg(from,target),w=windParts(o.wx,b);
  const temp=o.temp!=null?o.temp:(o.wx?o.wx.temp:20),elev=o.elev||0;
  const pct=lengthPct(w.head,temp),plays=d*(1+pct)+elev;
  const drift=windDrift(w.side,d),strat=o.strat||0,spread=o.spread||0;
  const conf=windConf(o.wx,o.ageMin||0,o.acc);
  // Mikken: landen op doel+strategie; wind en je eigen neiging compenseren door de andere kant op te mikken
  const shift=strat-drift-spread;
  const land=sidePt(target,b,strat),aim=sidePt(target,b,shift);
  // Balvlucht: vertrekt richting het mikpunt en buigt (wind + eigen neiging) af naar de landingsplek
  const flight=[];for(let i=0;i<=12;i++){const t=i/12,base=[from[0]+(aim[0]-from[0])*t,from[1]+(aim[1]-from[1])*t];
    flight.push(sidePt(base,b,(drift+spread)*t*t));}
  const band=conf.lvl==="laag"?Math.max(3,Math.abs(drift)*0.5):conf.lvl==="middel"?Math.max(1,Math.abs(drift)*0.3):0;
  return{d,target,bearing:b,head:w.head,side:w.side,spd:w.spd,temp,elev,pct,plays,drift,strat,spread,shift,conf,band,land,aim,flight,
    windM:d*(lengthPct(w.head,20)),tempM:d*(20-temp)*WIND.TEMP};
}
// Tekst voor het mikpunt: "4 m links van de vlag" en de onderdelen (wind, strategie, eigen neiging)
const AIM_TO={pin:1,mid:1,land:1,point:1};
function aimText(m,doel){
  // doel: code pin/mid/land/point (of al een tekst); links/rechts via side.* (slope.js sideName)
  const s=Math.round(m.shift),lr=v=>sideName(v>0?"rechts":"links"),to=AIM_TO[doel]?t("aim.to."+doel):doel;
  const head=Math.abs(s)<1?t("aim.straight",{to}):t("aim.head",{m:Math.abs(s),side:lr(s),to});
  const parts=[];
  if(Math.abs(m.drift)>=1)parts.push(t("aim.drift",{m:Math.abs(Math.round(m.drift)),side:lr(m.drift)}));
  if(Math.abs(m.strat)>=1)parts.push(t("aim.strat",{m:Math.abs(Math.round(m.strat)),side:lr(m.strat),to}));
  if(Math.abs(m.spread)>=1)parts.push(t("aim.spread",{m:Math.abs(Math.round(m.spread)),side:lr(m.spread)}));
  return{head,parts,m:Math.abs(s)<1?0:Math.abs(s),dir:Math.abs(s)<1?null:s>0?"R":"L"}; // m en dir: voor de pijl in de gele balk, los van de taal
}
