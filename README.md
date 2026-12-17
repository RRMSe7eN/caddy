# Mijn Caddy

Een golf-caddy-app voor je telefoon (en ook voor tablet of laptop): clubadvies, holekaart met luchtfoto, GPS-afstanden, weer en wind, slagenplan, scorekaart, slagen meten en je eigen tas met afstanden.

## Gebruiken

Open de app in **Safari** op je iPhone en kies **Deel → Zet op beginscherm**.
Sta locatie toe als de app erom vraagt.

## Opbouw

Gewone website zonder installatie- of bouwstappen. De scripts worden in deze volgorde geladen (zie `index.html`):

| Bestand | Inhoud |
|---|---|
| `index.html` | Pagina, beveiligingsregels (Content Security Policy) en de volgorde van de scripts |
| `icons/` + `manifest.webmanifest` | App-pictogram (iPhone: `apple-touch-icon.png` 180×180) en app-gegevens voor het beginscherm |
| `css/styles.css` | Basis van de opmaak: kleuren, licht en donker thema, kaarten, knoppen, velden en tabbalk |
| `css/screens.css` | Opmaak per scherm: eerdere rondes, score-venster, Baan, statistieken, spreiding, handicap en green |
| `css/play.css` | Opmaak tijdens de ronde: hole afronden, kaart zoomen, opgeslagen banen, samenvatting |
| `css/flow.css` | Indeling voor op de baan: compact advies, knoppenrijen, instellingen en de inhoud van overlays |
| `css/baan.css` | Opmaak van Baan tijdens een ronde: kaart vol beeld, knoppen erop, onderpaneel, kleine schermen |
| `css/touch.css` | Aanraken op de iPhone (geen dubbeltik-zoom, vensterhoogte boven de Safari-balk, vensters omlaag vegen) en licht/donker |
| `css/toast.css` | Opmaak van de meldingen bovenin: donker en half doorzichtig zoals de kaartknoppen, gekleurd rondje, aftelbalkje |
| `css/map-tools.css` | Opmaak van de knoppen rechtsonder op de kaart (rijtje onder Meer) en het tee-rondje in het blok onderin |
| `js/loader.js` | Laadscherm (app en testpagina): procent, resttijd, welke onderdelen binnen zijn en welke nog komen; bij een fout de melding en Opnieuw laden. Laadt ook het lettertype zonder de weergave op te houden. Staat als eerste script zonder defer; alle andere scripts hebben `defer` |
| `js/config.js` | Versie (major.minor.patch vanaf 2.0.0, versionLabel toont v2.0); Instellingen, bronnen, clubcatalogus, merken, wind en ligging. Bèta-functies (BETA, betaOn): proeffuncties die je in Meer › Bèta aanzet, zonder aparte versie |
| `js/i18n.js` | Meertaligheid: tekst opzoeken met t("sleutel", {plaatshouders}), meervoud, getallen en datums per taal, taal kiezen en onthouden (eerste keer: taal van het apparaat), terugval via Engels naar Nederlands, woordenboeken van extra talen pas laden als je ze kiest |
| `js/lang-nl.js` / `js/lang-en.js` | Woordenboeken Nederlands (standaard) en Engels, met dezelfde sleutels. Uitzondering op de groottegrens: alleen teksten, geen logica |
| `js/util.js` | Hulpjes: afstand, richting, polygonen, tekst ontsmetten; offAttr (grijze knop die zegt waarom), loadScript (script pas laden als het nodig is) |
| `js/toast.js` | Korte melding bovenin (één regel, eventueel een klein regeltje eronder) die vanzelf verdwijnt; tik = weg; eventueel een knop (Terug, Bijwerken). Ook (voorheen version-check.js): controleren op een nieuwe versie online, met melding Bijwerken |
| `js/state.js` | Toestand van de app en opslag op het apparaat |
| `js/platform.js` | Eén laag voor alles wat per apparaat verschilt: GPS, voorlezen, delen, kopiëren, scherm aan, opslag, internet. In de echte app (Capacitor) vervangt `platNative()` alleen de onderdelen met een plug-in (zie Van website naar app); WEB_URL voor de inloglink |
| `js/store.js` | Sinds 3.18.0 ook de vensters Opslag en data (`storageCard`: totaal, balk, vier groepen via `stoGroups`) en Opgeslagen banen (`coursesCard`), `fmtSize`, en snellere metingen (banen-info onthouden, `storeKbNow`, app-bestanden via content-length). Veilig bewaren: bij een volle opslag eerst tijdelijke gegevens opruimen, nooit rondes; anders een melding. Opgeslagen banen beheren. Opslag per onderdeel (storeParts) en de datateller per maand (dataCount, via Resource Timing; geen gegevens naar buiten). Onderaan licht of donker (automatisch of vast); de oude skins zijn sinds 3.14.0 vervallen |
| `js/bag.js` | Tas: speelbare clubs, sorteren, schattingen, gemeten slagen, tasadvies (waarom meenemen met afstanden, ruimte over, indeling erbij pakken / eruit halen) |
| `js/holes.js` | Holerichting (tee/green), omdraaien, eigen tee/green toepassen |
| `js/course.js` | Banen zoeken, holes ophalen, lussen kiezen, ronde starten |
| `js/rounds.js` | Eerdere rondes: bewaren, terugkijken, verwijderen. Onderaan de statistieken (was stats.js): je bewaarde rondes en jouw rondes per baan (courseHist). Sinds v3: per ronde hoeveel slagen details hebben (detailLine). Sinds 3.3 ook de holelengte vanaf je tee (len) |
| `js/sg.js` | Strokes Gained (v3): eigen rekenmodel (verwachte slagen per afstand en ligging, opgeschaald met je handicap), winst of verlies per slag en per onderdeel, en het blok bij een geopende ronde. Sinds 3.4 ook de samenvatting van je laatste 10 rondes voor Statistieken (sgSummary), met waar de meeste winst te halen is |
| `js/games.js` | Korte namen op de scorekaart (playerTags); Spelvorm Scores (flight, Stableford per speler), uitslag in één regel, vaste flightgenoten; Spelvormen: matchplay, skins en scramble (rekenwerk) |
| `js/coach.js` | Coach (rekenwerk): officiële/schaduw-handicap, prognose, doel, trends, waar verlies je slagen, en trainingsadviezen (hooguit 3) uit je rondes, spreiding en tas. Training gebruikt eerst Strokes Gained (sg.js) als daar genoeg gegevens voor zijn |
| `js/handicap.js` | Stableford-punten en geschatte handicap (WHS) |
| `js/backup.js` | Back-up als tekst maken en veilig terugzetten (ook je baanbeoordelingen). Sinds v3 met versienummer (fmt 3) en slagdetails (ligging, afstand tot de vlag); v2-back-ups blijven werken. Strava-routes alleen als je dat aanzet (trails, ingepakt) |
| `js/account.js` | Inloggen met een e-maillink (Firebase Authentication) |
| `js/sync.js` | Synchroniseren met Firestore: na een wijziging wegschrijven, hooguit elk kwartier ophalen, samenvoegen per onderdeel. Na inloggen met een andere tas: vragen welke je houdt. Vangnet: vorige tas terug na een wijziging uit de cloud |
| `js/sync-items.js` | Pure logica: tas, metingen, instellingen, baanbeoordelingen, notities, correcties en gespeelde banen als losse onderdelen met een tijd; per onderdeel wint de nieuwste; voorbeeldtas telt nooit tegen een echte tas |
| `js/sync-courses.js` | Per baan naar de cloud: notities en tee, hole-correcties, gespeelde banen; elke gespeelde baan ook als eigen document (`users/<id>/courses/<baan>`), zodat hij op een nieuw apparaat in ±1 s klaarstaat |
| `js/holeplay.js` | Jouw gegevens per baan: notities per hole en je tee, nooit automatisch opgeruimd (voorheen mine.js). Slagen per hole in de ronde, hole afronden (slagen + putts + strafslagen). Ook (voorheen holepick.js): hole kiezen via het holenummer en terug; menu Hole en ronde (Hole 1 ▾, Par · lengte): holes, "Klopt hole X niet?", Holes kiezen, Andere baan, Over deze baan, Ronde afronden of stoppen; vanaf Ronde › Wijzig alleen de ronde-knoppen. Sinds v3 (slag voor slag): elke slag bewaart ook waar je stond, de ligging en de afstand tot de vlag (ROUND_V, SHOT_LIES, archShot). Sinds 3.2: lengte van je eerste putt per hole (PUTT_D, p1) |
| `js/live.js` | GPS (met nauwkeurigheid ±1 t/m ±9+ achter de knop), weer (nu + regen en de komende 4 uur, onweerwaarschuwing), bolletje bij de weerknop (rainKind: druppel, drie druppels of bliksem), hoogte, afstanden tot de green, vlag van vandaag. Ook (voorheen weather-tap.js): weer verversen met een tik, met korte melding. Weermelding tijdens een ronde (3.23.0): `wxNotice`, `wxNoticeCheck` |
| `js/spread.js` | Spreiding per club en kans op een hindernis (uit je gemeten slagen), en de spreidingsovaal op de kaart |
| `js/slope.js` | Hellingen op de green berekenen uit hoogtegegevens, plus puttadvies: bergop/bergaf en hoeveel cm naast de hole je mikt (voorheen putt.js) |
| `js/ahn.js` | Hoogtekaart AHN (PDOK) ophalen en uitpakken, RD-coördinaten, hellingen per green bewaren |
| `js/hazards.js` | Speellijn en hindernissen (water, bunkers) met afstanden. Ook (voorheen hazard-view.js): venster Hindernissen in gewone zinnen |
| `js/wind.js` | Windmodel: lengte, zijwind (op basis van vluchttijd), temperatuur, betrouwbaarheid en mikpunt; één berekening voor advies, foto en kaart. Bovenaan de doglegs (was dogleg.js): herkent de bocht en bomen op de rechte lijn |
| `js/aimbest.js` | Slimste mikpunt (Monte Carlo): per mikpunt (en bij de afslag per club) 300 denkbeeldige ballen met jouw spreiding; de keuze met de minste verwachte slagen wint. Plus de uitklapblokken Waarom hier mikken en Waarom deze club en dit mikpunt, en de ballen voor de kaartwolk (abCloud) |
| `js/aim.js` | Eindadvies: één mikpunt (strategie uit aimbest.js + wind + eigen neiging) en de slag naar je getikte punt. Onderaan het slagenplan op de kaart (was plan-draw.js): labels "afstand · club", eigen club een eigen lijn. Ook het blok "Naar je punt op de kaart" in Uitleg (tapBlock): club, afstand, mikpunt en wat er daarna over is |
| `js/advice.js` | Rekenkern: wind, temperatuur, clubkeuze, slagenplan (geeft gegevens, geen HTML). Clubkeuze `pickClub` (3.22.0): kortste club die er komt, bij gelijke afstand meeste loft (`clubRank`), voorkeursclub ★ (`c.fav`, binnen `FAV_OVER` m) wint; gedeeld via `chooseClub`, ook door het tasadvies (bag.js); sinds 3.23.0 telt binnen `CLUB_NEAR` (5 m) als gelijk, `clubPairNotes` voor het tasoverzicht |
| `js/advice-why.js` | "Waarom deze club?": wat wind, temperatuur, hoogte en ligging schelen; vlag voor of achter op de green = tip om op het midden te mikken |
| `js/map-wind.js` | Mikpunt (groen gestippeld + lichte windboog, open rondje als de app je landingsplek verschuift), spreiding (ovaal en kaartwolk met 300 stipjes), windpijl, je punt verslepen en de afstand bij water en bunkers op de kaart |
| `js/map.js` | Holekaart (Satelliet, Standaard of Perspectief) en meten op de kaart |
| `js/render.js` | Het scherm tekenen; niet automatisch hertekenen tijdens typen of verschuiven van de kaart |
| `js/mapzoom.js` | Kaart zoomen en verschuiven (knijpen, slepen, + / − / passend); rekenwerk voor Perspectief (kantelen en een tik terugrekenen). Sinds 3.23.0 horizontaal vegen (niet ingezoomd) = andere hole: `holeSwipeGo`, `holeSwipeEnd` |
| `js/view-baan.js` | Tabblad Baan: kaart vol beeld, bovenop hole; daaronder met GPS een platte strook met de afstand; linksboven het weer (tik = weervenster met de komende 4 uur; blauw druppeltje = regen op komst), onderin de kaart met club, advies en Ik sla nu (bij vlag/tee/green plaatsen: een plaatsbalk met Annuleren); 🏁 op de laatste hole. Bij een nieuwe baan: balk met stap 1 of 2 en geschatte voortgang |
| `js/view-shot.js` | De gele kaart onderin Baan (één regel): club kiezen, advies of je punt, Ik sla nu, Bal ligt hier; inhoud van het venster Meer. Is je bal hier?: ook de ligging kiezen (voorstel van de kaart). Uitleg met een punt op de kaart: eerst jouw punt, dan het advies van de app |
| `js/swipe.js` | Vensters omlaag vegen om te sluiten (vanaf de kop altijd, vanuit de inhoud alleen bovenaan: `swipeCanStart`; sinds 3.22.1 dicht pas voorbij de helft of met een flick, anders terugveren: `swipeCloses(dy,v,h)`, `swipeVel`; sinds 3.21.0 blijft de kop staan en wordt hij compact bij scrollen). Ook (voorheen play-sheet.js): baan op één schermhoogte, kaart past tussen de knoppen |
| `js/view-advice.js` | Het advies op Baan en het venster Uitleg advies (bovenaan het slagplan, daaronder uitklapblokken: waarom deze club, mikpunt, tips, hindernissen en "Wat zie je op de kaart?") |
| `js/overlay.js` | Vensters over de app (één manier voor alle vensters), met ‹ Terug naar het vorige venster |
| `js/view-green.js` | De green van dichtbij: kort puttadvies bovenaan, hellingen; stap voor stap eerst de vlag en dan de bal tikken, daarna slepen; snelknoppen Voor/Midden/Achter voor de vlag (rechtsonder in de tekening); ↺ Opnieuw wist ze |
| `js/view-course.js` | Baan kiezen en lussen/holes kiezen; baanblad (keuzeregels Starttijd, Recensies en Baangegevens per land, jouw rondes, eigen sterren en notitie); vóór de start handicap, course rating en slope (onthouden per baan + lus) |
| `js/coursedata.js` | Scorekaartgegevens die niet op OpenStreetMap staan (par, SI, course rating en slope per tee; nu Welderen par 3/4), je eigen par-correcties per baan, en links voor het baanblad (courseLinks), land van een baan (courseCountry), clubgegevens ook van het clubhuis (mergeClubTags), banen in de buurt uit twee bronnen (mergeNearby) en keuzelijsten per land (courseOptions) |
| `js/tee-color.js` | Van welke tee je speelt (kleur per baan) en waar je staat (tee, fairway, rough, bunker, green): de kleur van de kaart onderin Baan |
| `js/round-flow.js` | Ook de link "Route tot nu naar Strava"; Ronde afronden of stoppen (bewaren tot zover of niet), ook vanaf de laatste hole |
| `js/trail.js` | Je looproute tijdens een ronde (punt elke 15 m, of 8 m met Nauwkeurig) en het GPX-bestand voor Strava; de routes van de laatste 5 bewaarde rondes, ingepakt bewaard (trailPack), samengevoegd (trailMerge) en ingelogd in de cloud (trails/last, trailSync). Alleen punten bij de baan en niet sneller dan 25 km/u (trailOk), zodat een autorit niet in de route komt. Onderaan het venster Naar Strava (was view-strava.js) |
| `js/plan.js` | Ronde plannen (sinds 3.15.0): baan, datum en tee-tijd; de kaart "Je volgende ronde" met de weersverwachting (per uur binnen 3 dagen, per dag tot 7 dagen), kledingadvies en clubs bij de verwachte wind (`bagAdvice(wx)` in bag.js). Sinds 3.17.0 ook het startscherm van een baan (Spelen, Bekijken, Plannen; `startChoice` in view-baan.js, `startPlay`, ui.startMode); sinds 3.19.0 één instelscherm voor Spelen en Bekijken (ui.startView, `toSetup`, `viewNeedsPick`; Andere holes kiezen gaat er direct heen), datumknoppen in het venster en `planRedraw` (niet hertekenen terwijl een venster open is). Ook "Alleen bekijken" (geen route, scores of slagen), zonder scorevenster en zonder Ik sla nu en de vraag als je een ronde start ver van de baan. Alleen de plek van de baan gaat naar Open-Meteo. |
| `js/view-slag.js` | Venster Zelf rekenen: afstand, wind en ligging zelf invullen (zonder GPS of holedata, of op de range) |
| `js/view-ronde.js` | Zonder lopende ronde: melding "Nog geen ronde bezig"; Tabblad Ronde als scorekaart (tik op een score om te wijzigen, Baan blijft op je hole), het scoreformulier van Hole af, handicap |
| `js/view-history.js` | Tabblad Ronde: statistieken (met geschatte handicap) en eerdere rondes |
| `js/view-coach.js` | Kaart Coach op Ronde: handicap, doel met voortgang, waar verlies je slagen, trendgrafiek en training deze week |
| `js/view-game.js` | Uitleg spelvormen (gameHelp), aantal spelers per vorm; Spelvorm-venster zonder lege speler, lege rijen opruimen (gamePrune); Flightscores als concept tot Opslaan, Wis-knop; Flight- en spelvormrijen op de scorekaart, spelvorm bewaren bij de ronde; Kaart Spelvorm op Ronde en de scores van je flightgenoten per hole |
| `js/view-account.js` | Kaart Account: inloggen en synchronisatie |
| `js/view-shots.js` | Tabblad Tas: gemeten slagen en spreiding per club, en de kaart Tasadvies (ingeklapt) |
| `js/view-extra.js` | Inhoud van notitie, tee (kleur en lengte) en kaart corrigeren; batterij sparen |
| `js/tour.js` | Uitleg en rondleidingen (Meer): op het kaartscherm staat de ballon bovenin zodat de gele kaart zichtbaar blijft; 7 rondleidingen die stap voor stap aanwijzen wat waar staat (donker scherm, uitgelicht onderdeel, ballon met Terug/Volgende/Stoppen), wisselt zelf van tab, slaat stappen zonder onderdeel over, ✓ bij gedaan. Wijst alleen aan. Wordt pas geladen als je hem opent (prefetch in index.html voor offline); in de console controleert tourCheck() of elke stap zijn onderdeel vindt |
| `js/map-tools.js` | Knop Groot / Normaal (fullBtn); Kaartknop wisselt Kaart, Satelliet en POV (MAP_VIEWS; POV is bèta); op een laag scherm Hele hole en Groot rechts onderin (fitZoomBtns); Mikpunt en Spreiding aan/uit; niets verborgen = Wijzig in plaats van Meer; Knoppen op de kaart (44×44, eigen lijn-iconen): links onder het weer en rechts onder de volgende-hole-knop, hooguit 4 per kant; ⋯ Meer klapt omlaag open. Green = hellingen en vlag. Instellingen › Knoppen op de kaart: drie groepen om te verslepen of Links/Rechts/Meer, met voorbeeldtekening (keuze Links/Rechts/Verborgen) |
| `js/speak.js` | Advies voorlezen: op verzoek (🔊), of automatisch bij elke hole en slag, lang of kort. Handig met Ray-Ban Meta of oortjes via Bluetooth; de instellingen staan direct op Meer |
| `js/play-actions.js` | Knoppen en invoer van deze kaarten (events.js roept ze eerst aan) |
| `js/changelog.js` | Versiegeschiedenis (tik op het versienummer bovenin). Nieuwste bovenaan. Bij elke versie een regel toevoegen . Datums met jaartal; 3.0–3.11 als ingeklapte samenvatting (sum:1) |
| `js/changelog-old.js` | Versie 1 en 2 als ingeklapte samenvatting onderaan de versiegeschiedenis (apart zodat changelog.js klein blijft) |
| `js/view-tas.js` | Tabblad Tas: clubs, merk, overzicht, tasadvies, gemeten slagen; de regel Sorteren op Club · Afstand · Aangepast (`tasSortRow` in bag.js; bag.manual false, "dist" of true) staat boven de lijst; slepen wordt uitgelegd in de rondleiding; inhoud van het venster Back-up; de lijst bij Club toevoegen / wisselen (voorheen picker-options.js) |
| `js/view-settings.js` | Tabblad Meer in zes vlakken (ook: `bagAdvKeep`/`bagAdvGroups` van het tasadvies, sinds 3.22.2) (sinds 3.20.0 inklapbaar, `setSum` geeft de samenvatting als een vlak dicht is; open/dicht onthouden via ui.tasFold, standaard Account en In de baan open: `FOLD_DEF` in overlay.js) (Account, In de baan (met je handicap), Weergave, Gegevens, Bèta, Hulp en info) met schakelaars voor voorlezen, batterij sparen, Strava-route nauwkeurig, onderbalk compact, licht of donker automatisch (of Donker aan/uit) en bèta-functies, venster Regels en etiquette (rulesBody), taalkeuze als lijst (langBody), regel Uitleg en rondleidingen, op het welkomstscherm Rondleiding in 1 minuut; Tabblad Instellingen: account, uiterlijk, voorlezen, batterij, opgeslagen banen, back-up, versie, en wie de app maakte. Ook (voorheen view-storage.js): kaart Opgeslagen banen |
| `js/events.js` | Knoppen (tikken) en hole afronden |
| `js/events-input.js` | ✕ om velden leeg te maken, getallen selecteren bij tikken, keuze in het baanblad onthouden; Typen en velden wijzigen, inloggen met de maillink, clubkeuze, toetsen. Onderaan slepen om te sorteren (was dragsort.js): clubs in de Tas en de knoppen op de kaart |
| `js/main.js` | Opstarten (als laatste geladen), Scherm aan en de GPS-knop bovenin (vaste tekst, bolletje = stand) |
| `tests.html` + `js/tests*.js` | Tests van de rekenkern; de uitslag staat per onderwerp in uitklapbare groepen (`js/tests-report.js`), groepen met een fout bovenaan en open. Elke test heeft een nummer en uitleg (`js/tests-info-a.js`, `js/tests-info-b.js`); knop Opnieuw draaien. Link vanuit Instellingen › Versie |
| `sw.js` | Service worker: bewaart de app-bestanden zodat de app zonder internet opent (alleen via https). Alleen de app zelf wordt als startpagina bewaard, niet de testpagina |

