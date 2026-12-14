/* Mijn Caddy - tests-coach.js
   Tests van fase 3: handicapoverzicht, trends, waar verlies je slagen, en notities/tee/doel in de back-up. */
"use strict";
// Ronde van 18 holes par 4 met overal dezelfde score, putts en strafslagen
function rnd(id,date,score,putts,pen,cr,slope,fw){
  const holes=Array.from({length:18},(_,i)=>({no:String(i+1),par:4,score,putts,pen:pen||0,si:i+1,fw:fw?fw(i):null}));
  return Object.assign({id,date,course:"T",cr:cr||null,slope:slope||null,hi:null,holes},roundTotals(holes));
}
test("Waar verlies je slagen: score − par = lange spel + putten + strafslagen", () => {
  const h=[rnd("a","2026-12-01",6,3,1)];const s=strokesLost(h,10);
  near(s.total,36,1e-9,"+36 t.o.v. par");
  near(s.parts.find(p=>p.key==="putt").v,18,1e-9,"1 putt te veel per hole");
  near(s.parts.find(p=>p.key==="pen").v,18,1e-9,"strafslagen");
  near(s.parts.find(p=>p.key==="long").v,0,1e-9,"lange spel op regulation");
  near(s.threePutts,18,1e-9,"18 drie-putts");ok(lostTip(s),"er is een tip");
});
test("Waar verlies je slagen: gemiste fairway kost slagen; te weinig holes = nog niets", () => {
  const h=[rnd("a","2026-12-01",5,2,0,null,null,i=>i%2?"hit":"left")];
  h[0].holes.forEach((x,i)=>{if(i%2===0)x.score=6;});
  const s=strokesLost(h,10);near(s.fwCost,1,1e-9,"1 slag per gemiste fairway");eq(s.worst.key,"long","lange spel grootste verlies");
  eq(strokesLost([{id:"x",holes:[{par:4,score:5,putts:2}]}],10),null,"te weinig holes");
});
test("Trend: score t.o.v. par per 18 holes, oudste eerst; lopend gemiddelde", () => {
  const h=[rnd("b","2026-12-08",5,2),rnd("a","2026-12-01",6,2)]; // history: nieuwste eerst
  const t=trendSeries(h,"vs");eq(t.length,2,"2 rondes");eq(t[0].id,"a","oudste eerst");eq(t[0].v,36,"+36");eq(t[1].v,18,"+18");
  const m=movingAvg([10,20,30],2);eq(m[2],25,"gemiddelde van laatste 2");
  eq(trendSeries(h,"diff").length,0,"zonder course rating geen differential");
});
test("Handicap: schaduw uit rondes, prognose na deze ronde, doel en voortgang", () => {
  const h=[1,2,3].map(i=>rnd("r"+i,"2026-12-0"+i,5,2,0,72,113)); // 90 op CR 72 / slope 113 → differential 18
  const cur={holes:h[0].holes.map(x=>Object.assign({},x,{score:4})),cr:72,slope:113,hi:null}; // 72 → differential 0
  const o=hcpOverview(h,20,15,cur,null);
  eq(o.shadow.index,16,"beste 1 van 3, −2");eq(o.forecast.diff,0,"differential van deze ronde");ok(o.forecast.change<0,"handicap daalt");
  eq(o.toGo,1,"nog 1 te gaan");eq(grossForDiff(15,72,113),87,"87 slagen voor differential 15");
  near(targetProgress(20,17.5,15),0.5,1e-9,"halverwege");eq(targetProgress(null,17,15),null,"geen start");
  eq(hcpOverview(h,20,null,cur,"r1").shadow.n,2,"de ronde zelf telt niet dubbel");
});
test("Back-up bewaart notities, tee en handicapdoel (en schoont ze op)", () => {
  const txt=JSON.stringify({clubs:[],hcpTarget:18,hcpStart:24.3,mine:{way1:{notes:{"|3":"Water links","|4":"  "},tee:-20}},history:[]});
  const r=parseBackup(txt);eq(r.bag.hcpTarget,18,"doel");eq(r.bag.hcpStart,24.3,"start");
  eq(r.mine.way1.notes["|3"],"Water links","notitie");eq(r.mine.way1.notes["|4"],undefined,"lege weg");eq(r.mine.way1.tee,-20,"tee");
  eq(Object.keys(parseBackup(JSON.stringify({clubs:[],mine:"onzin"})).mine).length,0,"rommel genegeerd");
});
