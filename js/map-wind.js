/* Mijn Caddy - map-wind.js
   Windlijnen op de holekaart (foto én kaart, dezelfde projectie P uit map.js):
   wit = recht naar het doel, oranje = verwachte balvlucht (breder bij weinig zekerheid), groen gestippeld = mikrichting
   met een groen richtpunt. Plus de windpijl in de hoek en het verslepen van je punt op de kaart. */
"use strict";
// Welke lijnen staan aan: t = doellijn, f = balvlucht, a = mikrichting (Baan › onder de kaart)
const layerOn=k=>(ui.mapLayers==null?"tfa":ui.mapLayers).includes(k);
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
  return`<div class="maptools layers" role="group" aria-label="Lijnen op de kaart">${b("t","Doellijn")}${b("f","Balvlucht")}${b("a","Mikrichting")}</div>`;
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
