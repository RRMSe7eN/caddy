/* Mijn Caddy - tests-phase5.js
   Tests van versie -6: dogleg, puttadvies, voorleestekst en versiegeschiedenis. Ook versie -45: baanblad en GPS-nauwkeurigheid. */
"use strict";
// Punt op afstand m (meter) en kompasrichting b (graden) van p
const offs=(p,m,b)=>destPt(p,b,m);
test("Dogleg: bocht herkennen, bomen op de rechte lijn, recht zonder bocht", () => {
  const tee=[52,5.9],c=offs(tee,150,0),g=offs(c,60,90); // 150 m noord, dan 60 m naar rechts
  const dl=doglegInfo([tee,c,g],g);ok(dl,"bocht gevonden");eq(dl.side,"rechts","eerst rechtdoor, dan naar rechts: dogleg rechts");near(dl.cornerM,150,1,"bocht op 150 m");
  eq(doglegInfo([tee,offs(tee,100,0),offs(tee,200,0)],offs(tee,200,0)),null,"rechte hole: geen bocht");
  const mid=offs(tee,dist(tee,g)/2,brg(tee,g)),wood={t:"wood",pts:[offs(mid,15,0),offs(mid,15,90),offs(mid,15,180),offs(mid,15,270)]};
  ok(treesBetween(tee,g,[wood]),"bos op de rechte lijn");ok(!treesBetween(tee,g,[]),"zonder bomen niets");
  ok(doglegToFollow([tee,c,g],g,[wood]),"met bomen: bocht volgen");
});
test("Puttadvies: bergop langer, zijhelling = mikken naast de hole", () => {
  // Hele green helt 2% naar het oosten (dir 90): bal rolt naar oost
  const gs={pct:2,dir:90,arrows:[]};
  let p=puttRead(gs,[0,0],[0,5]); // putt naar het noorden: bal valt naar rechts
  near(p.d,5,0.01,"5 m");eq(p.aim,"links","mik links");near(p.breakCm,30,0.5,"2% × 5 m × 3 cm");ok(/mik ±30 cm links/.test(puttText(p)),puttText(p));
  p=puttRead(gs,[0,0],[-6,0]); // putt naar het westen: bergop
  ok(p.up>1.9,"bergop");near(p.plays,6*(1+0.08*2),0.01,"speelt langer");eq(p.aim,"midden","recht");
  ok(/bergop/.test(puttText(p)),"tekst bergop");
  eq(puttRead({pct:0.3,dir:0,arrows:[]},[0,0],[0,3]).aim,"midden","vlak = op de hole");
});
test("Voorlezen: leesbare tekst zonder HTML of tekens", () => {
  const t=speakText({par:3},{steps:[{lbl:"Afslag",club:"6-ijzer",txt:"±152 m"},{lbl:"Approach",club:"SW",txt:"±48 m · <b>midden</b> green"}],where:"vanaf de tee",aim:{txt:{head:"Mik ±4 m links"}},tips:["Dogleg naar rechts: speel naar de bocht."]},7);
  ok(/^Hole 7, par 3\. Afslag vanaf de tee: 6-ijzer, ongeveer 152 m\./.test(t),t);ok(!/[<±·]/.test(t),"geen HTML of ±");ok(/Dogleg/.test(t),"dogleg genoemd");
});
test("Versiegeschiedenis: huidige versie staat bovenaan", () => {
  eq(CHANGELOG[0].v,APP_VERSION,"bij elke nieuwe versie een regel in changelog.js");ok(CHANGELOG.every(c=>c.items.length),"elke versie heeft punten");
});
test("Tasadvies en advies per hole zijn het eens bij een dogleg", () => {
  testBag(); neutral();
  const tee=[52,5.9],c=offs(tee,150,0),g=offs(c,60,90),mid=offs(tee,dist(tee,g)/2,brg(tee,g));
  const sq=(p,m)=>[offs(p,m,0),offs(p,m,90),offs(p,m,180),offs(p,m,270)];
  const h={loop:"Lus",no:"1",par:3,len:210,line:[tee,c,g],green:sq(g,8)};
  course={name:"Dogleg",loops:["Lus"],allHoles:[h],holes:[h],feats:[{t:"wood",pts:sq(mid,15)}],picked:true};
  const a=holeAdvice(h,null),b=bagAdvice();
  ok(a.steps.length>=2,"per hole: eerst naar de bocht");
  const tee1=b.take.find(x=>/afslag op hole 1\b/.test(x.why));
  ok(tee1,"tasadvies noemt een afslagclub op hole 1");eq(tee1.c.name,a.steps[0].club,"dezelfde club als het advies");
  ok(!/driver/i.test(tee1.c.name),"geen driver over de bomen");
});
test("Course rating en slope: vóór de start dezelfde sleutel als tijdens de ronde",()=>{
  const hs=[{loop:"Par 3-baan",no:1},{loop:"Par 3-baan",no:2}];
  eq(ratingKey(hs,"Landgoed Welderen"),"landgoed welderen|Par 3-baan","naam en lus");
  eq(ratingKey(hs.concat([{loop:"Rood",no:1}]),"X"),"x|Par 3-baan+Rood","twee lussen");
  eq(hcpText(-2.4),"+2,4","plus-handicap");eq(hcpText(24.5),"24,5","gewone handicap");eq(hcpText(null),"","leeg");
});

