/* Mijn Caddy - tests-features.js
   Tests van de Golfshot-achtige functies: vlag plaatsen, spreiding per club, hellingen op de green, handicap en Stableford.
   Gebruikt test(), eq(), near(), ok() en de hulpjes uit tests.js (dat eerst wordt geladen). */
"use strict";
/* ---------- Vlag plaatsen ---------- */
test("Vlag 6 m achter het midden: advies rekent tot de vlag (7-ijzer in plaats van 8-ijzer)", () => {
  testBag(); neutral(); testCourse(9); ui.hole = 0; round.pins = {};
  setPin(0, P(126, 0));
  const a = holeAdvice(curHole(), null);
  eq(a.steps[0].club, "7-ijzer", "club tot de vlag"); ok(a.pin, "advies weet dat er een vlag staat"); ok(a.steps[0].txt.includes("vlag"), "tekst noemt de vlag");
  setPin(0, null); eq(holeAdvice(curHole(), null).steps[0].club, "8-ijzer", "zonder vlag weer het midden");
});

/* ---------- Spreiding per club ---------- */
function longHoleWithWaterRight(){
  course = { name: "Spreidingbaan", loops: ["L"], holes: [{ loop: "L", no: "1", par: 4, len: 400, line: [P(0, 0), P(400, 0)], green: square(400, 0, 10) }],
    feats: [{ t: "water", pts: [P(190, 15), P(190, 40), P(240, 40), P(240, 15), P(190, 15)] }] };
  course.allHoles = course.holes; ui.hole = 0; round.pins = {};
}
const driverShots = offs => offs.map(o => ({ club: "t0", name: "Driver", d: 220, q: "good", hole: 0, date: "2026-12-01", off: o }));
test("Spreiding: links/rechts van je lijn wordt goed gemeten", () => {
  near(lateralOff(O, P(200, 20), 0), 20, 1, "20 m rechts"); near(lateralOff(O, P(200, -15), 0), -15, 1, "15 m links");
});
test("Spreiding: lengte en breedte van 8 op de 10 slagen", () => {
  testBag(); bag.shots = driverShots([-20, -10, -5, 0, 0, 5, 10, 15, 20, 30]);
  const sp = clubSpread(bag.clubs[0]);
  eq(sp.n, 10, "aantal"); near(sp.avgOff, 4.5, 0.01, "gemiddeld naar rechts"); ok(sp.latLo < -5 && sp.latHi > 15, "breedte");
  eq(clubSpread(bag.clubs[1]).n, 0, "5-ijzer zonder slagen");
});
test("Slim advies: Driver 4 van de 10 keer ver rechts → mik links, weinig water", () => {
  testBag(); neutral(); longHoleWithWaterRight();
  bag.shots = [];
  eq(holeAdvice(curHole(), null).steps[0].club, "Driver", "zonder metingen: vuistregel, water 15 m naast de lijn = Driver");
  bag.shots = driverShots([25, 28, 30, 22, 0, -5, 5, 3, -8, 2]);
  const a = holeAdvice(curHole(), null);
  // v3.9 (Monte Carlo): de app mikt al links voor je neiging en nog wat verder weg van het water; dan wint de Driver
  eq(a.steps[0].club, "Driver", "met je spreiding: Driver"); ok(/links/.test(a.aim.txt.head), "en links mikken");
  ok(a.mcTee && a.mcTee.best.water <= 0.1, "zo nog hooguit 1 van de 10 in het water");
  bag.shots = driverShots([0, 2, -3, 5, -6, 4, 1, -2, 3, 0]);
  eq(holeAdvice(curHole(), null).steps[0].club, "Driver", "rechte Driver: gewoon Driver");
});

