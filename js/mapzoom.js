/* Mijn Caddy - mapzoom.js
   Inzoomen en verschuiven op de holekaart: knijpen en slepen; de knop Hole zet het beeld terug.
   Alleen het zichtvenster (viewBox) verandert; alle punten en lijnen blijven op dezelfde geografische plek,
   dus luchtfoto en kaart tonen altijd hetzelfde. Tikken zonder te slepen blijft meten (map.js › mapTap). */
"use strict";
const ZOOM_MAX=6;
// live.mapView = {key, z, cx, cy}: zoomfactor en middelpunt (in kaarteenheden = meters) per hole
const mapKey=()=>course?course.type+course.id+"|"+ui.hole:"";
// Zichtvenster binnen de hele hole (base) houden: niet verder uitzoomen dan passend, niet buiten de hole schuiven
function zoomBox(base,v){
  if(!v||v.z<=1)return{x:base.x,y:base.y,w:base.w,h:base.h,z:1};
  const z=Math.min(ZOOM_MAX,v.z),w=base.w/z,h=base.h/z;
  const cx=Math.max(base.x+w/2,Math.min(base.x+base.w-w/2,v.cx)),cy=Math.max(base.y+h/2,Math.min(base.y+base.h-h/2,v.cy));
  return{x:cx-w/2,y:cy-h/2,w,h,z};
}
// Door map.js aangeroepen met het passende venster van deze hole; geeft het venster dat getoond wordt
function mapViewBox(x,y,w,h){
  live.mapBase={x,y,w,h};
  const v=live.mapView&&live.mapView.key===mapKey()?live.mapView:null;
  if(!v)live.mapView=null;
  return zoomBox(live.mapBase,v);
}
// Zoomen rond een punt (px,py in kaarteenheden) dat op dezelfde plek op het scherm moet blijven
function zoomAround(base,cur,z,px,py){
  z=Math.max(1,Math.min(ZOOM_MAX,z));
  const k=cur.z/z,cx=px-(px-(cur.x+cur.w/2))*k,cy=py-(py-(cur.y+cur.h/2))*k;
  return{key:mapKey(),z,cx,cy};
}
function setMapView(v){live.mapView=v&&v.z>1.01?v:null;}
/* ---------- Gebaren (alleen DOM; het rekenwerk hierboven is te testen) ---------- */
const mapPtrs=new Map();let mapG=null;
/* Perspectief (achter de bal): de kaart kantelt naar achteren rond de onderrand, met een horizon bovenin.
   De iPhone kantelt zelf (CSS); hier alleen het rekenwerk om een tik terug te rekenen naar de kaart (getest). */
