/* Mijn Caddy - dogleg.js
   Holes met een bocht (dogleg). De gestippelde lijn van de hole (OpenStreetMap) is de route die de baan bedoelt.
   Buigt die duidelijk af van de rechte lijn naar de green, en staan er bomen op die rechte lijn (of is de bocht groot),
   dan slaat het advies niet recht over de bomen maar legt het op naar de bocht. Rekenwerk, geen scherm. */
"use strict";
const DOGLEG_DEV=20;     // zoveel meter wijkt de route minstens af van de rechte lijn
const DOGLEG_BIG=35;     // zo'n grote bocht volg je altijd, ook zonder bomen op de kaart
// Bocht in de route van from naar target: {dev, side (kant waar de hole naartoe draait), corner, cornerM} of null
function doglegInfo(path,target){
  if(!path||path.length<3)return null;
  const a=path[0],b0=brg(a,target);
  let best=null,cum=0;
  for(let i=1;i<path.length-1;i++){
    cum+=dist(path[i-1],path[i]);
    const p=path[i],dp=dist(a,p),along=dp*Math.cos((brg(a,p)-b0)*DEG),dev=dp*Math.sin((brg(a,p)-b0)*DEG);
    if(along<40||dist(p,target)<30)continue; // bochtjes vlak bij de tee of de green tellen niet
    // De bocht: de laatste flinke afwijking (daarna loopt de route naar de green)
    if(Math.abs(dev)>=DOGLEG_DEV&&(!best||Math.abs(dev)>=0.8*Math.abs(best.dev)))best={dev,corner:p,cornerM:cum};
  }
  if(!best)return null;
  // Ligt de bocht rechts van de rechte lijn, dan draait de hole daarna naar links (en andersom)
  return Object.assign(best,{side:best.dev>0?"links":"rechts"});
}
// Staan er bomen (bos, bomenrij of losse boom op de kaart) op de rechte lijn van a naar b? Begin en eind tellen niet mee.
function treesBetween(a,b,feats){
  const L=dist(a,b);if(L<60||!feats)return false;
  const trees=feats.filter(f=>f.t==="wood"||f.t==="treerow"||f.t==="tree");if(!trees.length)return false;
  const kx=M_DEG*Math.cos(a[0]*DEG),ky=M_DEG,xy=p=>[(p[1]-a[1])*kx,(p[0]-a[0])*ky];
  const segD=(p,q,r)=>{const dx=r[0]-q[0],dy=r[1]-q[1],l=dx*dx+dy*dy;let t=l?((p[0]-q[0])*dx+(p[1]-q[1])*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-q[0]-t*dx,p[1]-q[1]-t*dy);};
  for(let m=30;m<=L-30;m+=5){
    const p=[a[0]+(b[0]-a[0])*m/L,a[1]+(b[1]-a[1])*m/L],P=xy(p);
    for(const f of trees){
      if(f.t==="wood"&&f.pts.length>2&&pip(p,f.pts))return true;
      if(f.t==="treerow"){const Q=f.pts.map(xy);for(let i=1;i<Q.length;i++)if(segD(P,Q[i-1],Q[i])<8)return true;}
      if(f.t==="tree"&&Math.hypot(...(()=>{const T=xy(f.pts[0]);return[T[0]-P[0],T[1]-P[1]];})())<6)return true;
    }
  }
  return false;
}
// Moet je deze bocht volgen? Dan {…info, trees}, anders null
function doglegToFollow(path,target,feats){
  const dl=doglegInfo(path,target);if(!dl)return null;
  const trees=treesBetween(path[0],target,feats);
  return trees||Math.abs(dl.dev)>=DOGLEG_BIG?Object.assign(dl,{trees}):null;
}
// De langste club die niet voorbij de bocht vliegt (marge 10 m). Gedeeld door het advies per hole (advice.js)
// en het tasadvies (bag.js), zodat die twee altijd hetzelfde zeggen. lenOf = afstand van een club (met correcties).
function cornerClub(pool,dl,lenOf,k){
  const cap=dl.cornerM*(k||1)+10,fit=pool.filter(x=>lenOf(x)<=cap);
  return fit.length?fit[fit.length-1]:pool[0];
}
