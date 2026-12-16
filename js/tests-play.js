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
test("v3: lengte eerste putt bewaren, ook in back-up; zonder putts geen lengte", () => {
  round=newRound(3,"T",[4,4,4]);let s=sheetStart(0,1);sheetSet(s,"putts",2);sheetSet(s,"shots",3);sheetSet(s,"p1",5);eq(s.p1,5,"gekozen");
  sheetSet(s,"p1",5);eq(s.p1,null,"nog eens tikken = leeg");sheetSet(s,"p1",7);eq(s.p1,null,"alleen vaste waarden");sheetSet(s,"p1",8);
  ok(sheetApply(s),"opgeslagen");eq(round.holes[0].p1,8,"bij de hole");eq(sheetStart(0,1).p1,8,"weer openen");
  s=sheetStart(0,1);sheetSet(s,"putts",0);sheetApply(s);ok(!("p1" in round.holes[0]),"0 putts: weg");
  const txt=JSON.stringify({clubs:[],history:[{id:"r1",date:"2026-12-15",course:"T",holes:[{no:"1",par:4,score:4,putts:2,p1:12},{no:"2",par:4,score:5,putts:2,p1:4}]}]});
  const hs=parseBackup(txt).history[0].holes;eq(hs[0].p1+"/"+("p1" in hs[1]),"12/false","back-up houdt geldige lengte");eq(detailLine({holes:hs}),"eerste putt bij 1 hole","label");
});
test("Gemeten slag weghalen", () => {
  round=newRound(3,"T",[4,4,4]);addRoundShot(0,{t:5,name:"PW",d:90,q:"good"});removeRoundShot(0,5);eq(holeShots(0).length,0,"weg");
});
test("Rondegeschiedenis bewaart strafslagen en slagen per hole (ook in een back-up)", () => {
  const txt=JSON.stringify({clubs:[],history:[{id:"r1",date:"2026-12-13",course:"T",holes:[{no:"1",par:4,score:5,putts:2,pen:1,shots:[{c:"Driver",d:210}]}]}]});
  const h=parseBackup(txt).history[0].holes[0];eq(h.pen,1,"straf");eq(h.shots[0].c,"Driver","club");eq(h.shots[0].d,210,"afstand");
});
test("Uitleg met een punt op de kaart: jouw club en wat daarna", () => {
  const m={club:"SW 56",alt:null,short:false,d:58,plays:64,next:"PW",nextD:42,nextPin:true,txt:{head:"Mik recht op je punt",parts:[]},conf:{lvl:"geen",why:[]},band:0,spd:0,windM:0};
  const h=tapBlock(m);ok(/<b>SW 56<\/b>/.test(h),"club groot");ok(/58 m naar je punt · speelt 64/.test(h),"afstand");ok(/Daarna nog 42 m naar de vlag: PW/.test(h),"daarna");
  ok(/chippen of putten/.test(tapBlock(Object.assign({},m,{next:null,nextD:12}))),"kort: chippen");ok(!/Daarna/.test(tapBlock(Object.assign({},m,{nextD:1}))),"al op de vlag: niets");
});
test("v3: slag bewaart ligging en afstand tot de vlag; oude rondes en back-ups blijven geldig", () => {
  round=newRound(3,"T",[4,4,4]);
  addRoundShot(0,{t:1,name:"Driver",d:200,q:"good",from:[52,5],lie:"tee",toPin:380.4});addRoundShot(0,{t:2,name:"7-ijzer",d:140,q:"good",lie:"moeras",toPin:NaN});
  const s=holeShots(0);eq(s[0].lie+"/"+s[0].toPin,"tee/380","details");ok(!("lie" in s[1])&&!("toPin" in s[1]),"onbekend valt weg");
  eq(JSON.stringify(archShot(s[0])),'{"c":"Driver","d":200,"lie":"tee","toPin":380}',"kort bewaard in de ronde");
  const txt=JSON.stringify({fmt:3,clubs:[],history:[{id:"r1",v:3,date:"2026-12-15",course:"T",holes:[{no:"1",par:4,score:4,shots:[{c:"Driver",d:200,lie:"tee",toPin:380},{c:"PW",d:90,lie:"x",toPin:"9"}]}]},
    {id:"r0",date:"2026-12-01",course:"T",holes:[{no:"1",par:4,score:5,shots:[{c:"Driver",d:210}]}]}]});
  const hs=parseBackup(txt).history;
  eq(JSON.stringify(hs[0].holes[0].shots),'[{"c":"Driver","d":200,"lie":"tee","toPin":380},{"c":"PW","d":90}]',"back-up houdt details, schoont op");
  eq(hs[0].v+"/"+hs[1].v,"3/null","versie per ronde");eq(hs[1].holes[0].shots[0].c,"Driver","oude ronde ongewijzigd");
  eq(detailLine(hs[0]),"1 slag met details (ligging en afstand tot de vlag)","label");eq(detailLine(hs[1]),"Zonder slagdetails: alleen scores per hole.","oud");
  eq(JSON.parse(backupText()).fmt,3,"back-up heeft versienummer");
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
test("Speelhandicap klopt ook bij 6 of 12 holes en op een par-3-baan; matchplay telt alleen gespeelde holes", () => {
  eq(playingHcp(20, 72, 113, 48, 12), 13, "12 holes: twee derde van de handicap");
  eq(playingHcp(20, 72, 113, 24, 6), 7, "6 holes: een derde");
  eq(ratingFor(49.5, 18, 54), 49.5, "par-3-baan: course rating 49,5 blijft 49,5");
  eq(playingHcp(30, 49.5, 80, 54, 18), 17, "par-3-baan");
  eq(ratingFor(35.5, 9, 36), 35.5, "9-holeswaarde op de kaart blijft staan");
  eq(gameHcp(18, {holes: Array(12).fill({par: 4})}), 12, "zonder course rating: ook naar verhouding");
  const h = Array.from({length: 18}, () => ({par: 4})), rd = {holes: h};
  const a = {scores: Array(18).fill(null)}, b = {scores: Array(18).fill(null)};
  for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 9]) { a.scores[i] = 3; b.scores[i] = 5; }
  const m = matchPlay(rd, [a, b]);
  eq(m.played, 9, "hole 9 is leeg: 9 holes gespeeld"); eq(m.left, 9, "nog 9 te gaan"); ok(!m.done, "nog niet beslist (9 up met 9 te gaan)");
  const sd = scoreDiff({holes: h.map(x => ({par: 4, score: 20})), cr: 74, slope: 140});
  eq(sd, 71, "zonder handicap telt per hole hooguit par + 5");
});
test("Eén maat voor meters, kapotte hole en time-out", () => {
  near(dist(O, destPt(O, 0, 200)), 200, 0.05, "200 m noord meet ook 200 m");
  near(dist(O, destPt(O, 90, 200)), 200, 0.05, "200 m oost meet ook 200 m");
  const hs = [{no: "1", loop: "a", line: [[52, 5], [52.003, 5]], osm: true}];
  orientHoles(hs, []); ok(Array.isArray(hs[0].osm) && hs[0].len > 300, "beschadigde kaartlijn wordt hersteld");
  const f0 = window.fetch; let seen = null;
  window.fetch = (u, o) => { seen = o; return Promise.resolve({ok: true}); };
  try { fetchT("x", {method: "GET"}, 50); } finally { window.fetch = f0; }
  ok(seen && seen.signal && seen.method === "GET", "verzoek krijgt een time-out mee");
});
test("Ander account op dit toestel: eerst vragen; wissen laat account en thema staan", () => {
  const fs = fakeStore(1e6), acc0 = account, meta0 = Object.assign({}, syncMeta);
  withStore(fs, () => {
    ["", ".history", ".mine", ".tfix.osm1", ".account", ".theme", ".lastAcct"].forEach(k => fs.setItem(LS + k, '{"uid":"A","email":"anna@voorbeeld.nl"}'));
    try {
      account = {uid: "B", email: "bob@voorbeeld.nl"};
      const m = afterSignIn();
      ok(m.includes("Kies eerst"), "vraag bij ander account"); eq(syncMeta.switchFrom, "a…@voorbeeld.nl", "vorige gebruiker afgeschermd");
      eq(lastAcct().uid, "A", "nog niet onthouden voor de keuze");
      wipeLocal();
      eq([...fs.m.keys()].sort().join(","), [LS + ".account", LS + ".lastAcct", LS + ".theme"].join(","), "alleen account, vorige-gebruiker en thema blijven");
      syncMeta.switchFrom = null; rememberAcct(); eq(lastAcct().uid, "B", "nu B onthouden");
      ok(afterSignIn().includes("gesynchroniseerd") && !syncMeta.switchFrom, "zelfde account: geen vraag");
      ok(!otherAcct(null, "B"), "nooit eerder ingelogd: geen vraag (eigen gegevens)");
    } finally { account = acc0; syncMeta = meta0; }
  });
});
test("Account verwijderen kan alleen kort na inloggen (zoals Firebase eist)", () => {
  const tok = t => "x." + btoa(JSON.stringify({auth_time: t})).replace(/=+$/, "") + ".y", now = 1765800000000;
  near(loginAge(tok(now / 1000 - 60), now), 60000, 1, "1 minuut geleden ingelogd");
  ok(loginAge(tok(now / 1000 - 60), now) <= RECENT_MS, "dan mag het meteen");
  ok(loginAge(tok(now / 1000 - 3600), now) > RECENT_MS, "een uur geleden: eerst opnieuw inloggen");
  eq(loginAge("kapot", now), Infinity, "onleesbare sleutel: opnieuw inloggen");
});
test("Teksten in het Nederlands: matchplay zegt Gelijk, geen all square", () => {
  const h = Array.from({length: 18}, () => ({par: 4})), a = {scores: Array(18).fill(null)}, b = {scores: Array(18).fill(null)};
  a.scores[0] = 4; b.scores[0] = 4;
  const m = matchPlay({holes: h}, [a, b]);
  ok(m.text.startsWith("Gelijk na 1 hole") && !/square/i.test(m.text), m.text);
});
test("Probleem melden: foutlogboek houdt de laatste 20, tekst zonder persoonlijke gegevens", () => {
  let l = [];
  for (let i = 0; i < 25; i++) l = errLogAdd(l, "fout " + i, "https://x.github.io/caddy/js/map.js?v=2", 41, 1765800000000 + i);
  eq(l.length, 20, "maximaal 20"); eq(l[19].msg, "fout 24", "nieuwste achteraan"); eq(l[0].src, "map.js:41", "alleen bestandsnaam en regel");
  eq(errLogAdd(l, "fout 24", "map.js", 41, 1).length, 20, "dezelfde fout niet dubbel");
  const t = reportText({v: "2.13.0", kind: "Baan of hole klopt niet", where: "Baan", course: "Testbaan", hole: "hole 7", note: "staat achterstevoren", errs: l});
  ok(t.includes("Versie: 2.13.0") && t.includes("Baan: Testbaan · hole 7") && t.includes("staat achterstevoren"), "kern staat erin");
  ok(t.includes("Laatste fouten (20)") && t.split("\n- ").length - 1 === 5, "hooguit 5 fouten in de tekst");
  ok(!/@|uid|token/i.test(t), "geen e-mail, account of sleutel");
  ok(!reportText({v: "1", kind: "Anders", where: "Meer", errs: null}).includes("fouten"), "zonder vinkje geen fouten");
});
