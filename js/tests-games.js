/* Mijn Caddy - tests-games.js
   Tests van fase 4: spelvormen (matchplay, skins, scramble), spreidingsovaal, trainingsadvies en tasadvies per hole. */
"use strict";
// 18 holes par 4, SI 1..18; zonder course rating, dus slagen = handicapverschil
const gRd=()=>({holes:Array.from({length:18},(_,i)=>({par:4,score:null,si:i+1})),cr:null,slope:null});
const pl=(name,hi,scores)=>({name,hi,scores});
test("Matchplay: stand, slagen op de moeilijkste holes en '3&2'", () => {
  const rd=gRd();
  const a=pl("Jij",10,Array(18).fill(null)),b=pl("Piet",12,Array(18).fill(null));
  const st=gameStrokes(rd,[a,b]);eq(st[1][0],1,"Piet krijgt een slag op SI 1");eq(st[1][2],0,"niet op SI 3");eq(st[0][0],0,"jij niets");
  a.scores[0]=4;b.scores[0]=5;eq(matchPlay(rd,[a,b]).up,0,"5 − 1 slag = netto 4: gedeeld");
  for(let i=1;i<=16;i++){a.scores[i]=4;b.scores[i]=i<=2?5:4;}
  // hole 2 (SI 2): Piet 5−1=4 gedeeld; hole 3 (SI 3): geen slag, 5 → jij wint. Daarna alles gelijk
  let m=matchPlay(rd,[a,b]);eq(m.up,1,"1 up");eq(m.left,1,"nog 1 hole");ok(m.text.includes("dormie"),"dormie");
  const c=pl("Jij",0,Array(18).fill(null)),e=pl("Kees",0,Array(18).fill(null));
  for(let i=0;i<16;i++){c.scores[i]=i<3?3:4;e.scores[i]=4;}
  m=matchPlay(rd,[c,e]);ok(m.done,"klaar");ok(m.text.includes("3&2"),"3&2: "+m.text);
});
test("Skins: gelijk = doorschuiven, daarna wint de laagste alles", () => {
  const rd=gRd(),ps=[pl("Jij",0,[4,4,3]),pl("A",0,[4,4,4]),pl("B",0,[5,4,4])];
  const s=skinsGame(rd,ps);eq(s.holes[0].w,null,"hole 1 gelijk");eq(s.holes[2].w,0,"hole 3 jij");eq(s.holes[2].val,3,"3 skins");eq(s.totals[0],3,"totaal");
});
test("Scramble: teamhandicap volgens WHS (35% + 15%) en netto score", () => {
  const rd=gRd();rd.holes.forEach(h=>{h.score=4;});
  const r=scrambleHcp(rd,[pl("Jij",20,[]),pl("A",10,[])]);eq(r.team,Math.round(10*0.35+20*0.15),"6,5 → 7");eq(r.net,72-7,"netto");ok(r.whs,"WHS-regel");
  ok(!scrambleHcp(rd,[pl("a",1,[]),pl("b",2,[]),pl("c",3,[])]).whs,"3 spelers: geen WHS-regel (vermeld)");
});
test("Spreidingsovaal: zonder eigen slagen een geschatte ovaal, met slagen je eigen spreiding", () => {
  const est=shotSpread(null,150);ok(!est.own,"geschat");near(est.a,10.5,0.01,"±7% lengte");near(est.b,12,0.01,"±8% opzij");
  const c={id:"x",name:"7-ijzer"},shots=[130,135,140,145,150].map((d,i)=>({club:"x",name:"7-ijzer",d,off:[-6,-2,0,3,5][i],q:"good"}));
  const own=shotSpread(c,140,shots);ok(own.own,"eigen");ok(own.a>3&&own.a<12,"lengte uit metingen: "+own.a);
});
test("Training: grootste verlies eerst, en een gat tussen clubs", () => {
  const holes=Array.from({length:18},(_,i)=>({par:4,score:5,putts:3,pen:0,fw:null}));
  const h=[Object.assign({id:"a",holes},roundTotals(holes))];
  const clubs=[{id:"1",name:"PW",carry:100},{id:"2",name:"7-ijzer",carry:135},{id:"3",name:"Driver",carry:200}];
  const t=trainingTips(h,clubs,[]);eq(t[0].t,"Putten op lengte","putten eerst");ok(t.some(x=>x.t==="Afstand tussen je clubs"),"gat gevonden");ok(t.length<=3,"hooguit 3");
});
test("Tasadvies: bij elke club staat op welke holes je hem gebruikt", () => {
  testBag(); neutral(); testCourse(9);
  const adv=bagAdvice(),c8=adv.take.find(x=>x.c.name==="8-ijzer");
  ok(c8&&/approach op hole/.test(c8.why),"8-ijzer: "+(c8&&c8.why));
  ok(/hole[s]? \d/.test(c8.why),"met holenummer");
});
