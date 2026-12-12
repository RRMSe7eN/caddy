# Mijn Caddy

Een golf-caddy-app voor op je telefoon: clubadvies, holekaart met luchtfoto, GPS-afstanden, weer en wind, slagenplan, scorekaart, slagen meten en je eigen tas met afstanden.

## Gebruiken

Open de app in **Safari** op je iPhone en kies **Deel → Zet op beginscherm**.
Sta locatie toe als de app erom vraagt.

## Opbouw

Gewone website zonder installatie- of bouwstappen. De scripts worden in deze volgorde geladen (zie `index.html`):

| Bestand | Inhoud |
|---|---|
| `index.html` | Pagina, beveiligingsregels (Content Security Policy) en de volgorde van de scripts |
| `css/styles.css` | Alle opmaak, licht en donker thema |
| `js/config.js` | Instellingen, bronnen, clubcatalogus, merken, wind en ligging |
| `js/util.js` | Hulpjes: afstand, richting, polygonen, tekst ontsmetten |
| `js/state.js` | Toestand van de app en opslag op het toestel |
| `js/bag.js` | Tas: speelbare clubs, sorteren, schattingen, gemeten slagen, tasadvies |
| `js/course.js` | Banen zoeken, holes ophalen, holerichting, eigen tee/green, lussen |
| `js/rounds.js` | Eerdere rondes: bewaren, terugkijken, verwijderen |
| `js/live.js` | GPS, weer, hoogte, afstanden tot de green |
| `js/advice.js` | Rekenkern: wind, temperatuur, clubkeuze, hindernissen, slagenplan |
| `js/map.js` | Holekaart (luchtfoto/kaart) en meten op de kaart |
| `js/views.js` | Schermen: Baan (met score-overlay), Slag (zelf rekenen), Ronde, Tas |
| `js/main.js` | Opstarten, tekenen en alle knoppen/invoer |
| `tests.html` + `js/tests.js` | Tests van de rekenkern |

## Nieuwe versie uitbrengen

1. Verhoog `APP_VERSION` in `js/config.js` en zet hetzelfde nummer achter elke `?v=` in `index.html` en `tests.html`.
2. Upload alle bestanden.
3. Controleer onderaan het tabblad **Tas** dat het nieuwe versienummer staat.

Het `?v=`-nummer zorgt dat telefoons de nieuwe CSS- en JS-bestanden ophalen in plaats van oude uit hun geheugen.

## Testen

Open `tests.html` (bijv. `https://jouwnaam.github.io/mijn-caddy/tests.html`). Alle tests horen groen te zijn. Draai ze na elke wijziging; ze raken je opgeslagen gegevens niet.

## Veiligheid en privacy

- Geen server, geen accounts, geen geheime sleutels. Tas, scores en metingen blijven op je eigen telefoon.
- Een Content Security Policy staat alleen de eigen scripts toe en alleen verbindingen met de diensten die de app nodig heeft.
- Gegevens van buiten (baannamen, zoekresultaten) worden ontsmet voordat ze op het scherm komen.
- Voor weer, hoogte en baangegevens wordt je locatie naar Open-Meteo en de OpenStreetMap-diensten gestuurd.

## Bronnen

- Baan- en holegegevens: © OpenStreetMap-bijdragers (Overpass, Nominatim, Photon)
- Weer en hoogte: Open-Meteo
- Luchtfoto Nederland: PDOK / Beeldmateriaal Nederland
- Luchtfoto buiten Nederland: Esri World Imagery
