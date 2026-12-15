/* Mijn Caddy - tests-wind.js
   Tests van fase 2: windmodel en mikpunt (wind.js), uitschieters, notities en tee (holeplay.js), besparingsmodus.
   Gebruikt de hulpjes uit tests.js en fakeStore/withStore uit tests-play.js. */
"use strict";
const W0=[52,5],north=m=>destPt(W0,0,m); // slag recht naar het noorden
const wxOf=(dir,spd,gust,temp)=>({dir,spd,gust:gust??spd,temp:temp??20});

test("Wind: 18 km/u zijwind op 145 m verplaatst de bal ±3 m", () => {
  near(windDrift(18,145),3.3,0.8,"drift");ok(flightTime(220)>flightTime(90),"lange slag is langer in de lucht");
});
test("Wind van links (west, slag naar noord): bal waait naar rechts, dus mik links; balvlucht eindigt op het doel", () => {
  const T=north(150),m=shotModel(W0,T,{wx:wxOf(270,20)});
  ok(m.side>0,"wind van links");ok(m.drift>2,"naar rechts");ok(m.aim[1]<T[1],"mikpunt ligt links (westelijker)");
  near(dist(m.flight[m.flight.length-1],T),0,0.5,"bal landt op het doel");
  ok(aimText(m,"de vlag").head.includes("links van de vlag"),"tekst: links");
});
test("Wind: tegenwind speelt langer, meewind korter (en minder sterk)", () => {
  const T=north(150),tegen=shotModel(W0,T,{wx:wxOf(0,20)}),mee=shotModel(W0,T,{wx:wxOf(180,20)});
  near(tegen.plays,tegen.d*1.12,0.5,"tegen +12%");near(mee.plays,mee.d*0.93,0.5,"mee −7%");near(tegen.drift,0,0.01,"geen drift");
});
test("Wind: koude lucht speelt langer; geen weer = geen correctie", () => {
  const T=north(150),k=shotModel(W0,T,{temp:10});near(k.plays,k.d*1.015,0.3,"10 °C");
  const m=shotModel(W0,T,{});near(m.plays,m.d,0.01,"zonder weer");eq(m.shift,0,"recht mikken");
});
test("Betrouwbaarheid: harde vlagen of oud weer = laag, met marge op de kaart", () => {
  const T=north(150);
  eq(shotModel(W0,T,{wx:wxOf(270,15,18)}).conf.lvl,"hoog","rustig");
  const v=shotModel(W0,T,{wx:wxOf(270,20,40)});eq(v.conf.lvl,"laag","vlagen");ok(v.band>=3,"marge");
  eq(shotModel(W0,T,{wx:wxOf(270,15),ageMin:120}).conf.lvl,"laag","oud weer");
  eq(shotModel(W0,T,{wx:wxOf(270,15),acc:15}).conf.lvl,"middel","GPS ±15 m");
});
test("Eén mikpunt: strategie + wind + eigen neiging tellen op", () => {
  const T=north(140),m=shotModel(W0,T,{wx:wxOf(270,20),strat:4,spread:3});
  near(m.shift,4-m.drift-3,1e-9,"som");near(dist(m.land,T),4,0.2,"landen 4 m naast de vlag");
  eq(aimText(m,"de vlag").parts.length,3,"drie redenen uitgelegd");
});
test("Clubafstand leren: uitschieters (GPS-fout) tellen niet mee", () => {
  const t=trimOutliers([150,152,148,151,90,149]);eq(t.out.length,1,"één uitschieter");eq(t.out[0],90,"de 90");
  eq(trimOutliers([150,90,120]).out.length,0,"onder 5 slagen: niets weggooien");
});
test("Notitie en tee per baan: bewaard, en nooit automatisch opgeruimd", () => {
  const fs=fakeStore(1e6),keep=course;course={type:"way",id:"T1"};live.mine=null;
  withStore(fs,()=>{
    const h={no:"3",loop:"",len:300};setHoleNote(h,"Green helt naar het water");setTeeAdj(-20);
    live.mine=null;eq(holeNote(h),"Green helt naar het water","notitie terug na herladen");eq(holeLen(h),280,"tee −20 m");
    course={type:"way",id:"ANDER"};storeFree();forgetCourse("wayT1");
    ok(fs.getItem(LS+".mine.wayT1"),"blijft na opruimen en baan verwijderen");
    course={type:"way",id:"T1"};setHoleNote(h,"  ");live.mine=null;eq(holeNote(h),"","lege notitie = weg");
  });
  course=keep;live.mine=null;
});
test("Besparingsmodus: pas hertekenen bij 5 m of na 30 s", () => {
  const a={lat:52,lon:5,acc:5,t:0},p=dn=>({lat:52+dn/110540,lon:5,acc:5,t:0});
  ok(!needRedraw(p(3),a,1000,true),"3 m: nog niet");ok(needRedraw(p(6),a,1000,true),"6 m: wel");
  ok(!needRedraw(p(0),a,20000,true),"20 s: nog niet");ok(needRedraw(p(0),a,31000,true),"31 s: wel");
});

