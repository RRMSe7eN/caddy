/* Mijn Caddy - changelog.js
   Versiegeschiedenis: tik op "versie …" onderaan Tas (opent als overlay, overlay.js). Nieuwste bovenaan.
   Bij elke nieuwe versie hier een regel toevoegen (zelfde nummer als APP_VERSION in config.js en VERSION in sw.js). */
"use strict";
const CHANGELOG=[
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
  {v:"2026.12.13-24",items:[
    "Laadscherm: zie je hoeveel procent geladen is, hoe lang het nog duurt en welke onderdelen er al zijn. Gaat er iets mis (bijvoorbeeld terwijl GitHub de site bijwerkt), dan zie je wat en kun je opnieuw laden. Ook op de testpagina.",
    "Sneller starten: alle onderdelen komen tegelijk binnen, het lettertype houdt de eerste weergave niet meer op, en het bewaren voor gebruik zonder internet begint pas als de app geladen is.",
    "Een nieuwe baan ophalen toont nu een balk met de stap (1 van 2), hoe lang het al duurt en een geschatte voortgang.",
    "Vier kleine bestanden samengevoegd, zodat de upload naar GitHub in één keer past (minder dan 100 bestanden)."]},
  {v:"2026.12.13-23",items:[
    "Meer klapt nu open tot een rijtje knoppen op de kaart (Tee, Green, Hindernissen, Notitie, Hole aanpassen, Zelf rekenen, Advies en tips) en wordt dan Minder.",
    "Instellingen › Knoppen op de kaart: zet tot 3 knoppen vast, die staan dan altijd op de kaart.",
    "Tee wisselen tijdens de ronde: tik op het gekleurde rondje in het blok onderin (op de tee). Kleur en lengte staan nu samen in één venster Tee.",
    "Meldingen in dezelfde donkere stijl als de knoppen op de kaart.",
    "Instellingen › Versie: controleren op een nieuwe versie, en een link naar de testpagina. Staat er online een nieuwere versie, dan krijg je vanzelf een melding met Bijwerken.",
    "Testpagina: elke test heeft een nummer en uitleg, en een knop Opnieuw draaien.",
    "Zonder internet opende de app soms de testpagina; opgelost."]},
  {v:"2026.12.13-22",items:[
    "Hindernissen: de getallen stonden aan elkaar (1014 = 10 en 14 m). Nu per hindernis in gewone zinnen, met welke club erover gaat en welke ervoor blijft.",
    "Binnen 80 m van de green verschijnt vanzelf een groene knop met de helling van de green; verder weg staat hij in Meer.",
    "Zelf een club kiezen past de lijn op de kaart aan: korter met een wedge, langer met de driver (ook voorbij de green), met de approach-club voor wat overblijft.",
    "Op de tee heeft het label van je eerste slag de kleur van je tee.",
    "Testpagina ingedeeld per onderwerp, uitklapbaar."]},
  {v:"2026.12.13-21",items:[
    "Meldingen bovenin zijn korter (één vetgedrukte regel, eventueel een klein regeltje eronder) en vallen beter op: wit kaartje met gekleurd rondje en een balkje dat aftelt.",
    "Tik op een melding om hem meteen weg te halen. Punt of vlag per ongeluk weg? Tik op ↶ Terug."]},
  {v:"2026.12.13-20",items:[
    "Club toevoegen of wisselen in Tas werkt weer: een tik op een club in de lijst werd per ongeluk gelezen als hole kiezen. Elke regel heeft nu een duidelijke knop Toevoegen; een club die je al hebt zie je erbij, met Naar reserve of In je tas.",
    "Punt op de kaart: op de lijn staat de afstand en de club vanaf jou of de tee, en op het tweede stuk de club voor de approach naar de vlag.",
    "Weer verversen: gelukt = het knopje licht op, zonder melding. Alleen bij geen nieuwe meting, te snel opnieuw of geen verbinding komt er een korte melding."]},
  {v:"2026.12.13-19",items:[
    "Kies per ronde je tee (wit, geel, blauw, rood, oranje, zwart). Op de tee heeft de kaart onderin die kleur; elders de kleur van waar je staat (fairway, rough, bunker, green), en de ligging gaat mee.",
    "Tik op het weerknopje om te verversen; een korte melding zegt wat er gebeurde. Tijdens ophalen draait een rondje, daarna licht het knopje op.",
    "Korte meldingen bovenin: slag bewaard, score ingevuld, GPS kwijt of terug, en Ongedaan maken bij mikpunt, vlag of baan verwijderen.",
    "Bij je punt op de kaart staat de club."]},
  {v:"2026.12.13-18",items:[
    "Gele kaart op één regel: club, advies en Ik sla nu. Hole af is weg: dat doet de pijl › al; op de laatste hole wordt die 🏁.",
    "Punt op de kaart: het advies-plan wordt dun en grijs, jouw lijn valt op. Kies je zelf een club, dan staat die op de kaart.",
    "Meer toont geen dubbel advies meer; de melding dat je ver van de green bent staat daar ook."]},
  {v:"2026.12.13-17",items:[
    "Baan: geen schuifpaneel meer. De kaart vult het scherm; onderin zweeft een gele kaart met advies, club kiezen, Ik sla nu en Hole af.",
    "De gele kaart loopt mee met je slag: Ik sla nu → Bal ligt hier → Ligt je bal hier?",
    "Plan, ligging, tips en de hulpmiddelen van de hole zitten achter ⋯ Meer rechtsonder."]},
  {v:"2026.12.13-16",items:[
    "Nieuw tabblad Instellingen (account, uiterlijk, voorlezen, opgeslagen banen, back-up). Tas gaat nu alleen over je tas.",
    "Het tabblad Slag is het venster Zelf rekenen geworden: op Baan bij geen GPS of geen holedata, en in het open paneel.",
    "Duidelijkere namen: Hole aanpassen, Mijn tee, en het venster Waarom heet zoals de knop.",
    "Bij Andere baan: Opgeslagen banen beheren."]},
  {v:"2026.12.13-15",items:[
    "Baan: onderin één gele regel met club, hoe ver hij speelt en waar je mikt (of je eigen punt), met de knoppen eronder. Het paneel is half zo hoog.",
    "Dubbele regels weg: weer (staat rechtsboven), de link Meer (de greep doet hetzelfde) en Vlag weg (nu bij de vlagknop).",
    "Het weerknopje toont flinke windstoten (↯)."]},
  {v:"2026.12.13-14",items:[
    "Mikpunt op de kaart: tik op de oranje stip of op ✕ om hem weg te halen.",
    "Het paneel onderin schuift niet meer omhoog als je een mikpunt zet; club en afstand staan in een label op de kaart."]},
  {v:"2026.12.13-13",items:[
    "Knoppen reageren meteen, ook bij twee keer snel tikken (geen inzoomen meer).",
    "Vensters passen boven de Safari-balk, springen niet meer naar boven en veeg je omlaag om te sluiten.",
    "Baan: paneel in drie standen (omlaag, half, open) dat je vinger volgt.",
    "Club kiezen zit nu in de knop Ik sla nu.",
    "Uiterlijk Klassiek: kies Automatisch, Licht of Donker."]},
  {v:"2026.12.13-12",items:[
    "Ronde is nu je scorekaart: tik op een score om hem te wijzigen; Baan blijft op je hole.",
    "Ronde afronden en ronde stoppen (bewaren tot zover of niet), ook meteen vanaf de laatste hole.",
    "Par en moeilijkheid van de scorekaart van Welderen par 3/4; par wijzigen via Kaart fout? en onthouden per baan.",
    "Course rating en slope per tee kiezen (geel/rood, heren/dames), standaard Geel · heren."]},
  {v:"2026.12.13-11",items:[
    "Baan: de kaart vult het scherm. Bovenop hole, afstand en wind; onderin club, mikpunt en Ik sla nu. Veeg omhoog voor plan, ligging, tips en de rest.",
    "Strava: de route blijft bij elke bewaarde ronde (de laatste 5), te delen bij Eerdere rondes.",
    "Een nieuwe ronde begint altijd met een nieuwe route."]},
  {v:"2026.12.13-10",items:[
    "Voorlezen automatisch bij elke hole en na elke slag, ook kort. Handig met Ray-Ban Meta of oortjes (Tas › Instellingen › Voorlezen).",
    "Je looproute als GPX-bestand voor Strava (Ronde › Strava)."]},
  {v:"2026.12.13-9",items:[
    "Bij Start ronde: vul je handicap, course rating en slope in als die nog ontbreken. De app onthoudt ze per baan en lus."]},
  {v:"2026.12.13-8",items:[
    "Baan opnieuw ingedeeld voor op de baan: hole, afstand, club en mikpunt bovenaan; uitleg, hindernissen, green, notitie en tee via knoppen.",
    "Weer als één regel onder de afstand (tik voor details) in plaats van een eigen blok.",
    "Slag: afstand tot de vlag weer netjes op één regel; tips in het advies zelf.",
    "Ronde: spelvorm en handicap achter knoppen; Coach pas zichtbaar als je rondes hebt.",
    "Tas: instellingen samen in één kaart; minder tekst overal."]},
  {v:"2026.12.13-7",items:[
    "Tasadvies volgt nu ook de dogleg: dezelfde club naar de bocht als het advies op Baan.",
    "Hole kiezen, versiegeschiedenis, notitie, tee en kaart corrigeren openen als overlay: Baan is korter en rustiger.",
    "Clubnamen en knoppen niet meer over twee regels of buiten beeld (ook op kleine iPhones).",
    "Locatie uit? Een korte melding met een uitleg-knop in plaats van een lap tekst."]},
  {v:"2026.12.13-6",items:[
    "Holes met een bocht (dogleg): het advies volgt de route van de hole en legt op naar de bocht, in plaats van recht over bomen te slaan.",
    "Tik op het holenummer om een andere hole te bekijken; met één knop terug naar de hole waar je bent.",
    "Versiegeschiedenis: tik op het versienummer onderaan Tas.",
    "Advies laten voorlezen (🔊) en puttadvies op de green uit de hoogtekaart."]},
  {v:"2026.12.13-5",items:[
    "Tasadvies: bij elke club staat op welke holes je hem gebruikt (afslag, layup, approach).",
    "Spreidingsovaal op de kaart: waar ±8 van de 10 slagen landen.",
    "Coach: trainingsadviezen voor deze week.",
    "Spelvormen: matchplay, skins en scramble met je flightgenoten."]},
  {v:"2026.12.13-4",items:[
    "Coach op Ronde: officiële en schaduwhandicap, prognose, doelhandicap met voortgang.",
    "Waar verlies je slagen (lange spel, putten, strafslagen) en trendgrafiek.",
    "Notities, tee en handicapdoel gaan mee in de back-up."]},
  {v:"2026.12.13-3",items:[
    "Nieuw windmodel met één mikpunt en betrouwbaarheid.",
    "Windlijnen op de kaart (doellijn, balvlucht, mikrichting) en windpijl.",
    "Punt op de kaart verslepen; notitie per hole; je tee; batterij sparen; laatste weer bewaard."]},
  {v:"2026.12.13-2",items:[
    "Veilig opslaan: rondes worden nooit automatisch verwijderd.",
    "Slagen horen bij de ronde; hole afronden met putts en strafslagen.",
    "Kaart zoomen en verschuiven; opgeslagen banen beheren; app opent zonder internet; samenvatting na de ronde."]},
  {v:"2026.12.13-1",items:["App-pictogram voor het beginscherm van je iPhone."]},
  {v:"Eerder",items:[
    "Inloggen met een maillink en synchroniseren tussen apparaten.",
    "Hellingen van de green uit de hoogtekaart (AHN).",
    "Skins (uiterlijk) en een opgeruimde indeling voor tijdens het spel."]}
];
function changelogHtml(){
  return`<div class="changelog">
    ${CHANGELOG.map(c=>`<h3>${esc(c.v)}${c.v===APP_VERSION?" <small>deze versie</small>":""}</h3><ul class="tips">${c.items.map(t=>`<li><span>${esc(t)}</span></li>`).join("")}</ul>`).join("")}</div>`;
}