Richtlijn: houd elk bestand onder ±250 regels / ±15 KB en bij één onderwerp; dit wordt bij elke wijziging nagelopen. Rekenwerk staat in pure functies (testbaar); de `view-`bestanden maken er alleen HTML van.

## Talen

De app is Nederlands (standaard) en Engels. Je kiest de taal bij Meer › Taal / Language; de keuze wordt onthouden en wisselen gaat zonder herladen.

- Teksten staan in `js/lang-nl.js` en `js/lang-en.js`, met precies dezelfde sleutels. In de code: `t("sleutel", {plaatshouders})`.
- Ontbreekt een sleutel, dan toont de app de Nederlandse tekst en noteert de sleutel in `I18N_MISSING`; een technische sleutel komt nooit in beeld.
- Opgeslagen gegevens (clubs, spelvormen, windrichtingen) blijven intern Nederlands; alleen de weergave wordt vertaald. Back-ups en rondes werken dus in beide talen.
- Bewust niet vertaald: baan- en lusnamen van OpenStreetMap, zelf getypte namen, de oude versiegeschiedenis, de meldtekst van Probleem melden en de testpagina.
- Een taal toevoegen: kopieer `js/lang-en.js` naar bijvoorbeeld `js/lang-de.js` (begint met `I18N.de={`), vertaal de teksten en voeg de taal toe aan `LANGS` in `js/i18n.js` met `bundled:false`. Zet het bestand als `<link rel="prefetch" href="js/lang-de.js?v=…">` in `index.html` (dan bewaart de service worker het en werkt het offline) en laad het voor de tests in `tests.html`. De test "elke tekstsleutel bestaat" controleert of er niets ontbreekt.

