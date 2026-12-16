/* Mijn Caddy - tests-v314.js
   Tests voor 3.14.0: Strava-route alleen bij de baan, redenen bij clubs die thuis kunnen blijven, hindernissen als uitklapblok,
   Meer (handicap, licht/donker, regels en etiquette), de hole-kiezer in rijen van 9. (Loslaten van de kaart: alleen in de app te testen, daar staat de kaart.) */
"use strict";
test("Route: alleen punten bij de baan en niet sneller dan 25 km/u", () => {
  const h = { line: [P(0, 0), P(400, 0)], green: square(400, 0, 10) };
  ok(trailOk(null, P(200, 250), 0, [h]), "250 m naast de fairway telt");
  ok(!trailOk(null, P(200, 450), 0, [h]), "450 m ernaast (parkeerplaats, thuis) telt niet");
  ok(trailOk(null, P(5000, 0), 0, []), "zonder holes geen controle");
  const last = [...P(0, 0), 0];
  ok(trailOk(last, P(15, 0), 11000, [h]), "lopen: 15 m in 11 s");
  ok(trailOk(last, P(60, 0), 11000, [h]), "golfkarretje: 60 m in 11 s (±20 km/u)");
  ok(!trailOk(last, P(150, 0), 11000, [h]), "auto: 150 m in 11 s (±49 km/u)");
});
test("Tasadvies: bij thuis laten een concrete reden per club", () => {
  testBag(); neutral(); testCourse(9);
  bag.clubs.push({ id: "tx", name: "Hybride", carry: 0, total: 0, brand: "", inBag: true });
  const L = bagAdvice().leave, why = n => (L.find(x => x.c.name === n) || {}).reason || "";
  ok(/langer dan nodig.*8-ijzer/.test(why("Driver")), "Driver: " + why("Driver"));
  ok(/tussen je PW \(100 m\) en 8-ijzer \(120 m\)/.test(why("9-ijzer")), "9-ijzer (10 m verschil is normaal, niet 'hetzelfde'): " + why("9-ijzer"));
  bag.clubs.push({ id: "ty", name: "Gap wedge", carry: 104, total: 106, brand: "", inBag: true });
  const w = (bagAdvice().leave.find(x => x.c.name === "Gap wedge") || {}).reason || "";
  ok(/bijna hetzelfde als je PW/.test(w), "4 m verschil: bijna hetzelfde (" + w + ")");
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
    ok(/data-panel="rules"/.test(h), "regel Regels en etiquette");
    const r = rulesBody();
    ok(/FORE/.test(r) && /golf\.nl\/golfsport\/regels\/etiquette/.test(r) && /randa\.org\/nl-NL/.test(r), "tips en officiële links");
    ok(/target="_blank" rel="noopener"/.test(r), "opent los in Safari");
    eq(t("set.g.play"), "In de baan", "golfterm");
  } finally { setTheme(kt); bag.hcp = kh; }
});
test("Hole-kiezer: rijen van 9, par klein eronder, ronde als lijst en afronden onderaan", () => {
  // holeChanged en roundRunning horen bij het kaartscherm en de rondeflow, die de testpagina niet laadt: dan even nadoen
  const keep = { c: course, h: ui.hole, m: live.holesMode, cc: ui.confirmCourse }, fake = { holeChanged: () => false, roundRunning: () => true };
  const stub = Object.keys(fake).filter(k => typeof globalThis[k] === "undefined"); stub.forEach(k => { globalThis[k] = fake[k]; });
  try {
    testBag(); neutral(); testCourse(9); course.holes = selectedHoles(); Object.assign(course, { flips: {}, gfix: {}, tfix: {} });
    live.holesMode = "baan"; ui.backHole = null; ui.confirmCourse = false;
    const h = holePickHtml();
    ok(/style="--n:9"/.test(h), "9 per rij");
    eq((h.match(/data-gohole=/g) || []).length, 18, "18 holes");
    ok(/<small>3<\/small>/.test(h), "par eronder");
    ok(/class="setrow" data-act="aboutCourse"/.test(h), "Over deze baan als regel in een lijst");
    ok(h.indexOf('data-act="chooser"') < h.indexOf('data-act="roundEnd"'), "afronden onderaan");
  } finally { course = keep.c; ui.hole = keep.h; live.holesMode = keep.m; ui.confirmCourse = keep.cc; stub.forEach(k => { delete globalThis[k]; }); }
});
if (typeof TEST_INFO === "object") Object.assign(TEST_INFO, {
  "Route: alleen punten bij de baan en niet sneller dan 25 km/u": "Start je de ronde thuis of rijd je weg zonder af te ronden, dan komt de autorit niet in je Strava-route. Een golfkarretje telt wel mee.",
  "Tasadvies: bij thuis laten een concrete reden per club": "Bij clubs die thuis kunnen blijven staat waarom: te lang voor deze baan, bijna gelijk aan een club die meegaat, of geen afstand ingevuld.",
  "Hindernissen: uitklapblok in Uitleg bij het advies; de knop Hindernis opent dat blok": "De hindernissen klappen uit zoals de andere blokken. De knop Hindernis en een tik op water of bunker openen precies dat blok.",
  "Meer: handicap, licht/donker als schakelaars, regels en etiquette": "Je handicap pas je altijd aan in Meer. Licht of donker gaat met twee schakelaars, en er is een venster met regels, etiquette en veiligheid.",
  "Hole-kiezer: rijen van 9, par klein eronder, ronde als lijst en afronden onderaan": "Holes 1 t/m 9 op één rij en 10 t/m 18 eronder. De rondeknoppen staan als lijst; afronden staat apart onderaan.",
});
