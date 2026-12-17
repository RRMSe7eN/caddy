/* Mijn Caddy - tests-report.js
   Toont de uitslag van alle tests, ingedeeld per onderwerp in uitklapbare groepen. Groepen met een fout staan
   bovenaan en zijn al open. De indeling gaat op de naam van de test (eerste regel die past wint).
   Elke test heeft een nummer (groep.test) en klapt open met uitleg uit tests-info-a.js en tests-info-b.js. */
"use strict";
const TEST_GROUPS=[
  ["Handicap en Stableford","🏌",/andicap|Stableford|Strokeindex|WHS|Course rating|Slagen per hole/],
  ["Opslaan, back-up en cloud","💾",/Back-up|Opslag|Samenvoegen|Cloud|ynchron|Inloglink|E-mail|Notitie en tee|Verwijderde ronde|Opgeslagen banen|Rondegeschiedenis/],
  ["Wind en weer","💨",/[Ww]ind|Kou|koude|[Ww]eer|Betrouwbaarheid|°C|speelt als/],
  ["Green en putten","⛳",/Helling|Hoogtekaart|Puttadvies|Green 5 m/],
  ["Ronde en score","📋",/[Rr]onde|Hole |Gemeten slag|Scorekaart|Lus van|Eerste 9|Statistieken|Waar verlies|Trend|Matchplay|Skins:|Scramble/],
  ["Tas en clubs","🎒",/[Tt]as|[Cc]lub|Volgorde|Foute meting|Training/],
  ["Advies, mikpunt en hindernissen","🎯",/[Aa]dvies|[Mm]ik|Vlag|Spreiding|[Hh]indernis|Water dwars|Bunker rechts|Dogleg|Vuistregel|GPS bij de tee|lijn wordt/],
  ["Kaart, GPS en route","🗺",/Afstand|[Rr]ichting|polygoon|Kaart|hertekenen|Besparingsmodus|Route|GPX|RD-|Waar sta je|komma/],
  ["Scherm en bediening","📱",/./]];
