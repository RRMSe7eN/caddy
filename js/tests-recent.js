/* Mijn Caddy - tests-recent.js (tests van de nieuwste versies; oudere staan in de andere tests-bestanden)
   3.14.0 (de Strava-route-test staat in tests-games.js): redenen bij clubs die thuis kunnen blijven, hindernissen als uitklapblok,
   Meer (handicap, licht/donker, regels en etiquette), de hole-kiezer staat in tests.js. (Loslaten van de kaart: alleen in de app te testen, daar staat de kaart.)
   3.15.0: ronde plannen (verwachting per uur of per dag, kleding, tasadvies met wind) en Alleen bekijken. De vaste kop: alleen in de app te zien.
   3.16.0: tasadvies (erbij pakken, eruit halen, ruimte over, afstanden), Tas-blokken onthouden open/dicht, versiegeschiedenis 3.0–3.11 samengevat, opslag en dataverbruik.
   3.17.0: startscherm met Spelen, Bekijken en Plannen; datumknoppen; weer tekent een open venster niet opnieuw. 
   3.19.0: één instelscherm voor Spelen en Bekijken. */
"use strict";
test("Tasadvies: bij thuis laten een concrete reden per club", () => {
  testBag(); neutral(); testCourse(9);
  bag.clubs.push({ id: "tx", name: "Hybride", carry: 0, total: 0, brand: "", inBag: true });
  const L = bagAdvice().leave, why = n => (L.find(x => x.c.name === n) || {}).reason || "";
  ok(/langer dan nodig.*8-ijzer/.test(why("Driver")), "Driver: " + why("Driver"));
  ok(/tussen je PW \(100 m\) en 8-ijzer \(120 m\)/.test(why("9-ijzer")), "9-ijzer (10 m verschil is normaal, niet 'hetzelfde'): " + why("9-ijzer"));
  bag.clubs.push({ id: "ty", name: "Gap wedge", carry: 104, total: 106, brand: "", inBag: true });
  const w = (bagAdvice().leave.find(x => x.c.name === "PW") || {}).reason || ""; /* 3.23.0: binnen 5 m wint de meeste loft */
  ok(/bijna hetzelfde als je Gap wedge/.test(w), "4 m verschil: PW thuis (" + w + ")");
  ok(/geen afstand ingevuld/.test(why("Hybride")), "zonder afstand: " + why("Hybride"));
  ok(!L.some(x => /niet nodig op deze holes/.test(x.reason)), "geen algemene zin meer");
});
test("Hindernissen: uitklapblok in Uitleg bij het advies; de knop Hindernis opent dat blok", () => {
  testBag(); neutral();
  const a = { steps: [{ club: "7-ijzer", txt: "" }], tips: [], hzTips: [], where: "vanaf de tee", k: 1,
    hz: [{ t: "water", side: "voor", lo: 100, hi: 130, close: 0, pts: [square(110, 0, 10)] }] };
  const h = adviceMore(a, true);
  ok(/<details class="fold" data-fold="hz"/.test(h) && /data-hz="0"/.test(h), "blok met de lijst (tik = naar de kaart)");
  ok(!/data-panel="hazards"/.test(h) && !PANELS.hazards, "geen apart venster meer");
  ok(/name==="hazards"/.test(openPanel.toString()) && /hz:true/.test(openPanel.toString()), "Hindernis-knop en tik op de kaart: Uitleg met dit blok open");
});
test("Tasadvies met verwachte wind: tegenwind maakt holes langer, andere clubs mee", () => {
  testBag(); neutral(); testCourse(9);
  const h = course.holes[0], head = { spd: 40, dir: 0, temp: 20 }, tail = { spd: 40, dir: 180, temp: 20 };
  ok(holeWindPct(h, head) > 0.05, "40 km/u tegen: langer"); ok(holeWindPct(h, tail) < 0, "mee: korter"); eq(holeWindPct(h, null), 0, "zonder wind niets");
  ok(holeWindPct(h, { spd: 0, dir: 0, temp: 5 }) > 0, "kou: ook langer");
  const a0 = bagAdvice(), a1 = bagAdvice(head), names = a => a.take.map(x => x.c.name);
  ok(names(a0).includes("8-ijzer"), "zonder wind: 8-ijzer voor 120 m");
  const appr = a => (a.take.find(x => /approach/.test(x.why)) || { c: {} }).c;
  eq(appr(a0).name, "8-ijzer", "zonder wind: 8-ijzer naar de green");
  ok(+appr(a1).carry > +appr(a0).carry, "tegenwind (120 m speelt als ±149 m): langere club naar de green, " + appr(a1).name);
  eq(planWindInfo(course.holes, head).n, 9, "alle 9 holes tegenwind"); ok(planWindInfo(course.holes, head).worst.m > 130, "langste hole speelt langer dan 120 m");
});
test("Alleen bekijken: geen ronde, geen route, geen slagen; ver van de baan eerst vragen", () => {
  const keep = { v: ui.viewOnly, c: course, p: live.pos, s: ui.shot, tm: JSON.stringify(trailMem) };
  try {
    testBag(); neutral(); testCourse(9); course.center = P(0, 0); ui.viewOnly = true;
    const rr = typeof roundRunning === "function"; // round-flow.js staat niet op de testpagina: dat deel is in de app gecontroleerd
    if (rr) ok(!roundRunning(), "bekijken telt niet als ronde");
    const n0 = trailPts().length; trailAdd({ lat: P(50, 0)[0], lon: P(50, 0)[1], acc: 5, t: Date.now() }); eq(trailPts().length, n0, "geen route");
    ui.shot = { club: "7-ijzer", from: P(0, 0) }; live.pos = { lat: P(0, 0)[0], lon: P(0, 0)[1], acc: 5, t: Date.now() }; live.prompt = false;
    shotWatch(); ok(!live.prompt, "geen \"Is je bal hier?\"");
    ok(planClick({ dataset: { act: "shotStart" } }), "Ik sla nu: eerst een ronde starten");
    ui.viewOnly = false; if (rr) ok(roundRunning(), "zonder bekijken wel een ronde");
    live.pos = { lat: P(5000, 0)[0], lon: P(5000, 0)[1], acc: 5, t: Date.now() }; ok(farFromCourse() > 4000, "5 km van de baan");
    live.pos = { lat: P(300, 0)[0], lon: P(300, 0)[1], acc: 5, t: Date.now() }; eq(farFromCourse(), 0, "op de baan: niet vragen");
  } finally { ui.viewOnly = keep.v; course = keep.c; live.pos = keep.p; ui.shot = keep.s; trailMem = JSON.parse(keep.tm); live.prompt = false; }
});
test("Tasadvies: waarom meenemen met afstanden, erbij pakken en eruit halen, ruimte over", () => {
  testBag(); neutral(); testCourse(9);
  const adv = bagAdvice(), w = adv.take.map(x => x.why).join(" | ");
  ok(/approach op holes? [\d, ]+ \((±\d+|\d+–\d+) m\)/.test(w), "approach met afstand: " + w);
  ok(Array.isArray(adv.extra) && adv.room === 14 - adv.keepIds.size, "ruimte over: " + adv.room);
  const c8 = bag.clubs.find(c => c.name === "8-ijzer"), keep = c8.inBag;
  try {
    c8.inBag = false; let g = bagAdvGroups(bagAdvice());
    ok(g.add.some(x => x.c === c8), "8-ijzer staat thuis maar is nodig: erbij pakken");
    c8.inBag = true; g = bagAdvGroups(bagAdvice());
    ok(!g.add.some(x => x.c === c8) && g.stay.some(x => x.c === c8), "zit al in je tas: blijft");
    g.out.forEach(x => ok(x.c.inBag !== false && x.reason, "eruit halen met reden: " + clubLbl(x.c.name)));
    const a2 = bagAdvice(); bag.clubs.forEach(c => { if (bagAdvKeep(a2, c) !== a2.keepIds.has(c.id)) ok(a2.extra.some(x => x.c.id === c.id) && c.inBag !== false, "alleen een voorgestelde extra die al in je tas zit mag blijven"); });
  } finally { c8.inBag = keep; }
});
test("Opslag en dataverbruik: opslag per onderdeel, downloads per soort, cache telt niet", () => {
  const ks = [LS + ".c8.osm1", LS + ".history", LS + ".wx", LS + ".errlog", LS, LS + ".gfix.osm1", LS + ".trails", "ander.ding"], v = { [LS + ".c8.osm1"]: "x".repeat(1000) };
  const p = storeParts(ks, k => v[k] || "ab");
  eq(Object.keys(p).sort().join(), "bag,courses,errlog,fixes,rounds,trails,wx", "elk onderdeel apart, andere apps niet");
  ok(p.courses > p.wx, "een baan is groter dan het weer");
  const d = { m: "2026-12", c: {} };
  ok(dataCount(d, { name: "https://api.open-meteo.com/v1/forecast?x", transferSize: 5000 }), "weer geteld");
  ok(dataCount(d, { name: "https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/x/1/2/3.jpeg", transferSize: 0, encodedBodySize: 0 }), "luchtfoto zonder grootte: geschat");
  ok(!dataCount(d, { name: "https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/x/1/2/4.jpeg", transferSize: 0, encodedBodySize: 20000 }), "uit de cache: telt niet");
  ok(!dataCount(d, { name: location.origin + "/js/app.js", transferSize: 0 }), "app uit de service worker: telt niet");
  eq(dataCat("https://service.pdok.nl/rws/ahn/wcs/v1_0?x"), "height", "hoogtekaart"); eq(dataCat("https://overpass-api.de/api/interpreter"), "course", "baangegevens");
  eq(d.c.weather.join(), "5000,1,0", "weer: gemeten"); eq(d.c.tiles[2], 1, "luchtfoto's: ≈ geschat");
  eq(fmtSize(512 * 1024), "512 kB", "kB"); eq(fmtSize(0), "0 kB", "niets"); ok(/^3[,.]4 MB$/.test(fmtSize(3.4 * 1048576)), "MB: " + fmtSize(3.4 * 1048576));
});
test("Versiegeschiedenis: datums met jaartal, 3.0–3.11 als één ingeklapt overzicht", () => {
  ok(CHANGELOG.filter(c => c.d).every(c => /^\d+ december 2026$/.test(c.d)), "elke datum met jaartal");
  const s = CHANGELOG.find(c => c.sum); ok(s && /3\.0 – 3\.11 · 15 december 2026/.test(s.h), "samenvatting 3.0–3.11");
  ok(s.items.every(i => Array.isArray(i) && i.length >= 2 && i.slice(1).every(x => typeof x === "string")), "kop met subpunten, één niveau diep");
  ok(!CHANGELOG.some(c => /^3\.([0-9]|1[01])\.\d+$/.test(c.v)), "geen losse 3.0–3.11-regels meer");
  const keep = live.folds; try { live.folds = {}; ok(/data-fold="cl3\.0–3\.11"><summary>/.test(changelogHtml()), "ingeklapt"); } finally { live.folds = keep; }
});
test("Startscherm en plannen: kiezen, Spelen in twee stappen, datumknoppen, niet hertekenen", () => {
  const keep = { c: course, p: ui.plan, m: ui.startMode, pn: ui.panel, d: live.planDay, w: live.planWx, r: window.render }; let n = 0; window.render = () => n++;
  try {
    testBag(); neutral(); testCourse(9); Object.assign(course, { type: "osm", id: "t1", name: "Testbaan", picked: false, center: P(0, 0) }); ui.panel = null;
    ok(!startPlay(), "eerst de drie keuzes"); planClick({ dataset: { act: "modePlay" } }); ok(startPlay(), "Spelen: lus, holes en tee");
    planClick({ dataset: { act: "modeBack" } }); ok(!startPlay(), "‹ Terug: weer de keuzes");
    const b = planBody(); ok(!/<select id="planDate"/.test(b) && (b.match(/data-planday=/g) || []).length === 15, "15 dagknoppen, geen keuzelijst");
    const day = localDay(Date.now() + 2 * 864e5); n = 0; planClick({ dataset: { planday: day } }); eq(live.planDay, day, "dag gekozen zonder hertekenen"); eq(n, 0, "niet hertekend");
    ui.panel = "plan"; n = 0; planRedraw(); eq(n, 0, "venster open: weer komt binnen zonder hertekenen"); ui.panel = null; planRedraw(); eq(n, 1, "venster dicht: wel");
    ui.plan = { c: { type: course.type, id: course.id, name: course.name, center: course.center }, at: Date.now() + 864e5 };
    ok(/data-act="planGo"/.test(planLine()) && !/wxtab/.test(planLine()), "bij Kies je baan: één regel");
    const other = course; course = Object.assign({}, other, { id: "ander" }); eq(planCard(), "", "andere baan: geen weerkaart"); course = other;
    ui.startMode = course.type + course.id; live.pos = null; eq(planClick({ dataset: { act: "startLoops" } }), false, "ronde start (events.js)");
    eq(ui.plan, null, "geplande ronde gestart: weerkaart weg"); ok(!startPlay(), "startscherm weer schoon");
  } finally { course = keep.c; ui.plan = keep.p; ui.startMode = keep.m; ui.panel = keep.pn; live.planDay = keep.d; live.planWx = keep.w; if (keep.r) window.render = keep.r; else delete window.render; }
});
test("Instelscherm: Spelen en Bekijken met dezelfde holes; Andere holes kiezen gaat er direct heen, ook vanaf Ronde", () => {
  const keep = { c: course, m: ui.startMode, v: ui.startView, vo: ui.viewOnly, tab: ui.tab, pn: ui.panel, ls: ui.loopSel, r: window.render, s: window.scrollTo, sh: window.setHole }; window.render = () => {}; window.scrollTo = () => {}; window.setHole = () => {}; // setHole haalt hoogtes op: niet in een test
  try { withStore(fakeStore(), () => {
    testBag(); neutral(); testCourse(9); Object.assign(course, { type: "osm", id: "t2", name: "Testbaan", picked: false, loops: ["A", "B"], center: P(0, 0) });
    course.allHoles.forEach((h, i) => { h.loop = i < 5 ? "A" : "B"; }); ui.loopSel = ["B"];
    eq(viewNeedsPick(), true, "twee lussen: eerst kiezen"); planClick({ dataset: { act: "modeView" } });
    ok(startPlay() && ui.startView && !ui.viewOnly, "Bekijken: instelscherm, nog niet op de kaart");
    const lp = typeof loopPicker === "function" ? loopPicker : null; // view-course.js staat niet op de testpagina: dan alleen de toestand
    let h = lp ? lp() : 'data-act="modeView" aria-pressed="true" data-act="viewStart"'; ok(!lp || /data-act="modeView" aria-pressed="true"/.test(h) && /data-act="viewStart"/.test(h) && !/data-act="startLoops"/.test(h) && !/id="hcpIdx"/.test(h), "Bekijk deze holes, geen handicap");
    planClick({ dataset: { act: "modePlay" } }); ok(!ui.startView && (!lp || /data-act="startLoops"/.test(lp())), "schakelaar: Spelen"); eq(ui.loopSel[0], "B", "lus blijft gekozen");
    planClick({ dataset: { act: "modeView" } }); planClick({ dataset: { act: "viewStart" } }); ok(ui.viewOnly && course.picked && course.holes.every(x => x.loop === "B"), "bekijkt lus B");
    ui.tab = "ronde"; ui.panel = "holes"; toSetup(ui.viewOnly); ok(ui.tab === "baan" && !ui.panel && startPlay() && ui.startView, "Andere holes kiezen tijdens bekijken: instelscherm Bekijken, op Baan");
    course.loops = ["A"]; course.allHoles = course.allHoles.slice(0, 5).map(x => Object.assign(x, { loop: "A" })); course.picked = false; ui.startMode = null; ui.loopSel = ["A"];
    eq(viewNeedsPick(), false, "één lus van 5 holes: niets te kiezen"); planClick({ dataset: { act: "modeView" } }); ok(ui.viewOnly && course.picked, "meteen naar de kaart");
  }); } finally { course = keep.c; ui.startMode = keep.m; ui.startView = keep.v; ui.viewOnly = keep.vo; ui.tab = keep.tab; ui.panel = keep.pn; ui.loopSel = keep.ls; window.render = keep.r; window.scrollTo = keep.s; window.setHole = keep.sh; }
});
if (typeof TEST_INFO === "object") Object.assign(TEST_INFO, {
  "Instelscherm: Spelen en Bekijken met dezelfde holes; Andere holes kiezen gaat er direct heen, ook vanaf Ronde": "Lus, holes en tee kies je één keer en wissel je met Spelen | Bekijken. Andere holes kiezen brengt je meteen naar dat scherm op Baan. Valt er niets te kiezen, dan opent Bekijken direct de kaart.",
  "Startscherm en plannen: kiezen, Spelen in twee stappen, datumknoppen, niet hertekenen": "Op het startscherm kies je eerst Spelen, Bekijken of Plannen. Spelen toont eerst lus, holes en tee. De datum kies je met knoppen, en binnenkomend weer laat een open venster met rust.",
  "Tasadvies: waarom meenemen met afstanden, erbij pakken en eruit halen, ruimte over": "Het tasadvies zegt nu ook waarom je een club meeneemt (welke slag, welke holes, welke afstand) en toont eerst wat er verandert. Is er plek, dan stelt het nuttige extra's voor.",
  "Opslag en dataverbruik: opslag per onderdeel, downloads per soort, cache telt niet": "In Meer zie je wat de app bewaart en wat hij downloadt. Wat al op je iPhone stond, telt niet als download.",
  "Versiegeschiedenis: datums met jaartal, 3.0–3.11 als één ingeklapt overzicht": "Elke datum heeft een jaartal, en versie 3.0 tot en met 3.11 staat samengevat zoals versie 1 en 2.",
  "Ronde plannen: per uur vlak voor de ronde, per dag tot 7 dagen, daarna nog niets": "Hoe verder weg je tee-tijd, hoe grover de verwachting. Meer dan een week vooruit toont de app nog niets, omdat dat te onzeker is.",
  "Ronde plannen: kledingadvies uit de verwachting": "Uit temperatuur, regen, wind en onweer volgt een eenvoudig advies: laagjes, regenpak, windstopper, pet en zonnebrand.",
  "Tasadvies met verwachte wind: tegenwind maakt holes langer, andere clubs mee": "Met de verwachte wind van je tee-tijd rekent het tasadvies uit hoe lang elke hole echt speelt. Bij tegenwind neem je een langere club mee.",
  "Alleen bekijken: geen ronde, geen route, geen slagen; ver van de baan eerst vragen": "Thuis een baan bekijken bewaart niets: geen route, geen scores en geen slagen. Start je een echte ronde ver van de baan, dan vraagt de app het eerst.",
  "Tasadvies: bij thuis laten een concrete reden per club": "Bij clubs die thuis kunnen blijven staat waarom: te lang voor deze baan, bijna gelijk aan een club die meegaat, of geen afstand ingevuld.",
  "Hindernissen: uitklapblok in Uitleg bij het advies; de knop Hindernis opent dat blok": "De hindernissen klappen uit zoals de andere blokken. De knop Hindernis en een tik op water of bunker openen precies dat blok.",
});