test("Baanblad: GPS-nauwkeurigheid, links, eigen rondes en beoordeling", () => {
  eq([null, 0.4, 4.4, 9.4, 9.6, 120].map(gpsAccText).join(" "), "– ±1 ±4 ±9 9+ 9+", "nooit breder dan ±9 of 9+");
  const L = courseLinks("De Baan", "Utrecht", { website: "https://debaan.nl", phone: "+31 30 123 45 67", holes: "18" });
  eq([L.web, L.phone, L.holes, L.book, L.bookOwn].join("|"), "https://debaan.nl|+31301234567|18|https://debaan.nl|true", "website en telefoon van de club");
  const N = courseLinks("De Baan", "", { website: "javascript:alert(1)" });
  eq(N.web === null && N.bookOwn === false && /starttijd%20reserveren/.test(N.book) && N.phone === null, true, "geen of foute website: zoeken via Google");
  eq(/query=De%20Baan%20Utrecht/.test(L.maps) && /leadingcourses/.test(L.leading), true, "recensielinks met alleen de baannaam");
  const h = courseHist([{ course: "De Baan", played: 18, vs: 12, date: "2026-11-01" }, { course: "De Baan", played: 9, vs: 4, date: "2026-12-01" },
    { course: "Andere", played: 18, vs: 1, date: "2026-12-05" }, { course: "De Baan", played: 0, vs: 0, date: "2026-12-09" }], "De Baan");
  eq([h.n, h.best, h.avg, h.last].join(" "), "2 4 8 2026-12-01", "alleen gespeelde rondes op deze baan");
  eq(courseHist([], "De Baan"), null, "nog niet gespeeld");
  const r = cleanReviews({ way1: { s: 4, t: "greens snel", d: "2026-12-14" }, way2: { s: 9 }, way3: "x", way4: { s: 0, t: "alleen notitie" } });
  eq(JSON.stringify(Object.keys(r)) + r.way1.s + r.way4.s, '["way1","way4"]40', "beoordeling opgeschoond");
  const back = fromItems(toItems({ clubs: [], fav: 90, reviews: { way1: r.way1 } })).bag.reviews;
  eq(back.way1.t, "greens snel", "beoordeling gaat mee in de synchronisatie");
});