/* ---------- Hellingen op de green (hoogtekaart AHN) ---------- */
test("RD-coördinaten: Amersfoort (Onze Lieve Vrouwetoren) = 155000, 463000, en terug", () => {
  const q = wgsToRd([52.15517440, 5.38720621]); near(q[0], 155000, 0.5, "x"); near(q[1], 463000, 0.5, "y");
  const p = rdToWgs(wgsToRd([52.37, 4.89])); near(p[0], 52.37, 0.00002, "lat terug"); near(p[1], 4.89, 0.00002, "lon terug");
});
test("Hoogtekaart uitpakken: 'floating point predictor' geeft de getallen terug", () => {
  // Zelf inpakken zoals TIFF dat doet: bytes per niveau groeperen (belangrijkste eerst) en dan verschillen opslaan
  const vals = [12.5, 12.75, -0.25], w = vals.length, raw = new Uint8Array(w * 4), dv = new DataView(new ArrayBuffer(4));
  vals.forEach((v, j) => { dv.setFloat32(0, v, false); for (let k = 0; k < 4; k++) raw[k * w + j] = dv.getUint8(k); });
  const enc = raw.slice(); for (let i = enc.length - 1; i > 0; i--) enc[i] = (raw[i] - raw[i - 1]) & 255;
  const out = new Float32Array(w); unpredictFloatRow(enc, w, out, 0);
  eq(Array.from(out).join(), vals.join(), "terug dezelfde hoogtes");
});
// Nep-hoogtekaart: 40 × 40 m, 0,5 m per pixel, die met 'pct' procent naar het oosten afloopt
function fakeGrid(pct){
  const W = 80, H = 80, data = new Float32Array(W * H);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) data[r * W + c] = 10 - (c * 0.5) * pct / 100;
  return { W, H, data, x0: 1000, y0: 2040, sx: 0.5, sy: 0.5 };
}
const fakeGreen = [[1005, 2005], [1035, 2005], [1035, 2035], [1005, 2035], [1005, 2005]];
test("Helling: vlak dat 2% naar het oosten afloopt", () => {
  const gs = greenSlope(fakeGrid(2), fakeGreen);
  near(gs.pct, 2, 0.05, "procent"); near(gs.dir, 90, 1, "richting oost"); near(gs.rise, 0.54, 0.05, "hoogteverschil binnen de green");
  ok(gs.arrows.length > 20 && gs.arrows.every(a => Math.abs(a.dir - 90) < 2), "pijltjes wijzen naar het oosten");
  ok(gs.tiles.length > 800, "vakjes van 1 m");
});
test("Helling: vanaf het zuiden gezien helt een oost-helling naar rechts; tips noemen de hoge kant", () => {
  eq(sideOf(90, 0), "rechts", "speelrichting noord"); eq(sideOf(180, 0), "voor", "naar jou toe"); eq(sideOf(90, 90), "achter", "speelrichting oost");
  const t = greenTips({ pct: 2, dir: 180 }, 0, false).join(" ");
  ok(t.includes("voor") && t.includes("kort"), "helt naar voren: blijf kort");
  ok(greenTips({ pct: 0.4, dir: 0 }, 0, false)[0].includes("vlak"), "vlakke green");
  ok(greenTips({ pct: 2.2, dir: 270 }, 0, false).some(x => x.includes("rechterkant")), "helt naar links: mik rechts");
});
test("Helling bij de vlag: dichtstbijzijnde meting", () => {
  const gs = greenSlope(fakeGrid(3), fakeGreen); near(slopeAt(gs, [1020, 2020]).pct, 3, 0.1, "3%");
  eq(slopeAt(gs, [5000, 5000]).pct, gs.pct, "ver weg: hele green");
});

