/* Mijn Caddy - tests-data.js
   Tweede deel van de tests: rondes, statistieken, back-up, inloggen/synchroniseren, en de uitslag tonen.
   Gebruikt test(), eq(), near(), ok() en de hulpjes uit tests.js (dat eerst wordt geladen). */
"use strict";
/* ---------- Eerdere rondes ---------- */
test("Ronde bewaren: totaal, par en geen dubbele bij opnieuw bewaren", () => {
  testBag(); testCourse(9); roundHistory = [];
  round = newRound(3, "Testbaan", [3, 4, 5]); round.holes[0].score = 4; round.holes[1].score = 4; round.holes[1].putts = 2;
  const e = archiveRound();
  ok(e, "bewaard"); eq(e.strokes, 8, "slagen"); eq(e.par, 7, "par van gespeelde holes"); eq(e.vs, 1, "t.o.v. par"); eq(e.played, 2, "gespeeld");
  round.holes[2].score = 5; archiveRound();
  eq(roundHistory.length, 1, "nog steeds één ronde"); eq(roundHistory[0].strokes, 13, "bijgewerkt");
});
test("Lege ronde wordt niet bewaard; verwijderen werkt", () => {
  roundHistory = []; round = newRound(9, "X"); eq(archiveRound(), null, "lege ronde");
  round.holes[0].score = 3; const e = archiveRound(); eq(roundHistory.length, 1);
  deleteRound(e.id); eq(roundHistory.length, 0, "verwijderd");
});

/* ---------- Statistieken ---------- */
// Bewaarde ronde maken: [par, score, putts, fairway] per hole
const mkRound = (id, rows) => { const holes = rows.map((x, i) => ({ no: String(i + 1), par: x[0], score: x[1], putts: x[2], fw: x[3] || null })); return Object.assign({ id, date: "2026-12-0" + id.slice(-1), course: "Testbaan", loop: "", holes }, roundTotals(holes)); };
test("Statistieken: geen rondes = geen statistieken", () => { eq(roundStats([]), null); eq(roundStats([mkRound("r1", [[4, null, null]])]), null, "ronde zonder scores"); });
test("Statistieken: putts, GIR, fairways en scoreverdeling", () => {
  // par 4 in 4 met 2 putts (GIR), par 3 in 2 met 1 putt (birdie, GIR), par 5 in 7 met 3 putts (dubbel), fairway links
  const s = roundStats([mkRound("r1", [[4, 4, 2, "hit"], [3, 2, 1], [5, 7, 3, "left"]])]);
  eq(s.holes, 3, "holes"); near(s.puttsPerHole, 2, 0.001, "putts per hole"); near(s.girPct, 66.67, 0.1, "GIR %");
  near(s.fwPct, 50, 0.001, "fairway %"); eq(s.fwLeft, 1, "links gemist");
  eq(s.dist.birdie, 1, "birdie"); eq(s.dist.par, 1, "par"); eq(s.dist.double, 1, "dubbel");
  near(s.byPar[5].vs, 2, 0.001, "par 5 gemiddeld +2");
});
test("Statistieken: 9 holes +4 telt als +8 per 18; beste ronde vergelijkt eerlijk", () => {
  const nine = mkRound("r2", Array.from({ length: 9 }, (_, i) => [4, i < 4 ? 5 : 4, 2]));   // +4 over 9
  const full = mkRound("r1", Array.from({ length: 18 }, (_, i) => [4, i < 6 ? 5 : 4, 2])); // +6 over 18
  const s = roundStats([nine, full]);
  near(s.avgVsPer18, 7, 0.001, "gemiddeld (+8 en +6)"); eq(s.best.id, "r1", "18 holes +6 is beter dan 9 holes +4");
});
test("Statistieken: trend laatste 5 tegen de 5 daarvoor", () => {
  const rs = []; for (let i = 0; i < 10; i++) rs.push(mkRound("r" + i, Array.from({ length: 18 }, (_, k) => [4, k < (i < 5 ? 10 : 14) ? 5 : 4, 2])));
  const s = roundStats(rs); near(s.trend, -4, 0.001, "4 slagen beter"); eq(s.last.length, 10, "laatste 10");
});