const PERSP={a:35,p:2}; // kanteling in graden; kijkafstand in schermhoogtes
const perspOn=()=>ui.mapStyle==="persp"&&betaOn("pov"); // POV is bèta (config.js)
// Zoveel keer hoger moet de kaart zijn om na het kantelen tot de bovenrand te reiken
function perspK(){const a=PERSP.a*DEG;return PERSP.p/(PERSP.p*Math.cos(a)-Math.sin(a));}
// Kaartpunt → scherm en terug. X opzij, Y omhoog (negatief), beide vanaf het midden van de onderrand; H = schermhoogte van de kaart
function perspFwd(X,Y,H){const a=PERSP.a*DEG,P=PERSP.p*H,f=P/(P-Y*Math.sin(a));return[X*f,Y*Math.cos(a)*f];}
function perspInv(dx,dy,H){const a=PERSP.a*DEG,P=PERSP.p*H,Y=dy*P/(P*Math.cos(a)+dy*Math.sin(a)),f=P/(P-Y*Math.sin(a));return[dx/f,Y];}
// Randen op het scherm (bovenin it, onderin ib) → in de hogere, gekantelde kaart (hv)
function perspIns(H,it,ib){const hv=H*perspK();return{hv,it:hv+perspInv(0,-(H-it),H)[1],ib:-perspInv(0,-ib,H)[1]};}
function svgPoint(svg,x,y){
  if(svg.dataset.persp){ // gekanteld: zelf terugrekenen (getScreenCTM kent de kanteling niet in elke browser)
    const r=svg.parentNode.getBoundingClientRect(),W=svg.clientWidth,Hv=svg.clientHeight,q=perspInv(x-r.left-W/2,y-r.bottom,r.height),u=q[0]+W/2,v=Hv+q[1];
    const b=svg.viewBox.baseVal,s=Math.min(W/b.width,Hv/b.height);
    return{x:b.x+(u-(W-b.width*s)/2)/s,y:b.y+(v-(Hv-b.height*s)/2)/s};
  }
  const p=svg.createSVGPoint();p.x=x;p.y=y;return p.matrixTransform(svg.getScreenCTM().inverse());
}
function applyBox(svg,b){svg.setAttribute("viewBox",`${b.x.toFixed(1)} ${b.y.toFixed(1)} ${b.w.toFixed(1)} ${b.h.toFixed(1)}`);}
function bindMapGestures(){
view.addEventListener("pointerdown",e=>{
  const svg=e.target.closest&&e.target.closest("#mapsvg");if(!svg||!live.mapBase)return;
  if(e.isPrimary)mapPtrs.clear(); // eerste vinger van een nieuwe aanraking: vingers die nooit "los" meldden vergeten
  mapPtrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const cur=zoomBox(live.mapBase,live.mapView);
  // Op je oranje punt begonnen? Dan versleep je het punt in plaats van de kaart (map-wind.js)
  if(mapPtrs.size===1)mapG={svg,start:{x:e.clientX,y:e.clientY},box:cur,moved:false,drag:!!e.target.closest("[data-drag]")};
  else if(mapPtrs.size===2&&mapG){const [a,b]=[...mapPtrs.values()];
    mapG.pinch={d0:Math.hypot(a.x-b.x,a.y-b.y)||1,box:cur,mid:svgPoint(svg,(a.x+b.x)/2,(a.y+b.y)/2)};mapG.moved=true;}
});
view.addEventListener("pointermove",e=>{
  if(!mapG||!mapPtrs.has(e.pointerId))return;
  mapPtrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const svg=mapG.svg,scale=mapG.box.w/(svg.clientWidth||1);
  if(mapPtrs.size>=2&&mapG.pinch){
    const [a,b]=[...mapPtrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);
    const v=zoomAround(live.mapBase,mapG.pinch.box,mapG.pinch.box.z*d/mapG.pinch.d0,mapG.pinch.mid.x,mapG.pinch.mid.y);
    setMapView(v);applyBox(svg,zoomBox(live.mapBase,live.mapView));e.preventDefault();return;
  }
  const dx=e.clientX-mapG.start.x,dy=e.clientY-mapG.start.y;
  if(!mapG.moved&&Math.hypot(dx,dy)<8)return; // nog een tik, geen sleep
  if(mapG.drag&&!mapG.pinch){mapG.moved=true;dragTapMove(svg,e);e.preventDefault();return;}
  if(mapG.box.z<=1){ // passend in beeld: verticaal scrolt de pagina, horizontaal vegen = andere hole (3.23.0)
    if(!mapG.sw&&!mapG.drag&&ui.tab==="baan"&&course&&course.holes&&Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.5)mapG.sw={pts:[],el:svg.closest(".map")||svg};
    if(!mapG.sw)return;
    const n=course.holes.length,end=dx<0?ui.hole>=n-1:ui.hole<=0; /* geen hole meer die kant op: stroef */
    mapG.moved=true;mapG.sw.dx=dx;mapG.sw.pts.push({y:dx,t:Date.now()});if(mapG.sw.pts.length>8)mapG.sw.pts.shift();
    const el=mapG.sw.el;el.style.transition="none";el.style.transform=`translateX(${Math.round(end?dx*0.25:dx)}px)`;e.preventDefault();return;
  }
  mapG.moved=true;
  setMapView({key:mapKey(),z:mapG.box.z,cx:mapG.box.x+mapG.box.w/2-dx*scale,cy:mapG.box.y+mapG.box.h/2-dy*scale});
  applyBox(svg,zoomBox(live.mapBase,live.mapView));e.preventDefault();
});
function mapPtrEnd(e){
  if(!mapPtrs.delete(e.pointerId))return;
  // Van twee vingers naar één: verder schuiven vanaf hier (anders springt de kaart)
  if(mapPtrs.size===1&&mapG){const r=[...mapPtrs.values()][0];mapG.start=r;mapG.box=zoomBox(live.mapBase,live.mapView);mapG.pinch=null;return;}
  if(mapPtrs.size)return;
  const moved=mapG&&mapG.moved,onDot=mapG&&mapG.drag,sw=mapG&&mapG.sw;mapG=null;
  if(sw&&holeSwipeEnd(sw,e.type==="pointerup"))return;
  // Kort getikt op je oranje mikpunt (niet gesleept)? Dan haal je het weg
  if(onDot&&!moved&&e.type==="pointerup"){const was=live.tap;live.tap=null;live.mapMovedAt=Date.now();render();toast(t("bt.pointDeleted"),{undo:()=>{live.tap=was;render();}});return;}
  // Na slepen of knijpen geen meting, maar wel opnieuw tekenen (letters en stippen op de juiste maat)
  if(moved){live.mapMovedAt=Date.now();render();}
}
// Loslaten op de hele pagina opvangen: til je je vinger op boven de kop of de onderbalk, dan telt dat ook (anders bleef de kaart "vast")
document.addEventListener("pointerup",mapPtrEnd,true);document.addEventListener("pointercancel",mapPtrEnd,true);
document.addEventListener("visibilitychange",()=>{if(document.hidden){mapPtrs.clear();mapG=null;}});
// iPhone: niet de pagina laten scrollen als je vinger op je punt begint
view.addEventListener("touchstart",e=>{if(e.target.closest&&e.target.closest("[data-drag]"))e.preventDefault();},{passive:false});
}
// Alleen in de app (de testpagina heeft geen scherm)
if(typeof view!=="undefined")bindMapGestures();
const mapJustMoved=()=>live.mapMovedAt&&Date.now()-live.mapMovedAt<450;
/* Vegen naar een andere hole (3.23.0), zoals de vensters (swipe.js): voorbij HSW.part van de breedte of met een duidelijke
   snelle veeg = naar de volgende (naar links vegen) of vorige hole; anders veert de kaart terug. Rustig (< SWIPE.calm px/ms)
   telt niet als flick. Puur (getest): 1 = volgende, −1 = vorige, 0 = terugveren. */
