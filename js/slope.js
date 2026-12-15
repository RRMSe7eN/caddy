/* Mijn Caddy - slope.js
   Hellingen op de green uit de hoogtekaart (AHN). Pure rekenlogica (geen scherm, geen internet), zodat alles te testen is.
   Werkt in RD-meters (x = oost, y = noord). Helling in procenten: 1% = 1 cm hoogteverschil per meter.
   Richting = de kant waar de green naar afloopt (waar de bal heen rolt), als kompasrichting in graden. */
"use strict";
// Vlak door een wolk punten (kleinste kwadraten): z = a·(x−mx) + b·(y−my) + c. a en b = helling in m per m.
function planeFit(pts){
  const n=pts.length;if(n<3)return null;
  let mx=0,my=0,mz=0;pts.forEach(p=>{mx+=p.x;my+=p.y;mz+=p.z;});mx/=n;my/=n;mz/=n;
  let sxx=0,syy=0,sxy=0,sxz=0,syz=0;
  pts.forEach(p=>{const dx=p.x-mx,dy=p.y-my,dz=p.z-mz;sxx+=dx*dx;syy+=dy*dy;sxy+=dx*dy;sxz+=dx*dz;syz+=dy*dz;});
  const det=sxx*syy-sxy*sxy;if(Math.abs(det)<1e-9)return null;
  return{a:(sxz*syy-syz*sxy)/det,b:(syz*sxx-sxz*sxy)/det,c:mz,mx,my};
}
// Helling (%) en afloop-richting (graden, 0 = noord) van een vlak
function slopeOf(pl){return pl?{pct:Math.hypot(pl.a,pl.b)*100,dir:(Math.atan2(-pl.a,-pl.b)/DEG+360)%360}:null;}
// De hoogtekaart van een green samenvatten. grid = uit decodeAhnTiff, poly = omtrek van de green in RD-meters.
function greenSlope(grid,poly){
  const pts=[];
  for(let r=0;r<grid.H;r++)for(let c=0;c<grid.W;c++){
    const z=grid.data[r*grid.W+c];if(!isFinite(z))continue;
    const x=grid.x0+(c+0.5)*grid.sx,y=grid.y0-(r+0.5)*grid.sy;
    if(pip([x,y],poly))pts.push({x,y,z});
  }
  if(pts.length<20)return null;
  const all=slopeOf(planeFit(pts));
  const zs=pts.map(p=>p.z).sort((a,b)=>a-b),zMean=zs.reduce((a,b)=>a+b,0)/zs.length;
  const lo=pctl(zs,0.05),hi=pctl(zs,0.95);
  // Pijltjes om de 3 m: helling van een vlak door de punten binnen 2,5 m (zo telt één hobbeltje niet)
  const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),arrows=[];
  for(let x=Math.min(...xs)+1.5;x<Math.max(...xs);x+=3)for(let y=Math.min(...ys)+1.5;y<Math.max(...ys);y+=3){
    if(!pip([x,y],poly))continue;
    const near=pts.filter(p=>(p.x-x)**2+(p.y-y)**2<6.25);if(near.length<10)continue;
    const s=slopeOf(planeFit(near));if(s)arrows.push({x:Math.round(x*10)/10,y:Math.round(y*10)/10,pct:Math.round(s.pct*10)/10,dir:Math.round(s.dir)});
  }
  // Hoogtevakjes van 1 × 1 m (t.o.v. het gemiddelde, in cm) voor de kleuren in de greenweergave
  const cells={};pts.forEach(p=>{const k=Math.floor(p.x)+","+Math.floor(p.y);(cells[k]=cells[k]||[]).push(p.z);});
  const tiles=Object.entries(cells).map(([k,v])=>{const[x,y]=k.split(",").map(Number);return[x,y,Math.round((v.reduce((a,b)=>a+b,0)/v.length-zMean)*100)];});
  return{n:pts.length,pct:Math.round(all.pct*10)/10,dir:Math.round(all.dir),rise:Math.round((hi-lo)*100)/100,z:Math.round(zMean*100)/100,arrows,tiles};
}
// Helling op een plek (bijv. bij de vlag): het dichtstbijzijnde pijltje binnen 4 m, anders de hele green
function slopeAt(gs,q){
  let best=null,bd=16;
  gs.arrows.forEach(a=>{const d=(a.x-q[0])**2+(a.y-q[1])**2;if(d<bd){bd=d;best=a;}});
  return best||{pct:gs.pct,dir:gs.dir};
}
// Kant van de green, gezien vanuit waar je speelt (playBrg = richting waarin je naar de green kijkt)
const SIDES=["achter","achter-rechts","rechts","voor-rechts","voor","voor-links","links","achter-links"];
function sideOf(dir,playBrg){return SIDES[Math.round((((dir-playBrg)%360)+360)%360/45)%8];}
function steepWord(pct){return pct<0.8?"vrijwel vlak":pct<1.5?"licht":pct<2.5?"duidelijk":pct<3.5?"stevig":"sterk";}
// Tips voor de slag naar de green en het putten. s = helling (hele green, of bij de vlag), playBrg = speelrichting.
function greenTips(s,playBrg,atPin){
  if(!s||s.pct<0.8)return[`De green is ${atPin?"bij de vlag ":""}vrijwel vlak: putts lopen bijna recht.`];
  const side=sideOf(s.dir,playBrg),pct=String(s.pct.toFixed(1)).replace(".",","),tips=[];
  tips.push(`${atPin?"Bij de vlag helt":"De green helt"} ${steepWord(s.pct)} naar <b>${side}</b> (${pct}%): daar rolt de bal heen.`);
  if(side.startsWith("voor"))tips.push("Blijf liever kort van de vlag: dan heb je een putt bergop. Voorbij de vlag wordt het een snelle putt bergaf.");
  else if(side.startsWith("achter"))tips.push("De bal rolt na de landing verder door: mik iets korter. Een putt van achter de vlag gaat bergop.");
  if(side.includes("rechts"))tips.push("Mik op de linkerkant (de hoge kant): de bal valt naar rechts. Putts breken naar rechts.");
  else if(side.includes("links"))tips.push("Mik op de rechterkant (de hoge kant): de bal valt naar links. Putts breken naar links.");
  return tips;
}
/* ===== Voorheen putt.js (samengevoegd zodat de upload onder 100 bestanden blijft) =====
   Puttadvies uit de hellingen van de green (slope.js). Langs de puttlijn: bergop of bergaf (speel hem langer of korter)
   en hoeveel de bal opzij valt (waar je mikt). Vuistregels voor een gemiddeld snelle green; geen exacte breuklijn.
   Rekenen in RD-meters (x = oost, y = noord); dir = de kant waar de bal heen rolt (kompasgraden). */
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
