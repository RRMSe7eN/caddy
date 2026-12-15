/* Mijn Caddy - map-wind.js
   Windlijnen op de holekaart (foto én kaart, dezelfde projectie P uit map.js):
   Ook het merkje en pijltje naar de volgende tee (nextTeeLayer).
   Mikpunt: groen gestippeld = waar je op richt, met een groen richtpunt, plus een lichte oranje boog = hoe de wind de bal meeneemt
   met een groen richtpunt. Plus de windpijl in de hoek en het verslepen van je punt op de kaart.
   Daarnaast de spreidingsovaal rond je landingsplek (spreadLayer). */
"use strict";
// Welke lagen staan aan (Kaart › Lijnen). Doellijn en losse balvlucht zijn sinds -39 weg: de boog hoort bij Mikpunt.
function windLayers(P,fs,m){
  if(!m||!m.flight)return"";
  const pt=q=>{const v=P(q);return v[0].toFixed(1)+" "+v[1].toFixed(1);};
  const A=m.flight[0];let out="";
  if(layerOn("a")){ // windboog (licht): hoe de wind de bal meeneemt
    const d="M"+m.flight.map(pt).join("L");
    // Marge: een band zo breed als de onzekerheid in meters (de kaart rekent in meters)
    if(m.band>=1)out+=`<path d="${d}" stroke="#FF9F1C" stroke-width="${(m.band*2).toFixed(1)}" opacity=".18" fill="none" stroke-linecap="round"/>`;
    out+=`<path d="${d}" stroke="#FF9F1C" stroke-width="2" opacity=".75" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
  }
  if(layerOn("a")&&Math.abs(m.shift)>=1){const Q=P(m.aim);
    out+=`<path d="M${pt(A)}L${pt(m.aim)}" stroke="#7CF29A" stroke-width="2.5" stroke-dasharray="6 5" fill="none" vector-effect="non-scaling-stroke"/>
      <circle cx="${Q[0].toFixed(1)}" cy="${Q[1].toFixed(1)}" r="${(fs*0.35).toFixed(1)}" fill="#7CF29A" stroke="#0B3D1E" stroke-width="2" vector-effect="non-scaling-stroke"/>`;}
  return out;
}
// Windpijl in de hoek van de kaart: draait mee met de kaart (bovenaan = richting green)
function windBadge(){
  const w=live.wx;if(!w||!mapProj||!(w.spd>=1))return"";
  const th=Math.atan2(mapProj.s,mapProj.c)/DEG,rot=((w.dir+180)-th+720)%360;
  return`<div class="windbadge" aria-label="${t("sl.wind")} ${Math.round(w.spd)} ${t("u.kmh")}"><i style="transform:rotate(${rot.toFixed(0)}deg)">↑</i><b>${Math.round(w.spd)}</b><span>${t("u.kmh")}</span></div>`;
}
// Schermpunt → [lat,lon] (zelfde omrekening als tikken op de kaart)
function mapLatLon(svg,x,y){
  if(!mapProj)return null;
  const q=svgPoint(svg,x,y),{c,s,o,kx,ky}=mapProj,xp=q.x,yp=-q.y;
  return[o[0]+(-xp*s+yp*c)/ky,o[1]+(xp*c+yp*s)/kx];
}
// Je punt verslepen: tijdens het slepen schuift alleen de stip mee, bij loslaten rekent alles opnieuw
function dragTapMove(svg,e){
  const p=mapLatLon(svg,e.clientX,e.clientY);if(!p)return;live.tap=p;
  const q=svgPoint(svg,e.clientX,e.clientY);
  svg.querySelectorAll("[data-drag]").forEach(el=>{el.setAttribute("cx",q.x.toFixed(1));el.setAttribute("cy",q.y.toFixed(1));});
}
// Spreidingsovaal rond de landingsplek (spread.js › shotSpread), gedraaid in de slagrichting; de windmarge komt erbij
function spreadLayer(P,fs,m){
  if(!m||!m.club||!layerOn("s"))return"";
  const c=playable().find(x=>x.name===m.club),sp=shotSpread(c,m.d);
  // Zelfde spreiding als de berekening en de stipjes (aimbest.js abSigma: geschat = opgeschaald met je handicap)
  const sg=typeof abSigma==="function"?abSigma(sp,bag.hcp!=null?+bag.hcp:18,m.band):null;
  const R80=1.7941; // ovaal waar 8 van de 10 ballen in vallen (in lengte én breedte samen: wortel van −2·ln 0,2)
  const a=sg?sg.sa*R80:sp.a,b=sg?sg.sl*R80:sp.b+(m.band||0),pts=[];
  for(let i=0;i<24;i++){const t=i/24*2*Math.PI;pts.push(P(destPt(destPt(m.land,m.bearing,a*Math.cos(t)),m.bearing+90,b*Math.sin(t))));}
  return`<path d="M${pts.map(v=>v[0].toFixed(1)+" "+v[1].toFixed(1)).join("L")}Z" fill="rgba(255,255,255,.12)" stroke="#fff" stroke-width="1.5" ${sp.own?"":'stroke-dasharray="4 4"'} vector-effect="non-scaling-stroke"/>`; // geen tekst erbij: gestippeld = geschat, doorgetrokken = eigen slagen (uitleg in Kaart)
}
// Kaartwolk (stap 3c, laag Spreiding): de 300 denkbeeldige ballen uit de berekening (aimbest.js abCloud), gekleurd naar
// wat er ligt. Per ligging één pad met rondjes: lichter voor de iPhone dan 300 losse elementen.
const CLOUD_COL={water:"#4FB3FF",bunker:"#F3D27A",green:"#9BE870",fairway:"#FFFFFF",baan:"#FFFFFF",rough:"#A8B5A0"};
let cloudMemo=null;
function cloudLayer(P,fs,m,h){
  if(!m||!m.club||!m.land||!layerOn("s")||!course||typeof abCloud!=="function")return"";
  const c=playable().find(x=>x.name===m.club);if(!c)return"";
  const sg=abSigma(shotSpread(c,m.d),bag.hcp!=null?+bag.hcp:18,m.band),f=v=>v.toFixed(5);
  const key=[course.id,course.feats.length,h&&h.no,f(m.land[0]),f(m.land[1]),m.bearing.toFixed(1),sg.sa.toFixed(1),sg.sl.toFixed(1)].join("|");
  if(!cloudMemo||cloudMemo.key!==key)cloudMemo={key,pts:abCloud(m.land,m.bearing,sg,h&&h.green,course.feats)};
  const r=fs*0.09,by={};
  cloudMemo.pts.forEach(q=>{const v=P(q.p);by[q.lie]=(by[q.lie]||"")+`M${(v[0]-r).toFixed(1)} ${v[1].toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2*r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2*r).toFixed(1)} 0`;});
  return`<g class="cloud" opacity=".85">${Object.keys(by).map(k=>`<path d="${by[k]}" fill="${CLOUD_COL[k]||"#fff"}" stroke="rgba(0,0,0,.45)" stroke-width=".6" vector-effect="non-scaling-stroke"/>`).join("")}</g>`;
}
// Beste mikpunt (laag Mikpunt): heeft de app je landingsplek verschoven (aimbest.js), dan een open rondje waar je zonder
// slim mikken zou landen en een pijltje naar de gekozen plek
function shiftLayer(P,fs,m){
  if(!m||!m.target||!m.land||!layerOn("a")||Math.abs(m.strat||0)<1)return"";
  const A=P(m.target),B=P(m.land),dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,k=fs*0.35,e=[B[0]-ux*k,B[1]-uy*k];
  const f=v=>v.toFixed(1),hd=fs*0.3;
  return`<g class="aimshift"><circle cx="${f(A[0])}" cy="${f(A[1])}" r="${f(fs*0.32)}" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="2 2" vector-effect="non-scaling-stroke"/>
    <path d="M${f(A[0]+ux*fs*0.32)} ${f(A[1]+uy*fs*0.32)}L${f(e[0])} ${f(e[1])}M${f(e[0]-ux*hd-uy*hd*0.6)} ${f(e[1]-uy*hd+ux*hd*0.6)}L${f(e[0])} ${f(e[1])}L${f(e[0]-ux*hd+uy*hd*0.6)} ${f(e[1]-uy*hd-ux*hd*0.6)}" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/></g>`;
}
// Clubs bij je punt op de kaart: eerst (vanaf jou/de tee) je eigen keuze of het advies, dan de approach naar de vlag
function tapClubs(){
  const own=ui.shotClub&&bag.clubs.find(c=>c.id===ui.shotClub),t=live.adv&&live.adv.tap;
  return{first:own?own.name:t&&t.club,next:t&&t.next};
}
// Afstand bij water en bunkers op de kaart (zoals in een baanboekje): meters tot het begin van de hindernis, alleen
// voor hindernissen uit de lijst (Gevaar) die je met je langste club kunt bereiken.
function hazardMarks(P,fs,a,h){
  const rows=hazardRows(a).filter(z=>z.c);if(!rows.length)return"";
  const reach=Math.max(0,...playable().map(c=>+c.total||+c.carry||0))+30;
  // Label iets van de lijn af schuiven (weg van de spreidingsovaal en de slaglabels)
  const A=P(h.line[0]),B=P(h.line[h.line.length-1]),dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
  const away=c=>{const v=P(c),s=((v[0]-A[0])*nx+(v[1]-A[1])*ny)>=0?1:-1;return[v[0]+nx*s*fs*1.1,v[1]+ny*s*fs*1.1];};
  return rows.filter(z=>z.lo<=reach).map(z=>{const v=away(z.c),t=String(Math.round(z.lo)),w=fs*(t.length*0.42+0.6),h=fs*0.95;
    return`<g aria-hidden="true"><rect x="${(v[0]-w/2).toFixed(1)}" y="${(v[1]-h/2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h/2).toFixed(1)}" fill="${z.t==="water"?"#1E5FA8":"#B88A3E"}" stroke="#fff" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
      <text x="${v[0].toFixed(1)}" y="${(v[1]+fs*0.24).toFixed(1)}" font-size="${(fs*0.66).toFixed(1)}" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="700" fill="#fff">${t}</text></g>`;}).join("");
}
// Volgende tee: klein gestippeld rondje met het holenummer, of buiten beeld een pijltje aan de rand met nummer en afstand.
// Hole bijna klaar (score of je staat bij de green)? Dan ook een dunne stippellijn erheen: een richting, géén looproute,
// want looppaden kent de app niet. Het staat op de echte plek, dus zoomen en schuiven verplaatsen het niet.
function nextTeeLayer(P,fs,vb,box,it,ib,p,gc){
  const nt=nextTeeOf(ui.hole);if(!nt)return"";
  const T=P(nt.pt),done=nearDone(ui.hole,p,gc),from=p||gc,F=P(from),k=box&&box.clientWidth?vb.w/box.clientWidth:vb.w/375,f=v=>v.toFixed(1);
  let out=done?`<line x1="${f(F[0])}" y1="${f(F[1])}" x2="${f(T[0])}" y2="${f(T[1])}" stroke="#fff" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round" opacity=".7" vector-effect="non-scaling-stroke"/>`:"";
  const inView=(x,s)=>{const w=s.length*fs*0.55*0.56/2+6*k;return Math.max(vb.x+w,Math.min(vb.x+vb.w-w,x));};
  const e=edgePoint({x:vb.x,y:vb.y+it*k,w:vb.w,h:vb.h-(it+ib)*k},T,62*k,16*k);
  if(!e)return out+`<g opacity="${done?1:.7}"><circle cx="${f(T[0])}" cy="${f(T[1])}" r="${f(fs*0.6)}" fill="rgba(12,20,15,.55)" stroke="#fff" stroke-width="1.5" stroke-dasharray="2 2" vector-effect="non-scaling-stroke"/><text x="${f(T[0])}" y="${f(T[1]+fs*0.22)}" text-anchor="middle" font-size="${f(fs*0.6)}" font-family="Inter,system-ui,sans-serif" font-weight="700" fill="#fff">${esc(nt.no)}</text></g>`+(done?`<text x="${f(inView(T[0],nextTeeText(nt,from,!p)))}" y="${f(T[1]+fs*1.35)}" text-anchor="middle" font-size="${f(fs*0.55)}" font-family="Inter,system-ui,sans-serif" font-weight="600" fill="#fff" stroke="rgba(0,0,0,.4)" stroke-width="1.2" stroke-linejoin="round" paint-order="stroke" vector-effect="non-scaling-stroke">${esc(nextTeeText(nt,from,!p))}</text>`:"");
  const a=fs*0.42,r=e[2]*Math.PI/180,lbl=nextTeeText(nt,from,!p,true),tx=inView(e[0]-Math.cos(r)*fs*1.5,lbl),ty=e[1]-Math.sin(r)*fs*0.9+fs*0.2;
  return out+`<g opacity="${done?1:.8}"><path d="M${f(-a)} ${f(-a*0.7)}L${f(a)} 0L${f(-a)} ${f(a*0.7)}Z" transform="translate(${f(e[0])} ${f(e[1])}) rotate(${e[2].toFixed(0)})" fill="#fff" stroke="rgba(0,0,0,.5)" stroke-width="1" vector-effect="non-scaling-stroke"/>`+
    `<text x="${f(tx)}" y="${f(ty)}" text-anchor="middle" font-size="${f(fs*0.55)}" font-family="Inter,system-ui,sans-serif" font-weight="600" fill="#fff" stroke="rgba(0,0,0,.4)" stroke-width="1.2" stroke-linejoin="round" paint-order="stroke" vector-effect="non-scaling-stroke">${esc(lbl)}</text></g>`;
}
// Bunker of water tekenen (play-actions.js): de punten die je tikte, en vanaf 3 punten het vlak
function drawHzLayer(P,fs){
  const d=live.drawHz;if(!d||!d.pts.length)return"";
  const wt=d.t==="water",gr=d.t==="green",c=wt?"#7CC8FF":gr?"#BFF09A":"#F3E2B3",V=d.pts.map(P),f=v=>v.toFixed(1);
  const path=V.map((v,i)=>(i?"L":"M")+f(v[0])+" "+f(v[1])).join("")+(V.length>2?"Z":"");
  return`<path d="${path}" fill="${V.length>2?(wt?"rgba(80,170,255,.3)":gr?"rgba(170,235,130,.3)":"rgba(243,226,179,.35)"):"none"}" stroke="${c}" stroke-width="2" stroke-dasharray="5 3" vector-effect="non-scaling-stroke"/>`+
    V.map((v,i)=>`<circle cx="${f(v[0])}" cy="${f(v[1])}" r="${f(fs*(i===V.length-1?0.38:0.28))}" fill="${c}" stroke="#000" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join("");
}