/* ---------- Back-up ---------- */
test("Back-up: heen en terug geeft dezelfde tas en rondes", () => {
  testBag(); roundHistory = [mkRound("r1", [[4, 5, 2, "hit"]])]; bag.fav = 120; bag.manual = true; bag.shots = [{ date: "2026-12-01", club: bag.clubs[0].id, d: 152 }];
  const res = parseBackup(backupText());
  eq(res.bag.clubs.length, bag.clubs.length, "clubs"); eq(res.bag.clubs[0].carry, 200, "carry"); eq(res.history[0].strokes, 5, "ronde");
  eq(res.bag.shots.length, 1, "metingen gaan mee"); eq(res.bag.shots[0].d, 152, "afstand meting"); eq(res.bag.fav, 120, "favoriete afstand"); eq(res.bag.manual, true, "handmatig");
});
test("Back-up: rare waarden worden opgeschoond, kapotte tekst geweigerd", () => {
  const res = parseBackup(JSON.stringify({ clubs: [{ name: "<b>x</b>".repeat(10), carry: "9999", total: -5 }], fav: 5000,
    history: [{ holes: [{ par: 12, score: 99, putts: -1, fw: "<script>" }] }] }));
  eq(res.bag.clubs[0].name.length, 24, "naam ingekort"); eq(res.bag.clubs[0].carry, 400, "carry begrensd"); eq(res.bag.clubs[0].total, 0, "geen negatief");
  eq(res.bag.fav, 200, "favoriet begrensd"); const h = res.history[0].holes[0];
  eq(h.par, 6, "par begrensd"); eq(h.score, 20, "score begrensd"); eq(h.putts, 0, "putts begrensd"); eq(h.fw, null, "onbekende fairway weg");
  const r2 = parseBackup(JSON.stringify({ clubs: [], hcp: 99, ratings: { "baan|A": { cr: 71.2, slope: 999 } },
    shots: [{ club: "t0", name: "Driver", d: 210, q: "good", off: 12.4, x: "<script>" }, { club: "t0", name: "Driver", d: 200, off: "veel" }],
    history: [{ cr: 71.2, slope: 128, hi: 24.5, holes: [{ par: 4, score: 5, si: 3 }] }] }));
  eq(r2.bag.hcp, 54, "handicap begrensd"); eq(r2.bag.ratings["baan|A"].slope, 155, "slope begrensd");
  eq(r2.bag.shots[0].off, 12, "richting bewaard"); eq(r2.bag.shots[0].x, undefined, "onbekend veld weg"); eq(r2.bag.shots[1].off, undefined, "foute richting weg");
  eq(r2.history[0].cr, 71.2, "course rating"); eq(r2.history[0].holes[0].si, 3, "strokeindex");
  let threw = false; try { parseBackup("{kapot"); } catch (e) { threw = true; } ok(threw, "kapotte tekst moet een fout geven");
  threw = false; try { parseBackup('{"fav":90}'); } catch (e) { threw = true; } ok(threw, "zonder clubs moet een fout geven");
});

