/* Mijn Caddy - tests-phase5.js
   Tests van versie -6: dogleg, puttadvies, voorleestekst en versiegeschiedenis. */
"use strict";
// Punt op afstand m (meter) en kompasrichting b (graden) van p
const offs=(p,m,b)=>[p[0]+m*Math.cos(b*D)/110540,p[1]+m*Math.sin(b*D)/(111320*Math.cos(p[0]*D))];
test("Dogleg: bocht herkennen, bomen op de rechte lijn, recht zonder bocht", () => {
  const tee=[52,5.9],c=offs(tee,150,0),g=offs(c,60,90); // 150 m noord, dan 60 m naar rechts
  const dl=doglegInfo([tee,c,g],g);ok(dl,"bocht gevonden");eq(dl.side,"rechts","eerst rechtdoor, dan naar rechts: dogleg rechts");near(dl.cornerM,150,1,"bocht op 150 m");
  eq(doglegInfo([tee,offs(tee,100,0),offs(tee,200,0)],offs(tee,200,0)),null,"rechte hole: geen bocht");
  const mid=offs(tee,dist(tee,g)/2,brg(tee,g)),wood={t:"wood",pts:[offs(mid,15,0),offs(mid,15,90),offs(mid,15,180),offs(mid,15,270)]};
  ok(treesBetween(tee,g,[wood]),"bos op de rechte lijn");ok(!treesBetween(tee,g,[]),"zonder bomen niets");
  ok(doglegToFollow([tee,c,g],g,[wood]),"met bomen: bocht volgen");
});
test("Puttadvies: bergop langer, zijhelling = mikken naast de hole", () => {
  // Hele green helt 2% naar het oosten (dir 90): bal rolt naar oost
  const gs={pct:2,dir:90,arrows:[]};
  let p=puttRead(gs,[0,0],[0,5]); // putt naar het noorden: bal valt naar rechts
  near(p.d,5,0.01,"5 m");eq(p.aim,"links","mik links");near(p.breakCm,30,0.5,"2% × 5 m × 3 cm");ok(/mik ±30 cm links/.test(puttText(p)),puttText(p));
  p=puttRead(gs,[0,0],[-6,0]); // putt naar het westen: bergop
  ok(p.up>1.9,"bergop");near(p.plays,6*(1+0.08*2),0.01,"speelt langer");eq(p.aim,"midden","recht");
  ok(/bergop/.test(puttText(p)),"tekst bergop");
  eq(puttRead({pct:0.3,dir:0,arrows:[]},[0,0],[0,3]).aim,"midden","vlak = op de hole");
});
test("Voorlezen: leesbare tekst zonder HTML of tekens", () => {
  const t=speakText({par:3},{steps:[{lbl:"Afslag",club:"6-ijzer",txt:"±152 m"},{lbl:"Approach",club:"SW",txt:"±48 m · <b>midden</b> green"}],where:"vanaf de tee",aim:{txt:{head:"Mik ±4 m links"}},tips:["Dogleg naar rechts: speel naar de bocht."]},7);
  ok(/^Hole 7, par 3\. Afslag vanaf de tee: 6-ijzer, ongeveer 152 m\./.test(t),t);ok(!/[<±·]/.test(t),"geen HTML of ±");ok(/Dogleg/.test(t),"dogleg genoemd");
});
test("Versiegeschiedenis: huidige versie staat bovenaan", () => {
  eq(CHANGELOG[0].v,APP_VERSION,"bij elke nieuwe versie een regel in changelog.js");ok(CHANGELOG.every(c=>c.items.length),"elke versie heeft punten");
});