function testGroup(name){return TEST_GROUPS.find(g=>g[2].test(name))[0];}
function showResults(){
  const pass=results.filter(r=>r.ok).length,fail=results.length-pass;
  const out=document.getElementById("out"),sum=document.getElementById("sum"),ver=document.getElementById("ver");
  if(ver)ver.textContent="Versie "+versionLabel(APP_VERSION);
  sum.textContent=fail?`${fail} van ${results.length} tests mislukt`:`Alle ${results.length} tests geslaagd`;
  sum.className=fail?"bad":"good";
  const groups=TEST_GROUPS.map(g=>({name:g[0],icon:g[1],list:results.filter(r=>testGroup(r.name)===g[0])})).filter(g=>g.list.length);
  groups.sort((a,b)=>b.list.filter(r=>!r.ok).length-a.list.filter(r=>!r.ok).length);
  const esc2=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  // Nummer = groep.test in de vaste volgorde van TEST_GROUPS, zodat een nummer niet verspringt als er iets misgaat
  groups.forEach(g=>g.no=TEST_GROUPS.findIndex(x=>x[0]===g.name)+1);
  const info=n=>typeof TEST_INFO!=="undefined"&&TEST_INFO[n]?TEST_INFO[n]:"Geen extra uitleg.";
  const when=new Date().toLocaleTimeString("nl-NL",{hour:"2-digit",minute:"2-digit",second:"2-digit"});
  out.innerHTML=`<div class="tbtns"><button type="button" id="rerun">↻ Opnieuw draaien</button><button type="button" id="openAll">Alles uitklappen</button><button type="button" id="closeAll">Alles inklappen</button><span class="twhen">Gedraaid om ${when}</span></div>`+
    groups.map(g=>{const f=g.list.filter(r=>!r.ok).length;
      return`<details class="tgroup ${f?"bad":"good"}" ${f?"open":""}><summary><span>${g.no}. ${g.icon} ${esc2(g.name)}</span><b>${f?`✗ ${f} fout`:`✓ ${g.list.length}`}</b></summary><ul>${
        g.list.map((r,i)=>`<li class="${r.ok?"good":"bad"}"><details ${r.ok?"":"open"}><summary><em>${g.no}.${i+1}</em> ${r.ok?"✓":"✗"} ${esc2(r.name)}</summary><p>${esc2(info(r.name))}${r.ok?"":`<br><b>Fout:</b> ${esc2(r.msg)}`}</p></details></li>`).join("")}</ul></details>`;}).join("");
  // Opnieuw draaien = de pagina opnieuw laden; de tests draaien bij elke keer laden
  document.getElementById("rerun").onclick=()=>location.reload();
  document.getElementById("openAll").onclick=()=>out.querySelectorAll("details").forEach(d=>d.open=true);
  document.getElementById("closeAll").onclick=()=>out.querySelectorAll("details").forEach(d=>d.open=false);
  document.title=(fail?"✗ ":"✓ ")+"Mijn Caddy tests";
}
// Versie overal gelijk: config.js (APP_VERSION), sw.js en elke ?v= in index.html en tests.html. Vergeet je er één,
// dan krijgt de iPhone een oud bestand uit de opslag van de service worker. Leest bestanden, dus pas daarna tonen.
async function versionCheck(){
  const read=async u=>{try{const r=await fetch(u+"?vc="+Date.now(),{cache:"no-store"});return r.ok?await r.text():"";}catch(e){return"";}};
  const idx=await read("index.html"),sw=await read("sw.js");
  test("Versienummer overal gelijk: app, service worker, index.html en tests.html",()=>{
    ok(idx&&sw,"index.html of sw.js kon niet gelezen worden");
    eq((sw.match(/const VERSION="([^"]+)"/)||[])[1],APP_VERSION,"versie in sw.js");
    const own=[...document.querySelectorAll("script[src],link[href]")].map(e=>e.getAttribute("src")||e.getAttribute("href")).filter(u=>u.includes("?v="));
    const all=own.map(u=>"tests.html "+u).concat((idx.match(/[\w./-]+\?v=[\w.]+/g)||[]).map(u=>"index.html "+u));
    ok(all.length>100,`te weinig ?v= gevonden (${all.length})`);
    const wrong=all.filter(u=>u.split("?v=")[1]!==APP_VERSION);
    ok(!wrong.length,`oude versie bij ${wrong.length} bestand(en), bv. ${wrong.slice(0,3).join(", ")}`);
  });
  // Elk ui-veld dat de app gebruikt staat op precies één lijst in state.js: bewaren (UI_KEEP) of tijdelijk (UI_TEMP)
  const srcs=(idx.match(/js\/[\w-]+\.js(?=\?v=)/g)||[]).filter(u=>!/tests/.test(u)),code=(await Promise.all(srcs.map(read))).join("\n");
  test("Instellingen: elk ui-veld staat op de bewaar- of tijdelijke lijst, en alleen bewaarde velden worden opgeslagen",()=>{
    ok(srcs.length>50&&code.length>100000,`te weinig code gelezen (${srcs.length} bestanden)`);
    const names=new Set([...code.matchAll(/(?<![\w.$])ui\.([A-Za-z_]\w*)/g)].map(m=>m[1]).concat([...code.matchAll(/\bseg\("(\w+)"/g)].map(m=>m[1]).filter(n=>n!=="loop2")));
    const both=UI_KEEP.filter(n=>UI_TEMP.includes(n)),miss=[...names].filter(n=>!UI_KEEP.includes(n)&&!UI_TEMP.includes(n));
    ok(!both.length,"op beide lijsten: "+both.join(", "));ok(!miss.length,"op geen enkele lijst: "+miss.join(", "));
    const k=uiKeep({tab:"ronde",hole:3,panel:"privacy",sheet:{x:1},confirmStop:true,acctMsg:"x",oudVeld:1});
    eq(JSON.stringify(k),JSON.stringify({tab:"ronde",hole:3}),"alleen bewaarde velden");
  });
  // Elke tekstsleutel die de app gebruikt (t("…") in de code, data-i18n in index.html) staat in het Nederlandse woordenboek
  // Een eigen variabele t (bijv. de aangeklikte knop) naast t("…") in dezelfde functie: dan werkt vertalen daar niet
  test("Talen: geen eigen variabele t in een functie die teksten vertaalt",()=>{
    const bad=code.replace(/\r/g,"").split(/\n(?=\S)/).filter(c=>/\bt\("/.test(c)&&/(?:const|let|var) t=|[(,]t[,)]\s*=>|(?<![\w.$])t=>|function \w*\((?:\w+,)*t[,)]|\[\w+,t\]/.test(c));
    ok(!bad.length,"eigen t naast t(…): "+bad.map(c=>c.slice(0,50)).join(" | "));
  });
  test("Talen: elke tekstsleutel in de code bestaat in het woordenboek",()=>{
    // Elke tekst "voorvoegsel.naam" in de code waarvan het voorvoegsel in het woordenboek voorkomt (ook in t(a?"x":"y")); "tee.col."+id e.d. tellen niet mee
    const pre=new Set(Object.keys(I18N.nl).map(k=>k.split(".")[0])),lit=[...code.matchAll(/(?<!querySelector(?:All)?\()"([a-z]+)\.([\w.-]*[\w-])"(?!\s*\+)/g)].filter(m=>pre.has(m[1])).map(m=>m[1]+"."+m[2]);
    const keys=new Set(lit.concat([...idx.matchAll(/data-i18n(?:-aria|-title)?="([\w.]+)"/g)].map(m=>m[1])));
    ok(keys.size>=10,`te weinig sleutels gevonden (${keys.size})`);
    const miss=[...keys].filter(k=>!(k in I18N.nl));ok(!miss.length,"onbekende sleutel: "+miss.slice(0,5).join(", "));
  });
}
/* Tests van 3.23.0 (hier, omdat de andere testbestanden tegen de groottegrens zitten; ze draaien vóór showResults) */
test("Bijna even ver (binnen 5 m) telt als gelijk: meeste loft of ★ wint, met een melding in het overzicht", () => {
  const b0=bag;testBag();bag.clubs=bag.clubs.filter(c=>!/^[56]-ijzer|Driver/.test(c.name));
  bag.clubs.unshift({id:"i3",name:"3-ijzer",carry:148,total:163,brand:"",inBag:true},{id:"i4",name:"4-ijzer",carry:150,total:163,brand:"",inBag:true});
  eq(pickClub(146,1).club.name,"4-ijzer","4-ijzer (meer loft) i.p.v. 3-ijzer");eq(pickClub(146,1).alt.name,"3-ijzer","3-ijzer als alternatief");
  let n=clubPairNotes(playable());ok(n.some(x=>x.k==="tas.near"&&x.pick.name==="4-ijzer"),"melding bijna even ver");
  bag.clubs[0].fav=true;eq(pickClub(146,1).club.name,"3-ijzer","★ op het 3-ijzer");delete bag.clubs[0].fav;
  bag.clubs[0].carry=140;n=clubPairNotes(playable());ok(n.some(x=>x.k==="tas.shorter"&&x.a.name==="3-ijzer"),"3-ijzer duidelijk korter: klopt meting?");
  eq(pickClub(128,1).club.name,"7-ijzer","10 m verschil blijft gewoon");
  bag=b0;
});
test("Weermelding tijdens een ronde: regen in het komende uur, flink andere wind; niet twee keer per bui", () => {
  const dry={code:1,mm:0,pp:0,t:"11:00"},wet={code:61,mm:1,pp:80,t:"11:00"},w=(h,spd,dir)=>({code:1,mm:0,spd,dir,hours:[h]});
  eq(wxNotice(null,w(wet,10,200),null).k,"rain","regen op komst");eq(wxNotice(w(wet,10,200),w(wet,10,200),null),null,"zelfde bui: geen tweede melding");
  eq(wxNotice(w(dry,10,200),w(dry,12,210),{spd:10,dir:200}),null,"kleine verandering: niets");
  const s=wxNotice(w(dry,10,200),w(dry,22,200),{spd:10,dir:200});ok(s&&s.k==="wind"&&!s.turn&&s.spd===22,"10 km/u harder");
  ok(wxNotice(w(dry,15,350),w(dry,15,40),{spd:15,dir:350}).turn,"50° gedraaid (over noord)");
});
test("Kaart: horizontaal vegen = andere hole, voorbij 35% of met een flick; rustig en kort veert terug", () => {
  eq(holeSwipeGo(-140,0,375),1,"naar links voorbij 35%: volgende");eq(holeSwipeGo(150,0,375),-1,"naar rechts: vorige");
  eq(holeSwipeGo(-60,-1.5,375),1,"snelle veeg");eq(holeSwipeGo(-100,-0.3,375),0,"rustig, voor 35%: terug");
  eq(holeSwipeGo(-30,-3,375),0,"te kort");eq(holeSwipeGo(-140,1,375),0,"teruggehaald voor loslaten");
});
versionCheck().then(showResults);
if (typeof TEST_INFO === "object") Object.assign(TEST_INFO, {
  "Bijna even ver (binnen 5 m) telt als gelijk: meeste loft of ★ wint, met een melding in het overzicht": "Een 3-ijzer van 148 m en een 4-ijzer van 150 m gelden als gelijk: het advies kiest het 4-ijzer (meer loft), tenzij het 3-ijzer je voorkeursclub is. Gaat het 3-ijzer duidelijk korter, dan vraagt het overzicht of de meting klopt.",
  "Weermelding tijdens een ronde: regen in het komende uur, flink andere wind; niet twee keer per bui": "Tijdens een ronde een melding als er binnen het uur regen komt (één keer per bui) of als de wind 10 km/u verandert of 45° draait.",
  "Kaart: horizontaal vegen = andere hole, voorbij 35% of met een flick; rustig en kort veert terug": "Niet ingezoomd naar links of rechts vegen op de kaart gaat naar de volgende of vorige hole, net als bij de vensters: ver genoeg of snel genoeg, anders veert de kaart terug.",
  "Meer: vlakken klappen in, Account en In de baan standaard open, samenvatting als het dicht is": "Op Meer klap je elk vlak in of uit; de app onthoudt het. Een dicht vlak laat in één regel zien hoe het staat.",
  "Voorkeursclub: gelijke afstand = meeste loft, ★ wint als hij past, alles ★ = gewone regel": "Gaan hout 5 en ijzer 7 even ver, dan kiest de app het ijzer, tenzij het hout je voorkeursclub (★) is. Een ★ die te ver of te kort gaat telt niet mee.",
  "Tasadvies kiest als op de baan: ijzer 7 vóór even ver hout 5, ★ wint en komt anders als extra": "Het tasadvies gebruikt dezelfde kiesregel als het advies op de baan. Een voorkeursclub die niet nodig is, wordt als eerste extra voorgesteld als er plek is.",
  "Tas sorteren en opslagvenster: keuze zichtbaar, Aangepast na slepen, vier groepen, los venster banen": "Op Tas zie je of je op club of op afstand sorteert, en Aangepast als je zelf hebt gesleept. Opslag en data toont vier groepen, en Opgeslagen banen heeft een eigen venster.",
  "Hole-kiezer: rijen van 9, par klein eronder, ronde als lijst en afronden onderaan": "Holes 1 t/m 9 op één rij en 10 t/m 18 eronder. De rondeknoppen staan als lijst; afronden staat apart onderaan.",
  "Route: alleen punten bij de baan en niet sneller dan 25 km/u": "Start je de ronde thuis of rijd je weg zonder af te ronden, dan komt de autorit niet in je Strava-route. Een golfkarretje telt wel mee.",
  "Meer: handicap, licht/donker als schakelaars, regels en etiquette": "Je handicap pas je altijd aan in Meer. Licht of donker gaat met twee schakelaars, en er is een venster met regels, etiquette en veiligheid.",
  "Kaartwolk: dezelfde 300 ballen als de berekening, gekleurd naar ligging": "De stipjes op de kaart zijn precies de ballen waarmee de app het mikpunt kiest. Zo zie je zelf waarom: op het gekozen mikpunt vallen er minder in het water dan op de vlag.",
  "Perspectief (achter de bal): kantelen en een tik terugrekenen komen op hetzelfde punt uit": "In POV (bèta) is de kaart gekanteld. Tik je erop, dan rekent de app terug naar de juiste plek op de baan, zodat afstand en advies kloppen.",
  "Strava-route: Normaal (15 m) of Nauwkeurig (8 m), ingepakt bewaren, samenvoegen en terugzetten": "Je looproute wordt klein bewaard (±1 m nauwkeurig), zodat de laatste 5 routes ook via de cloud en in de tekstback-up mee kunnen. Van twee apparaten worden ze netjes samengevoegd.",
  "Echte app (Capacitor): betere onderdelen alleen als de plug-in er is; GPS en opslag in dezelfde vorm als de browser": "Voorbereiding op de iPhone-app: daar gebruikt de app GPS met het scherm uit, de stemmen van de iPhone en opslag die nooit wordt opgeruimd. Op de website verandert er niets.",
  "Weerknop: bolletje alleen als er iets valt, met 1 druppel, 3 druppels of bliksem": "Bij droog weer geen bolletje. Komt er regen, dan zie je één druppel, bij harde regen drie, en bij onweer een bliksemschicht.",
  "Back-up: heen en terug geeft dezelfde tas en rondes": "Wat je als tekst bewaart, komt bij terugzetten precies zo terug: clubs, metingen, favoriete afstand en rondes."
});