/* ---------- Inloggen en synchroniseren (zonder internet: alleen de rekenlogica) ---------- */
test("Inloglink: code uit de link in de mail halen", () => {
  const mail = "https://mijn-caddy.firebaseapp.com/__/auth/action?apiKey=AIza&mode=signIn&oobCode=AbC_123-xyz456&continueUrl=https://x.github.io/mijn-caddy/&lang=nl";
  eq(parseOobCode(mail).code, "AbC_123-xyz456", "code"); eq(parseOobCode(mail).mode, "signIn", "soort");
  eq(parseOobCode("Klik hier: " + mail.replace(/&/g, "&amp;") + " groet").code, "AbC_123-xyz456", "link met tekst eromheen en &amp;");
  eq(parseOobCode("https://x.github.io/?link=" + encodeURIComponent("https://a.b/?oobCode=Nested12345")).code, "Nested12345", "link in een link");
  eq(parseOobCode("geen link"), null, "geen link"); eq(parseOobCode("https://x.nl/?oobCode=<script>"), null, "rare code geweigerd");
});
test("E-mailadres controleren", () => { ok(validEmail("a@b.nl"), "geldig"); ok(!validEmail("ab.nl"), "zonder @"); ok(!validEmail("a @b.nl"), "met spatie"); });
const tb = (name, at, ex) => ({ bag: { clubs: [{ id: "c", name, carry: 100, total: 100, brand: "", inBag: true }], fav: 90, shots: [], autoLearn: true, manual: false }, example: !!ex, bagAt: at, history: [], deleted: [] });
test("Samenvoegen: nieuwste tas wint, voorbeeldtas wint nooit van een echte tas", () => {
  eq(mergeData(tb("Oud", 100), tb("Nieuw", 200)).bag.clubs[0].name, "Nieuw", "cloud nieuwer");
  eq(mergeData(tb("Nieuw", 300), tb("Oud", 200)).bag.clubs[0].name, "Nieuw", "dit apparaat nieuwer");
  eq(mergeData(tb("Voorbeeld", 999, true), tb("Echt", 5)).bag.clubs[0].name, "Echt", "nieuw apparaat met voorbeeldtas");
  eq(mergeData(tb("Echt", 1), tb("Voorbeeld", 999, true)).bag.clubs[0].name, "Echt", "lege cloud met voorbeeldtas");
  eq(mergeData(tb("Hier", 1), null).bag.clubs[0].name, "Hier", "nog niets in de cloud");
});
test("Samenvoegen: rondes van beide apparaten, verwijderde blijven weg", () => {
  const a = tb("x", 1), b = tb("x", 1);
  a.history = [mkRound("r1", [[4, 5, 2]]), mkRound("r2", [[4, 4, 2]])]; a.deleted = ["r3"];
  b.history = [mkRound("r3", [[4, 6, 2]]), mkRound("r4", [[3, 3, 1]]), mkRound("r1", [[4, 5, 2], [4, 4, 2]])];
  const m = mergeData(a, b), ids = m.history.map(x => x.id).sort().join(",");
  eq(ids, "r1,r2,r4", "r3 is verwijderd, de rest samen"); eq(m.history.find(x => x.id === "r1").played, 2, "langste versie van r1");
  ok(m.deleted.includes("r3"), "verwijdering onthouden");
});
test("Cloud-opslag: heen en terug, en opgeschoond", () => {
  const d = tb("7-ijzer", 123); d.history = [mkRound("r1", [[4, 5, 2]])]; d.deleted = ["rX"];
  const back = decodeCloud(encodeCloud(d));
  eq(back.bag.clubs[0].name, "7-ijzer", "club"); eq(back.bagAt, 123, "tijd"); eq(back.history[0].strokes, 5, "ronde"); eq(back.deleted[0], "rX", "verwijderd");
  const bad = decodeCloud({ fields: { data: { stringValue: JSON.stringify({ bag: { clubs: [{ name: "x", carry: 5000 }] }, history: [{ holes: [{ par: 4, score: 99 }] }] }) } } });
  eq(bad.bag.clubs[0].carry, 400, "carry begrensd"); eq(bad.history[0].holes[0].score, 20, "score begrensd");
  eq(decodeCloud(null), null, "leeg document");
});
test("Zuinig synchroniseren: wanneer automatisch ophalen of wegschrijven", () => {
  const now = 1e12;
  eq(syncPlan({ dirty: true }, now, false), null, "niet ingelogd: niets");
  eq(syncPlan({ dirty: true, lastCheck: now }, now, true), "push", "eigen wijziging: alleen wegschrijven");
  eq(syncPlan({ dirty: false, lastCheck: now - 5 * 60000 }, now, true), null, "5 min geleden opgehaald: niets");
  eq(syncPlan({ dirty: false, lastCheck: now - 16 * 60000 }, now, true), "full", "16 min geleden: ophalen");
  eq(syncPlan({ dirty: false }, now, true), "full", "nog nooit opgehaald: ophalen");
});
test("Verwijderde ronde wordt onthouden voor andere apparaten", () => {
  roundHistory = [mkRound("r1", [[4, 5, 2]])]; deletedRounds = []; deleteRound("r1");
  eq(roundHistory.length, 0, "weg"); eq(deletedRounds[0], "r1", "onthouden");
});

