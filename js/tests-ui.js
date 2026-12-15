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
  eq(mapViews(false).join(","), "photo,map", "luchtfoto en kaart");
  eq(mapViews(true).join(","), "map", "batterij sparen: geen luchtfoto");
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
  eq((h.match(/class="lgsw"/g) || []).length, 5, "vijf lijnen uitgelegd");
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
Object.assign(TEST_INFO, {
  "Rondleidingen: elke stap heeft tekst in elke taal, stappen zonder onderdeel worden overgeslagen": "Elke rondleiding heeft voor elke stap een tekst in elke taal. Staat een onderdeel er (nog) niet, dan slaat de rondleiding die stap over.",
  "Grijze knop zegt waarom: Ik sla nu zonder vers GPS": "Tik je op een grijze Ik sla nu, dan zegt een korte melding waarom: GPS uit, nog zoeken, geen toestemming of geen vers signaal.",
  "Talen: taal van het apparaat, ontbrekende tekst eerst in het Engels": "De eerste keer kiest de app de taal van je iPhone als die er is. Ontbreekt een tekst in een taal, dan zie je Engels, en pas daarna Nederlands.",
  "Advies in elke taal: pijl, speelt-als en hindernistips uit gegevens, niet uit tekst": "De pijl bij het mikpunt en de hindernistips komen uit de berekening zelf, zodat ze in elke nieuwe taal blijven werken.",
  "Kaartknoppen: Mikpunt, Spreiding, Kaart wisselt, Wijzig als niets verborgen is": "Staan alle knoppen links of rechts, dan zie je Wijzig in plaats van Meer. Kaart wisselt tussen luchtfoto en kaart; bij batterij sparen alleen kaart.",
  "Uitleg bij het advies: plan bovenaan, de rest uitklapbaar, kaartlegenda": "Bovenaan het plan; waarom, mikpunt, tips, hindernissen en wat je op de kaart ziet klap je uit."
});