/* ---------- Handicap en Stableford ---------- */
test("Playing handicap: 24,5 / CR 71,2 / slope 128 / par 72 = 27 slagen; 9 holes = 13", () => {
  eq(playingHcp(24.5, 71.2, 128, 72, 18), 27); eq(playingHcp(24.5, 71.2, 128, 36, 9), 13, "9 holes met 18-holeswaarden");
  eq(playingHcp(null, 71.2, 128, 72, 18), null, "zonder handicap");
});
test("Slagen per hole: eerst op de moeilijkste holes; plushandicap levert in", () => {
  const ranks = Array.from({ length: 18 }, (_, i) => i + 1);
  const s = strokesPerHole(20, ranks); eq(s.reduce((a, b) => a + b, 0), 20, "totaal"); eq(s[0], 2, "SI 1: 2 slagen"); eq(s[2], 1, "SI 3: 1 slag");
  const p = strokesPerHole(-2, ranks); eq(p[17], -1, "makkelijkste hole −1"); eq(p[0], 0, "moeilijkste 0");
});
test("Stableford: netto par = 2 punten, nooit minder dan 0", () => {
  eq(stableford(4, 5, 1), 2, "bogey met 1 slag"); eq(stableford(4, 3, 1), 4, "birdie met 1 slag"); eq(stableford(4, 9, 1), 0, "geen negatief");
});
test("Strokeindex: van de baan als die er is, anders geschat op lengte", () => {
  eq(siRanks([{ hcp: 7 }, { hcp: 1 }, { hcp: 15 }]).ranks.join(), "2,1,3");
  const e = siRanks([{ par: 4, len: 300 }, { par: 4, len: 400 }, { par: 3, len: 190 }]);
  ok(e.estimated, "geschat"); eq(e.ranks.join(), "3,1,2", "lange par 4 het moeilijkst");
});
test("WHS: differential en geschatte handicap uit 3 rondes", () => {
  const rd = (sc, hi) => ({ cr: 72, slope: 113, hi, holes: Array.from({ length: 18 }, (_, i) => ({ par: 4, score: sc, si: i + 1 })) });
  eq(scoreDiff(rd(5, 18)), 18, "18 boven de course rating");
  eq(scoreDiff(rd(9, 18)), 54, "per hole hooguit netto double bogey (4+2+1=7)");
  eq(scoreDiff({ cr: 72, slope: 113, hi: 18, holes: [{ par: 4, score: null }] }), null, "onvolledig telt niet");
  const e = hcpEstimate([rd(5, 18), rd(6, 18), rd(5, 18)]); eq(e.n, 3); eq(e.index, 16, "beste 1 (18) − 2");
  eq(hcpEstimate([rd(5, 18)]).index, null, "te weinig rondes");
});
test("Stableford van een bewaarde ronde", () => {
  const x = { cr: 36, slope: 113, hi: 18, holes: Array.from({ length: 9 }, (_, i) => ({ par: 4, score: 5, si: i + 1 })) };
  const sf = roundStableford(x); eq(sf.ph, 9, "9 holes, halve handicap"); eq(sf.total, 18, "elke hole netto par");
});

