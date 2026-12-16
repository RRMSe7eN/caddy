/* Mijn Caddy - tests-phase6.js
   Tests voor de route naar Strava (trail.js) en kort voorlezen (speak.js). */
"use strict";
test("Route: alleen goede GPS-punten, om de paar meter, met tijd", () => {
  let p=[];const t0=Date.UTC(2026,11,13,9,0,0);
  p=trailNext(p,[52.0,5.0],5,t0);eq(p.length,1,"eerste punt");
  p=trailNext(p,[52.00002,5.0],5,t0+5000);eq(p.length,1,"2 m verder: overslaan");
  p=trailNext(p,[52.001,5.0],50,t0+9000);eq(p.length,1,"slechte GPS (±50 m): overslaan");
  p=trailNext(p,[52.001,5.0],5,t0+60000);eq(p.length,2,"110 m verder: erbij");
  p=trailNext(p,[52.001,5.0],5,t0+60000+TRAIL.EVERY_MS);eq(p.length,3,"stilstaan: na 2 minuten toch een punt");
  const st=trailStats(p);near(st.km,0.111,0.002,"afstand in km");eq(st.min,3,"duur in minuten");
});
test("Route: te veel punten wordt dunner, eerste en laatste blijven", () => {
  let p=[];for(let i=0;i<TRAIL.MAX_PTS;i++)p.push([52+i*1e-4,5,i*1000]);
  const q=trailNext(p,[53,5],5,TRAIL.MAX_PTS*1000);
  ok(q.length<=TRAIL.MAX_PTS/2+2,"ongeveer de helft");eq(q[0][2],0,"begin blijft");eq(q[q.length-1][0],53,"nieuwste punt blijft");
});
test("GPX: geldig voor Strava, met tijden en veilige tekst", () => {
  const g=gpxText([[52,5,Date.UTC(2026,11,13,9)],[52.001,5,Date.UTC(2026,11,13,9,5)]],"Golf <Test> & co","9 holes");
  ok(g.startsWith('<?xml version="1.0"'),"xml-kop");ok(/<gpx version="1.1"/.test(g),"gpx 1.1");
  eq((g.match(/<trkpt /g)||[]).length,2,"twee punten");ok(g.includes("<time>2026-12-13T09:05:00.000Z</time>"),"tijd in UTC");
  ok(g.includes("Golf &lt;Test&gt; &amp; co")&&!g.includes("<Test>"),"naam ontsnapt");ok(g.includes("<type>golf</type>"),"sport golf");
});
test("Voorlezen kort: hole, club, afstand en mikpunt", () => {
  const a={steps:[{lbl:"Approach",club:"Hybride 4",txt:"speelt als 157 m"}],aim:{txt:{head:"Mik ±1 m rechts van het midden"}},where:"vanaf jouw plek",tips:[]};
  eq(speakShortText({par:4},a,2),"Hole 2. Hybride 4, speelt als 157 m. Mik ongeveer 1 m rechts van het midden.","korte zin");
  eq(speakShortText({par:4},{steps:[]},2),"","zonder advies niets");
});
test("Routes per ronde: vervangen bij opnieuw bewaren, nieuwste eerst, hooguit 5", () => {
  const pt=[[52,5,0],[52.001,5,60000]];let l=[];
  for(let i=1;i<=6;i++)l=trailKeep(l,"r"+i,pt);
  eq(l.length,TRAIL_KEEP,"maximaal 5");eq(l[0].id,"r6","nieuwste eerst");ok(!l.some(x=>x.id==="r1"),"oudste weg");
  l=trailKeep(l,"r4",pt.concat([[52.002,5,120000]]));eq(l.length,5,"geen dubbele");eq(l[0].id,"r4","bijgewerkt");eq(l[0].pts.length,3,"nieuwe route");
  eq(trailKeep(l,"x",[pt[0]]),l,"route van één punt niet bewaren");
  ok(newRound(9).tid&&newRound(9).tid.length>3,"elke ronde een eigen route-id");
});
test("Scorekaart Welderen par 3/4: par en SI, eigen correctie wint", () => {
  const hs=()=>[1,2,7].map(no=>({no:String(no),loop:"Par 3-baan",par:3,parTagged:false}));
  const a=applyParData(hs(),"Golfbaan Landgoed Welderen",{});
  eq(a.map(h=>h.par).join(),"3,4,4","hole 1, 2 en 7");ok(a.every(h=>h.parTagged),"geen vraagteken meer");eq(a[2].hcp,2,"SI hole 7");
  eq(applyParData(hs(),"Golfbaan Landgoed Welderen",{"Par 3-baan|7":5})[2].par,5,"eigen correctie");
  eq(applyParData(hs(),"Andere baan",{})[1].parTagged,false,"onbekende baan: schatting blijft");
  ok(!courseData("Golfbaan Landgoed Welderen","Hoofdbaan"),"18-holesbaan heeft (nog) geen gegevens");
  const d=defaultRating(courseData("Landgoed Welderen","Par 3-baan"));eq(d.t,"Geel · heren","standaard tee");eq(d.cr,54,"CR");eq(d.slope,71,"slope");
});
test("Handicap 28,6 op Welderen par 3/4 geel: 7 slagen over 9 holes", () => {
  eq(playingHcp(28.6,54,71,29,9),7,"playing handicap");
});
test("Vegen: dicht voorbij de helft of met een flick", () => {
  ok(swipeCloses(340,0,650),"> helft");ok(swipeCloses(60,1.5,650),"flick");ok(!swipeCloses(300,.45,650),"rustig: terug");
  ok(!swipeCloses(400,-1,650),"omhoog los");ok(!swipeCloses(20,3,650),"kort");eq(swipeVel([{y:0,t:0},{y:50,t:100}]),.5);
  ok(swipeCanStart(30,true,200)&&swipeCanStart(30,false,0)&&!swipeCanStart(30,false,120)&&!swipeCanStart(-30,true,0),"kop altijd");
});
test("Korte mikaanwijzing voor de gele regel", () => {
  eq(shortAim("Mik ±4 m links van het midden van de green"),"mik 4 m ←","links");
  eq(shortAim("Mik ±12 m rechts van de vlag"),"mik 12 m →","rechts");
  eq(shortAim("Mik recht op de vlag"),"mik recht","recht");eq(shortAim(""),"","leeg");
});
test("Weer verversen: korte, duidelijke melding", () => {
  const wx={spd:14,gust:24,time:"2026-12-13T10:15"};
  eq(wxToastText("new",wx,0).sub,"Wind 14 km/u, stoten 24","nieuw");eq(wxToastText("new",wx,0).kind,"ok","groen vinkje");
  eq(wxToastText("same",wx,3).sub,"Laatste meting 10:15","zelfde meting");
  eq(wxToastText("recent",wx,1.2).sub,"1 min geleden","te snel");
  eq(wxToastText("err",wx,25).msg,"Geen verbinding","geen internet");
  ["new","same","recent","err",""].forEach(o=>ok(wxToastText(o,wx,3).msg.length<=24,"kop past op één regel: "+o));
});
test("Waar sta je: tee, green, bunker, fairway, rough", () => {
  const sq=(a,b,s)=>[[a,b],[a+s,b],[a+s,b+s],[a,b+s]];
  const h={line:[[52,5],[52.002,5]],green:sq(52.0019,4.9999,0.0002)};
  const feats=[{t:"fairway",pts:sq(52.0005,4.9995,0.001)},{t:"bunker",pts:sq(52.0008,4.9998,0.0001)}];
  eq(zoneOf([52,5],h,feats),"tee","op de tee");eq(zoneOf([52.002,5],h,feats),"green","op de green");
  eq(zoneOf([52.00085,4.99985],h,feats),"bunker","bunker gaat voor fairway");eq(zoneOf([52.0007,5],h,feats),"fairway","fairway");
  eq(zoneOf([52.0007,5.003],h,feats),"rough","naast de fairway");eq(zoneOf([52.0007,5.003],h,[]),"baan","geen fairways op de kaart");
  eq(zoneOf(null,h,feats),"tee","zonder GPS: vanaf de tee");
});
test("Tik op een club in de clublijst wordt geen hole-wissel", () => {
  const b=document.createElement("button");b.dataset.pick="LW 60°";
  eq(holePickClick(b),false,"data-pick is van de clublijst");
  eq(nameKey("LW 60"),nameKey("LW 60°"),"LW 60 = LW 60°");
});
test("Hindernissen in gewone zinnen", () => {
  const w=hazardText({t:"water",side:"voor",lo:45,hi:215,green:false},1.1,{over:{name:"Driver"},under:{name:"9-ijzer"}});
  eq(w.title,"💧 Water op je lijn","titel");eq(w.dist,"Begint op 45 m · eindigt op 215 m (speelt 237 m)","afstanden apart, niet aan elkaar");
  eq(w.tips,"Erover: Driver · Ervoor blijven: 9-ijzer","clubs");
  const b=hazardText({t:"bunker",side:"rechts",lo:10,hi:14,green:false},1,{});
  eq(b.title,"⛱ Bunker rechts van je lijn","zijkant");eq(b.dist,"Van 10 tot 14 m","geen 1014");eq(b.tips,"","geen club bekend");
});
test("Eigen club kiezen: de lijn wordt korter of langer", () => {
  testBag();
  const sw=bag.clubs.find(c=>/SW|sand/i.test(c.name))||bag.clubs[bag.clubs.length-2];
  const drv=bag.clubs.find(c=>/driver/i.test(c.name))||bag.clubs[0];
  const a=ownPlan(375,sw),b=ownPlan(375,drv);
  ok(a.first.m<b.first.m,"wedge korter dan driver");
  ok(a.next&&a.next.left>b.next.left,"na de wedge blijft er meer over");
  const c=ownPlan(150,drv);eq(c.next,null,"driver op 150 m: geen tweede slag");ok(c.first.over>10,"en hij meldt te ver");
  eq(ownPlan(300,{name:"X",carry:0,total:0}),null,"club zonder afstand: gewoon het advies");
});
test("Nieuwe versie herkennen", () => {
  ok(versionNewer("2026.12.13-23","2026.12.13-22"),"volgnummer hoger");ok(versionNewer("2026.12.14-1","2026.12.13-22"),"latere datum");
  ok(!versionNewer("2026.12.13-22","2026.12.13-22"),"zelfde versie");ok(!versionNewer("2026.12.13-9","2026.12.13-22"),"9 is lager dan 22, niet als tekst vergelijken");
});
test("Knoppen op de kaart: links, rechts of onder Meer", () => {
  eq(JSON.stringify(sidesFrom()), '{"L":["layers","aim","spread"],"R":["green","hazards"]}', "nieuw: links Kaart, Mikpunt en Spreiding, rechts Green en Hindernis");
  eq(JSON.stringify(sidesFrom(undefined, ["calc", "green"], 2)), '{"L":[],"R":["calc","green"]}', "eerdere keuze blijft rechts");
  eq(JSON.stringify(sidesFrom(undefined, ["calc"])), '{"L":[],"R":["layers","calc"]}', "van vóór -34: Kaart erbij");
  eq(JSON.stringify(sidesFrom({ L: ["pin", "layers"], R: ["holefix", "green"] })), '{"L":["layers"],"R":["green"]}', "Vlag en Hole (weg sinds -39) vallen eruit");
  eq(JSON.stringify(sidesFrom({ L: ["layers", "x", "layers"], R: ["layers", "note"] })), '{"L":["layers"],"R":["note"]}', "onbekend en dubbel eruit");
});
test("Laadscherm: procent en resttijd", () => {
  eq(bootStats(0,0,0,0).pct,0,"nog niets bekend");eq(bootStats(10,10,10,2000).pct,100,"alles binnen en uitgevoerd");
  eq(bootStats(10,5,0,1000).pct,40,"helft binnen = 40% (binnenhalen telt 80%)");eq(bootStats(10,5,0,1000).eta,2,"40% in 1 s: nog ±2 s");
  eq(bootStats(10,0,0,100).eta,null,"te vroeg voor een schatting");
});
test("Baan ophalen: balk loopt per stap op en blijft onder 100%", () => {
  eq(loadPct(1,0),0,"begin");ok(loadPct(1,10)<50,"stap 1 blijft onder de helft");ok(loadPct(2,0)>=50,"stap 2 begint op de helft");
  ok(loadPct(2,600)<=97,"nooit 100% zolang het nog bezig is");ok(loadPct(1,20)>loadPct(1,5),"loopt op met de tijd");
});
test("Vensters: ‹ Terug gaat naar het vorige venster", () => {
  let s = panelPush([], null, "more"); eq(s.length, 0, "eerste venster: geen terug");
  s = panelPush(s, "more", "hazards"); eq(s.join(), "more", "vanuit Uitleg naar Hindernissen");
  s = panelPush(s, "hazards", "more"); eq(s.join(), "hazards", "terug naar een venster dat al open was: geen rondje");
  eq(panelPush(["a", "b", "c", "d", "e"], "f", "g").length, 5, "hooguit 5 stappen terug");
});
test("Uitleg advies: hindernis-opsomming staat bij Hindernissen, uitleg van de club blijft", () => {
  const t = adviceTips(["Water rechts op 185–215 m: daarom Hybride 4 in plaats van Driver.", "Bunker links op 220–240 m (vanaf de tee).", "Dogleg naar links: speel eerst naar de bocht."]);
  eq(t.own.length, 2, "2 eigen tips"); eq(t.hz, 1, "1 opsomming weg"); ok(t.own[0].includes("daarom"), "uitleg clubkeuze blijft");
});
test("Green: tik op de gedraaide tekening komt op de goede plek", () => {
  const c = [100000, 400000], brg = 37, X = 4, Y = -6, b = brg * Math.PI / 180;
  // zoals de tekening draait: rotate(-brg)
  const u = X * Math.cos(b) + Y * Math.sin(b), v = -X * Math.sin(b) + Y * Math.cos(b), rd = greenTapRd(c, brg, u, v);
  near(rd[0], c[0] + X, 0.001, "oost-west"); near(rd[1], c[1] - Y, 0.001, "noord-zuid");
});
test("Puttadvies kort: hoe hard en waar mikken in twee regels", () => {
  let s = puttShort({ d: 16, up: 1.3, plays: 18, breakCm: 35, aim: "links" });
  eq(s.main, "Speel als 18 m", "hoe hard"); eq(s.aim, "Mik 35 cm links", "waar"); eq(s.sub, "16 m · bergop 1,3%", "afstand en helling");
  s = puttShort({ d: 4, up: 0.1, plays: 4, breakCm: 2, aim: "midden" });
  eq(s.main + " / " + s.aim, "Speel als 4 m / Mik op de hole", "vlak en recht");
  ok(puttShort({ d: 10, up: -2, plays: 8, breakCm: 70, aim: "rechts" }).sub.includes("flinke breuk"), "grote breuk gemeld");
});
test("Waarom deze club in één regel", () => {
  eq(whySummary(176, 167, ["meewind −12 m", "kou +3 m"], -1, "3-hout"), "176 m speelt als 167 m (meewind −12 m, kou +3 m); anders 3-hout", "met correcties");
  eq(whySummary(120, 120, [], 0, "8-ijzer"), "120 m, geen correcties van betekenis", "zonder correcties");
});
test("Green stap voor stap: eerst vlag, dan bal, dan alleen slepen", () => {
  eq(greenStep(false, false), "pin", "niets: vlag"); eq(greenStep(false, true), "ball", "vlag staat: bal"); eq(greenStep(true, true), "drag", "allebei: slepen");
  eq(greenStep(true, false), "pin", "bal al bekend (GPS): eerst nog de vlag");
});
test("Knoppen op de kaart: verplaatsen, volgorde en hooguit 4 per kant", () => {
  const s = { L: ["pin"], R: ["green", "hazards"] };
  eq(JSON.stringify(sideSet(s, "green", "L")), '{"L":["pin","green"],"R":["hazards"]}', "naar links");
  eq(JSON.stringify(sideSet(s, "pin", "M")), '{"L":[],"R":["green","hazards"]}', "naar Meer");
  eq(JSON.stringify(sideSet(s, "green", "R")), JSON.stringify(s), "nog eens Rechts: volgorde blijft");
  eq(sideSet({ L: ["pin", "layers", "calc", "note"], R: [] }, "green", "L"), null, "links vol: geweigerd");
  eq(JSON.stringify(sideMove(s, "hazards", -1)), '{"L":["pin"],"R":["hazards","green"]}', "omhoog");
  eq(JSON.stringify(sideMove(s, "pin", -1)), JSON.stringify(s), "bovenste kan niet hoger");
});
test("Luchtfoto: alleen hindernissen bij deze hole", () => {
  const P = (x, y) => [52 + y / 111320, 5 + x / (111320 * Math.cos(52 * Math.PI / 180))], sq = (x, y, r) => [P(x - r, y - r), P(x + r, y - r), P(x + r, y + r), P(x - r, y + r)];
  const line = [P(0, 0), P(300, 0)];
  ok(featNearHole(sq(150, 25, 5), line, 40), "bunker 20 m naast de lijn"); ok(!featNearHole(sq(150, 120, 5), line, 40), "bunker bij een andere hole");
  ok(featNearHole(sq(150, 0, 80), line, 40), "groot water waar de lijn doorheen loopt");
});
test("Vlag snel zetten: voor, midden en achter op de green", () => {
  const sq = [[-10, -15], [10, -15], [10, 15], [-10, 15]]; // green 30 m diep, speelrichting noord (brg 0)
  eq(JSON.stringify(greenPinSpot(sq, [0, 0], 0, "front").map(Math.round)), "[0,-10]", "5 m achter de voorrand");
  eq(JSON.stringify(greenPinSpot(sq, [0, 0], 0, "back").map(Math.round)), "[0,10]", "5 m voor de achterrand");
  eq(JSON.stringify(greenPinSpot(sq, [0, 0], 0, "mid").map(Math.round)), "[0,0]", "midden");
  eq(JSON.stringify(greenPinSpot(sq, [0, 0], 90, "back").map(Math.round)), "[5,0]", "van de zijkant: 10 m breed, op een kwart");
  const from = [52, 5], gc = [52.0009, 5], back = [52.00099, 5], front = [52.00081, 5];
  eq(Math.round(pinDepth(from, gc, back)), 10, "vlag 10 m achter het midden");
  eq(Math.round(pinDepth(from, gc, front)), -10, "vlag 10 m voor het midden");
});
test("Weer: droog of nat en de komende 4 uur", () => {
  eq(wxKind(0) + wxKind(3) + wxKind(61) + wxKind(81) + wxKind(95) + wxKind(45), "suncloudrainrainstormfog", "weercodes");
  const hr = { time: ["2026-06-01T14:00", "2026-06-01T15:00", "2026-06-01T16:00", "2026-06-01T17:00", "2026-06-01T18:00", "2026-06-01T19:00"],
    temperature_2m: [18, 18, 17, 16, 15, 14], precipitation_probability: [5, 10, 20, 60, 70, 20], precipitation: [0, 0, 0, 0.8, 1.2, 0],
    weather_code: [1, 2, 3, 61, 63, 3], wind_speed_10m: [10, 12, 14, 18, 20, 15], wind_gusts_10m: [20, 22, 25, 35, 38, 25], wind_direction_10m: [240, 240, 250, 260, 270, 270] };
  const hs = wxHours(hr, "2026-06-01T14:30");
  eq(hs.map(h => h.t).join(","), "15:00,16:00,17:00,18:00", "de 4 hele uren na nu");
  eq(wxSummary({ code: 1, mm: 0, hours: hs }), "Nu droog · vanaf 17:00 kans op regen (60%)", "droog, later regen");
  eq(wxSummary({ code: 61, mm: 0.5, hours: hs }), "Het regent nu · droog vanaf 15:00", "nu regen, straks droog");
  eq(wxSummary({ code: 1, mm: 0, hours: hs.map(h => ({ ...h, pp: 10, mm: 0, code: 1 })) }), "Droog de komende 4 uur", "helemaal droog");
  eq(wxSummary({ code: 1, mm: 0, hours: [{ ...hs[0], code: 95 }] }), "Onweer verwacht rond 15:00", "onweer gaat voor");
  eq(rainSoon({ code: 1, mm: 0, hours: hs }), false, "eerste uur droog: geen druppel");
  eq(rainSoon({ code: 1, mm: 0, hours: hs.slice(2) }), true, "regen binnen het uur: druppel");
});
// 3.20.0: Meer in inklapbare vlakken
test("Meer: vlakken klappen in, Account en In de baan standaard open, samenvatting als het dicht is", () => {
  const kf = ui.tasFold; try {
    ui.tasFold = {}; let h = settingsCard(); const op = k => new RegExp(`data-fold="set-${k}" open`).test(h);
    ok(op("acct") && op("play") && !op("look") && !op("data") && !op("beta") && !op("help"), "standaard: alleen Account en In de baan open");
    eq((h.match(/class="setfold"/g) || []).length, 6, "zes vlakken"); ok(h.includes(esc(langInfo().name) + " · "), "Weergave dicht: taal en thema");
    ui.tasFold = { "set-play": false, "set-help": true }; h = settingsCard(); ok(!op("play") && op("help"), "eigen keuze wint en blijft bewaard");
  } finally { ui.tasFold = kf; }
});
