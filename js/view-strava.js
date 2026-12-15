/* Mijn Caddy - view-strava.js
   Overlay "Naar Strava" (Ronde): je looproute als GPX-bestand delen of bewaren. Rekenwerk in trail.js.
   Geen koppeling met een Strava-account: jij uploadt het bestand zelf, dus er gaat niets automatisch naar buiten. */
"use strict";
// Korte samenvatting van de ronde voor in de beschrijving van de activiteit
function stravaDesc(){
  const played=round.holes.filter(h=>h.score!=null),strokes=played.reduce((a,h)=>a+h.score,0);
  const par=played.reduce((a,h)=>a+(h.par||0),0),sf=roundStableford(hcpRound());
  const parts=[played.length?`${played.length} holes, ${strokes} slagen (${strokes-par>=0?"+":""}${strokes-par})`:""];
  if(sf&&sf.played)parts.push(`${sf.total} Stablefordpunten`);
  return parts.filter(Boolean).join(", ")+" · Mijn Caddy";
}
function stravaBody(){
  const pts=trailPts(),st=trailStats(pts);
  if(st.n<2)return`<div class="small">Nog geen route. Zet GPS aan tijdens je ronde, dan legt de app je looproute vast (alleen op dit apparaat).</div>`;
  const km=st.km.toFixed(1).replace(".",","),u=Math.floor(st.min/60),m=st.min%60;
  return`<div class="stats" style="grid-template-columns:repeat(2,1fr)">
      <div class="stat"><b>${km}</b><span>km gelopen</span></div>
      <div class="stat"><b>${u?u+"u"+String(m).padStart(2,"0"):m+" min"}</b><span>onderweg</span></div></div>
    <button class="btn wide" type="button" data-act="gpxShare">Route delen (GPX)</button>
    <ol class="steps small"><li>Bewaar het bestand in Bestanden.</li><li>Ga op strava.com naar <b>Uploaden › Bestand</b> en kies het.</li><li>Zet de sport op <b>Golf</b> als Strava dat niet al doet.</li></ol>
    <div class="small" id="gpxMsg" aria-live="polite">Na het afronden kun je de route ook later nog delen bij Eerdere rondes (de laatste ${TRAIL_KEEP}).</div>`;
}
// Bewaarde ronde (Eerdere rondes): naam en beschrijving uit de geschiedenis
function gpxShareRound(id){
  const x=roundHistory.find(h=>h.id===id),pts=trailOf(id);if(!x||!pts)return;
  gpxShare(pts,`Golf ${x.course}`,`${x.played} holes, ${x.strokes} slagen (${x.vs>0?"+":""}${x.vs}) · Mijn Caddy`,x.date);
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
  if(msg)msg.textContent="Bestand bewaard: "+fn;
}
