/* Mijn Caddy - tests-play.js
   Tests van fase 1 (betrouwbare ronde): veilig opslaan, slagen in de ronde, hole afronden met putts en
   strafslagen, kaart zoomen, minder hertekenen en de samenvatting. Gebruikt de hulpjes uit tests.js. */
"use strict";
// Nep-opslag met een maximum aan tekens, zoals een vol apparaat
function fakeStore(max){
  const m=new Map();const size=()=>[...m].reduce((a,[k,v])=>a+k.length+v.length,0);
  return{get length(){return m.size;},key:i=>[...m.keys()][i]??null,getItem:k=>m.has(k)?m.get(k):null,removeItem:k=>{m.delete(k);},
    setItem(k,v){const old=m.get(k);m.set(k,String(v));if(size()>max){if(old==null)m.delete(k);else m.set(k,old);const e=new Error("vol");e.name="QuotaExceededError";throw e;}},m};
}
function withStore(fs,fn){const keep=storeLS;storeLS=()=>fs;try{fn();}finally{storeLS=keep;live.storeErr=null;}}

/* ---------- Veilig opslaan ---------- */
test("Opslag vol: oude baan wordt opgeruimd en je ronde wordt toch bewaard", () => {
  const fs=fakeStore(3000);course=null;
  withStore(fs,()=>{
    fs.setItem(LS+".history","[rondes]");fs.setItem(LS+".c8.wayOUD","x".repeat(1500));fs.setItem(LS+".slope.wayOUD","y".repeat(800));
    ok(storeSet(LS,"r".repeat(1200),true),"ronde bewaard");
    eq(fs.getItem(LS+".c8.wayOUD"),null,"oude baan opgeruimd");eq(fs.getItem(LS+".history"),"[rondes]","eerdere rondes blijven");
    eq(live.storeErr,null,"geen foutmelding");
  });
});
test("Opslag echt vol: melding in plaats van stil verlies; de baan die je speelt wordt niet opgeruimd", () => {
  const fs=fakeStore(2000);course={type:"way",id:"NU"};
  withStore(fs,()=>{
    fs.setItem(LS+".c8.wayNU","z".repeat(1500));
    ok(!storeSet(LS,"r".repeat(1000),true),"lukt niet");ok(live.storeErr&&live.storeErr.includes("vol"),"melding");
    ok(fs.getItem(LS+".c8.wayNU"),"huidige baan blijft");
  });
  course=null;
});
test("Opgeslagen banen: lijst met naam en verwijderen (rondes blijven)", () => {
  const fs=fakeStore(1e6);course=null;
  withStore(fs,()=>{
    fs.setItem(LS+".c8.way1",JSON.stringify({name:"Welderen",allHoles:[1,2,3]}));fs.setItem(LS+".history","[r]");
    const l=savedCourses();eq(l.length,1,"één baan");eq(l[0].name,"Welderen","naam");eq(l[0].holes,3,"holes");
    ok(forgetCourse("way1"),"verwijderd");eq(savedCourses().length,0,"weg");eq(fs.getItem(LS+".history"),"[r]","rondes blijven");
  });
});

/* ---------- Slagen in de ronde en hole afronden ---------- */
test("Gemeten slag komt in de ronde, nooit twee keer dezelfde", () => {
  round=newRound(3,"T",[4,4,4]);
  addRoundShot(0,{t:1,club:"c",name:"Driver",d:200,q:"good"});addRoundShot(0,{t:1,club:"c",name:"Driver",d:200,q:"good"});
  addRoundShot(0,{t:2,club:"d",name:"7-ijzer",d:140,q:"bad"});
  eq(holeShots(0).length,2,"2 slagen");eq(nextShotNo(0),3,"volgende is slag 3");
});
test("Hole afronden: 2 gemeten slagen + 2 putts + 1 strafslag = 5; putts worden niet gegokt", () => {
  round=newRound(3,"T",[4,4,4]);
  addRoundShot(0,{t:1,name:"Driver",d:200,q:"good"});addRoundShot(0,{t:2,name:"7-ijzer",d:140,q:"good"});
  const s=sheetStart(0,1);
  eq(s.shots,2,"slagen uit de metingen");eq(s.putts,null,"putts nog leeg");eq(sheetTotal(s),null,"nog geen totaal");
  sheetSet(s,"putts",2);eq(sheetTotal(s),4,"2+2");
  sheetSet(s,"pen",1);eq(sheetTotal(s),5,"met strafslag");
  ok(sheetApply(s),"opgeslagen");eq(round.holes[0].score,5,"score");eq(round.holes[0].putts,2,"putts");eq(round.holes[0].pen,1,"straf");
});
test("Hole afronden: totaal kiezen vóór de putts wacht op de putts", () => {
  round=newRound(3,"T",[4,4,4]);const s=sheetStart(0,1);
  sheetSet(s,"score",6);eq(sheetTotal(s),null,"wacht op putts");
  sheetSet(s,"putts",3);eq(s.shots,3,"6 − 3 putts = 3 slagen");eq(sheetTotal(s),6,"totaal 6");
});
test("Hole opnieuw openen: slagen = score − putts − straf", () => {
  round=newRound(3,"T",[4,4,4]);Object.assign(round.holes[1],{score:6,putts:2,pen:1});
  const s=sheetStart(1,2);eq(s.shots,3,"slagen");eq(sheetTotal(s),6,"zelfde totaal");
});
test("Gemeten slag weghalen", () => {
  round=newRound(3,"T",[4,4,4]);addRoundShot(0,{t:5,name:"PW",d:90,q:"good"});removeRoundShot(0,5);eq(holeShots(0).length,0,"weg");
});
test("Rondegeschiedenis bewaart strafslagen en slagen per hole (ook in een back-up)", () => {
  const txt=JSON.stringify({clubs:[],history:[{id:"r1",date:"2026-12-13",course:"T",holes:[{no:"1",par:4,score:5,putts:2,pen:1,shots:[{c:"Driver",d:210}]}]}]});
  const h=parseBackup(txt).history[0].holes[0];eq(h.pen,1,"straf");eq(h.shots[0].c,"Driver","club");eq(h.shots[0].d,210,"afstand");
});

