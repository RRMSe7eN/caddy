/* Mijn Caddy - hazards.js
   De speellijn over de hole en de hindernissen (water, bunkers) erlangs, met afstanden. Pure rekenlogica.
   Gebruikt door het advies (advice.js), de hindernislijst op Baan en het meten van je spreiding. */
"use strict";
// De speellijn: vanaf jouw plek (of de tee) langs de holelijn naar de green, zodat een dogleg goed gaat
function playPath(h,from,onHole){
  const L=h.line;
  if(!onHole)return L.slice();
  let k=0,bd=Infinity;L.forEach((p,i)=>{const d=dist(from,p);if(d<bd){bd=d;k=i;}});
  return[from,...L.slice(k+1)].length>1?[from,...L.slice(k+1)]:[from,L[L.length-1]];
}
// Water en bunkers op of naast je speellijn, met afstand langs de lijn vanaf jouw plek (c = hoekpunt het verst van de lijn, voor het label op de kaart)
function hazardsAlong(path){
  const o=path[0],kx=111320*Math.cos(o[0]*D),ky=110540;
  const xy=p=>[(p[1]-o[1])*kx,(p[0]-o[0])*ky];
  const P=path.map(xy);const segs=[];let cum=0;
  for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len>0){segs.push({a,b,len,cum});cum+=len;}}
  const total=cum;
  const proj=v=>{const q=xy(v);let best=null;segs.forEach(s=>{const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1];let t=((q[0]-s.a[0])*dx+(q[1]-s.a[1])*dy)/(s.len*s.len);t=Math.max(0,Math.min(1,t));
    const cx=s.a[0]+t*dx,cy=s.a[1]+t*dy,d=Math.hypot(q[0]-cx,q[1]-cy);if(!best||d<best.d){const cr=dx*(q[1]-s.a[1])-dy*(q[0]-s.a[0]);best={d,along:s.cum+t*s.len,lat:cr>0?-d:d};}});return best;};
  const onPath=m=>{const s=segs.find(s=>m>=s.cum&&m<=s.cum+s.len)||segs[segs.length-1];const t=(m-s.cum)/s.len;const x=s.a[0]+t*(s.b[0]-s.a[0]),y=s.a[1]+t*(s.b[1]-s.a[1]);return[o[0]+y/ky,o[1]+x/kx];};
  const out=[];
  course.feats.filter(f=>(f.t==="water"||f.t==="bunker")&&f.pts.length>2).forEach(f=>{
    let lo=Infinity,hi=-Infinity,lat=0,n=0,cross=false,minLat=Infinity,far=null,farD=-1;
    f.pts.forEach(v=>{const pr=proj(v);if(!pr)return;if(Math.abs(pr.lat)>farD){farD=Math.abs(pr.lat);far=v;}
      if(pr.along>8&&pr.along<total+20&&Math.abs(pr.lat)<35){lo=Math.min(lo,pr.along);hi=Math.max(hi,pr.along);lat+=pr.lat;n++;minLat=Math.min(minLat,Math.abs(pr.lat));}});
    // Snijdt de speellijn de hindernis? Dan telt alleen het stuk waar je er echt overheen moet
    let clo=Infinity,chi=-Infinity;
    for(let m=10;m<total;m+=5){if(pip(onPath(m),f.pts)){cross=true;clo=Math.min(clo,m);chi=Math.max(chi,m);}}
    if(cross){lo=clo;hi=chi;}
    if(!n&&!cross)return;
    const maxD=total;
    const avg=n?lat/n:0;
    const side=cross?"voor":avg<-6?"links":avg>6?"rechts":"voor";
    out.push({t:f.t,lo,hi,side,green:lo>maxD-25,close:cross?0:minLat,c:far||centroid(f.pts),pts:[f.pts]}); // pts: om op de kaart op te lichten
  });
  // Samenvoegen: zelfde soort en kant die elkaar raken
  out.sort((a,b)=>a.lo-b.lo);
  const merged=[];out.forEach(hz=>{const m=merged.find(x=>x.t===hz.t&&x.side===hz.side&&hz.lo<=x.hi+15);if(m){m.hi=Math.max(m.hi,hz.hi);m.green=m.green&&hz.green;m.close=Math.min(m.close,hz.close);m.pts=[...m.pts,...hz.pts];}else merged.push({...hz});});
  return merged;
}
// Hindernis van lo tot hi meter: kortste club die er met 10 m marge overheen vliegt (carry) en langste club die
// er met 10 m marge voor blijft (totaal, incl. uitrollen). k = correctie voor wind/temperatuur (1 = geen).
function hazardClubs(lo,hi,k){
  k=k||1;const list=playable(),tot=c=>+c.total||+c.carry;
  const over=list.find(c=>c.carry>=(hi+10)*k)||null;
  const shorter=list.filter(c=>tot(c)<=(lo-10)/k&&!/putter/i.test(c.name));
  return{over,under:shorter.length?shorter[shorter.length-1]:null};
}
/* ===== Voorheen hazard-view.js (samengevoegd zodat de upload onder 100 bestanden blijft) ===== */
/* Mijn Caddy - hazard-view.js
   Venster "Hindernissen": water en bunkers op of naast je lijn, in gewone zinnen, met welke club erover gaat
   en welke club ervoor blijft. Afstanden langs de speellijn vanaf jou (of de tee). */
