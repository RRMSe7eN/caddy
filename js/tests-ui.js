/* Mijn Caddy - tests-ui.js
   Tests voor meer talen (apparaattaal, terugval via Engels, advies zonder tekstherkenning), de kaartknoppen
   (Mikpunt, Spreiding, Kaart wisselt, Wijzig als niets verborgen is) en de indeling van Uitleg bij het advies.
   Staat na tests-info-b.js, zodat de uitleg per test hier ook kan (TEST_INFO). */
"use strict";
test("Talen: taal van het apparaat, ontbrekende tekst eerst in het Engels", () => {
  eq(langFromDevice(["de-DE", "en-US"]), "en", "Duits onbekend: Engels");
  eq(langFromDevice(["nl-BE"]), "nl", "Vlaams: Nederlands");
  eq(langFromDevice(["fr-FR"]), null, "onbekend: niets (dan Nederlands)");
  LANGS.zz = { name: "Test", locale: "nl-NL", voice: "nl-NL" };
  I18N.zz = { "t.a": "Z" }; I18N.en["t.b"] = "English"; I18N.nl["t.b"] = "Nederlands"; I18N.nl["t.c"] = "Alleen NL";
  try {
    eq(tIn("zz", "t.a"), "Z", "eigen taal");
    eq(tIn("zz", "t.b"), "English", "ontbreekt: Engels");
    eq(tIn("zz", "t.c"), "Alleen NL", "ook geen Engels: Nederlands");
    eq(tIn("en", "t.c"), "Alleen NL", "Engels zelf: Nederlands");
  } finally {
    delete LANGS.zz; delete I18N.zz; delete I18N.en["t.b"]; delete I18N.nl["t.b"]; delete I18N.nl["t.c"];
    ["zz:t.b", "zz:t.c", "en:t.c"].forEach(k => I18N_MISSING.delete(k));
  }
});
test("Advies in elke taal: pijl, speelt-als en hindernistips uit gegevens, niet uit tekst", () => {
  const m = { shift: -4.4, drift: 0, strat: 0, spread: 0 }, x = aimText(m, "pin");
  eq(JSON.stringify(aimSide(x)), '{"m":4,"dir":"L"}', "mikpunt 4 m links");
  eq(aimSide(aimText({ shift: 0.3, drift: 0, strat: 0, spread: 0 }, "pin")), null, "recht: geen pijl");
  ok(shortAim(x).endsWith("←"), "korte mikregel met pijl");
  const tp = adviceTips(["Eigen tip", "Water op 100 m"], ["Water op 100 m"]);
  eq(tp.own.join("|") + " / " + tp.hz, "Eigen tip / 1", "opsomming herkend via lijst");
});
test("Kaartknoppen: Mikpunt, Spreiding, Kaart wisselt, Wijzig als niets verborgen is", () => {
  const ms = ui.mapStyle, ts = ui.toolSides, bt = ui.beta; ui.beta = {};
  eq(mapViews(false).join(","), "map,photo", "kaart en satelliet; POV pas met bèta");
  ui.mapStyle = "persp"; eq(mapViewNow() + perspOn(), "mapfalse", "POV gekozen maar bèta uit: gewoon de kaart");
  ui.beta = { pov: true }; eq(mapViews(false).join(","), "map,photo,persp", "bèta aan: Kaart, Satelliet, POV"); eq(mapViews(true).join(","), "map,persp", "batterij sparen: geen satelliet");
  ui.toolSides = { L: ["layers"], R: [] }; const lab = toolCol("L", {}, null); ui.mapStyle = ms; ui.toolSides = ts; ui.beta = bt;
  ok(/<small>POV</.test(lab), "knop POV past op één regel");
  const keep = ui.toolSides, keepO = ui.toolsOpen;
  try {
    ui.toolsOpen = false;
    ui.toolSides = { L: ["layers", "aim", "spread", "calc"], R: ["green", "hazards", "note"] };
    let h = mapToolsHtml({}, null);
    ok(h.includes('data-panel="tools"') && !h.includes("toolsToggle"), "alles links/rechts: Wijzig in plaats van Meer");
    const lc = toolCol("L", {}, null); ok(lc.includes('data-act="layerA"') && lc.includes('data-act="layerS"') && lc.includes('data-act="mapView"'), "links: Mikpunt, Spreiding en Kaart als knop");
    ui.toolSides = { L: ["layers"], R: [] };
    h = mapToolsHtml({}, null);
    ok(h.includes("toolsToggle") && !h.includes('data-panel="tools"'), "iets verborgen: Meer (Wijzig zit eronder)");
    ok(toolsBody().includes(t("tool.hidden")), "keuze heet Verborgen");
  } finally { ui.toolSides = keep; ui.toolsOpen = keepO; }
});
test("Uitleg bij het advies: plan bovenaan, de rest uitklapbaar, kaartlegenda", () => {
  const a = { steps: [{ lbl: "Afslag", club: "Driver", txt: "220 m" }], tips: ["Eigen tip", "Water"], hzTips: ["Water"],
    why: null, aim: null, onHole: false, hz: [{ lo: 80, hi: 100, side: "voor" }], d: 300, pin: false };
  const h = adviceMore(a);
  ok(h.indexOf('class="plan"') < h.indexOf('data-fold="tips"'), "plan eerst");
  ok(h.includes('data-panel="hazards"') && h.includes('data-fold="map"'), "hindernissen en kaartlegenda");
  eq((h.match(/class="lgsw"/g) || []).length, 7, "zeven onderdelen uitgelegd (met stipjes en verschoven mikpunt)");
});
test("Grijze knop zegt waarom: Ik sla nu zonder vers GPS", () => {
  const now = 1e6;
  eq(goWhy({ t: now - 5000 }, now, null, true), null, "verse meting: knop werkt");
  eq(goWhy(null, now, null, false).join(","), "go.off,go.offSub", "GPS uit");
  eq(goWhy(null, now, null, true)[0], "go.wait", "GPS zoekt nog");
  eq(goWhy(null, now, "gps.denied", false)[0], "gps.denied", "Safari mag niet");
  eq(goWhy({ t: now - 90000 }, now, null, true)[0], "go.stale", "meting ouder dan een minuut");
  eq(goWhy(null, now, "gps.noSignal", true)[0], "go.stale", "geen signaal");
  const a = offAttr("go.off", "go.offSub");
  ok(a.includes('aria-disabled="true"') && a.includes('data-why="go.off"') && !a.includes(" disabled"), "reageert wel (geen echte disabled)");
});
test("Rondleidingen: elke stap heeft tekst in elke taal, stappen zonder onderdeel worden overgeslagen", () => {
  const miss = tourKeys().filter(k => Object.keys(LANGS).some(l => I18N[l] && I18N[l][k] == null));
  eq(miss.join(","), "", "alle teksten aanwezig");
  ok(TOURS.every(T => T.steps.every(s => s.c || /^[#.\[]/.test(s.sel))), "doelen zijn vaste kenmerken (id, klasse, data-…)");
  const st = [{ sel: "a" }, { sel: "b" }, { c: 1 }, { sel: "d" }], has = j => j !== 1;
  eq(tourStep(st, 0, 1, has), 2, "ontbrekend onderdeel overgeslagen");
  eq(tourStep(st, 3, 1, has), 4, "na de laatste: klaar");
  eq(tourStep(st, 2, -1, has), 0, "terug slaat ook over");
  eq(tourStep(st, 0, -1, has), -1, "vóór het begin");
  eq(tourDoneList(["intro", "intro", "xx"], "bag").join(","), "intro,bag", "gedaan: geen dubbele of onbekende");
  const keep = ui.tourDone; ui.tourDone = ["bag"];
  try { const h = toursBody(); eq((h.match(/data-act="tour"/g) || []).length, TOURS.length, "lijst met alle rondleidingen"); ok(/✓ /.test(h), "✓ bij gedaan"); }
  finally { ui.tourDone = keep; }
});
test("Meer: zes groepen in eigen vlakken, schakelaars in de lijst, geen venster Voorlezen", () => {
  const keep = { a: ui.speakAuto, s: ui.saver };
  try {
    ui.speakAuto = false; ui.saver = true;
    const h = settingsCard();
    eq((h.match(/class="setgrp"/g) || []).length, 6, "zes kopjes");
    eq((h.match(/class="card setcard"/g) || []).length, 6, "elke groep een eigen vlak (ook Bèta)");
    ok(/data-beta="pov" role="switch"/.test(h) && /data-act="trailFine" role="switch"/.test(h), "schakelaars POV (bèta) en Strava-route nauwkeurig");
    ok(/<h2 class="vh">/.test(h), "titel Instellingen alleen voor VoiceOver");
    ok(/data-act="navStyle" data-val="labels" role="switch" aria-checked="false"/.test(h), "onderbalk compact is een schakelaar (uit)");
    ok(/data-saver="1" role="switch" aria-checked="true"/.test(h), "batterij sparen is een schakelaar die aan staat");
    ok(!/data-panel="speak"/.test(h) && !PANELS.speak, "geen apart venster voor voorlezen");
    ok(!/data-act="speakShort"/.test(h), "kort voorlezen pas zichtbaar als voorlezen aan staat");
    ["account", "tools", "lang", "skin", "storage", "backup", "privacy", "tours", "changelog"].forEach(p => ok(h.includes(`data-panel="${p}"`), "regel " + p));
    const order = ["account", "tools", "lang", "storage", "tours"].map(p => h.indexOf(`data-panel="${p}"`));
    ok(order.every((v, i) => !i || v > order[i - 1]), "volgorde: account, op de baan, weergave, gegevens, hulp");
    ok(tourOf("more").steps.every(s => !s.sel || h.includes(s.sel.replace(/^\[|\]$/g, "").split("=")[0])), "rondleiding Instellingen vindt elk onderdeel");
  } finally { ui.speakAuto = keep.a; ui.saver = keep.s; }
});
test("Slimste mikpunt (Monte Carlo): weg van water, op de vlag als niets in de weg ligt", () => {
  const P = (x, y) => [52 + y / 111320, 5 + x / (111320 * Math.cos(52 * DEG))];
  const sq = (x, y, w, h) => [P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h)];
  const from = P(0, 0), pin = P(0, 140), green = sq(-12, 128, 24, 24), est = { own: false, n: 0, a: 9.8, b: 11.2 };
  const fw = { t: "fairway", pts: sq(-15, 0, 30, 125) };
  const base = { from, pin, green, sp: est, hcp: 18, band: 0 };
  const waterR = aimBest({ ...base, feats: [fw, { t: "water", pts: sq(13, 110, 30, 60) }] });
  const waterL = aimBest({ ...base, feats: [fw, { t: "water", pts: sq(-43, 110, 30, 60) }] });
  const none = aimBest({ ...base, feats: [fw] });
  ok(waterR && waterR.x < 0, "water rechts: links van de vlag landen (" + (waterR && waterR.x) + " m)");
  ok(waterL && waterL.x > 0, "water links: rechts van de vlag landen");
  eq(waterR.x, -waterL.x, "gespiegeld = even ver de andere kant op");
  ok(waterR.best.water < waterR.mid.water && waterR.best.e < waterR.mid.e, "minder water en minder slagen dan op de vlag");
  eq(none.x, 0, "geen hindernis: op de vlag");
  eq(aimBest({ ...base, feats: [fw, { t: "water", pts: sq(13, 110, 30, 60) }] }).x, waterR.x, "zelfde situatie = zelfde mikpunt (vaste ballen)");
  const tight = aimBest({ ...base, sp: { own: true, n: 12, a: 4, b: 4 }, feats: [fw, { t: "water", pts: sq(13, 110, 30, 60) }] });
  ok(Math.abs(tight.x) <= Math.abs(waterR.x) && tight.own, "rechte slagen (eigen spreiding): minder ver opzij nodig");
  ok(abSigma(est, 30, 0).sl > abSigma(est, 5, 0).sl, "geschatte spreiding groeit met de handicap");
  eq(aimBest({ ...base, green: null, feats: [fw] }), null, "geen green op de kaart: geen berekening (oude vuistregel)");
  const cmp = abCompare(waterR);
  eq(cmp.length, 3, "uitleg: links, midden, rechts"); eq(cmp.filter(q => q.chosen).length, 1, "één gekozen mikpunt");
  const h = mcFold(waterR, "");
  ok(/data-fold="mc"/.test(h) && (h.match(/<tr/g) || []).length === 4 && /✓/.test(h), "uitklapblok met tabel en ✓");
  eq(mcFold(none, ""), "", "niets bij de green: geen uitklapblok");
  const t0 = performance.now(); abZ = null; aimBest({ ...base, feats: [fw, { t: "water", pts: sq(13, 110, 30, 60) }] });
  ok(performance.now() - t0 < 300, "snel genoeg (" + Math.round(performance.now() - t0) + " ms)");
});
test("Slimste afslag (Monte Carlo): hybride als de driver in het water komt, weg van water opzij", () => {
  const P = (x, y) => [52 + y / 111320, 5 + x / (111320 * Math.cos(52 * DEG))];
  const sq = (x, y, w, h) => [P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h)];
  const est = d => ({ own: false, n: 0, a: 0.07 * d, b: 0.08 * d });
  const clubs = [["Driver", 230], ["Hybride 4", 190], ["7-ijzer", 140]].map(([name, d]) => ({ name, d, sp: est(d) }));
  const path = [P(0, 0), P(0, 360)], fw = { t: "fairway", pts: sq(-15, 20, 30, 320) }, green = sq(-12, 350, 24, 24);
  const base = { path, to: P(0, 362), green, clubs, hcp: 18 };
  const cross = teeBest({ ...base, feats: [fw, { t: "water", pts: sq(-60, 205, 120, 35) }] });
  eq(cross.pick, "Hybride 4", "water dwars op 205–240 m: hybride blijft ervoor");
  ok(cross.first.water > 0.3 && cross.best.water < 0.1, "driver vaak in het water, hybride zelden");
  const none = teeBest({ ...base, feats: [fw] });
  eq(none.pick, "Driver", "niets in de weg: driver (verder = minder slagen)"); eq(none.x, 0, "en op de lijn");
  const sideR = teeBest({ ...base, feats: [fw, { t: "water", pts: sq(16, 150, 50, 130) }] });
  const sideL = teeBest({ ...base, feats: [fw, { t: "water", pts: sq(-66, 150, 50, 130) }] });
  ok(sideR.x < 0 || sideR.pick !== "Driver", "water rechts: links mikken of korter");
  eq(sideR.x, -sideL.x, "gespiegeld"); eq(sideR.pick, sideL.pick, "zelfde club gespiegeld");
  ok(sideR.best.water < sideR.rows[0].water || sideR.best.e < sideR.rows[0].e + 1e-9, "minder water of minder slagen");
  const h = teeFold(cross, "");
  ok(/data-fold="mct"/.test(h) && (h.match(/<tr/g) || []).length === 4 && /✓/.test(h), "uitklapblok met club, mikpunt en ✓");
  eq(teeFold(none, ""), "", "niets te kiezen: geen uitklapblok");
  eq(teeBest({ ...base, clubs: [] }), null, "geen clubs: geen berekening");
});
test("Kaartscherm: hoogte klopt ook als de pagina nog vastgezet of gescrold is (rondleiding vanuit Meer)", () => {
  const box = document.createElement("div"), p = document.createElement("div"), b = document.body;
  box.style.cssText = "position:absolute;left:0;top:0;width:10px;height:10px;visibility:hidden";
  p.id = "play"; box.appendChild(p);
  const had = b.classList.contains("locked"), oldTop = b.style.top, oldPlaying = b.classList.contains("playing"), oldR = live.refitting, oldK = live.playKey;
  live.refitting = true; // niet opnieuw tekenen (render bestaat hier niet)
  const tabs = document.querySelector("nav.tabs"), want = Math.max(320, Math.round(innerHeight - p.offsetTop - (tabs ? tabs.offsetHeight : 0)));
  try {
    b.prepend(box); fitPlay(); const free = p.style.height;
    b.style.position = "fixed"; b.style.width = "100%"; b.style.top = "-800px"; b.classList.add("locked"); fitPlay(); const locked = p.style.height;
    eq(free, want + "px", "zonder vastzetten");
    eq(locked, free, "vastgezet met 800 px gescrold: zelfde hoogte (was 800 px te hoog)");
  } finally { box.remove(); b.classList.toggle("locked", had); b.style.top = oldTop; b.style.position = ""; b.style.width = ""; b.classList.toggle("playing", oldPlaying); live.refitting = oldR; live.playKey = oldK; }
});
Object.assign(TEST_INFO, {
  "Slimste afslag (Monte Carlo): hybride als de driver in het water komt, weg van water opzij": "Bij de afslag en lange slagen vergelijkt de app per club en mikpunt 300 denkbeeldige ballen. Ligt er water op driverafstand, dan wint een kortere club; water opzij betekent de andere kant op mikken.",
  "Slimste mikpunt (Monte Carlo): weg van water, op de vlag als niets in de weg ligt": "Bij de approach slaat de app in gedachten 300 ballen per mikpunt met jouw spreiding en kiest de plek met de minste verwachte slagen. Ligt er water naast de green, dan mik je de andere kant op; ligt er niets, dan op de vlag.",
  "Meer: zes groepen in eigen vlakken, schakelaars in de lijst, geen venster Voorlezen": "Meer is ingedeeld in vlakken: Account, Op de baan, Weergave, Gegevens, Bèta en Hulp en info. Aan/uit zet je direct in de lijst; regels met › openen een venster.",
  "Rondleidingen: elke stap heeft tekst in elke taal, stappen zonder onderdeel worden overgeslagen": "Elke rondleiding heeft voor elke stap een tekst in elke taal. Staat een onderdeel er (nog) niet, dan slaat de rondleiding die stap over.",
  "Grijze knop zegt waarom: Ik sla nu zonder vers GPS": "Tik je op een grijze Ik sla nu, dan zegt een korte melding waarom: GPS uit, nog zoeken, geen toestemming of geen vers signaal.",
  "Talen: taal van het apparaat, ontbrekende tekst eerst in het Engels": "De eerste keer kiest de app de taal van je iPhone als die er is. Ontbreekt een tekst in een taal, dan zie je Engels, en pas daarna Nederlands.",
  "Advies in elke taal: pijl, speelt-als en hindernistips uit gegevens, niet uit tekst": "De pijl bij het mikpunt en de hindernistips komen uit de berekening zelf, zodat ze in elke nieuwe taal blijven werken.",
  "Kaartknoppen: Mikpunt, Spreiding, Kaart wisselt, Wijzig als niets verborgen is": "Staan alle knoppen links of rechts, dan zie je Wijzig in plaats van Meer. De kaartknop wisselt tussen Kaart, Satelliet en (met bèta aan) POV; bij batterij sparen zonder Satelliet.",
  "Uitleg bij het advies: plan bovenaan, de rest uitklapbaar, kaartlegenda": "Bovenaan het plan; waarom, mikpunt, tips, hindernissen en wat je op de kaart ziet klap je uit.",
  "Kaartscherm: hoogte klopt ook als de pagina nog vastgezet of gescrold is (rondleiding vanuit Meer)": "Start je een rondleiding vanaf een omlaag gescrolde pagina, dan past het kaartscherm toch precies boven de onderbalk en zie je de gele kaart meteen."
});
