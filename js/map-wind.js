/* Mijn Caddy - map-wind.js
   Windlijnen op de holekaart (foto én kaart, dezelfde projectie P uit map.js):
   wit = recht naar het doel, oranje = verwachte balvlucht (breder bij weinig zekerheid), groen gestippeld = mikrichting
   met een groen richtpunt. Plus de windpijl in de hoek en het verslepen van je punt op de kaart.
   Daarnaast de spreidingsovaal rond je landingsplek (spreadLayer). */
"use strict";
// Welke lagen staan aan: t = doellijn, f = balvlucht, a = mikrichting, s = spreiding (Baan › onder de kaart)
const layerOn=k=>(ui.mapLayers==null?"tfas":ui.mapLayers).includes(k); // s = spreidingsovaal
function windLayers(P,fs,m){
  if(!m||!m.flight)return"";
  const pt=q=>{const v=P(q);return v[0].toFixed(1)+" "+v[1].toFixed(1);};
  const A=m.flight[0];let out="";
  if(layerOn("t"))out+=`<path d="M${pt(A)}L${pt(m.target)}" stroke="#fff" stroke-width="2" opacity=".9" fill="none" vector-effect="non-scaling-stroke"/>`;
  if(layerOn("f")){
    const d="M"+m.flight.map(pt).join("L");
    // Marge: een band zo breed als de onzekerheid in meters (de kaart rekent in meters)
    if(m.band>=1)out+=`<path d="${d}" stroke="#FF9F1C" stroke-width="${(m.band*2).toFixed(1)}" opacity=".28" fill="none" stroke-linecap="round"/>`;
    out+=`<path d="${d}" stroke="#FF9F1C" stroke-width="3" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
  }
  if(layerOn("a")&&Math.abs(m.shift)>=1){const Q=P(m.aim);
    out+=`<path d="M${pt(A)}L${pt(m.aim)}" stroke="#7CF29A" stroke-width="2.5" stroke-dasharray="6 5" fill="none" vector-effect="non-scaling-stroke"/>
      <circle cx="${Q[0].toFixed(1)}" cy="${Q[1].toFixed(1)}" r="${(fs*0.35).toFixed(1)}" fill="#7CF29A" stroke="#0B3D1E" stroke-width="2" vector-effect="non-scaling-stroke"/>`;}
  return out;
}
// Windpijl in de hoek van de kaart: draait mee met de kaart (bovenaan = richting green)
function windBadge(){
  const w=live.wx;if(!w||!mapProj||!(w.spd>=1))return"";
  const th=Math.atan2(mapProj.s,mapProj.c)/D,rot=((w.dir+180)-th+720)%360;
  return`<div class="windbadge" aria-label="Wind ${Math.round(w.spd)} km/u"><i style="transform:rotate(${rot.toFixed(0)}deg)">↑</i><b>${Math.round(w.spd)}</b><span>km/u</span></div>`;
}
function layerPills(){
  const b=(k,t)=>`<button type="button" class="pill" data-layer="${k}" aria-pressed="${layerOn(k)}">${t}</button>`;
  return`<div class="maptools layers" role="group" aria-label="Lijnen op de kaart">${b("t","Doellijn")}${b("f","Balvlucht")}${b("a","Mikrichting")}${b("s","Spreiding")}</div>`;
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
  const a=sp.a,b=sp.b+(m.band||0),pts=[];
  for(let i=0;i<24;i++){const t=i/24*2*Math.PI;pts.push(P(destPt(destPt(m.land,m.bearing,a*Math.cos(t)),m.bearing+90,b*Math.sin(t))));}
  const L=P(m.land);
  return`<path d="M${pts.map(v=>v[0].toFixed(1)+" "+v[1].toFixed(1)).join("L")}Z" fill="rgba(255,255,255,.12)" stroke="#fff" stroke-width="1.5" ${sp.own?"":'stroke-dasharray="4 4"'} vector-effect="non-scaling-stroke"/>
    <text x="${L[0].toFixed(1)}" y="${(Math.max(...pts.map(v=>v[1]))+fs*0.75).toFixed(1)}" text-anchor="middle" font-size="${(fs*0.55).toFixed(1)}" font-family="Inter,system-ui,sans-serif" fill="#fff" stroke="rgba(0,0,0,.6)" stroke-width="3" paint-order="stroke" vector-effect="non-scaling-stroke">${sp.own?`8 van 10 (${sp.n} slagen)`:"spreiding geschat"}</text>`;
}
// Clubs bij je punt op de kaart: eerst (vanaf jou/de tee) je eigen keuze of het advies, dan de approach naar de vlag
function tapClubs(){
  const own=ui.shotClub&&bag.clubs.find(c=>c.id===ui.shotClub),t=live.adv&&live.adv.tap;
  return{first:own?own.name:t&&t.club,next:t&&t.next};
}
// Label midden op een stuk lijn: "278 · Driver" (club geel = wat je nu slaat; tweede stuk = de approach)
function tapSegLabel(a,b,d,club,fs){
  const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,txt=club?`${d} · ${club}`:String(d);
  const w=fs*(txt.length*0.4+0.7),h=fs*1.3;
  return`<g><rect x="${(mx-w/2).toFixed(1)}" y="${(my-h/2-fs*0.15).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(fs*0.3).toFixed(1)}" fill="rgba(0,0,0,.72)"/>
    <text x="${mx.toFixed(1)}" y="${(my+fs*0.3).toFixed(1)}" font-size="${fs}" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="700" fill="#fff">${d}${club?`<tspan fill="var(--flag)"> · ${esc(club)}</tspan>`:""}</text></g>`;
}
