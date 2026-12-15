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
  return{head,parts};
}