## Nieuwe versie uitbrengen

1. Verhoog `APP_VERSION` in `js/config.js` volgens major.minor.patch (vanaf 2.0.0: major = grote verandering, minor = nieuwe functie, patch = oplossing of kleine aanpassing) en zet hetzelfde nummer achter elke `?v=` in `index.html` en `tests.html`, en bij `VERSION` in `sw.js` (anders blijven apparaten de oude bewaarde versie gebruiken). Open daarna `tests.html`: de test "Versienummer overal gelijk" meldt het als je er één vergeten bent.
2. Upload alle bestanden **in één keer** (GitHub staat hooguit 100 bestanden per upload toe; houd het totaal daaronder; nu 99 bestanden, dus een nieuw bestand kan alleen als er een vervalt). Twee uploads kort na elkaar breken de eerste publicatie af, en dan staat er een tijdje een half bijgewerkte, kapotte site online.
3. Wacht tot bij het tabblad **Actions** van de repository een groen vinkje staat (meestal 1–5 minuten). Pas dan staat de nieuwe versie online.
4. Controleer onderaan het tabblad **Tas** dat het nieuwe versienummer staat.

Het `?v=`-nummer zorgt dat apparaten de nieuwe CSS- en JS-bestanden ophalen in plaats van oude uit hun geheugen.

