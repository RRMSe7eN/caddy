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
  const o=path[0],kx=M_DEG*Math.cos(o[0]*DEG),ky=M_DEG;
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
  const what=t(z.t==="water"?"hz.water":"hz.bunker"),r0=Math.round; // z.side: vaste code voor/links/rechts (hazards.js)
  const where=z.green?t("hz.atGreen"):z.side==="voor"?t("hz.onLine"):t(z.side==="links"?"hz.leftOf":"hz.rightOf");
  const sp=Math.abs(k-1)>=0.02?" "+t("hz.plays",{m:r0(z.hi*k)}):"";
  const dist=t(z.side==="voor"&&!z.green?"hz.startsEnds":"hz.fromTo",{lo:r0(z.lo),hi:r0(z.hi)})+sp;
  const tips=[];
  if(hc&&hc.over)tips.push(t("hz.over",{club:clubLbl(hc.over.name)}));
  if(hc&&hc.under)tips.push(t("hz.under",{club:clubLbl(hc.under.name)}));
  return{title:`${z.t==="water"?"💧":"⛱"} ${what} ${where}`,dist,tips:tips.join(" · ")};
}
function hazardBody(a){
  const rows=hazardRows(a);
  if(!rows.length)return`<div class="small">${t("hz.none")}</div>`;
  const items=rows.map((z,i)=>{const x=hazardText(z,a.k||1,hazardClubs(z.lo,z.hi,a.k||1)); // tik = naar de kaart, hindernis licht op (play-actions.js)
    const pk=live.hzPick&&live.hzPick.i===i&&Date.now()<live.hzPick.until; // op de kaart aangetikt: één keer oplichten en uitfaden (verversen begint niet opnieuw)
    return`<li><button type="button" class="hzitem ${z.t}${pk?" flash":""}"${pk?` style="animation-delay:-${Math.max(0,3000-(live.hzPick.until-Date.now()))}ms"`:""} data-hz="${i}"><b>${esc(x.title)}</b><span>${esc(x.dist)}</span>${x.tips?`<span class="hztip">${esc(x.tips)}</span>`:""}<span class="hzmap">${t("hz.showMap")} ›</span></button></li>`;}).join("");
  return`<div class="small">${t("hz.intro",{where:esc(a.where)})}</div>
    <ul class="hzlist2">${items}</ul>
    <div class="small">${t("hz.legend")}</div>`;
}
// Pure (getest): welke hindernis uit de lijst ligt op dit punt, of binnen tol meter van de rand (kleine bunkers)? -1 = geen
function hazardAt(rows,pt,tol){
  const kx=M_DEG*Math.cos(pt[0]*DEG),xy=p=>[(p[1]-pt[1])*kx,(p[0]-pt[0])*M_DEG]; // meters, met het punt als nulpunt
  const segD=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,u=l?Math.max(0,Math.min(1,-(a[0]*dx+a[1]*dy)/l)):0;return Math.hypot(a[0]+u*dx,a[1]+u*dy);};
  for(let i=0;i<(rows||[]).length;i++)for(const P of rows[i].pts||[]){ // pts = een of meer vlakken
    if(!P||P.length<3)continue;if(pip(pt,P))return i;
    const q=P.map(xy);for(let j=0;j<q.length;j++)if(segD(q[j],q[(j+1)%q.length])<=tol)return i;}
  return -1;
}
// Op de kaart op een hindernis getikt (map.js): Uitleg bij het advies, blok Hindernissen open, die rij knippert en de hindernis licht op de kaart op
function openHazard(i){
  const z=hazardRows(live.adv)[i];if(!z)return;const until=Date.now()+3000;
  live.hzPick={i,until};live.hzFlash={pts:z.pts,until};openPanel("hazards");
  sheetScrollTo(document.querySelector(`.hzitem[data-hz="${i}"]`),60); // overlay.js
  setTimeout(()=>{if(live.hzPick&&Date.now()>=live.hzPick.until){live.hzPick=null;live.hzFlash=null;render();}},3100);
}
// Pure (getest): ligt een vlak (water/bunker) bij deze hole? Een hoekpunt binnen maxM van de holelijn, of de lijn loopt erdoorheen (rechthoek eromheen)
function featNearHole(pts,line,maxM){
  if(!pts||!pts.length||!line||line.length<2)return false;
  const o=line[0],kx=M_DEG*Math.cos(o[0]*DEG),xy=p=>[(p[1]-o[1])*kx,(p[0]-o[0])*M_DEG];
  const L=line.map(xy),F=pts.map(xy);
  const seg=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;let t=l?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);};
  if(F.some(p=>L.slice(1).some((b,i)=>seg(p,L[i],b)<=maxM)))return true;
  const xs=F.map(p=>p[0]),ys=F.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  for(let i=1;i<L.length;i++)for(let s=0;s<=20;s++){const a=L[i-1],b=L[i],x=a[0]+(b[0]-a[0])*s/20,y=a[1]+(b[1]-a[1])*s/20;if(x>=x0&&x<=x1&&y>=y0&&y<=y1)return true;}
  return false;
}
