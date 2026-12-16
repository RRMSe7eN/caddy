/* Mijn Caddy - tests-wind.js
   Tests van fase 2: windmodel en mikpunt (wind.js), uitschieters, notities en tee (holeplay.js), besparingsmodus.
   Onderaan de taaltests (i18n). Laadt daarom na de app-bestanden (view-advice.js, speak.js).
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


// ── Talen (was tests-i18n.js): woordenboeken, terugval, getallen en de Engelse zinnen per scherm.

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

test("Talen: Baan in het Engels (volgende tee, hindernis, kant van de green)", () => {
  const was = LANG; LANG = "en";
  try {
    const P = (x, y) => [52 + y / 111320, 5 + x / (111320 * Math.cos(52 * Math.PI / 180))], nt = { no: 2, pt: P(0, 33) };
    eq(nextTeeText(nt, P(0, 0), false), "Next tee (hole 2) · 33 m", "volgende tee ruim");
    eq(nextTeeText(nt, P(0, 0), true, true), "Hole 2 · 33 m", "kort, naast het pijltje");
    const w = hazardText({ t: "water", side: "voor", lo: 45, hi: 215, green: false }, 1.1, { over: { name: "Driver" } });
    eq(w.title + " | " + w.dist + " | " + w.tips, "💧 Water on your line | Starts at 45 m · ends at 215 m (plays 237 m) | Carry it: Driver", "hindernis");
    eq(hazardText({ t: "bunker", side: "links", lo: 10, hi: 14, green: false }, 1, {}).title, "⛱ Bunker left of your line", "zijkant");
    eq(greenTips({ pct: 2, dir: 180 }, 0, false)[0], "The green slopes clearly towards the <b>front</b> (2.0%): that's where the ball rolls.", "helling");
  } finally { LANG = was; }
});

test("Talen: advies in het Engels (wind, mikpunt, waarom, coach)", () => {
  const was = LANG; LANG = "en";
  try {
    eq([windName({ kmh: 2, head: 0, side: 0 }), windName({ kmh: 20, head: 18, side: 0 }), windName({ kmh: 20, head: 0, side: -18 })].join(" | "), "No wind | Headwind | Crosswind from the right", "windnamen");
    eq(aimText({ shift: -4, drift: 0, strat: 0, spread: 0 }, "pin").head, "Aim ±4 m left of the flag", "mikpunt");
    eq(aimText({ shift: 0, drift: 0, strat: 0, spread: 0 }, "mid").head, "Aim straight at the middle of the green", "recht");
    eq(JSON.stringify(aimSide("Aim ±4 m left of the flag")), '{"m":4,"dir":"L"}', "pijltje herkent Engels");
    eq(shortAim("Aim ±3 m right of the flag"), "aim 3 m →", "korte mikregel");
    eq(whySummary(176, 167, ["tailwind −12 m", "cold +3 m"], -1, "3-wood"), "176 m plays like 167 m (tailwind −12 m, cold +3 m); otherwise 3-wood", "waarom in één regel");
    eq(stepLbl("Afslag") + " / " + stepLbl("Volgende slag"), "Tee shot / Next shot", "stapnamen");
    eq(LIES.deep.n, "Heavy rough", "ligging");
    ok(/^You have ±18 three-putts/.test(lostTip({ worst: { key: "putt" }, threePutts: 18 })), "coachtip");
  } finally { LANG = was; }
  eq(aimSide("Mik ±4 m links van de vlag").dir, "L", "Nederlands blijft werken");
  eq(LIES.deep.n + " / " + stepLbl("Afslag"), "Zware rough / Afslag", "terug naar Nederlands");
});

test("Talen: puttadvies in het Engels", () => {
  const was = LANG; LANG = "en";
  try { const s = puttShort({ d: 16, up: 1.3, plays: 18, breakCm: 35, aim: "links" }); eq([s.main, s.aim, s.sub].join(" / "), "Play it as 18 m / Aim 35 cm left / 16 m · uphill 1.3%", "puttadvies"); }
  finally { LANG = was; }
});

test("Talen: tips en voorlezen in het Engels", () => {
  const was = LANG; LANG = "en";
  try {
    const tp = adviceTips(["Water on your line 100–120 m: carry it with a <b>Driver</b> or longer, lay up isn't possible (10 m margin).", "Water on your line at 100–120 m: so take 7-iron instead of Driver.", "Heavy rough: the grass grabs the club."]);
    eq(tp.own.length + "/" + tp.hz, "2/1", "opsomming herkend, uitleg met 'so take' blijft");
    const s = speakText({ par: 4 }, { steps: [{ lbl: "Afslag", club: "Driver", txt: "±210 m" }, { lbl: "Approach", club: "SW", txt: "±48 m · flag" }], where: "from the tee", aim: null, tips: [] }, 1);
    eq(s, "Hole 1, par 4. Tee shot from the tee: Driver, about 210 m. Then: SW, about 48 m, flag.", "voorleestekst");
  } finally { LANG = was; }
});

test("Talen: Ronde in het Engels (scorenamen, matchplay, spelers, afronden)", () => {
  const was = LANG; LANG = "en";
  try {
    eq([SCORE_NAMES["-1"], SCORE_NAMES["2"], SCORE_NAMES["-3"]].join(","), "Birdie,Double,Albatross", "scorenamen");
    eq(GAME_MODES.match + "/" + GAME_MODES.flight, "Matchplay/Scores", "spelvormen");
    const rd = gRd(), a = pl("You", 0, Array(18).fill(null)), b = pl("Kees", 0, Array(18).fill(null));
    eq(matchPlay(rd, [a, b]).text, "No holes played yet.", "nog niets");
    a.scores[0] = 4; b.scores[0] = 4; eq(matchPlay(rd, [a, b]).text, "All square after 1 hole.", "all square");
    a.scores[1] = 3; b.scores[1] = 4; eq(matchPlay(rd, [a, b]).text, "You are 1 up with 16 to play.", "stand");
    eq(pName("Speler 3") + "|" + pName("Piet"), "Player 3|Piet", "standaardnaam vertaald, eigen naam niet");
    ok(isDefaultPlayer("Player 2"), "Engelse standaardnaam herkend");
    eq(gamePlayers(rd, 10, [{ name: "Speler 2", hi: 54 }]).map(p => p.name).join(","), "You,Player 2", "spelers");
    eq(gameText("scramble", [], { team: 7, net: 65 }), "Scramble: team handicap 7, net 65", "uitslagregel");
    eq(t("rf.left", { n: 2 }) + " " + t("sh.strokes", { n: 1 }), "2 holes still have no score; they won't count. 1 stroke", "meervoud");
  } finally { LANG = was; }
  eq(SCORE_NAMES["2"] + "/" + pName("Speler 3"), "Dubbel/Speler 3", "terug naar Nederlands");
});
test("Talen: Tas in het Engels (clubnamen, tasadvies, wind)", () => {
  const was = LANG; LANG = "en";
  try {
    eq(["5-ijzer", "3-hout", "Hybride 4", "Driver", "PW", "Mijn chipper"].map(clubLbl).join(","), "5-iron,3-wood,Hybrid 4,Driver,PW,Mijn chipper", "clubnamen");
    testBag(); neutral(); testCourse(9);
    const adv = bagAdvice(), c8 = adv.take.find(x => x.c.name === "8-ijzer");
    ok(c8 && /approach on holes? \d/.test(c8.why), "tasadvies: " + (c8 && c8.why));
    eq(bag.clubs.find(c => c.name === "8-ijzer").name, "8-ijzer", "opgeslagen naam blijft Nederlands");
    eq(WINDS[1].k + "/" + COMPASS[1] + "/" + COMPASS[2], "Moderate/NE/E", "windkracht en kompas");
    LANG = "nl"; eq(clubLbl("5-ijzer") + "/" + WINDS[1].k + "/" + COMPASS[1], "5-ijzer/Matig/NO", "Nederlands ongewijzigd");
  } finally { LANG = was; }
});
test("Talen: meldingen, weer en account in het Engels", () => {
  const was = LANG, keepLS = storeLS, fs = fakeStore(); LANG = "en"; storeLS = () => fs; // authErr schrijft in het foutlogboek: nep-opslag, nooit je echte
  try {
    const hs = [{ t: "15:00", pp: 10, mm: 0, code: 1 }, { t: "16:00", pp: 60, mm: 0.5, code: 61 }];
    eq(wxSummary({ code: 1, mm: 0, hours: hs }), "Dry now · chance of rain from 16:00 (60%)", "weer in één zin");
    eq(wxToastText("same", { time: "2026-12-15T10:15", spd: 14, gust: 24 }, 3).msg + "|" + wxToastText("err", null, 0).sub, "No new reading|No weather yet", "weermelding");
    eq(syncCountText({ club: 2, shot: 1, rounds: 1 }), "2 changes to your clubs, 1 measurement, 1 round", "synchronisatie");
    eq(authErr("EXPIRED_OOB_CODE"), "This link has expired. Request a new link.", "inlogfout");
    eq(THEMES[2][1] + "/" + t("gps.denied"), "Dark/Safari isn't allowed to use your location.", "thema en GPS");
    LANG = "nl"; eq(THEMES[2][1] + "/" + authErr("EXPIRED_OOB_CODE"), "Donker/Deze link is verlopen. Vraag een nieuwe link aan.", "Nederlands ongewijzigd");
  } finally { LANG = was; storeLS = keepLS; }
});
test("Talen: datums en vensterknoppen volgen de taal", () => {
  const was = LANG;
  try {
    LANG = "nl"; eq(fmtYmd("2026-12-05") + " " + fmtYmd("2026-12-05", true) + " " + t("msg.thisVer"), "05-12 05-12-2026 deze versie", "Nederlands");
    LANG = "en"; eq(fmtYmd("2026-12-05") + " " + fmtYmd("2026-12-05", true) + " " + t("msg.checkVer"), "05/12 05/12/2026 Check for a new version", "Engels");
    eq(fmtYmd("onbekend"), "onbekend", "geen datum blijft zoals hij is");
  } finally { LANG = was; }
});
// Verplaatst uit tests-recent.js (3.17.0, groottegrens): Meer (3.14.0); regels en etiquette staan sinds 3.17.0 bij In de baan
test("Meer: handicap, licht/donker als schakelaars, regels en etiquette", () => {
  const kt = loadTheme(), kh = bag.hcp;
  try {
    bag.hcp = 18.4; setTheme("auto"); let h = settingsCard();
    ok(/id="hcpIdx"/.test(h) && h.includes(hcpText(18.4)), "handicap staat in Meer");
    ok(h.indexOf('id="hcpIdx"') < h.indexOf('id="sg-look"'), "bij In de baan");
    ok(/data-act="themeAuto" role="switch" aria-checked="true"/.test(h) && !/data-act="themeDark"/.test(h), "automatisch aan: geen Donker-schakelaar");
    setTheme("dark"); h = settingsCard();
    ok(/data-act="themeAuto" role="switch" aria-checked="false"/.test(h) && /data-act="themeDark" role="switch" aria-checked="true"/.test(h), "automatisch uit: Donker verschijnt");
    eq(document.documentElement.dataset.theme, "dark", "donker toegepast");
    ok(!/data-panel="skin"/.test(h) && !PANELS.skin && typeof SKINS === "undefined", "geen venster Uiterlijk en geen skins meer");
    ok(/data-panel="rules"/.test(h) && h.indexOf('data-panel="rules"') < h.indexOf('id="sg-look"'), "Regels en etiquette bij In de baan");
    const r = rulesBody();
    ok(/FORE/.test(r) && /golf\.nl\/golfsport\/regels\/etiquette/.test(r) && /randa\.org\/nl-NL/.test(r), "tips en officiële links");
    ok(/target="_blank" rel="noopener"/.test(r), "opent los in Safari");
    eq(t("set.g.play"), "In de baan", "golfterm");
  } finally { setTheme(kt); bag.hcp = kh; }
});
