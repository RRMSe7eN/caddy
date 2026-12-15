/* Mijn Caddy - changelog.js
   Versiegeschiedenis: tik op "versie …" onderaan Tas (opent als overlay, overlay.js). Nieuwste bovenaan.
   Versie 1 staat onderaan als één samenvatting. Bij elke nieuwe versie hier een regel toevoegen (zelfde nummer als APP_VERSION in config.js en VERSION in sw.js).
   Elke versie krijgt d: de dag als tekst (bijv. "16 december"); bij een nieuwe dag komt er een kopje met die datum. */
"use strict";
const CHANGELOG=[
  {v:"2.9.0",d:"15 december",items:["Green zelf tekenen: in Klopt de hole niet? tik je bij Green op Tekenen en daarna punten rond de green op de luchtfoto. De app gebruikt dat vlak voor de afstanden naar voor, midden en achter.","Handig als de green ontbreekt of verkeerd staat. Terugzetten haalt je tekening weg; gaat mee naar je cloud."]},
  {v:"2.8.2",d:"15 december",items:["Knoppen op de kaart: de volgorde onder Meer blijft nu staan als je sleept (of met de pijltjes), ook op de kaart.","iPhone: na typen in een notitie of ander veld zoomt het scherm niet meer in en verdwijnt het zwarte vlak onderin. Alle tekstvelden hebben nu minstens 16 px letters."]},
  {v:"2.8.1",d:"15 december",items:["Wat is er nieuw: versie 1 staat onderaan als één overzicht per onderdeel, in plaats van tientallen losse wijzigingen."]},
  {v:"2.8.0",d:"15 december",items:["Bunker of water zelf tekenen: in Klopt de hole niet? kies je Bunker of Water en tik je punten rond de hindernis op de luchtfoto. Met Punt terug en Klaar, en ongedaan te maken.","Je tekening telt als gewone hindernis: op de luchtfoto en de 2D-kaart, in de gevarenlijst en in het clubadvies. Verwijderen kan in hetzelfde venster. Gaat mee naar je cloud."]},
  {v:"2.7.1",d:"15 december",items:["Geen bereik? Laadt de luchtfoto niet, dan toont de kaart vanzelf de getekende 2D-kaart, met een korte melding. Na 2 minuten, of zodra je weer bereik hebt, komt de luchtfoto terug."]},
  {v:"2.7.0",d:"15 december",items:["Baangegevens per hole: per hole zie je of par, strokeindex en green van de kaart komen, door jou zijn aangepast, geschat zijn of ontbreken, plus hoeveel water en bunkers er op de kaart staan. Je opent het bij Wat speel je vandaag? of via Klopt de hole niet?.","Strokeindex zelf invullen per hole (1 t/m 18), net als par. Hij gaat mee naar je cloud en telt voor je Stableford-punten zodra elke hole er een heeft."]},
  {v:"2.6.3",d:"15 december",items:["Kaart: Groot heeft weer zijn eigen maat. Hij wisselt nu net als Hele hole: groot scherm aan = gele tekst, weer normaal = wit."]},
  {v:"2.6.2",d:"15 december",items:["Kaart: Hele hole staat nu boven Groot, en beide knoppen hebben dezelfde stijl. Actief = geel icoon en gele tekst.","Volgende tee: de tekst heeft een dunnere, lichtere rand en is subtieler."]},
  {v:"2.6.1",d:"15 december",items:["Wat is er nieuw: per dag een kopje met de datum, zodat je ziet wanneer iets veranderd is.","Kaart: de knop Hole heet nu Hele hole, met een draaiende pijl. Ingezoomd? Dan wordt hij geel; één tik en de hele hole staat weer in beeld."]},
  {v:"2.6.0",d:"14–15 december",items:["Nieuw app-icoon: MIJN CADDY in twee regels, in dezelfde kleuren als bovenaan in de app.","De knoppen + en − op de kaart zijn weg: zoomen doe je met twee vingers. Groot en Hole staan nu met gelijke ruimte onder elkaar."]},
  {v:"2.5.0",d:"14–15 december",items:["Volgende tee op de kaart: een klein gestippeld rondje met het holenummer, of buiten beeld een pijltje aan de rand met de afstand.","Sta je bij de green of heb je je score ingevuld, dan komt er een dunne stippellijn naar de volgende tee en het knopje Volgende tee: de kaart toont dan green én tee samen. Het is een richting, geen looproute. Met Hole ga je terug."]},
  {v:"2.4.0",d:"14–15 december",items:["Kaartknoppen linksonder (Groot, +, −, Hole) zijn één vaste groep in dezelfde stijl als weer en Kaart, en worden nooit meer doorzichtig.","Nieuwe knop Hole (vlag in een kader): met één tik weer de hele hole in beeld. Ben je ingezoomd, dan licht hij geel op. Hij verandert alleen het beeld, verder niets, en staat ook op kleine iPhones."]},
  {v:"2.3.1",d:"14–15 december",items:["Terug naar hole 1: een strak terug-icoon in dezelfde stijl als de andere knoppen."]},
  {v:"2.3.0",d:"14–15 december",items:["Gele balk: verandert de mikrichting of de afstand, dan glanst de pijlvorm één keer in die richting (van rechts naar links bij links mikken). Met Verminder beweging aan blijft hij stil."]},
  {v:"2.2.3",d:"14–15 december",items:["Gele balk: de pijlvorm met de meters is hoger, met meer ruimte boven en onder de tekst.","Kaart: de knop Groot is even groot als Kaart, Green en Meer (44 × 44)."]},
  {v:"2.2.2",d:"14–15 december",items:["Bekijk je een andere hole, dan staat er nu een klein pilletje onder het holenummer: ↩ Terug naar hole 1. Het grote blok onderin is weg."]},
  {v:"2.2.1",d:"14–15 december",items:["Gele balk: de pijlvorm met de meters is ook goed te zien bij een zwarte, blauwe of rode tee.","Het tee-bolletje en je clubknop raken elkaar niet meer."]},
  {v:"2.2.0",d:"14–15 december",items:["Hindernissen: tik op een bunker of water in de lijst, dan ga je naar de kaart en licht die hindernis een paar tellen op.","Gele balk: de pijlvorm met de meters is iets groter en staat recht naast de tekst."]},
  {v:"2.1.3",d:"14–15 december",items:["Kaart: de rand om de teebox is dunner en half doorzichtig, zodat hij minder opvalt."]},
  {v:"2.1.2",d:"14–15 december",items:["Gele balk: de tekst staat nu netjes in het midden tussen je club en de knop Ik sla nu, ook met de pijlvorm erbij."]},
  {v:"2.1.1",d:"14–15 december",items:["Kaart: de teebox in je tee-kleur is nu doorzichtig, zodat je het gras eronder nog ziet."]},
  {v:"2.1.0",d:"14–15 december",items:["Gele balk: moet je links of rechts mikken, dan staat de afstand in een pijlvorm die die kant op wijst (bijv. 5 m). Moet je recht op de vlag, dan staat er niets extra."]},
  {v:"2.0.3",d:"14–15 december",items:["Kaart: de teebox heeft nu je tee-kleur (wit, geel, blauw, rood …) en geen holenummer meer, zodat je GPS-stip er niets meer van afdekt. Het holenummer staat bovenaan."]},
  {v:"2.0.2",d:"14–15 december",items:["GPS-knop nog smaller: ±1 t/m ±9, en daarboven alleen 9+.","Knoppen linksonder op de kaart (Groot, +, −) zijn even breed als de knoppen erboven."]},
  {v:"2.0.1",d:"14–15 december",items:["Kaart: geen tekst meer bij de spreidingsovaal, zodat de vlag altijd zichtbaar is. Gestippeld = geschat, doorgetrokken = uit je eigen slagen (uitleg in Kaart).","Gele balk: het pijltje voor links of rechts is vet en iets groter."]},
  {v:"2.0.0",d:"14–15 december",items:["Nieuwe versienummers: dit is v2.0. Alles hiervoor telt als versie 1. Vanaf nu: v2.1 bij een nieuwe functie, v2.0.1 bij een kleine verbetering of oplossing, v3.0 bij een grote verandering."]},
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
// Versie 1 (v:"1") is één samenvatting: een kopje en per onderdeel een punt met subpunten ([kop, subpunten…])
const clItem=t=>Array.isArray(t)?`<li><span><b>${esc(t[0])}</b><ul class="clsub">${t.slice(1).map(s=>`<li>${esc(s)}</li>`).join("")}</ul></span></li>`:`<li><span>${esc(t)}</span></li>`;
function changelogHtml(){
  return`<div class="changelog">
    ${CHANGELOG.map((c,i)=>{const v1=c.v==="1",day=c.d&&c.d!==(CHANGELOG[i-1]||{}).d;
      return`${day?`<h3 class="clsep">${esc(c.d)}</h3>`:""}${v1?`<h3 class="clsep">Versie 1 · 13 en 14 december</h3>`:`<h3>${esc(versionLabel(c.v))}${c.v===APP_VERSION?" <small>deze versie</small>":""}</h3>`}<ul class="tips">${c.items.map(clItem).join("")}</ul>`;}).join("")}</div>`;
}
