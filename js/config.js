/* Mijn Caddy - config.js
   Instellingen, bronnen en vaste lijsten (clubs, merken, wind, ligging). Geen logica. */
"use strict";
/* ================= Instellingen & bronnen ================= */
const OVERPASS=["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter","https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
const METEO="https://api.open-meteo.com/v1/";
// Firebase (inloggen + cloud-opslag). Deze gegevens zijn openbaar bedoeld en mogen in de website staan: de beveiliging
// zit in de databaseregels in Firebase (alleen de ingelogde gebruiker kan bij zijn eigen gegevens).
const FIREBASE={apiKey:"AIzaSyBTQXIbgvUV3j5SbSqeeuCR_Y687NgVCic",projectId:"mijn-caddy"};
const FB_AUTH="https://identitytoolkit.googleapis.com/v1/accounts:";
const FB_TOKEN="https://securetoken.googleapis.com/v1/token";
const FB_DB=`https://firestore.googleapis.com/v1/projects/${FIREBASE.projectId}/databases/(default)/documents/`;
// Versie van de app: verhoog dit bij elke nieuwe upload, en zet hetzelfde nummer achter ?v= in index.html
// (dan haalt de iPhone gegarandeerd de nieuwe bestanden op in plaats van oude uit zijn geheugen)
// Versie volgens major.minor.patch (vanaf 2.0.0; daarvoor datumversies zoals 2026.12.14-57). Bij elke upload ophogen:
// major = grote verandering in gebruik of opslag, minor = nieuwe functie of zichtbare verbetering, patch = fout, tekst of kleine opmaak.
const APP_VERSION="3.22.2";
// Zoals je hem ziet (getest): 2.0.0 → v2.0, 2.1.3 → v2.1.3; een oude datumversie blijft zoals hij was
const versionLabel=v=>{const m=/^(\d+)\.(\d+)\.(\d+)$/.exec(String(v||""));return m?`v${m[1]}.${m[2]}${m[3]!=="0"?"."+m[3]:""}`:String(v||"");};
// Voorbeeldtas voor nieuwe gebruikers (gemiddelde amateur, carry / totaal in meters). Ieder past hem aan of zet een eigen back-up terug.
const BAG_VERSION="v2";
const EXAMPLE_BAG=[["Driver",200,220],["3-hout",180,195],["Hybride 4",165,175],["5-ijzer",155,163],["6-ijzer",145,152],
  ["7-ijzer",135,141],["8-ijzer",125,130],["9-ijzer",115,119],["PW",105,108],["GW 52°",90,93],["SW 56°",75,77],["Putter",0,0]];
const myBag=()=>({clubs:EXAMPLE_BAG.map((c,i)=>({id:"e"+i,name:c[0],carry:c[1],total:c[2],brand:""})),
  example:true,fav:90,version:BAG_VERSION,orderV:1,hcp:28.6}); // hcp: jouw handicap als startwaarde (wijzig bij Ronde)
const BRANDS=["Titleist","TaylorMade","Callaway","Ping","Cobra","Mizuno","Srixon","Cleveland","Wilson","Honma","PXG","Bridgestone","Benross",
  "Odyssey","Scotty Cameron","Yonex","XXIO","Tour Edge","Ben Hogan","Takomo","Sub70","Miura","Epon","Fourteen","Lynx","MacGregor","Dunlop",
  "Powerbilt","US Kids Golf","Cobra-Puma","Evnroll","Bettinardi","L.A.B. Golf","Wilson Staff","Inesis","Kirkland","Vega","Krank"];
const newRound=(n,course,pars)=>({course:course||"",started:new Date().toISOString().slice(0,10),tid:Date.now().toString(36), // tid: route-id (trail.js)
  holes:Array.from({length:n||18},(_,i)=>({par:pars?pars[i]:4,score:null,putts:null,fw:null}))});
const WINDS=[{k:"Licht",v:10,b:"2–3 Bft"},{k:"Matig",v:20,b:"4 Bft"},{k:"Stevig",v:30,b:"5 Bft"},{k:"Hard",v:45,b:"6+ Bft"}];
WINDS.forEach((w,i)=>Object.defineProperty(w,"k",{get:()=>t("wk."+i)})); // naam van de windkracht in de gekozen taal
// n = volledige naam, s = korte naam op de knoppen (past op één regel), f = hoeveel van je normale afstand
const LIES={tee:{n:"Afslag",s:"Tee",f:1},fairway:{n:"Fairway",s:"Fairway",f:1},rough:{n:"Lichte rough",s:"Rough",f:.95},deep:{n:"Zware rough",s:"Diep",f:.85},bunker:{n:"Fairwaybunker",s:"Bunker",f:.9}};
// Naam (n) en kort label (s) in de gekozen taal: lie.<code> en lie.<code>.s in lang-*.js
Object.keys(LIES).forEach(k=>Object.defineProperties(LIES[k],{n:{get:()=>t("lie."+k)},s:{get:()=>t("lie."+k+".s")}}));
const lieOpts=keys=>keys.map(k=>[k,LIES[k].s]); // voor seg("lie",…)
const COMPASS=[];["N","NO","O","ZO","Z","ZW","W","NW"].forEach((d,i)=>Object.defineProperty(COMPASS,i,{get:()=>t("cmp."+d),enumerable:true})); // windrichting in de gekozen taal (N/NE/…)

const CATALOG=[["Driver",200,220,"hout 1 wood"],["3-hout",180,195,"houten 3 wood fairway"],["4-hout",172,185,"houten 4 wood fairway"],["5-hout",168,180,"houten 5 wood fairway"],
  ["7-hout",158,168,"houten 7 wood fairway"],["9-hout",150,160,"houten 9 wood fairway"],
  ["Hybride 2",180,190,"hybrid rescue utility"],["Hybride 3",172,182,"hybrid rescue utility"],["Hybride 4",165,175,"hybrid rescue utility"],
  ["Hybride 5",158,167,"hybrid rescue utility"],["Hybride 6",150,158,"hybrid rescue utility"],["Hybride 7",142,150,"hybrid rescue utility"],
  ["2-ijzer",175,184,"iron ijzer 2"],["3-ijzer",168,176,"iron ijzer 3"],["4-ijzer",160,168,"iron ijzer 4"],["5-ijzer",155,163,"iron ijzer 5"],
  ["6-ijzer",145,152,"iron ijzer 6"],["7-ijzer",135,141,"iron ijzer 7"],["8-ijzer",125,130,"iron ijzer 8"],["9-ijzer",115,119,"iron ijzer 9"],
  ["PW",105,108,"pitching wedge 46 48"],["AW 50°",95,98,"approach gap wedge 50"],["GW 52°",90,93,"gap wedge 52"],["SW",75,77,"sand wedge"],["SW 54°",80,82,"sand wedge 54"],
  ["SW 56°",75,77,"sand wedge 56"],["LW 58°",67,69,"lob wedge 58"],["LW 60°",60,61,"lob wedge 60"],["LW 64°",50,51,"lob wedge 64"],
  ["Chipper",30,45,"chip"],["Putter",0,0,"putt"]].map(([name,carry,total,alias])=>({name,carry,total,hay:(name+" "+alias).toLowerCase().replace(/[-°]/g," ")}));
const BRAND_ABBR={"Titleist":"TIT","TaylorMade":"TM","Callaway":"CAL","Ping":"PING","Cobra":"COB","Mizuno":"MIZ","Srixon":"SRX","Cleveland":"CLE",
  "Wilson":"WIL","Wilson Staff":"WS","Honma":"HON","PXG":"PXG","Bridgestone":"BS","Benross":"BEN","Odyssey":"ODY","Scotty Cameron":"SC","Yonex":"YNX",
  "XXIO":"XXIO","Tour Edge":"TE","Ben Hogan":"BH","Takomo":"TAK","Sub70":"S70","Miura":"MIU","Epon":"EPON","Fourteen":"14","Lynx":"LYNX",
  "MacGregor":"MAC","Dunlop":"DUN","Powerbilt":"PB","US Kids Golf":"USK","Cobra-Puma":"COB","Evnroll":"EVN","Bettinardi":"BET","L.A.B. Golf":"LAB",
  "Inesis":"INE","Kirkland":"KIR","Vega":"VEGA","Krank":"KRK"};
// Bèta: proeffuncties die je zelf aanzet in Meer › Bèta (ui.beta, per apparaat bewaard). Geen aparte versie of branch nodig:
// alles zit in dezelfde app en staat standaard uit. Nieuwe proeffunctie? Eén regel in BETA (met tekst beta.<k> en beta.<k>Sub)
// en in de code betaOn("<k>"). Is hij af, dan de regel weghalen en betaOn(...) vervangen door true.
const BETA=[{k:"pov"}];
const betaOn=k=>!!(typeof ui==="object"&&ui&&ui.beta&&ui.beta[k]);