/* ===== Talen (i18n.js, lang-nl.js, lang-en.js) ===== */
test("Talen: Nederlands en Engels hebben dezelfde sleutels, geen lege teksten en dezelfde plaatshouders", () => {
  const nl = I18N.nl, en = I18N.en, ph = s => (typeof s === "object" ? Object.values(s).join(" ") : String(s)).match(/\{\w+\}/g) || [];
  const onlyNl = Object.keys(nl).filter(k => !(k in en)), onlyEn = Object.keys(en).filter(k => !(k in nl));
  ok(!onlyNl.length, "ontbreekt in het Engels: " + onlyNl.slice(0, 5).join(", "));
  ok(!onlyEn.length, "ontbreekt in het Nederlands: " + onlyEn.slice(0, 5).join(", "));
  const empty = Object.keys(nl).filter(k => !String(typeof nl[k] === "object" ? nl[k].other : nl[k]).trim() || (k in en && !String(typeof en[k] === "object" ? en[k].other : en[k]).trim()));
  ok(!empty.length, "lege tekst: " + empty.slice(0, 5).join(", "));
  const diff = Object.keys(nl).filter(k => k in en && [...new Set(ph(nl[k]))].sort().join() !== [...new Set(ph(en[k]))].sort().join());
  ok(!diff.length, "andere plaatshouders: " + diff.slice(0, 5).join(", "));
  ok(Object.keys(LANGS).every(l => I18N[l]), "elke taal in LANGS heeft een woordenboek");
});

test("Talen: tekst opzoeken, meervoud, terugval naar Nederlands en getallen per taal", () => {
  const keep = { ...I18N.nl }, keepEn = { ...I18N.en };
  try {
    I18N.nl["x.hole"] = "Volgende tee (hole {hole}) · {m} m"; I18N.en["x.hole"] = "Next tee (hole {hole}) · {m} m";
    I18N.nl["x.n"] = { one: "{n} hole", other: "{n} holes" }; I18N.en["x.n"] = { one: "{n} hole", other: "{n} holes" };
    I18N.nl["x.alleenNl"] = "Alleen Nederlands";
    eq(tIn("nl", "x.hole", { hole: 2, m: 33 }), "Volgende tee (hole 2) · 33 m", "nl met plaatshouders");
    eq(tIn("en", "x.hole", { hole: 2, m: 33 }), "Next tee (hole 2) · 33 m", "en met plaatshouders");
    eq([tIn("en", "x.n", { n: 1 }), tIn("en", "x.n", { n: 3 })].join(" / "), "1 hole / 3 holes", "meervoud");
    eq(tIn("en", "x.alleenNl"), "Alleen Nederlands", "ontbreekt in het Engels: Nederlands");
    ok(I18N_MISSING.has("en:x.alleenNl"), "ontbrekende sleutel gemeld");
    eq(tIn("en", "x.bestaatNiet"), "…", "nergens: geen sleutel en geen lege tekst in beeld");
    const was = LANG; LANG = "nl"; const a = fmtNum(18.4); LANG = "en"; const b = fmtNum(18.4), c = tIn("en", "x.hole", { hole: 2, m: 33.5 }); LANG = was;
    eq(a + " / " + b, "18,4 / 18.4", "decimalen per taal");
    eq(c, "Next tee (hole 2) · 33.5 m", "getal in plaatshouder volgt de taal");
    eq(fmtNum(1234), "1234", "geen duizendtalpunt");
  } finally { I18N.nl = keep; I18N.en = keepEn; I18N_MISSING.delete("en:x.alleenNl"); I18N_MISSING.delete("nl:x.bestaatNiet"); I18N_MISSING.delete("en:x.bestaatNiet"); }
});
