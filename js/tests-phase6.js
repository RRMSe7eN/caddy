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
test("Routes per ronde: vervangen bij opnieuw bewaren, nieuwste eerst, hooguit 5", () => {
  const pt=[[52,5,0],[52.001,5,60000]];let l=[];
  for(let i=1;i<=6;i++)l=trailKeep(l,"r"+i,pt);
  eq(l.length,TRAIL_KEEP,"maximaal 5");eq(l[0].id,"r6","nieuwste eerst");ok(!l.some(x=>x.id==="r1"),"oudste weg");
  l=trailKeep(l,"r4",pt.concat([[52.002,5,120000]]));eq(l.length,5,"geen dubbele");eq(l[0].id,"r4","bijgewerkt");eq(l[0].pts.length,3,"nieuwe route");
  eq(trailKeep(l,"x",[pt[0]]),l,"route van één punt niet bewaren");
  ok(newRound(9).tid&&newRound(9).tid.length>3,"elke ronde een eigen route-id");
});
test("Scorekaart Welderen par 3/4: par en SI, eigen correctie wint", () => {
  const hs=()=>[1,2,7].map(no=>({no:String(no),loop:"Par 3-baan",par:3,parTagged:false}));
  const a=applyParData(hs(),"Golfbaan Landgoed Welderen",{});
  eq(a.map(h=>h.par).join(),"3,4,4","hole 1, 2 en 7");ok(a.every(h=>h.parTagged),"geen vraagteken meer");eq(a[2].hcp,2,"SI hole 7");
  eq(applyParData(hs(),"Golfbaan Landgoed Welderen",{"Par 3-baan|7":5})[2].par,5,"eigen correctie");
  eq(applyParData(hs(),"Andere baan",{})[1].parTagged,false,"onbekende baan: schatting blijft");
  ok(!courseData("Golfbaan Landgoed Welderen","Hoofdbaan"),"18-holesbaan heeft (nog) geen gegevens");
  const d=defaultRating(courseData("Landgoed Welderen","Par 3-baan"));eq(d.t,"Geel · heren","standaard tee");eq(d.cr,54,"CR");eq(d.slope,71,"slope");
});
test("Handicap 28,6 op Welderen par 3/4 geel: 7 slagen over 9 holes", () => {
  eq(playingHcp(28.6,54,71,29,9),7,"playing handicap");
});
test("Vegen: venster dicht bij genoeg afstand of een snelle veeg", () => {
  ok(swipeCloses(120,600),"ver genoeg");ok(swipeCloses(40,50),"snelle korte veeg");
  ok(!swipeCloses(40,400),"langzaam en kort: blijft open");ok(!swipeCloses(20,10),"te kort");
});
test("Baan-paneel: drie standen, één of twee stappen per veeg", () => {
  eq(snapAfter(1,-80),2,"half omhoog = open");eq(snapAfter(1,80),0,"half omlaag = omlaag");
  eq(snapAfter(2,300),0,"lange veeg van open naar omlaag");eq(snapAfter(0,-300),2,"lange veeg omhoog");
  eq(snapAfter(1,20),1,"kleine beweging telt niet");eq(snapAfter(0,90),0,"niet verder dan omlaag");
});
test("Korte mikaanwijzing voor de gele regel", () => {
  eq(shortAim("Mik ±4 m links van het midden van de green"),"mik 4 m links","links");
  eq(shortAim("Mik ±12 m rechts van de vlag"),"mik 12 m rechts","rechts");
  eq(shortAim("Mik recht op de vlag"),"mik recht","recht");eq(shortAim(""),"","leeg");
});
