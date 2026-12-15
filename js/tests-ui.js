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
Object.assign(TEST_INFO, {
  "Talen: taal van het apparaat, ontbrekende tekst eerst in het Engels": "De eerste keer kiest de app de taal van je iPhone als die er is. Ontbreekt een tekst in een taal, dan zie je Engels, en pas daarna Nederlands.",
  "Advies in elke taal: pijl, speelt-als en hindernistips uit gegevens, niet uit tekst": "De pijl bij het mikpunt en de hindernistips komen uit de berekening zelf, zodat ze in elke nieuwe taal blijven werken.",
  "Kaartknoppen: Mikpunt, Spreiding, Kaart wisselt, Wijzig als niets verborgen is": "Staan alle knoppen links of rechts, dan zie je Wijzig in plaats van Meer. Kaart wisselt tussen luchtfoto en kaart; bij batterij sparen alleen kaart.",
  "Uitleg bij het advies: plan bovenaan, de rest uitklapbaar, kaartlegenda": "Bovenaan het plan; waarom, mikpunt, tips, hindernissen en wat je op de kaart ziet klap je uit."
});
