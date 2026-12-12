/* Mijn Caddy - tests-data.js
   Tweede deel van de tests: rondes, statistieken, back-up, inloggen/synchroniseren, en de uitslag tonen.
   Gebruikt test(), eq(), near(), ok() en de hulpjes uit tests.js (dat eerst wordt geladen). */
"use strict";
/* ---------- Eerdere rondes ---------- */
test("Ronde bewaren: totaal, par en geen dubbele bij opnieuw bewaren", () => {
  testBag(); testCourse(9); history = [];
  round = newRound(3, "Testbaan", [3, 4, 5]); round.holes[0].score = 4; round.holes[1].score = 4; round.holes[1].putts = 2;
  const e = archiveRound();
  ok(e, "bewaard"); eq(e.strokes, 8, "slagen"); eq(e.par, 7, "par van gespeelde holes"); eq(e.vs, 1, "t.o.v. par"); eq(e.played, 2, "gespeeld");
  round.holes[2].score = 5; archiveRound();
  eq(history.length, 1, "nog steeds één ronde"); eq(history[0].strokes, 13, "bijgewerkt");
});
test("Lege ronde wordt niet bewaard; verwijderen werkt", () => {
  history = []; round = newRound(9, "X"); eq(archiveRound(), null, "lege ronde");
  round.holes[0].score = 3; const e = archiveRound(); eq(history.length, 1);
  deleteRound(e.id); eq(history.length, 0, "verwijderd");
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
  testBag(); history = [mkRound("r1", [[4, 5, 2, "hit"]])];
  const res = parseBackup(backupText());
  eq(res.bag.clubs.length, bag.clubs.length, "clubs"); eq(res.bag.clubs[0].carry, 200, "carry"); eq(res.history[0].strokes, 5, "ronde");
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
  eq(mergeData(tb("Nieuw", 300), tb("Oud", 200)).bag.clubs[0].name, "Nieuw", "dit toestel nieuwer");
  eq(mergeData(tb("Voorbeeld", 999, true), tb("Echt", 5)).bag.clubs[0].name, "Echt", "nieuwe telefoon met voorbeeldtas");
  eq(mergeData(tb("Echt", 1), tb("Voorbeeld", 999, true)).bag.clubs[0].name, "Echt", "lege cloud met voorbeeldtas");
  eq(mergeData(tb("Hier", 1), null).bag.clubs[0].name, "Hier", "nog niets in de cloud");
});
test("Samenvoegen: rondes van beide toestellen, verwijderde blijven weg", () => {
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
test("Verwijderde ronde wordt onthouden voor andere toestellen", () => {
  history = [mkRound("r1", [[4, 5, 2]])]; deletedRounds = []; deleteRound("r1");
  eq(history.length, 0, "weg"); eq(deletedRounds[0], "r1", "onthouden");
});

/* ---------- Uitslag tonen ---------- */
(function show(){
  const pass = results.filter(r => r.ok).length, fail = results.length - pass;
  const out = document.getElementById("out");
  const sum = document.getElementById("sum");
  const ver = document.getElementById("ver");
  if (ver) ver.textContent = "Versie " + APP_VERSION;
  sum.textContent = fail ? `${fail} van ${results.length} tests mislukt` : `Alle ${results.length} tests geslaagd`;
  sum.className = fail ? "bad" : "good";
  results.forEach(r => {
    const li = document.createElement("li");
    li.className = r.ok ? "good" : "bad";
    li.textContent = (r.ok ? "✓ " : "✗ ") + r.name + (r.ok ? "" : " — " + r.msg);
    out.appendChild(li);
  });
  document.title = (fail ? "✗ " : "✓ ") + "Mijn Caddy tests";
})();
