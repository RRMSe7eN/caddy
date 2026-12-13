/* Mijn Caddy - tests-phase6.js
   Tests voor de route naar Strava (trail.js) en kort voorlezen (speak.js). */
"use strict";
test("Route: alleen goede GPS-punten, om de paar meter, met tijd", () => {
  let p=[];const t0=Date.UTC(2026,11,13,9,0,0);
  p=trailNext(p,[52.0,5.0],5,t0);eq(p.length,1,"eerste punt");
  p=trailNext(p,[52.00002,5.0],5,t0+5000);eq(p.length,1,"2 m verder: overslaan");
  p=trailNext(p,[52.001,5.0],50,t0+9000);eq(p.length,1,"slechte GPS (±50 m): overslaan");
  p=trailNext(p,[52.001,5.0],5,t0+60000);eq(p.length,2,"110 m verder: erbij");
  p=trailNext(p,[52.001,5.0],5,t0+60000+TRAIL.EVERY_MS);eq(p.length,3,"stilstaan: na 2 minuten toch een punt");
  const st=trailStats(p);near(st.km,0.111,0.002,"afstand in km");eq(st.min,3,"duur in minuten");
});
test("Route: te veel punten wordt dunner, eerste en laatste blijven", () => {
  let p=[];for(let i=0;i<TRAIL.MAX_PTS;i++)p.push([52+i*1e-4,5,i*1000]);
  const q=trailNext(p,[53,5],5,TRAIL.MAX_PTS*1000);
  ok(q.length<=TRAIL.MAX_PTS/2+2,"ongeveer de helft");eq(q[0][2],0,"begin blijft");eq(q[q.length-1][0],53,"nieuwste punt blijft");
});
test("GPX: geldig voor Strava, met tijden en veilige tekst", () => {
  const g=gpxText([[52,5,Date.UTC(2026,11,13,9)],[52.001,5,Date.UTC(2026,11,13,9,5)]],"Golf <Test> & co","9 holes");
  ok(g.startsWith('<?xml version="1.0"'),"xml-kop");ok(/<gpx version="1.1"/.test(g),"gpx 1.1");
  eq((g.match(/<trkpt /g)||[]).length,2,"twee punten");ok(g.includes("<time>2026-12-13T09:05:00.000Z</time>"),"tijd in UTC");
  ok(g.includes("Golf &lt;Test&gt; &amp; co")&&!g.includes("<Test>"),"naam ontsnapt");ok(g.includes("<type>golf</type>"),"sport golf");
});
test("Voorlezen kort: hole, club, afstand en mikpunt", () => {
  const a={steps:[{lbl:"Approach",club:"Hybride 4",txt:"speelt als 157 m"}],aim:{txt:{head:"Mik ±1 m rechts van het midden"}},where:"vanaf jouw plek",tips:[]};
  eq(speakShortText({par:4},a,2),"Hole 2. Hybride 4, speelt als 157 m. Mik ongeveer 1 m rechts van het midden.","korte zin");
  eq(speakShortText({par:4},{steps:[]},2),"","zonder advies niets");
});