test("Flight: scores van je flight, uitslag en vaste flightgenoten", () => {
  const rd = { holes: Array.from({ length: 18 }, (_, i) => ({ par: 4, si: i + 1, score: i < 2 ? 4 : null })), cr: null, slope: null };
  const ps = gamePlayers(rd, 0, [{ name: "Piet", hi: 18, scores: [5, 6] }]);
  const f = flightGame(rd, ps);
  eq([f.rows[0].gross, f.rows[0].vs, f.rows[0].pts].join(" "), "8 0 4", "jij: 2 holes par = 4 punten");
  eq([f.rows[1].gross, f.rows[1].vs, f.rows[1].pts, f.rows[1].hp[1]].join(" "), "11 3 3 1", "Piet krijgt 1 slag per hole: 5 = netto par, 6 = netto bogey");
  eq(gameText("flight", ps, f), "Flight: Jij 8 (4 pt), Piet 11 (3 pt)", "uitslag in één regel");
  eq(gameText("skins", ps, { totals: [2, 1] }), "Skins: Jij 2, Piet 1", "skins in één regel");
  const m = matesNext([{ name: "Klaas", hi: 20 }, { name: "piet", hi: 30 }], [{ name: "Piet", hi: 18 }, { name: " ", hi: 5 }]);
  eq(m.map(x => x.name + x.hi).join(","), "Piet18,Klaas20", "nieuwste eerst, geen dubbele namen, lege namen niet");
  eq(cleanGame({ mode: "flight", text: "x", players: [{ name: "Piet", hi: 18, scores: [5, 99, null] }] }).players[0].scores.join("|"), "5|20|", "spelvorm bij de ronde opgeschoond");
  eq(cleanGame({ mode: "poker" }), undefined, "onbekende spelvorm weg");
  eq(fromItems(toItems({ clubs: [], fav: 90, mates: m })).bag.mates[0].name, "Piet", "flightgenoten gaan mee in de synchronisatie");
});

test("Baanblad: land bepalen en keuzelijsten per land", () => {
  eq([courseCountry({ cc: "es" }), courseCountry({}, { "addr:country": "DE" }), courseCountry({ center: [52.1, 5.1] }), courseCountry({ center: [50.85, 4.35] }), courseCountry({ center: [37.1, -8.2] }), courseCountry({ center: [-33.9, 18.4] })].join(" "),
    "ES DE NL BE PT ", "zoekresultaat, kaartgegevens, ligging; onbekend = leeg");
  const c = { name: "De Baan", place: "Utrecht", type: "way", id: 7 };
  const nl = courseOptions(c, { website: "https://debaan.nl" }, "NL");
  eq(nl.book.map(o => o.id).join(","), "web,nexx,lc,gs,gq", "NL: website eerst, dan Nexxchange");
  eq(nl.info.map(o => o.id).join(","), "web,gnl,lc,osm", "baangegevens: website eerst, dan golf.nl");
  const de = courseOptions(c, {}, "DE");
  eq(de.book[0].id + " " + de.info[0].id + " " + de.rev[0].id, "pcc gde maps", "DE zonder website: PC CADDIE en golf.de vooraan");
  eq(courseOptions(c, {}, "GB").book[0].t + " " + /openstreetmap\.org\/way\/7$/.test(nl.info[3].u), "GolfNow true", "GB: GolfNow; kaartlink naar de juiste baan");
  eq(courseOptions(c, {}, "").book.map(o => o.id).join(","), "lc,gs,gq", "onbekend land: algemene lijst");
});

test("Baanblad: website en telefoon ook van het clubhuis vlakbij", () => {
  const a = mergeClubTags([{ tags: { name: "Baan", holes: "18" } }, { tags: { golf: "clubhouse", website: "https://club.nl", phone: "030 1234567" } }]);
  eq([a.website, a.phone, a.holes].join("|"), "https://club.nl|030 1234567|18", "baan zonder website: die van het clubhuis");
  const b = mergeClubTags([{ tags: { "contact:website": "https://baan.nl" } }, { tags: { website: "https://ander.nl" } }]);
  eq(b.website === undefined && b["contact:website"], "https://baan.nl", "website van de baan zelf gaat voor");
  eq(JSON.stringify(mergeClubTags([])), "{}", "niets gevonden: leeg");
  eq(courseOptions({ name: "X" }, a, "NL").book[0].id, "web", "gevonden website staat vooraan");
});

test("Banen in de buurt: twee bronnen samengevoegd, dichtstbij eerst", () => {
  const here = [52, 5];
  const a = mergeNearby(null, [{ type: "way", id: 1, name: "Golfclub A", center: [52.02, 5], place: "Utrecht", cc: "NL" }], here);
  const b = mergeNearby(a, [{ type: "way", id: 1, name: "Golfclub A", center: [52.02, 5] }, { type: "way", id: 2, name: "Baan B", center: [52.005, 5] }, { type: "node", id: 9, name: "Ver weg", center: [53, 5] }], here);
  eq(b.map(x => x.name).join(","), "Baan B,Golfclub A", "dubbele eruit, verder dan 30 km eruit, dichtstbij eerst");
  eq(b[1].place, "Utrecht", "plaatsnaam van de eerste bron blijft bewaard");
  eq(mergeNearby(b, [{ type: "node", id: 5, name: "golfclub a", center: [52.021, 5] }], here).length, 2, "zelfde naam vlak naast elkaar telt als één baan");
});