const HSW={part:0.35,min:40};
function holeSwipeGo(dx,v,w){
  const ad=Math.abs(dx);let sv=(v||0)*Math.sign(dx);if(sv>0&&sv<SWIPE.calm)sv=0; /* sv: snelheid in de veegrichting (− = teruggehaald) */
  return ad>=HSW.min&&ad+Math.max(-2,Math.min(3,sv))*SWIPE.proj>=w*HSW.part?(dx<0?1:-1):0;
}
function holeSwipeEnd(sw,up){
  const el=sw.el,w=el.clientWidth||320,n=course&&course.holes?course.holes.length:0;
  let go=up?holeSwipeGo(sw.dx||0,swipeVel(sw.pts),w):0;
  if((go>0&&ui.hole>=n-1)||(go<0&&ui.hole<=0))go=0;
  live.mapMovedAt=Date.now();
  el.style.transition="transform .2s cubic-bezier(.2,.8,.2,1)";
  if(!go){el.style.transform="";setTimeout(()=>{el.style.transition="";},220);return true;}
  el.style.transform=`translateX(${go>0?-w:w}px)`;
  setTimeout(()=>{el.style.transition="";el.style.transform="";if(go>0)goToHole(ui.hole+1);else{setHole(ui.hole-1);render();}},180);
  return true;
}
// Volgende tee (holeplay.js): na de knop Volgende tee past ook die tee in het beeld; Hole zet het terug
const peekPts=()=>{const nt=live.peekTee===mapKey()&&nextTeeOf(ui.hole);return nt?[nt.pt]:[];};
// Punt aan de rand van het zichtbare stuk kaart (b) in de richting van T, met px/py marge; null als T in beeld is.
// Geeft [x, y, hoek in graden] voor het pijltje naar de volgende tee.
function edgePoint(b,T,px,py){
  const cx=b.x+b.w/2,cy=b.y+b.h/2,dx=T[0]-cx,dy=T[1]-cy,hw=Math.max(1,b.w/2-px),hh=Math.max(1,b.h/2-py);
  if(Math.abs(dx)<=hw&&Math.abs(dy)<=hh)return null;
  const k=Math.min(dx?hw/Math.abs(dx):Infinity,dy?hh/Math.abs(dy):Infinity);
  return[cx+dx*k,cy+dy*k,Math.atan2(dy,dx)*180/Math.PI];
}
// Luchtfoto uit (map.js): offline, of 2 mislukte fototegels; na 2 minuten probeert de app de foto opnieuw
const photoDown=(online,f,now)=>online===false||!!(f&&f.n>=2&&now-f.at<120000);
