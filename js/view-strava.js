/* Mijn Caddy - view-strava.js
   Overlay "Naar Strava" (Ronde): je looproute als GPX-bestand delen of bewaren. Rekenwerk in trail.js.
   Geen koppeling met een Strava-account: jij uploadt het bestand zelf, dus er gaat niets automatisch naar buiten. */
"use strict";
// Korte samenvatting van de ronde voor in de beschrijving van de activiteit
function stravaDesc(){
  const played=round.holes.filter(h=>h.score!=null),strokes=played.reduce((a,h)=>a+h.score,0);
  const par=played.reduce((a,h)=>a+(h.par||0),0),sf=roundStableford(hcpRound());
  const parts=[played.length?t("stv.desc",{h:played.length,s:strokes,vs:(strokes-par>=0?"+":"")+(strokes-par)}):""];
  if(sf&&sf.played)parts.push(t("stv.sf",{n:sf.total}));
  return parts.filter(Boolean).join(", ")+" · Mijn Caddy";
}
function stravaBody(){
  const pts=trailPts(),st=trailStats(pts);
  if(st.n<2)return`<div class="small">${t("stv.none")}</div>`;
  const km=fmtFix(st.km,1),u=Math.floor(st.min/60),m=st.min%60;
  return`<div class="stats" style="grid-template-columns:repeat(2,1fr)">
      <div class="stat"><b>${km}</b><span>${t("stv.km")}</span></div>
      <div class="stat"><b>${u?u+t("stv.h")+String(m).padStart(2,"0"):m+" min"}</b><span>${t("stv.time")}</span></div></div>
    <button class="btn wide" type="button" data-act="gpxShare">${t("stv.share")}</button>
    <ol class="steps small"><li>${t("stv.s1")}</li><li>${t("stv.s2")}</li><li>${t("stv.s3")}</li></ol>
    <div class="small" id="gpxMsg" aria-live="polite">${t("stv.later",{n:TRAIL_KEEP})}</div>`;
}
// Bewaarde ronde (Eerdere rondes): naam en beschrijving uit de geschiedenis
function gpxShareRound(id){
  const x=roundHistory.find(h=>h.id===id),pts=trailOf(id);if(!x||!pts)return;
  gpxShare(pts,`Golf ${x.course}`,t("stv.desc",{h:x.played,s:x.strokes,vs:(x.vs>0?"+":"")+x.vs})+" · Mijn Caddy",x.date);
}
// Delen via het deelmenu van de iPhone; lukt dat niet, dan gewoon downloaden. Zonder pts: de lopende ronde.
async function gpxShare(pts,name,desc,date){
  if(!pts){pts=trailPts();name=`Golf ${round.course||""}`.trim();desc=stravaDesc();date=round.started;}
  const txt=gpxText(pts,name,desc),fn=`golf-${date||"ronde"}.gpx`,msg=document.getElementById("gpxMsg");
  const file=typeof File==="function"?new File([txt],fn,{type:"application/gpx+xml"}):null;
  try{
    if(file&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name});return;}
  }catch(e){if(e&&e.name==="AbortError")return;}
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"application/gpx+xml"}));a.download=fn;
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);
  if(msg)msg.textContent=t("stv.saved",{fn});
}