test("Spelvorm: vooraf ingevulde speler wordt niet onthouden; aantallen per spelvorm", () => {
  eq(isDefaultPlayer("Speler 3") && !isDefaultPlayer("Piet") && !isDefaultPlayer("Speler Jan"), true, "Speler 2..9 herkend als standaardnaam");
  eq(matesNext([], [{ name: "Speler 2", hi: 54 }, { name: "Klaas", hi: 20 }]).map(m => m.name).join(","), "Klaas", "standaardnaam niet bij eerdere spelers");
  eq(JSON.stringify(GAME_COUNT.match) + JSON.stringify(GAME_COUNT.flight), "[2,2][2,4]", "matchplay precies 2, scores 2 tot 4");
});

test("Scorekaart: korte namen (initialen) per speler", () => {
  eq(playerTags(["Jij", "Speler 2", "Jan Jansen", "Jan van der Berg"]).join(","), "J,S2,JJ,JB", "initialen, Speler 2 = S2, tussenvoegsels tellen niet");
  eq(playerTags(["Jij", "Piet", "Peter"]).join(","), "J,Pi,Pe", "zelfde letter: de eerste twee letters");
  eq(playerTags(["Jij", "Jan Jansen", "Joost Jansen"]).join(","), "J,Ja,Jo", "zelfde initialen: eerste twee letters van de voornaam");
  eq(playerTags(["Jij", "Jan", "Jan"]).join(","), "Ji,Ja,Ja2", "precies dezelfde naam: een cijfer erachter (en Jij wordt Ji)");
  eq(playerTags(["Jij", ""]).join(","), "J,S2", "geen naam: S2");
});

test("Versie: v2.0-weergave en oude datumversies tellen als ouder", () => {
  eq([versionLabel("2.0.0"), versionLabel("2.1.0"), versionLabel("2.1.3"), versionLabel("2026.12.14-57")].join(" "), "v2.0 v2.1 v2.1.3 2026.12.14-57", "patch 0 weglaten");
  ok(versionNewer("2.0.0", "2026.12.14-57") && !versionNewer("2026.12.14-57", "2.0.0"), "2.0.0 is nieuwer dan elke datumversie");
  ok(versionNewer("2.0.10", "2.0.9") && versionNewer("2.1.0", "2.0.9") && versionNewer("3.0.0", "2.9.9") && !versionNewer("2.0.0", "2.0.0"), "major.minor.patch als getallen vergelijken");
});

test("Gele balk: mikrichting als pijlvorm, recht = niets", () => {
  const a = aimSide("Mik ±4 m links van het midden van de green"), b = aimSide("Mik ±12 m rechts van de vlag");
  ok(a && a.m === 4 && a.dir === "L" && b && b.m === 12 && b.dir === "R", "links en rechts met meters");
  ok(aimSide("Mik recht op de vlag") === null && aimSide("") === null, "recht of leeg: geen pijl");
});

test("Gele balk: glans op de pijlvorm alleen bij een nieuwe richting", () => {
  const st = {};
  eq([aimShine(st, "L5", 1000), aimShine(st, "L5", 1500), aimShine(st, "L5", 2000), aimShine(st, "R5", 2100), aimShine(st, null, 2200), aimShine(st, "R5", 2300)].join(","), "0,500,,0,,0", "nieuw = glans, daarna stil; weg en terug = opnieuw");
});