/* ---------- UX-ronde: afslag met GPS aan, skins ---------- */
test("Met GPS bij de tee: gewoon afslag (Driver mag, geen ligging); 150 m verder: volgende slag zonder Driver", () => {
  testBag(); neutral(); course = { name: "Teebaan", loops: ["L"], holes: [{ loop: "L", no: "1", par: 5, len: 470, line: [P(0, 0), P(470, 0)], green: square(470, 0, 10) }], feats: [] };
  course.allHoles = course.holes; ui.hole = 0; round.pins = {};
  live.pos = { lat: P(5, 3)[0], lon: P(5, 3)[1], acc: 5, t: Date.now() };
  let a = holeAdvice(curHole(), gpsInfo());
  ok(a.atTee, "herkent dat je bij de tee staat"); eq(a.steps[0].lbl, "Afslag", "label Afslag"); eq(a.steps[0].club, "Driver", "Driver op de tee"); eq(a.lie, "tee", "geen ligging op de tee");
  live.pos = { lat: P(150, 0)[0], lon: P(150, 0)[1], acc: 5, t: Date.now() };
  a = holeAdvice(curHole(), gpsInfo());
  ok(!a.atTee, "niet meer bij de tee"); eq(a.steps[0].lbl === "Afslag", false, "geen afslag meer"); ok(a.steps[0].club !== "Driver", "geen Driver van de fairway");
  live.pos = null;
});
test("Licht of donker: automatisch, of vast licht of donker op de pagina", () => {
  eq(applyTheme("dark"), "dark", "donker"); eq(document.documentElement.dataset.theme, "dark", "pagina krijgt donker");
  applyTheme("auto"); ok(!document.documentElement.dataset.theme, "automatisch volgt de iPhone"); applyTheme(loadTheme());
});test("Perspectief (achter de bal): kantelen en een tik terugrekenen komen op hetzelfde punt uit", () => {
  const H = 541, k = perspK();
  ok(k > 1.5 && k < 2.5, "kaart ongeveer 1,9 keer zo hoog");
  near(perspFwd(0, -H * k, H)[1], -H, 0.01, "bovenrand van de hoge kaart komt precies bovenin het scherm");
  eq(JSON.stringify(perspFwd(0, 0, H)), "[0,0]", "onderrand blijft op zijn plek");
  [[0, -100], [80, -300], [-150, -900], [120, -H * k]].forEach(([X, Y]) => {
    const s = perspFwd(X, Y, H), b = perspInv(s[0], s[1], H);
    near(b[0], X, 1e-6, "terug opzij (" + X + "," + Math.round(Y) + ")"); near(b[1], Y, 1e-6, "terug omhoog");
  });
  ok(Math.abs(perspFwd(100, -900, H)[0]) < 100, "verder weg is kleiner (horizon)");
  const q = perspIns(H, 120, 140);
  ok(q.hv > H && q.it > 120 && q.ib > 140 && q.ib < 220, "randen omgerekend: in de gekantelde kaart groter, want daar is alles ingekort");
});
test("Kaartwolk: dezelfde 300 ballen als de berekening, gekleurd naar ligging", () => {
  const P = (x, y) => [52 + y / 111320, 5 + x / (111320 * Math.cos(52 * DEG))];
  const sq = (x, y, w, h) => [P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h)];
  const from = P(0, 0), pin = P(0, 140), green = sq(-12, 128, 24, 24), est = { own: false, n: 0, a: 9.8, b: 11.2 };
  const feats = [{ t: "fairway", pts: sq(-15, 0, 30, 125) }, { t: "water", pts: sq(13, 110, 30, 60) }];
  const r = aimBest({ from, pin, green, feats, sp: est, hcp: 18, band: 0 }), b = brg(from, pin), sg = abSigma(est, 18, 0);
  const cl = abCloud(sidePt(pin, b, r.x), b, sg, green, feats), share = k => cl.filter(q => q.lie === k).length / cl.length;
  eq(cl.length, 300, "300 ballen");
  [r.x, 0].forEach(x => { const row = r.rows.find(q => q.x === x), c = abCloud(sidePt(pin, b, x), b, sg, green, feats);
    near(c.filter(q => q.lie === "water").length / 300, row.water, 1e-9, "water bij mikpunt " + x + " gelijk aan de tabel");
    near(c.filter(q => q.lie === "green").length / 300, row.green, 1e-9, "green bij mikpunt " + x + " gelijk aan de tabel"); });
  ok(share("water") < r.mid.water, "op het gekozen mikpunt minder ballen in het water dan op de vlag");
  ok(cl.every(q => q.p.length === 2 && ["water", "green", "bunker", "fairway", "rough", "baan"].includes(q.lie)), "elke bal heeft een plek en een ligging");
  eq(abCloud(pin, b, sg, null, []).every(q => q.lie === "baan"), true, "geen kaartgegevens: alles 'baan'");
});
test("Strava-route: Normaal (15 m) of Nauwkeurig (8 m), ingepakt bewaren, samenvoegen en terugzetten", () => {
  const t0 = Date.UTC(2026, 11, 16, 9), keep = ui.trailFine;
  let p = trailNext([], [52, 5], 5, t0); p = trailNext(p, [52.0001, 5], 5, t0 + 9000, 15);
  eq(p.length, 1, "Normaal: 11 m verder nog geen punt"); eq(trailNext(p, [52.0001, 5], 5, t0 + 9000, 8).length, 2, "Nauwkeurig: wel");
  ui.trailFine = false; eq(trailMinM(), 15, "standaard Normaal"); ui.trailFine = true; eq(trailMinM(), 8, "Nauwkeurig aan"); ui.trailFine = keep;
  const pts = []; for (let i = 0; i < 600; i++) pts.push([+(52.1 + i * 1.3e-4).toFixed(6), +(5.2 + Math.sin(i / 9) * 2e-4).toFixed(6), t0 + i * 14000]);
  const z = trailPack(pts), back = trailUnpack(z);
  eq(back.length, 600, "alle punten terug"); ok(back.every((q, i) => dist(q, pts[i]) < 1.2 && Math.abs(q[2] - pts[i][2]) < 1000), "op ±1 m en 1 s gelijk");
  ok(z.length < JSON.stringify(pts).length / 3, "ingepakt minstens 3× kleiner (" + Math.round(z.length / 1024) + " kB voor 600 punten)");
  eq(trailUnpack("1,2;kapot").length, 0, "kapotte tekst: niets"); eq(trailUnpack("9999999,0,0;1,1,1").length, 0, "onmogelijke plek: niets");
  const r = (id, h) => ({ id, pts: [[52, 5, t0 + h * 3600e3], [52.001, 5, t0 + h * 3600e3 + 60e3]] });
  const m = trailMerge([r("a", 1), r("b", 2), r("c", 3)], [r("c", 3), r("d", 4), r("e", 5), r("f", 6)]);
  eq(m.map(x => x.id).join(""), "fedcb", "samen hooguit 5, nieuwste eerst, geen dubbele");
  const lst = trailFromList([{ id: "a", z: trailPack(r("a", 1).pts) }, { id: "old", pts: r("x", 0).pts }, { id: 5, z: "1,1,1" }, { id: "kort", z: "1,1,1" }]);
  eq(lst.map(x => x.id).join(","), "a,old", "ingepakt en oud formaat gelezen, rommel weg");
  ok(Array.isArray(JSON.parse(backupText(true)).trails), "back-up met routes"); ok(!("trails" in JSON.parse(backupText())), "standaard zonder routes");
});
test("Weerknop: bolletje alleen als er iets valt, met 1 druppel, 3 druppels of bliksem", () => {
  const dry = { t: "10:00", pp: 10, mm: 0, code: 1 };
  eq(rainKind({ code: 1, mm: 0, hours: [dry] }), null, "droog: geen bolletje");
  eq(rainKind({ code: 61, mm: 0.2, hours: [dry] }), "light", "lichte regen nu: 1 druppel");
  eq(rainKind({ code: 2, mm: 0, hours: [{ ...dry, pp: 70, mm: 0.6, code: 61 }] }), "light", "lichte regen binnen een uur");
  eq(rainKind({ code: 65, mm: 1, hours: [dry] }), "heavy", "harde regen: 3 druppels");
  eq(rainKind({ code: 3, mm: 0, hours: [{ ...dry, pp: 90, mm: 3.5, code: 63 }] }), "heavy", "3,5 mm in het komende uur: 3 druppels");
  eq(rainKind({ code: 3, mm: 0, hours: [{ ...dry, pp: 40, mm: 0, code: 95 }] }), "storm", "onweer binnen een uur: bliksem");
  eq(rainKind(null), null, "nog geen weer");
});
/* 3.22.0: voorkeursclub (★) en gelijke afstand (advice.js pickClub) */
test("Voorkeursclub: gelijke afstand = meeste loft, ★ wint als hij past, alles ★ = gewone regel", () => {
  const b0 = bag; testBag();
  bag.clubs = bag.clubs.filter(c => !/^[56]-ijzer/.test(c.name)); /* anders foute meting */
  bag.clubs.splice(1, 0, { id: "h5", name: "5-hout", carry: 130, total: 140, brand: "", inBag: true });
  const p = () => pickClub(128, 1), c7 = bag.clubs.find(c => c.name === "7-ijzer"), h5 = bag.clubs.find(c => c.id === "h5");
  eq(p().club.name, "7-ijzer", "zonder ★: ijzer"); eq(p().alt.name, "5-hout", "hout = alt");
  h5.fav = true; eq(p().club.name, "5-hout", "★ op het hout"); ok(p().fav && p().alt === c7, "ijzer = alt");
  bag.clubs.forEach(c => { c.fav = true; }); eq(p().club.name, "7-ijzer", "alles ★");
  bag.clubs.forEach(c => { delete c.fav; }); bag.clubs.find(c => c.name === "Driver").fav = true; eq(p().club.name, "7-ijzer", "★ te ver");
  bag.clubs.find(c => c.name === "9-ijzer").fav = true; eq(pickClub(118, 1).club.name, "8-ijzer", "★ te kort");
  delete bag.clubs.find(c => c.name === "9-ijzer").fav; bag.clubs.find(c => c.name === "8-ijzer").fav = true;
  eq(pickClub(112, 1).club.name, "8-ijzer", "★ 8 m verder past");
  bag = b0;
});
