/* Mijn Caddy - changelog.js
   Versiegeschiedenis: tik op "versie …" onderaan Tas (opent als overlay, overlay.js). Nieuwste bovenaan.
   Versie 1 en 2 staan onderaan als samenvatting (ingeklapt). Bij elke nieuwe versie bovenaan een regel toevoegen (zelfde nummer als APP_VERSION in config.js en VERSION in sw.js).
   Elke versie krijgt d: de dag als tekst (bijv. "16 december"); bij een nieuwe dag komt er een kopje met die datum.
   Niet vertaald: de geschiedenis blijft Nederlands. */
"use strict";
const CHANGELOG=[
  {v:"3.5.0",d:"15 december",items:["Klaar voor meer talen: Taal / Language bij Meer opent nu een lijst, elke taal in haar eigen naam. De eerste keer kiest de app de taal van je iPhone. Ontbreekt in een taal een tekst, dan zie je Engels.","Kaartknoppen: Kaart wisselt met één tik tussen luchtfoto en kaart. Mikpunt en Spreiding zijn eigen aan/uit-knoppen; het venster Kaart en lijnen is weg.","Staan al je kaartknoppen links of rechts, dan zie je Wijzig in plaats van Meer. In Wijzig heet de keuze nu Verborgen.","Uitleg bij het advies is opnieuw ingedeeld: bovenaan het plan, daaronder uitklapblokken voor waarom, mikpunt, tips, hindernissen en nieuw: Wat zie je op de kaart?","Onderbalk bij Meer: Volledig of Compact."]},
  {v:"3.4.0",d:"15 december",items:["Strokes Gained in Statistieken: je laatste 10 rondes samen, per onderdeel per 18 holes (afslag, naar de green, rond de green, putten, lang spel), met één zin waar de meeste winst te halen is. Bij putten zelfs per lengte, bijvoorbeeld putten van 3 tot 5 m.","Coach: bij Training deze week staat de oefening voor je zwakste onderdeel bovenaan, nu ook voor korte putts, rond de green en de afslag.","Pas vanaf 2 rondes met genoeg gegevens trekt de app een conclusie; met één ronde zie je alleen de getallen."]},
  {v:"3.3.0",d:"15 december",items:["Strokes Gained (fase 2, deel 1): open een ronde bij Eerdere rondes en je ziet per onderdeel hoeveel slagen je won (+) of verloor (−) ten opzichte van een gemiddelde speler met jouw handicap: afslag, naar de green, rond de green en putten. Staafjes vanuit het midden: rechts winst, links verlies.","Meet je elke slag op een hole en vul je je eerste putt in, dan wordt alles per slag uitgerekend. Anders zie je het totaal per hole, en met je eerste putt ook putten en lang spel. Er wordt niets verzonnen.","Rondes bewaren nu ook de lengte van elke hole vanaf jouw tee. Rondes van vóór deze versie hebben die niet en krijgen daarom nog geen Strokes Gained.","Het rekenmodel is een schatting (geen officiële tabel): de verschillen tussen de onderdelen zeggen meer dan het precieze getal."]},
  {v:"3.2.0",d:"15 december",items:["Hole afronden: na het aantal putts kies je met één tik hoe ver je eerste putt was (1, 2, 3, 5, 8 of 12+ m). Niet verplicht; nog een keer tikken maakt het weer leeg.","Die lengte wordt bewaard bij de hole, in je back-up en in de cloud. Bij Eerdere rondes zie je bij hoeveel holes hij is ingevuld. Daarmee heeft de app alles voor Strokes Gained, ook bij het putten."]},
  {v:"3.1.0",d:"15 december",items:["Uitleg bij het advies met een punt op de kaart: bovenaan staat nu jouw slag naar dat punt, met de club groot (bijv. SW 56), hoe ver het speelt, het mikpunt en wat er daarna nog over is (bijv. nog 42 m naar de vlag: PW). Daaronder het advies van de app als ideale aanpak, om te vergelijken. Eerst stond alleen het mikpunt erbij en leek het 9-ijzer van het advies bij je punt te horen.","Voorlezen volgt je punt: met een punt op de kaart leest de app de club en afstand naar dat punt voor.","Is je bal hier?: kies met één tik hoe je bal ligt (Fairway, Rough, Bunker of Green). De kaart stelt het al voor. Jouw keuze telt voor het clubadvies en wordt bewaard bij je volgende slag, en de kaart overschrijft hem niet meer. Dat geldt ook als je de ligging in Uitleg kiest."]},
  {v:"3.0.0",d:"15 december",items:["Versie 3: elke slag telt. Meet je een slag met Ik sla nu, dan bewaart de app nu ook waar je stond, de ligging (tee, fairway, rough, bunker of green, volgens de kaart of je eigen keuze) en de afstand tot de vlag. Dat is de basis voor Strokes Gained in een volgende versie: zien waar je slagen wint en verliest.","Eerdere rondes blijven precies zoals ze waren. Bij Eerdere rondes staat per ronde hoeveel slagen details hebben, of Zonder slagdetails.","Back-up en cloud hebben nu een versienummer. Back-ups van versie 2 kun je gewoon terugzetten. Gebruik je meer apparaten? Werk ze allemaal bij: een apparaat op versie 2 laat de nieuwe slagdetails weg.","Wat is er nieuw: versie 2 staat nu ook ingeklapt als één overzicht.","Tik op een hindernis op de kaart: de hindernis licht nu één keer op en vervaagt dan, in de lijst en op de kaart."]},
  {v:"2",h:"Versie 2 · 14 en 15 december",items:[ // versie 2 (2.0.0 t/m 2.22.0) samengevat per onderdeel
    ["Kaart en knoppen","Teebox in je tee-kleur en de volgende tee met holenummer en afstand","Kaartknoppen 44 × 44, zelf in te delen onder Meer door te slepen","Hele hole en Groot; zoomen met twee vingers","Zonder bereik toont de kaart vanzelf de getekende 2D-kaart"],
    ["Gele balk","Moet je links of rechts mikken: de meters in een pijlvorm, met een glans als het verandert","Tik op het advies voor de uitleg"],
    ["Hindernissen","Tik in de lijst om de hindernis op de kaart te zien, of op de kaart om hem in de lijst te zien","Bunker, water en green zelf tekenen als ze ontbreken"],
    ["Baangegevens","Per hole zien of par, strokeindex en green van de kaart komen, en ze zelf invullen"],
    ["Ronde en scores","Stableford en spelvormen kloppen bij elk aantal holes","Matchplay en geschatte handicap nauwkeuriger","Gewiste score terugzetten met Herstel"],
    ["Account en privacy","Privacy en gegevens: wat de app bewaart en wat er naar andere diensten gaat","Alles op dit apparaat wissen of je account verwijderen","Ander account op hetzelfde apparaat; uitloggen en wissen"],
    ["Hulp","Welkomstkaart bij de eerste keer","Probleem melden, met de laatste fouten als je dat wilt","Duidelijkere meldingen en grotere raakvlakken voor één hand"],
    ["Engels","De hele app in het Nederlands en het Engels, ook clubnamen, getallen, datums en voorlezen","In het Engels heet de app My Caddy"],
    ["Uiterlijk","Nieuw app-icoon: CADDY","Wat is er nieuw per dag, met ingeklapte overzichten"],
    ["Onder de motorkap","Werkt beter bij zwak bereik","Veiliger bijwerken: overal hetzelfde versienummer","Voorbereid op een echte iPhone-app; minder en overzichtelijker bestanden"]]},
  {v:"1",items:[ // versie 1 (13 en 14 december) samengevat per onderdeel: [kop, subpunten…]
    ["Baan kiezen","Zoeken op naam of plaats, of banen in de buurt via GPS","Holes, greens en hindernissen van OpenStreetMap, met doglegs","Baanblad: starttijd reserveren, recensies, website van de club, je eigen sterren en notitie"],
    ["Holekaart","Luchtfoto of getekende kaart over het hele scherm, met je GPS-positie en afstand tot voor, midden en achter van de green","Tik op een punt voor afstand en club","Mikpunt, windboog en spreidingsovaal","Water en bunkers met carry-afstand","Knoppen op de kaart zelf indelen; Groot voor alleen de kaart"],
    ["Hole corrigeren","Tee en green verplaatsen en de richting omdraaien, onthouden per baan"],
    ["Clubadvies","Rekening met wind, temperatuur en regen","Waarom dit advies? legt het uit; zelf rekenen kan ook zonder kaart","Automatisch voorlezen"],
    ["Green en putten","Vlag en bal plaatsen","Hellingen uit de hoogtekaart (AHN) en puttadvies"],
    ["Weer","Weervenster met de komende uren: regenkans, wind en temperatuur","Regenmelding en onweerswaarschuwing"],
    ["Tas","Je clubs met afstanden","Coach die je slagen bijhoudt"],
    ["Ronde en scorekaart","Holes kiezen, ronde afronden of stoppen","Course rating en slope per tee","Stableford en geschatte handicap volgens WHS"],
    ["Spelvormen","Scores van je flight, matchplay en skins op de scorekaart","Uitleg per spelvorm"],
    ["Strava","Route per ronde als GPX"],
    ["Opslaan en cloud","Werkt zonder internet, veilig opslaan en back-up","Inloggen met een maillink en synchroniseren tussen apparaten"],
    ["Uiterlijk","App-pictogram","Licht, donker of automatisch","Skins","Onderbalk instelbaar in Meer"]]}
];
// Versie 1 en 2 (v:"1", v:"2") zijn elk één samenvatting: een kopje en per onderdeel een punt met subpunten ([kop, subpunten…]).
// Zo'n samenvatting (v is alleen een hoofdnummer: "1", "2") staat ingeklapt: tik op de kop om hem te openen.
// Kop: c.h, anders die van versie 1. Open of dicht onthoudt live.folds (overlay.js), net als bij andere uitklapblokken.
const clItem=t=>Array.isArray(t)?`<li><span><b>${esc(t[0])}</b><ul class="clsub">${t.slice(1).map(s=>`<li>${esc(s)}</li>`).join("")}</ul></span></li>`:`<li><span>${esc(t)}</span></li>`;
function changelogHtml(){
  return`<div class="changelog">
    ${CHANGELOG.map((c,i)=>{const sum=/^\d+$/.test(c.v),day=c.d&&c.d!==(CHANGELOG[i-1]||{}).d,list=`<ul class="tips">${c.items.map(clItem).join("")}</ul>`;
      if(sum)return`<details class="fold clfold" data-fold="cl${esc(c.v)}"${live.folds&&live.folds["cl"+c.v]?" open":""}><summary><h3>${esc(c.h||"Versie 1 · 13 en 14 december")}</h3></summary>${list}</details>`;
      return`${day?`<h3 class="clsep">${esc(c.d)}</h3>`:""}<h3>${esc(versionLabel(c.v))}${c.v===APP_VERSION?" <small>"+t("msg.thisVer")+"</small>":""}</h3>${list}`;}).join("")}</div>`;
}