// ---------- Samenvoegen per onderdeel (sync-items.js) ----------
const cl = (id, name, carry) => ({ id, name, carry, total: carry + 8, brand: "", inBag: true });
const side = (clubs, at, opt) => { const o = opt || {}, items = toItems({ clubs, fav: 90, shots: o.shots || [], hcpTarget: o.goal ?? null }, o.extra), a = {};
  Object.keys(items).forEach(k => { a[k] = (o.at && o.at[k]) ?? at; }); return { items, at: a, del: o.del || {}, example: !!o.example, history: [], deleted: [] }; };
test("Samenvoegen per club: wijziging hier en daar blijven allebei bewaard", () => {
  const L = side([cl("7", "7-ijzer", 140), cl("p", "PW", 100)], 100, { at: { "club:7": 500 } });
  const C = side([cl("7", "7-ijzer", 130), cl("p", "PW", 95)], 100, { at: { "club:p": 600 } });
  const m = mergeData(L, C), by = id => m.bag.clubs.find(c => c.id === id);
  eq(by("7").carry, 140, "7-ijzer: hier het laatst gewijzigd"); eq(by("p").carry, 95, "PW: in de cloud het laatst gewijzigd");
});
test("Samenvoegen: club weggehaald op het andere apparaat blijft weg", () => {
  const L = side([cl("7", "7-ijzer", 140), cl("3h", "3-hout", 190)], 100);
  const C = side([cl("7", "7-ijzer", 140)], 100, { del: { "club:3h": 700 } });
  ok(!mergeData(L, C).bag.clubs.some(c => c.id === "3h"), "3-hout weg");
  const L2 = side([cl("7", "7-ijzer", 140), cl("3h", "3-hout", 195)], 100, { at: { "club:3h": 900 } });
  ok(mergeData(L2, C).bag.clubs.some(c => c.id === "3h"), "daarna opnieuw toegevoegd: blijft");
});
test("Nieuw apparaat: aangepaste voorbeeldtas overschrijft je echte tas niet", () => {
  // Voorbeeldclubs nooit aangeraakt (tijd 0), één afstand aangepast; in de cloud je echte tas
  const L = side([cl("d", "Driver", 200), cl("7", "7-ijzer", 150), cl("x", "Hybride", 170)], 0, { at: { "club:7": 900 } });
  const C = side([cl("d", "Driver", 230), cl("7", "7-ijzer", 140), cl("p", "PW", 105)], 300);
  const m = mergeData(L, C), ids = m.bag.clubs.map(c => c.id).sort().join(",");
  eq(ids, "7,d,p", "geen voorbeeldclub erbij, PW uit de cloud blijft"); eq(m.bag.clubs.find(c => c.id === "d").carry, 230, "Driver uit de cloud");
  const E = side([cl("d", "Driver", 200)], 0, { example: true });
  eq(mergeData(E, C).bag.clubs.length, 3, "onaangeraakte voorbeeldtas: helemaal de cloud");
});
test("Samenvoegen: metingen van beide apparaten, weggehaalde meting blijft weg", () => {
  const s1 = { club: "7-ijzer", d: 141, date: "2026-12-01", hole: 3, q: "good" }, s2 = { club: "PW", d: 98, date: "2026-12-02", hole: 5, q: "good" };
  const L = side([cl("7", "7-ijzer", 140)], 100, { shots: [s1] }), C = side([cl("7", "7-ijzer", 140)], 100, { shots: [s1, s2] });
  eq(mergeData(L, C).bag.shots.length, 2, "samen 2 metingen");
  const k2 = Object.keys(C.items).find(k => k.startsWith("shot:") && k.includes("PW"));
  eq(mergeData(Object.assign(L, { del: { [k2]: 800 } }), C).bag.shots.length, 1, "weggehaalde meting komt niet terug");
});
test("Wijziging bijhouden: alleen wat veranderde krijgt een nieuwe tijd", () => {
  const a = toItems({ clubs: [cl("7", "7-ijzer", 140), cl("p", "PW", 100)], fav: 90 }), s0 = stampItems(a, null, 1000, 5);
  eq(s0.st["club:7"].at, 5, "eerste keer: leeftijd van de tas");
  const b = toItems({ clubs: [cl("7", "7-ijzer", 145)], fav: 90 }), s1 = stampItems(b, s0, 2000, 0);
  eq(s1.st["club:7"].at, 2000, "gewijzigd"); eq(s1.st["f:fav"].at, 5, "fav ongewijzigd"); eq(s1.del["club:p"], 2000, "PW weggehaald");
  ok(!changedStamps(stampItems(b, s1, 3000, 0), s1), "niets veranderd = niets te doen");
});
test("Cloud-opslag (nieuw): notities, tee, handicapdoel en correcties gaan mee; oude vorm wordt nog gelezen", () => {
  const L = side([cl("7", "7-ijzer", 140)], 100, { goal: 18.5, extra: { mine: { way1: { notes: { "|3": "Water links" }, tee: -10 } }, fix: { way1: { g: { "|3": [52.1, 5.2] }, p: { "|3": 4 } } }, played: { way1: { name: "Testbaan", d: "2026-12-12" } } } });
  const m = mergeData(L, null), back = decodeCloud(encodeCloud(m)), fi = fromItems(back.items);
  eq(fi.bag.hcpTarget, 18.5, "handicapdoel"); eq(fi.extra.mine.way1.notes["|3"], "Water links", "notitie"); eq(fi.extra.mine.way1.tee, -10, "tee");
  eq(fi.extra.fix.way1.g["|3"][0], 52.1, "green verplaatst"); eq(fi.extra.fix.way1.p["|3"], 4, "par"); eq(fi.extra.played.way1.name, "Testbaan", "gespeelde baan");
  eq(back.at["club:7"], 100, "tijden blijven bewaard");
  const old = decodeCloud({ fields: { data: { stringValue: JSON.stringify({ bag: { clubs: [cl("7", "7-ijzer", 133)] }, bagAt: 50 }) } } });
  eq(mergeData(side([], 0, { example: true }), old).bag.clubs[0].carry, 133, "oude cloud (vorige app-versie) wordt gelezen");
  eq(cleanFixes({ w: { g: { a: "<script>", b: [1, 2] } } }).w.g.a, undefined, "rare waarde in correcties geweigerd");
});
test("Baan uit de cloud: alleen een geldige baan wordt gebruikt", () => {
  ok(validCourse({ name: "B", allHoles: [{ line: [[52, 5], [52.001, 5.001]] }], feats: [] }), "geldig");
  ok(!validCourse({ name: "B", allHoles: [{ line: [[52, "x"]] }] }), "rare punten"); ok(!validCourse(null), "leeg");
  eq(syncCountText({ club: 2, shot: 1, rounds: 1 }), "2 wijzigingen in je clubs, 1 meting, 1 ronde", "korte samenvatting");
});

test("Knoppen onder Meer: jouw volgorde blijft, nieuwe knoppen achteraan", () => {
  eq(moreOrder(["calc","note","advice"],["note","advice","calc"]).join(),"note,advice,calc","gesleepte volgorde");
  eq(moreOrder(["calc","note","advice"],["advice"]).join(),"advice,calc,note","niet bewaard: achteraan in de vaste volgorde");
  eq(moreOrder(["calc","note"],null).join(),"calc,note","nog nooit gesleept: vaste volgorde");
});

test("Zelf getekende green: telt als jouw green, cloud schoont op", () => {
  ok(cleanFixVal([[52,5],[52.1,5],[52.1,5.1]]).length===3&&cleanFixVal([[52,5],[52.1,5]])===undefined,"vlak: minstens 3 punten");
  eq(holeCheck({par:4,line:[[52,5],[52.003,5]],green:[[52,5],[52.1,5],[52.1,5.1]],gfix:[52.07,5.03],gdraw:true},[]).green,"me","getekend = door jou");
});

