/* Mijn Caddy - changelog.js
   Versiegeschiedenis: tik op "versie …" onderaan Tas (opent als overlay, overlay.js). Nieuwste bovenaan.
   Bij elke nieuwe versie hier een regel toevoegen (zelfde nummer als APP_VERSION in config.js en VERSION in sw.js). */
"use strict";
const CHANGELOG=[
  {v:"2.0.3",items:["Kaart: de teebox heeft nu je tee-kleur (wit, geel, blauw, rood …) en geen holenummer meer, zodat je GPS-stip er niets meer van afdekt. Het holenummer staat bovenaan."]},
  {v:"2.0.2",items:["GPS-knop nog smaller: ±1 t/m ±9, en daarboven alleen 9+.","Knoppen linksonder op de kaart (Groot, +, −) zijn even breed als de knoppen erboven."]},
  {v:"2.0.1",items:["Kaart: geen tekst meer bij de spreidingsovaal, zodat de vlag altijd zichtbaar is. Gestippeld = geschat, doorgetrokken = uit je eigen slagen (uitleg in Kaart).","Gele balk: het pijltje voor links of rechts is vet en iets groter."]},
  {v:"2.0.0",items:["Nieuwe versienummers: dit is v2.0. Alles hiervoor telt als versie 1. Vanaf nu: v2.1 bij een nieuwe functie, v2.0.1 bij een kleine verbetering of oplossing, v3.0 bij een grote verandering."]},
  {v:"2026.12.14-57",items:["GPS-knop smaller. De knop Groot heet bij groot scherm Klein.","Kaart: Geschatte spreiding staat nu boven de ovaal en is beter leesbaar; de bronvermelding van de luchtfoto is kleiner en zonder donker vlak.","Gele balk korter: mik 5 m ← of → in plaats van links/rechts, zodat hij op één regel past.","Scorekaart: de spelvorm staat achter de titel (bijv. Scorekaart · Skins) en de punten-rij heet Stbl (Stableford-punten)."]},
  {v:"2026.12.14-56",items:["Scorekaart: spelers met een korte naam die altijd past, zoals S2 of JJ.","Spelvorm: de uitleg gaat alleen over de spelvorm die je gekozen hebt.","Kaart: de knoppen onder Meer staan onder elkaar; pas als dat niet past een tweede kolom. De knop Groot staat nu linksonder, boven de zoomknoppen."]},
  {v:"2026.12.14-55",items:["Kop platter, met klein het versienummer achter het logo (tik = wat is er nieuw).","Onderbalk iets lager; Instellingen heet nu Meer. Bij Meer › Onderbalk kies je Met icoon of Alleen woord.","Op de kaart een knop Groot: kop en onderbalk verdwijnen en je ziet alleen de kaart. Normaal zet ze terug; bij het openen van de app is het altijd gewoon."]},
  {v:"2026.12.14-54",items:["Spelvorm: knop Uitleg spelvormen met per vorm hoe het werkt en met hoeveel spelers. Je ziet hoeveel spelers er zijn (bijv. 2 van 2–4). De knop heet nu + Speler 2 toevoegen (3, 4), of + Tegenstander toevoegen bij matchplay, en de nieuwe speler staat er al met handicap 54,0."]},
  {v:"2026.12.14-53",items:["Banen in de buurt: sneller (je GPS-positie wordt meteen gebruikt) en betrouwbaarder (twee kaartbronnen tegelijk, de eerste resultaten staan er direct). Duidelijke melding: eerst Je locatie bepalen, dan Banen in de buurt zoeken; en een uitleg als locatie niet mag."]},
  {v:"2026.12.14-52",items:["Spelvorm logischer: na het kiezen staat er een korte uitleg en geen lege Speler 2 meer. Een melding zegt dat je een speler moet toevoegen; met + Speler toevoegen verschijnt het invoerveld en staat de cursor erin. Lege rijen verdwijnen bij het sluiten."]},
  {v:"2026.12.14-51",items:["Baanblad: tijdens het zoeken naar de website een duidelijke melding met draaiend rondje; Starttijd en Baangegevens wachten tot de website er is. Daarna zie je of de website gevonden is."]},
  {v:"2026.12.14-50",items:[
    "Kaart: een getikt punt krijgt dezelfde labels als het advies, bij de tee of je bal (tee-kleur) en bij je punt (geel).",
    "Spelvorm: namen en handicaps worden bewaard terwijl je typt, zodat ✕ en + Speler altijd werken. Bovenaan staat Jij met je handicap.",
    "Score van een flightgenoot wordt pas bewaard met Opslaan; met Wis maak je hem leeg. Je eigen score van een hole kun je ook wissen.",
    "Baanblad: de website wordt ook bij het clubhuis gezocht, onthouden op dit apparaat en staat altijd vooraan."]},
  {v:"2026.12.14-49",items:["Ronde › Wijzig opent nu Ronde wijzigen: alleen Holes kiezen, Andere baan en Over deze baan. Naar een hole springen en de hole corrigeren blijven bij Hole 1 ▾ op Baan."]},
  {v:"2026.12.14-48",items:[
    "Over deze baan: drie regels met een keuzelijst en een knop (Starttijd, Recensies, Baangegevens). De lijst past zich aan het land van de baan aan; de website van de club staat vooraan en je laatste keuze wordt onthouden.",
    "Zoekvelden, notities, back-up en inlogvelden hebben een ✕ om ze in één keer leeg te maken. Korte getallen en namen worden bij tikken helemaal geselecteerd."]},
  {v:"2026.12.14-47",items:[
    "GPS en Scherm aan zonder tekst: vizier met meters, telefoon met bolletje. Het logo is weer groot.",
    "Ronde zonder gekozen baan: een melding met Naar Baan, geen lege scorekaart meer. Statistieken en eerdere rondes blijven.",
    "Strava: knop in Ronde opgeslagen en bij Afronden/Stoppen, niet meer tussen Spelvorm en Handicap.",
    "Nieuwe spelvorm Scores: houd de slagen en punten van je hele flight bij. Flight, matchplay en skins staan nu op de scorekaart en de uitslag gaat mee met de ronde. Je flightgenoten worden onthouden."]},
  {v:"2026.12.14-46",items:["GPS en Scherm aan staan weer naast het logo, ook op een smalle iPhone."]},
  {v:"2026.12.14-45",items:[
    "Achter GPS staat nu hoe precies je plek is: ±1 t/m ±9, daarboven ±9+ (bolletje geel). De knop verspringt niet.",
    "Tik op een baan in de zoeklijst voor het baanblad: starttijd reserveren, Nexxchange, recensies (Google Maps, Leading Courses, golf.nl), jouw rondes daar en je eigen sterren en notitie.",
    "Ook tijdens de ronde: Hole en ronde › Over deze baan."]},
  {v:"2026.12.14-44",items:[
    "Hole 1 ▾ is nu het menu Hole en ronde: naar een hole springen, de hole corrigeren, en onderaan Holes kiezen, Andere baan en Ronde afronden of stoppen.",
    "Tik op Par · lengte onder de hole of op Wijzig naast de baannaam in Ronde: hetzelfde menu."]},
  {v:"2026.12.14-43",items:[
    "Tik op het weerknopje: een weervenster met in één zin of het droog blijft, en per uur de komende 4 uur (regenkans, wind met stoten, temperatuur). Verversen zit daarin.",
    "Blauw druppeltje op het weerknopje als het regent of binnen het uur waarschijnlijk gaat regenen.",
    "Onweer verwacht? Je krijgt één keer een duidelijke waarschuwing. Bij regen zegt het advies dat de bal minder uitrolt."]},
  {v:"2026.12.14-42",items:[
    "Bovenbalk verspringt niet meer: GPS en Scherm aan hebben een vaste tekst met een icoon en een bolletje. GPS: grijs = uit, geel knipperend = zoeken, groen = gevonden, rood = fout. Tik op GPS voor de nauwkeurigheid of wat er mis is."]},
  {v:"2026.12.14-41",items:[
    "Green: eerst tik je de vlag, daarna (als je wilt) de bal. Alleen de vlag zetten kan dus zonder bal.",
    "Kortere knoplabels: Reken (Zelf rekenen) en Uitleg (Uitleg bij het advies)."]},
  {v:"2026.12.14-40",items:[
    "Green: snelknoppen Voor, Midden en Achter rechts naast de tekening zetten de vlag in één tik; precies tikken of slepen kan nog steeds.",
    "De Vlag-keuze is weg uit Waarom dit advies?. Staat de vlag voor- of achterin, dan zegt het advies dat zelf (en mik toch op het midden).",
    "In Rekenen blijft Vlagpositie staan, want daar is geen kaart."]},
  {v:"2026.12.14-39",items:[
    "Vlag en Green zijn één knop: zet de vlag in het Green-scherm. Zonder hellingdata zet de Green-knop de vlag meteen op de kaart.",
    "Hole aanpassen staat nu onder Hole 1 ▾ (Klopt hole 1 niet?), niet meer tussen de kaartknoppen.",
    "Scherm aan verspringt niet meer: een groen bolletje laat zien dat het aan staat.",
    "Kaart › Lijnen: alleen nog Mikpunt (met de windboog) en Spreiding. Labels op de lijnen overal als afstand · club.",
    "Water en bunkers die je kunt bereiken krijgen hun afstand op de kaart. Uitleg heet nu Waarom.",
    "Knoppen op de kaart: drie groepen om te verslepen, zoals in de Tas. Nog eens op dezelfde kant tikken verandert de volgorde niet meer."]},
  {v:"2026.12.14-38",items:[
    "Kaartknoppen zijn nu 44 × 44, net als de pijlknoppen, en staan bovenaan: links onder het weer en rechts onder de knop naar de volgende hole. Meer klapt omlaag open.",
    "Instellingen › Knoppen op de kaart: kies per knop Links, Rechts of Meer en de volgorde, met een voorbeeldtekening. Wijzig onder Meer brengt je daar ook.",
    "Vlag, tee of green plaatsen: de uitleg staat nu onderin met Annuleren, in plaats van Ik sla nu. Het weer blijft staan.",
    "Kortere labels die in de knop passen, zoals Gevaar voor Hindernissen."]},
  {v:"2026.12.14-37",items:[
    "Met GPS staat je afstand nu als platte strook direct onder Hole: groot getal in groen, met vlag of midden, hoogte en voor/achter.",
    "Het weer staat altijd op dezelfde plek onder de pijlknop en verspringt niet meer. De kaart en de knoppen blijven vrij van de strook."]},
  {v:"2026.12.14-36",items:[
    "Nieuw app-icoon: bal, vluchtlijn en vlag op de green; strak en ook klein goed leesbaar.",
    "Het icoon staat nu bovenaan de pagina (ook als groot favicon), zodat Safari het vindt voor favorieten en het beginscherm."]},
  {v:"2026.12.14-35",items:[
    "Overal dezelfde woorden: Opslaan, Verwijderen, Annuleren, Klaar en Inloggen; knoppen als hele werkwoorden (Ronde starten, Kopiëren).",
    "Meldingen: de knop om iets terug te draaien heet nu Herstel (‹ Terug is alleen nog het vorige venster).",
    "Scorekaart: Afslag heet nu Fairway geraakt?; punten als pt; Temperatuur voluit; datum overal dag-maand-jaar.",
    "Hole aanpassen: bij Par staat nu een P in plaats van het golfvlaggetje (dat hoort bij de green)."]},
  {v:"2026.12.14-34",items:[
    "Kaartknoppen met eigen, rustige iconen; het aantal hindernissen staat als bolletje op de hoek.",
    "⋯ Meer toont dezelfde ronde knoppen. Met ⚙ Aanpassen zet je een knop op de kaart (+) of onder Meer (−), hooguit 4. Ook Vlag en Kaart kun je zo kiezen.",
    "Het weer staat nu linksboven. Het afstandsvak verschijnt alleen met GPS op de hole (zonder GPS stond de lengte er dubbel).",
    "Instellingen: Knoppen op de kaart is verhuisd naar ⚙ Aanpassen onder Meer; onderaan staat wie de app maakte."]},
  {v:"2026.12.14-33",items:[
    "De green zonder Bal/Vlag-knoppen: de app zegt wat je volgende tik doet (1 bal, 2 vlag); daarna verschuif je ze door te slepen. ↺ Opnieuw begint weer bij 1.",
    "Luchtfoto: alleen de green van de hole die je speelt is omlijnd, plus water (blauw) en bunkers (zand) bij deze hole.",
    "Knoppen op de kaart: duidelijkere tekst, en met ↑↓ bepaal je de volgorde op de kaart."]},
  {v:"2026.12.14-32",items:[
    "De green: kies boven de tekening wat een tik plaatst (● Bal of ⚑ Vlag); vlag en bal kun je verslepen; met ↺ Opnieuw wis je ze (met Terug).",
    "Hole aanpassen: de knop Par 4 was te smal; de drie par-knoppen zijn nu even breed."]},
  {v:"2026.12.14-31",items:[
    "Knoppen op de kaart: per knop een rij; vastgezette knoppen zijn groen met \"✓ Vast op de kaart\", de rest staat \"Onder Meer\". Bovenaan zie je hoeveel er vast staan (bijv. 2 van 3)."]},
  {v:"2026.12.14-30",items:[
    "Uitleg advies: bij Waarom en Het mikpunt staat de kern in één regel; tik erop voor de volledige uitleg.",
    "Zelf rekenen is compacter: vlagpositie, ligging, wind, hoogte en temperatuur staan samen onder Omstandigheden, dicht in één regel. De berekening klap je uit onder het advies.",
    "Je tee: de tee van deze hole verplaatsen kan nu direct vanuit dat venster.",
    "Uitgeklapte stukken blijven open als het scherm ververst.",
    "Tekst rechtgezet: notities gaan (als je bent ingelogd) ook naar je cloud."]},
  {v:"2026.12.14-29",items:[
    "Hole aanpassen: de par-knoppen (3, 4, 5) staan nu compact naast Par, zodat het venster minder ruimte inneemt."]},
  {v:"2026.12.14-28",items:[
    "De green werkt nu als de grote kaart: tik waar je bal ligt, en zet de vlag met ⚑ rechtsboven. Geen aparte Vlag/Bal-keuze meer.",
    "Puttadvies staat bovenaan en is korter: \"Speel als 18 m · Mik 35 cm links\", met afstand en helling eronder."]},
  {v:"2026.12.14-27",items:[
    "‹ Terug: open je vanuit een venster een ander venster (bijv. Hindernissen vanuit Uitleg advies), dan ga je met ‹ terug naar waar je was. ✕ sluit alles.",
    "Advies en tips en Waarom zijn samen één venster: Uitleg advies. Met slagplan, waarom deze club, het mikpunt en de tips; wat al bij Hindernissen staat wordt niet herhaald.",
    "Zelf rekenen: het groene adviesvlak is terug, de tekst is weer leesbaar.",
    "Tee staat niet meer in het rijtje Meer: kies je tee met het bolletje op de kaart (op de tee) of bij Handicap en Stableford.",
    "Hole aanpassen: één duidelijke rij voor par, tee, green en richting. Na het verplaatsen krijg je een melding met Ongedaan maken.",
    "De green: tik op de tekening om de vlag en je bal te plaatsen; het puttadvies staat er meteen onder."]},
  {v:"2026.12.13-26",items:[
    "Overal in de app heet het nu \"dit apparaat\" in plaats van afwisselend telefoon en toestel: Mijn Caddy werkt ook op een tablet of laptop."]},
  {v:"2026.12.13-25",items:[
    "Veiliger synchroniseren: per club, meting en instelling wint de nieuwste wijziging, in plaats van de hele tas. Een aangepaste voorbeeldtas op een nieuw apparaat kan je echte tas niet meer wissen.",
    "Net ingelogd en staat er hier een andere tas dan in de cloud? De app vraagt welke je wilt houden: uit de cloud, samenvoegen of van dit apparaat.",
    "Vangnet: verandert de cloud je tas, dan kun je met Terug (of bij Account) de vorige tas terugzetten. Bij Account staat ook wat er de laatste keer is opgehaald en weggeschreven.",
    "Nu ook in de cloud: handicapdoel en starthandicap, notities en tee per baan, je hole-correcties (tee/green verplaatst, par) en de banen die je gespeeld hebt.",
    "Gespeelde banen staan zelf ook in je cloud: op een nieuw apparaat zijn ze er in ±1 s in plaats van 10–60 s bij OpenStreetMap.",
    "Op een nieuw apparaat met de voorbeeldtas vraagt de app of je wilt inloggen om je gegevens op te halen."]},
  {v:"Eerder",items:[
    "13 december (versies 7 t/m 24): mikpunt weghalen, snellere knoppen, vensters boven de Safari-balk, Licht/Donker/Automatisch, Ronde als scorekaart met ronde afronden of stoppen, course rating en slope per tee, kaart over het hele scherm, nieuwe indeling van Baan met overlays, Strava-route per ronde, startgegevens per baan, automatisch voorlezen en GPX voor Strava.",
    "13 december (versies 1 t/m 6): app-pictogram, veilig opslaan en werken zonder internet, windmodel en windlijnen, coach en spelvormen, spreidingsovaal, doglegs, voorlezen en puttadvies.",
    "Inloggen met een maillink en synchroniseren tussen apparaten.",
    "Hellingen van de green uit de hoogtekaart (AHN).",
    "Skins (uiterlijk) en een opgeruimde indeling voor tijdens het spel."]}
];
function changelogHtml(){
  return`<div class="changelog">
    ${CHANGELOG.map((c,i)=>{const sv=/^\d+\.\d+\.\d+$/.test(c.v),first=!sv&&(i===0||/^\d+\.\d+\.\d+$/.test(CHANGELOG[i-1].v)); // eerste oude datumversie: kopje Versie 1
      return`${first?`<h3 class="clsep">Versie 1 · tot en met 14 december</h3>`:""}<h3>${esc(sv?versionLabel(c.v):c.v)}${c.v===APP_VERSION?" <small>deze versie</small>":""}</h3><ul class="tips">${c.items.map(t=>`<li><span>${esc(t)}</span></li>`).join("")}</ul>`;}).join("")}</div>`;
}