// Pure tekst per hindernis (getest). k = wind/temperatuur (1 = geen), hc = {over,under} uit hazardClubs
function hazardText(z,k,hc){
  const what=z.t==="water"?"Water":"Bunker",r0=Math.round;
  const where=z.green?"bij de green":z.side==="voor"?"op je lijn":`${z.side} van je lijn`;
  const sp=Math.abs(k-1)>=0.02?` (speelt ${r0(z.hi*k)} m)`:"";
  const dist=z.side==="voor"&&!z.green?`Begint op ${r0(z.lo)} m · over na ${r0(z.hi)} m${sp}`
    :`Van ${r0(z.lo)} tot ${r0(z.hi)} m${sp}`;
  const tips=[];
  if(hc&&hc.over)tips.push(`Erover: ${hc.over.name}`);
  if(hc&&hc.under)tips.push(`Ervoor blijven: ${hc.under.name}`);
  return{title:`${z.t==="water"?"💧":"⛱"} ${what} ${where}`,dist,tips:tips.join(" · ")};
}
function hazardBody(a){
  const rows=hazardRows(a);
  if(!rows.length)return`<div class="small">Geen water of bunkers op of naast je lijn.</div>`;
  const items=rows.map((z,i)=>{const t=hazardText(z,a.k||1,hazardClubs(z.lo,z.hi,a.k||1)); // tik = naar de kaart, hindernis licht op (play-actions.js)
    return`<li><button type="button" class="hzitem ${z.t}" data-hz="${i}"><b>${esc(t.title)}</b><span>${esc(t.dist)}</span>${t.tips?`<span class="hztip">${esc(t.tips)}</span>`:""}<span class="hzmap">Toon op de kaart ›</span></button></li>`;}).join("");
  return`<div class="small">Alles wat in de buurt van je lijn ligt, ${esc(a.where)}, van dichtbij naar ver.</div>
    <ul class="hzlist2">${items}</ul>
    <div class="small">"Erover" = de kortste club die er met 10 m marge overheen vliegt. "Ervoor blijven" = de langste club die er 10 m voor stopt.</div>`;
}
// Pure (getest): ligt een vlak (water/bunker) bij deze hole? Een hoekpunt binnen maxM van de holelijn, of de lijn loopt erdoorheen (rechthoek eromheen)
function featNearHole(pts,line,maxM){
  if(!pts||!pts.length||!line||line.length<2)return false;
  const o=line[0],kx=111320*Math.cos(o[0]*Math.PI/180),xy=p=>[(p[1]-o[1])*kx,(p[0]-o[0])*111320];
  const L=line.map(xy),F=pts.map(xy);
  const seg=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;let t=l?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);};
  if(F.some(p=>L.slice(1).some((b,i)=>seg(p,L[i],b)<=maxM)))return true;
  const xs=F.map(p=>p[0]),ys=F.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  for(let i=1;i<L.length;i++)for(let s=0;s<=20;s++){const a=L[i-1],b=L[i],x=a[0]+(b[0]-a[0])*s/20,y=a[1]+(b[1]-a[1])*s/20;if(x>=x0&&x<=x1&&y>=y0&&y<=y1)return true;}
  return false;
}
