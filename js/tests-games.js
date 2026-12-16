/* Mijn Caddy - tests-games.js
   Tests van fase 3 en 4: handicapoverzicht, trends, waar verlies je slagen, notities/tee/doel in de back-up (voorheen
   tests-coach.js), spelvormen (matchplay, skins, scramble), spreidingsovaal, trainingsadvies en tasadvies per hole. */
"use strict";
/* ===== Voorheen tests-coach.js (samengevoegd zodat de upload onder 100 bestanden blijft) ===== */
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
/* ===== Spelvormen en meer ===== */
// 18 holes par 4, SI 1..18; zonder course rating, dus slagen = handicapverschil
const gRd=()=>({holes:Array.from({length:18},(_,i)=>({par:4,score:null,si:i+1})),cr:null,slope:null});
const pl=(name,hi,scores)=>({name,hi,scores});
test("Matchplay: stand, slagen op de moeilijkste holes en '3&2'", () => {
  const rd=gRd();
  const a=pl("Jij",10,Array(18).fill(null)),b=pl("Piet",12,Array(18).fill(null));
  const st=gameStrokes(rd,[a,b]);eq(st[1][0],1,"Piet krijgt een slag op SI 1");eq(st[1][2],0,"niet op SI 3");eq(st[0][0],0,"jij niets");
  a.scores[0]=4;b.scores[0]=5;eq(matchPlay(rd,[a,b]).up,0,"5 − 1 slag = netto 4: gedeeld");
  for(let i=1;i<=16;i++){a.scores[i]=4;b.scores[i]=i<=2?5:4;}
  // hole 2 (SI 2): Piet 5−1=4 gedeeld; hole 3 (SI 3): geen slag, 5 → jij wint. Daarna alles gelijk
  let m=matchPlay(rd,[a,b]);eq(m.up,1,"1 up");eq(m.left,1,"nog 1 hole");ok(m.text.includes("dormie"),"dormie");
  const c=pl("Jij",0,Array(18).fill(null)),e=pl("Kees",0,Array(18).fill(null));
  for(let i=0;i<16;i++){c.scores[i]=i<3?3:4;e.scores[i]=4;}
  m=matchPlay(rd,[c,e]);ok(m.done,"klaar");ok(m.text.includes("3&2"),"3&2: "+m.text);
});
test("Skins: gelijk = doorschuiven, daarna wint de laagste alles", () => {
  const rd=gRd(),ps=[pl("Jij",0,[4,4,3]),pl("A",0,[4,4,4]),pl("B",0,[5,4,4])];
  const s=skinsGame(rd,ps);eq(s.holes[0].w,null,"hole 1 gelijk");eq(s.holes[2].w,0,"hole 3 jij");eq(s.holes[2].val,3,"3 skins");eq(s.totals[0],3,"totaal");
});
test("Scramble: teamhandicap volgens WHS (35% + 15%) en netto score", () => {
  const rd=gRd();rd.holes.forEach(h=>{h.score=4;});
  const r=scrambleHcp(rd,[pl("Jij",20,[]),pl("A",10,[])]);eq(r.team,Math.round(10*0.35+20*0.15),"6,5 → 7");eq(r.net,72-7,"netto");ok(r.whs,"WHS-regel");
  ok(!scrambleHcp(rd,[pl("a",1,[]),pl("b",2,[]),pl("c",3,[])]).whs,"3 spelers: geen WHS-regel (vermeld)");
});
test("Spreidingsovaal: zonder eigen slagen een geschatte ovaal, met slagen je eigen spreiding", () => {
  const est=shotSpread(null,150);ok(!est.own,"geschat");near(est.a,10.5,0.01,"±7% lengte");near(est.b,12,0.01,"±8% opzij");
  const c={id:"x",name:"7-ijzer"},shots=[130,135,140,145,150].map((d,i)=>({club:"x",name:"7-ijzer",d,off:[-6,-2,0,3,5][i],q:"good"}));
  const own=shotSpread(c,140,shots);ok(own.own,"eigen");ok(own.a>3&&own.a<12,"lengte uit metingen: "+own.a);
});
test("Training: grootste verlies eerst, en een gat tussen clubs", () => {
  const holes=Array.from({length:18},(_,i)=>({par:4,score:5,putts:3,pen:0,fw:null}));
  const h=[Object.assign({id:"a",holes},roundTotals(holes))];
  const clubs=[{id:"1",name:"PW",carry:100},{id:"2",name:"7-ijzer",carry:135},{id:"3",name:"Driver",carry:200}];
  const t=trainingTips(h,clubs,[]);eq(t[0].t,"Putten op lengte","putten eerst");ok(t.some(x=>x.t==="Afstand tussen je clubs"),"gat gevonden");ok(t.length<=3,"hooguit 3");
});
test("Tasadvies: bij elke club staat op welke holes je hem gebruikt", () => {
  testBag(); neutral(); testCourse(9);
  const adv=bagAdvice(),c8=adv.take.find(x=>x.c.name==="8-ijzer");
  ok(c8&&/approach op hole/.test(c8.why),"8-ijzer: "+(c8&&c8.why));
  ok(/hole[s]? \d/.test(c8.why),"met holenummer");
});
test("Platform: GPS, voorlezen, delen en opslag gaan via één laag (klaar voor de app)", () => {
  ["hasGeo","geoWatch","geoClear","geoOnce","canSpeak","speak","canShare","share","copy","canWake","wakeOn","store","online","reload","isApp","use"].forEach(k=>ok(typeof Plat[k]==="function","Plat."+k));
  ok(!Plat.isApp(),"in Safari geen app");
  ok(/Plat\.geoWatch/.test(startGps.toString())&&!/navigator\.geolocation/.test(startGps.toString()),"GPS via Plat");
  const was=Plat.speak,cs=Plat.canSpeak;let said=null;
  try{Plat.use({canSpeak:()=>true,speak:(tx,v)=>{said=tx+"|"+v;}});ok(speakNow("Hole 1"),"voorlezen gelukt");eq(said,"Hole 1|"+langInfo().voice,"tekst en stem via Plat");}
  finally{Plat.use({speak:was,canSpeak:cs});}
  eq(Plat.speak,was,"terugzetten werkt");
});
test("Wat is er nieuw: versie 1 staat ingeklapt en klapt uit met een tik", () => {
  const was=live.folds;
  try{live.folds={};let h=changelogHtml();ok(/<details class="fold clfold" data-fold="cl1"><summary><h3>Versie 1/.test(h),"ingeklapt");ok(!/<h3 class="clsep">Versie 1/.test(h),"geen losse kop meer");
    live.folds={cl1:true};h=changelogHtml();ok(/data-fold="cl1" open>/.test(h),"blijft open na tik");
    live.folds={};h=changelogHtml();ok(/data-fold="cl2"><summary><h3>Versie 2 · 14 en 15 december 2026/.test(h),"versie 2 ook ingeklapt");ok(!/2\.21\.0/.test(h),"geen losse 2.x-regels meer");}
  finally{live.folds=was;}
});
test("Kaart: tik op een hindernis vindt die hindernis, ook vlak naast de rand", () => {
  const P=(x,y)=>[52+y/M_DEG,5+x/(M_DEG*Math.cos(52*DEG))],sq=(x,y,s)=>[P(x-s,y-s),P(x+s,y-s),P(x+s,y+s),P(x-s,y+s)];
  const rows=[{t:"water",pts:[sq(0,100,10)]},{t:"bunker",pts:[sq(40,200,4)]}]; // pts = lijst van vlakken, zoals in hazardRows
  eq(hazardAt(rows,P(2,102),6),0,"midden in het water");eq(hazardAt(rows,P(45,200),6),1,"1 m naast een kleine bunker telt mee");
  eq(hazardAt(rows,P(52,200),6),-1,"8 m ernaast: gewoon meten");eq(hazardAt([],P(0,0),6),-1,"geen hindernissen");
});
test("Gele balk: glans elke 30 s; naam volgt de taal", () => {
  const st={};eq(aimShine(st,"L4",1000,true),0,"meteen");eq(aimShine(st,"L4",61000,true),60000,"blijft lopen (herhalen)");eq(aimShine(st,"L4",61000,false),null,"zonder herhalen: één keer");
  const was=LANG;try{LANG="en";eq(t("app.name")+"/"+t("app.my"),"My Caddy/My","Engels");LANG="nl";eq(t("app.name"),"Mijn Caddy","Nederlands");}finally{LANG=was;}
});
test("Voorlezen: met een punt op de kaart eerst je punt", () => {
  const m={club:"SW 56",plays:64,txt:{head:"Mik recht op je punt"}},a={steps:[{club:"9-ijzer",txt:"speelt 120 m",lbl:"tee"}],where:"",tips:[],tap:m};
  const keep=live.tap;try{live.tap=[52,5];eq(speakText({par:4},a,1),"Hole 1. Naar je punt: SW 56, speelt 64 meter. Mik recht op je punt.","punt");
    live.tap=null;ok(/9-ijzer/.test(speakText({par:4},a,1)),"zonder punt: het advies");}finally{live.tap=keep;}
});
/* ---------- Strokes Gained (sg.js) ---------- */
const sgNear=(a,b,m)=>ok(a!=null&&Math.abs(a-b)<0.01,m+": "+(a==null?"null":Math.round(a*1000)/1000)+" ≈ "+b);
test("Strokes Gained: verwachting per plek, handicap maakt het zwaarder", () => {
  eq(sgExpect(0,"green",0),1,"in de hole");sgNear(sgExpect(3,"green",0),1.47,"3 m putt");sgNear(sgExpect(380,"tee",0),4.16,"tee 380 m");
  ok(sgExpect(150,"rough",0)>sgExpect(150,"fairway",0)&&sgExpect(150,"fairway",0)>sgExpect(100,"fairway",0),"rough zwaarder, verder zwaarder");
  sgNear(sgExpect(380,"tee",18)-sgExpect(380,"tee",0),3.16*18*0.0182,"handicap 18: ±1 slag per hole extra");eq(sgExpect(null,"green",0),null,"onbekend");
});
test("Strokes Gained: hole slag voor slag, of alleen totaal en putten", () => {
  const full={par:4,score:4,putts:2,p1:3,pen:0,len:380,shots:[{c:"Driver",d:230,lie:"tee",toPin:380},{c:"8-ijzer",d:140,lie:"fairway",toPin:150}]};
  let s=sgHole(full,0);sgNear(s.tee,0.135,"afslag");sgNear(s.app,0.555,"naar de green");sgNear(s.putt,-0.53,"putten");sgNear(s.total,0.16,"totaal");eq(s.long,null,"geen restblok");
  s=sgHole({par:4,score:5,putts:2,p1:8,len:380,shots:[]},0);sgNear(s.total,-0.84,"totaal vanaf de tee");sgNear(s.putt,-0.16,"putten");sgNear(s.long,-0.68,"lang spel");
  s=sgHole(Object.assign({},full,{pen:1,score:5}),0);eq(s.tee,null,"strafslag: niet uitsplitsen");sgNear(s.total,-0.84,"wel totaal");
  eq(sgHole({par:4,score:5,putts:2},0),null,"oude hole zonder lengte of putt: niets");
  const r=sgRound({holes:[full,{par:4,score:5,putts:2,p1:8,len:380},{par:3,score:null}]},0);sgNear(r.total.v,-0.68,"ronde totaal");eq(r.total.n,2,"2 holes");eq(r.putt.n,2,"putten op 2 holes");
  eq(sgFmt(0.16)+"/"+sgFmt(-0.84)+"/"+sgFmt(0.01),"+0,2/−0,8/0","notatie");eq(sgRound({holes:[]},0),null,"lege ronde");
});
test("Strokes Gained over je laatste rondes: zwakste onderdeel, putlengte en training", () => {
  const H=()=>({par:4,score:6,putts:3,p1:3,len:380}),R=(id,n)=>({id,holes:Array.from({length:n},H)});
  let sm=sgSummary([R("a",6),R("b",6)],0,10);sgNear(sm.cats.putt.v,-1.53*18,"putten per 18 holes");sgNear(sm.cats.long.v,-0.31*18,"lang spel");
  eq(sm.worst.key+"/"+sm.worst.band,"putt/m","zwakste: putten van 3 tot 5 m");eq(sgWorstText(sm),"Grootste winst te halen: putten van 3 tot 5 m (−27,5 per 18 holes).","zin");
  eq(sgSummary([R("a",6)],0,10).worst,null,"1 ronde: nog geen conclusie");eq(sgSummary([R("a",5)],0,10),null,"te weinig holes");
  eq(sgHole({par:4,score:4,putts:2,p1:3,len:380,shots:[{lie:"tee",toPin:380},{lie:"fairway",toPin:150}]},0).arg,0,"volledig gemeten: rond de green telt als 0");
  const keep=bag.hcp;bag.hcp=0;try{eq(trainingTips([R("a",6),R("b",6)],[],[])[0].t,"Korte putts","coach kiest de oefening bij het zwakste onderdeel");}finally{bag.hcp=keep;}
});
test("Echte app (Capacitor): betere onderdelen alleen als de plug-in er is; GPS en opslag in dezelfde vorm als de browser", () => {
  eq(Object.keys(platNative(undefined)).length, 0, "in Safari: niets vervangen"); eq(Object.keys(platNative({ Plugins: {} })).length, 0, "app zonder plug-ins: niets vervangen");
  eq(Plat.isApp(), false, "deze testpagina is geen app"); eq(appUrl().startsWith(location.origin), true, "website: inloglink naar dit adres");
  let cb = null; const BG = { addWatcher: (o, f) => { cb = f; return Promise.resolve("w1"); }, removeWatcher: () => {} };
  const p = platNative({ Plugins: { BackgroundGeolocation: BG, KeepAwake: { keepAwake: () => Promise.resolve(), allowSleep: () => {} } } });
  ok(p.geoWatch && p.geoClear && p.wakeOn && !p.speak && !p.store, "alleen GPS en scherm aan vervangen");
  let got = null, err = null; const h = p.geoWatch(x => { got = x; }, e => { err = e; }, { enableHighAccuracy: true });
  cb({ latitude: 52.1, longitude: 5.2, accuracy: 4, time: 1000 }); eq(got.coords.latitude + "," + got.coords.accuracy + "," + got.timestamp, "52.1,4,1000", "positie in browservorm");
  cb(null, { code: "NOT_AUTHORIZED", message: "nee" }); eq(err.code, 1, "geen toestemming = code 1, net als in Safari");
  p.geoClear(h); ok(h.dead, "stoppen werkt ook vóór de plug-in klaar is");
  eq(platNeedsRestore([], ["caddy.v2", "x"], "caddy."), true, "lege opslag, reservekopie aanwezig: terugzetten");
  eq(platNeedsRestore(["caddy.v2"], ["caddy.v2"], "caddy."), false, "opslag staat er nog: niets doen");
  eq(platNeedsRestore([], [], "caddy."), false, "eerste keer: niets terug te zetten");
});
// Verplaatst uit tests-recent.js (3.16.0, groottegrens): Strava-route (3.14.0)
test("Route: alleen punten bij de baan en niet sneller dan 25 km/u", () => {
  const h = { line: [P(0, 0), P(400, 0)], green: square(400, 0, 10) };
  ok(trailOk(null, P(200, 250), 0, [h]), "250 m naast de fairway telt");
  ok(!trailOk(null, P(200, 450), 0, [h]), "450 m ernaast (parkeerplaats, thuis) telt niet");
  ok(trailOk(null, P(5000, 0), 0, []), "zonder holes geen controle");
  const last = [...P(0, 0), 0];
  ok(trailOk(last, P(15, 0), 11000, [h]), "lopen: 15 m in 11 s");
  ok(trailOk(last, P(60, 0), 11000, [h]), "golfkarretje: 60 m in 11 s (±20 km/u)");
  ok(!trailOk(last, P(150, 0), 11000, [h]), "auto: 150 m in 11 s (±49 km/u)");
});
test("Tasadvies kiest als op de baan: ijzer 7 vóór even ver hout 5, ★ wint en komt anders als extra", () => {
  const b0=bag,c0=course;testBag();neutral();testCourse(9);course.holes.forEach(h=>{h.len=128;});
  bag.clubs=bag.clubs.filter(c=>!/^[56]-ijzer/.test(c.name));bag.clubs.splice(1,0,{id:"h5",name:"5-hout",carry:130,total:140,brand:"",inBag:true});
  const has=(a,n)=>a.take.some(x=>x.c.name===n),why=(a,n)=>(a.leave.find(x=>x.c.name===n)||{}).reason||"";
  let a=bagAdvice();ok(has(a,"7-ijzer")&&!has(a,"5-hout"),"ijzer mee");ok(/7-ijzer/.test(why(a,"5-hout")),"hout: "+why(a,"5-hout"));
  bag.clubs[1].fav=true;a=bagAdvice();ok(has(a,"5-hout")&&!has(a,"7-ijzer"),"★ hout mee");
  delete bag.clubs[1].fav;bag.clubs.find(c=>c.name==="Driver").fav=true;a=bagAdvice();
  ok(!has(a,"Driver")&&a.extra[0]&&a.extra[0].c.name==="Driver"&&/★/.test(a.extra[0].why),"★ driver als eerste extra");
  bag=b0;course=c0;
});