test("Volgende tee: begin van de volgende hole, niets bij laatste hole of zonder holelijn", () => {
  const t1=[52,5],t2=[52.003,5],t3=[52.006,5];
  course={name:"T",loops:["L"],picked:true,feats:[],holes:[{loop:"L",no:"1",line:[t1,t2]},{loop:"L",no:"2",line:[t2,t3]},{loop:"L",no:"3"}]};
  round.holes=[{score:null},{score:4},{score:null}];
  const a=nextTeeOf(0);ok(a&&a.no==="2"&&a.pt===t2,"na hole 1: tee van hole 2");
  ok(nextTeeOf(1)===null&&nextTeeOf(2)===null,"hole 3 zonder holelijn en de laatste hole: niets");
  ok(!nearDone(0,null,t3)&&nearDone(1,null,t3)&&nearDone(0,offs(t3,20,0),t3),"bijna klaar: score ingevuld of binnen 40 m van de green");
  const p33=offs(t2,33,180);eq(nextTeeText(a,p33,false),"Volgende tee (hole 2) · 33 m","tekst ruim");eq(nextTeeText(a,p33,false,true),"Hole 2 · 33 m","tekst kort");
  eq(nextTeeText(a,p33,true,true),"Hole 2 · 33 m","kort: zonder van green");eq(nextTeeText(a,p33,true),"Volgende tee (hole 2) · 33 m van green","ruim zonder GPS: vanaf de green");eq(nextTeeText(a,null,false),"Volgende tee (hole 2)","geen plek: geen afstand");eq(nextTeeText(null,p33),"","geen volgende tee: niets");
});

test("Volgende tee: pijltje aan de rand alleen als de tee buiten beeld is", () => {
  const b={x:0,y:0,w:100,h:200};
  ok(edgePoint(b,[50,100],10,10)===null&&edgePoint(b,[85,20],10,10)===null,"in beeld: geen pijltje");
  eq(edgePoint(b,[200,100],10,10).map(v=>Math.round(v)).join(","),"90,100,0","rechts erbuiten: rechterrand, pijl naar rechts");
  eq(edgePoint(b,[50,-300],10,10).map(v=>Math.round(v)).join(","),"50,10,-90","boven erbuiten: bovenrand, pijl omhoog");
});

test("Strokeindex zelf invullen: jouw SI wint, wissen geeft die van de kaart terug", () => {
  const hs=[{loop:"L",no:"1",par:4,parTagged:true,hcp:7},{loop:"L",no:"2",par:3,parTagged:true,hcp:null}];
  applyParData(hs,"Testbaan",{},{"L|2":12});
  ok(hs[0].hcp===7&&!hs[0].siFix&&hs[1].hcp===12&&hs[1].siFix,"kaart-SI blijft, eigen SI ingevuld");
  applyParData(hs,"Testbaan",{},{"L|1":3});
  ok(hs[0].hcp===3&&hs[0].siFix&&hs[1].hcp===null&&!hs[1].siFix,"overschrijven en wissen: terug naar de kaart (of leeg)");
  applyParData(hs,"Testbaan",{},{"L|1":40});ok(hs[0].hcp===7,"onzin (40) telt niet");
});

test("Baangegevens per hole: compleet met par, SI en green; hindernissen tellen niet mee", () => {
  const sq=p=>[offs(p,8,0),offs(p,8,90),offs(p,8,180),offs(p,8,270)],t=[52,5],g=offs(t,300,0);
  course={type:"way",id:"TESTBC",name:"T",loops:["L"],feats:[],holes:[],allHoles:[]};
  const a={loop:"L",no:"1",par:4,parTagged:true,hcp:5,line:[t,g],green:sq(g)},b={loop:"L",no:"2",par:4,parTagged:false,hcp:null,line:[t,g],green:null};
  const cc=courseCheck([a,b],[{t:"water",pts:sq(offs(t,150,0))}]);
  ok(cc.list[0].ok&&cc.list[0].par==="map"&&cc.list[0].si==="map"&&cc.list[0].green==="map"&&cc.list[0].water===1,"hole 1 compleet, water geteld");
  ok(!cc.list[1].ok&&cc.list[1].par==="est"&&cc.list[1].si==="none"&&cc.list[1].green==="none","hole 2: par geschat, SI en green ontbreken");
  eq([cc.ok,cc.par,cc.si,cc.green].join(","),"1,1,1,1","samenvatting");
});

test("Geen bereik: kaart in plaats van luchtfoto, na 2 minuten weer proberen", () => {
  ok(photoDown(false,null,0)&&!photoDown(true,null,0)&&!photoDown(true,{n:1,at:0},1000),"offline of 2 mislukte tegels; 1 telt niet");
  ok(photoDown(true,{n:2,at:0},60000)&&!photoDown(true,{n:2,at:0},121000),"na 2 minuten de foto opnieuw");
});