/* ---------- Kaart zoomen ---------- */
test("Kaart zoomen: venster blijft binnen de hole en het punt onder je vingers blijft staan", () => {
  const base={x:0,y:0,w:100,h:200};
  const b1=zoomBox(base,{z:2,cx:0,cy:0});eq(b1.x,0,"niet links buiten de hole");eq(b1.w,50,"half zo breed");
  const cur=zoomBox(base,null),v=zoomAround(base,cur,2,25,50),b2=zoomBox(base,v);
  near((25-b2.x)/b2.w,(25-cur.x)/cur.w,1e-9,"punt blijft op dezelfde plek (x)");near((50-b2.y)/b2.h,(50-cur.y)/cur.h,1e-9,"(y)");
  eq(zoomBox(base,{z:99,cx:50,cy:100}).z,ZOOM_MAX,"maximaal ingezoomd");eq(zoomBox(base,{z:0.5,cx:50,cy:100}).z,1,"niet verder uit dan passend");
});

/* ---------- Batterij ---------- */
test("Minder hertekenen: alleen bij ≥2 m verplaatsing, andere nauwkeurigheid of na 15 s", () => {
  const a={lat:52,lon:5,acc:5,t:0},p=(dn,acc)=>({lat:52+dn/110540,lon:5,acc:acc||5,t:0});
  ok(!needRedraw(p(1),a,1000),"1 m: niet");ok(needRedraw(p(3),a,1000),"3 m: wel");
  ok(needRedraw(p(0,12),a,1000),"nauwkeurigheid anders: wel");ok(needRedraw(p(0),a,16000),"na 16 s: wel");ok(needRedraw(p(0),null,0),"eerste keer: wel");
});

/* ---------- Samenvatting ---------- */
test("Samenvatting na de ronde: totaal, strafslagen en gemiddelde per club", () => {
  const e={id:"x",date:"2026-12-13",course:"T",holes:[{par:4,score:5,putts:2,pen:1,fw:"hit",shots:[{c:"Driver",d:200},{c:"PW",d:90}]},{par:3,score:3,putts:2,pen:0,shots:[{c:"PW",d:100}]}]};
  Object.assign(e,roundTotals(e.holes));
  const s=roundSummary(e);eq(s.strokes,8,"slagen");eq(s.pen,1,"straf");eq(s.clubs.find(c=>c.name==="PW").avg,95,"PW gemiddeld");eq(s.diff,null,"zonder rating geen differential");
});

test("Eigen bunker of water: komt bij de hindernissen, verwijderen haalt hem weg, cloud schoont op", () => {
  const fs=fakeStore(100000);
  withStore(fs,()=>{
    course={type:"way",id:"TESTHZ",name:"T",loops:["L"],feats:[{t:"bunker",pts:[[52,5],[52.0001,5],[52,5.0001]]}],holes:[],allHoles:[]};
    const id=addOwnHz("water",[[52,5],[52.001,5],[52.001,5.001]]);
    ok(course.feats.length===2&&course.feats[1].own===id&&course.feats[1].t==="water","toegevoegd als gewone hindernis");
    applyOwnHz();eq(course.feats.length,2,"niet dubbel na opnieuw toepassen");
    delOwnHz(id);ok(course.feats.length===1&&!course.feats[0].own,"verwijderd; de bunker van de kaart blijft");
  });
  const c=cleanFixVal({t:"water",p:[[52,5],[52.1,5],[52.1,5.1],["x",1]]});
  ok(c&&c.p.length===3&&cleanFixVal({t:"lava",p:[[1,1],[2,2],[3,3]]})===undefined&&cleanFixVal({t:"bunker",p:[[1,1],[2,2]]})===undefined,"uit de cloud: alleen water of bunker met minstens 3 geldige punten");
});