## Testen

Open `tests.html` (bijv. `https://jouwnaam.github.io/mijn-caddy/tests.html`). Alle tests horen groen te zijn. Draai ze na elke wijziging; ze raken je opgeslagen gegevens niet.

## Inloggen en cloud (Firebase)

Inloggen is niet verplicht. Wie inlogt (tabblad **Tas → Inloggen**) krijgt een link per mail; daarna staan tas, metingen en eerdere rondes ook in Firebase Firestore en zijn ze op elk apparaat gelijk.

- De app praat met Firebase via de REST-API (gewone `fetch`), zonder extra bibliotheek.
- Op het beginscherm-icoon: houd de link in de mail ingedrukt, kies **Kopieer link** en plak hem in de app.
- Samenvoegen per onderdeel: per club, meting, instelling, notitie en hole-correctie wint de nieuwste wijziging; rondes van alle apparaten blijven bewaard, verwijderde blijven weg. Een voorbeeldtas wint nooit van een echte tas.
- In de cloud: tas en metingen, handicap(doel), course rating en tee-kleur, rondes, notities en tee per baan, hole-correcties, gespeelde banen (elk ook als eigen document onder users/&lt;id&gt;/courses). Niet: luchtfoto's, hellingen, gelopen routes, uiterlijk.
- Zuinig met de gratis daglimiet (Firestore: 50.000× lezen, 20.000× schrijven per dag): een wijziging wordt na 10 s rust in één keer weggeschreven zonder eerst te lezen; automatisch ophalen gebeurt hooguit elk kwartier; na ophalen wordt alleen geschreven als er iets veranderd is. Eén gebruiker zit op een golfdag rond de 20–50 keer lezen en schrijven.
- Benodigde instellingen in Firebase: Authentication met **Email link** aan, je GitHub-adres bij **Authorized domains**, en deze Firestore-regels:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```


## Van website naar app (fase 4)

De website blijft de basis. Een iPhone-app is dezelfde code, verpakt met [Capacitor](https://capacitorjs.com). Alles wat per apparaat verschilt zit in `js/platform.js`; in de app vervangt `platNative()` alleen de onderdelen waarvoor een plug-in aanwezig is. Op de website gebeurt er niets anders.

**Al klaar (3.13.0, stap 4a)**

| In de app | Plug-in | Wat het oplevert |
|---|---|---|
| GPS | `@capacitor-community/background-geolocation` | Afstanden en Strava-route ook met het scherm uit |
| Voorlezen | `@capacitor-community/text-to-speech` | Stemmen van de iPhone, ook op slot |
| Delen | `@capacitor/share` + `@capacitor/filesystem` | GPX-bestand en tekst via het deelmenu |
| Kopiëren | `@capacitor/clipboard` | Back-up en meldingen kopiëren |
| Scherm aan | `@capacitor-community/keep-awake` | iPhone gaat niet op slot tijdens de ronde |
| Opslag | `@capacitor/preferences` | Reservekopie die iOS nooit opruimt; teruggezet als de gewone opslag leeg is |

- Inloggen: de link in de mail gaat naar de website (`WEB_URL`). In de app kopieer je hem en plak je hem in het inlogscherm.
- Updates: in de app geen herlaad-melding; nieuwe versies via TestFlight of de App Store.
- Getest met nep-plug-ins (test "Echte app (Capacitor)"); nog niet op een echte iPhone.

**Nog te doen (stap 4b en verder, met een Mac of een macOS-bouwserver in de cloud)**

1. Nieuwe map buiten deze repo, met Node.js: `npm init -y`, dan `npm i @capacitor/core @capacitor/ios` en `npm i -D @capacitor/cli`, plus de plug-ins uit de tabel.
2. De websitebestanden (zonder README, tests en `.git`) in een map `www` zetten.
3. `capacitor.config.json`:
   ```json
   { "appId": "nl.mijncaddy.app", "appName": "Mijn Caddy", "webDir": "www" }
   ```
4. `npx cap add ios`, dan `npx cap sync ios` en `npx cap open ios` (Xcode).
5. In `ios/App/App/Info.plist`: `NSLocationWhenInUseUsageDescription`, `NSLocationAlwaysAndWhenInUseUsageDescription` (uitleg waarom: afstanden en je route), en bij `UIBackgroundModes` het item `location`.
6. In Xcode je Apple-account kiezen (gratis: 7 dagen op je eigen iPhone; betaald: TestFlight en App Store) en op je iPhone draaien.

Nog na te gaan voor publicatie: de voorwaarden van de satellietfoto buiten Nederland (Esri), en de lettertypen (Google Fonts) liever meeleveren in de app.


## Veiligheid en privacy

- Geen eigen server en geen wachtwoorden. Zonder inloggen blijven tas, scores en metingen alleen op je apparaat.
- De Firebase-gegevens in `js/config.js` (apiKey, projectId) zijn bedoeld om openbaar te zijn; de beveiliging zit in de Firestore-regels: alleen de ingelogde gebruiker kan zijn eigen gegevens lezen en schrijven.
- Gegevens uit de cloud worden net zo gecontroleerd en opgeschoond als een back-up.
- Een Content Security Policy staat alleen de eigen scripts toe en alleen verbindingen met de diensten die de app nodig heeft.
- Gegevens van buiten (baannamen, zoekresultaten) worden ontsmet voordat ze op het scherm komen.
- Voor weer, hoogte en baangegevens wordt je locatie naar Open-Meteo, PDOK (hoogtekaart, alleen in Nederland) en de OpenStreetMap-diensten gestuurd.

## Bronnen

- Baan- en holegegevens: © OpenStreetMap-bijdragers (Overpass, Nominatim, Photon)
- Weer: Open-Meteo; hoogte buiten Nederland: Open-Meteo
- Hoogte en hellingen in Nederland: Actueel Hoogtebestand Nederland (AHN, 0,5 m maaiveld) via PDOK
- Luchtfoto Nederland: PDOK / Beeldmateriaal Nederland
- Luchtfoto buiten Nederland: Esri World Imagery
