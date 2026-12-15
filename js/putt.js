/* Mijn Caddy - putt.js
   Puttadvies uit de hellingen van de green (slope.js). Langs de puttlijn: bergop of bergaf (speel hem langer of korter)
   en hoeveel de bal opzij valt (waar je mikt). Vuistregels voor een gemiddeld snelle green; geen exacte breuklijn.
   Rekenen in RD-meters (x = oost, y = noord); dir = de kant waar de bal heen rolt (kompasgraden). */
"use strict";
const PUTT={UP:0.08,      // per 1% bergop speelt de putt ±8% langer (bergaf: korter)
            BREAK:3,      // cm opzij per 1% zijhelling per meter puttlengte
            MAXBREAK:120};
// Gemiddelde helling langs de lijn van bal naar hole, opgesplitst in langs (bergop +) en opzij (bal valt naar rechts +)
function puttRead(gs,ball,hole){
  const dx=hole[0]-ball[0],dy=hole[1]-ball[1],d=Math.hypot(dx,dy);
  if(!gs||d<0.5)return null;
  const b=Math.atan2(dx,dy)/DEG; // kompasrichting van bal naar hole
  let up=0,side=0,n=0;
  for(let t=0;t<=1.0001;t+=d>4?0.25:0.5){
    const s=slopeAt(gs,[ball[0]+dx*t,ball[1]+dy*t]);const a=(s.dir-b)*DEG;
    up+=-s.pct*Math.cos(a);side+=s.pct*Math.sin(a);n++;
  }
  up/=n;side/=n;
  const plays=d*(1+PUTT.UP*up);
  const brk=Math.min(PUTT.MAXBREAK,Math.abs(side)*d*PUTT.BREAK);
  return{d,up,side,plays,breakCm:brk,aim:Math.abs(side)<0.4||brk<5?"midden":side>0?"links":"rechts"};
}
// Afgerond op 5 cm / halve meter: geen schijnprecisie
function puttText(p){
  if(!p)return"";
  const m=x=>String(Math.round(x*2)/2).replace(".",","),pc=x=>Math.abs(x).toFixed(1).replace(".",",");
  const lenTxt=Math.abs(p.up)<0.4?`vrijwel vlak in de lengte: speel hem als ${m(p.d)} m`:
    m(p.plays)===m(p.d)?`${p.up>0?"licht bergop":"licht bergaf"} (${pc(p.up)}%): iets ${p.up>0?"steviger":"zachter"} dan normaal`:
    p.up>0?`bergop (${pc(p.up)}%): speel hem als ±${m(p.plays)} m, stevig`:`bergaf (${pc(p.up)}%): speel hem als ±${m(p.plays)} m, zacht`;
  const cm=Math.max(5,Math.round(p.breakCm/5)*5);
  const aimTxt=p.aim==="midden"?"Hij loopt vrijwel recht: mik op de hole.":
    `De bal valt naar ${p.aim==="links"?"rechts":"links"}: mik ±${cm} cm ${p.aim} van de hole${cm>=60?" (een flinke breuk; begin met minder als de green traag is)":""}.`;
  return`Putt van ${m(p.d)} m, ${lenTxt}. ${aimTxt}`;
}
