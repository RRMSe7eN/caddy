/* Mijn Caddy - trail.js
   Je looproute tijdens een ronde, om als GPX-bestand naar Strava te sturen (overlay "Naar Strava", onderaan dit bestand).
   Alleen punten met goede GPS, om de paar meter. De route blijft op dit apparaat (niet in de cloud) en
   begint opnieuw bij elke nieuwe ronde (startRound in course.js roept trailReset aan). */
"use strict";
const TRAIL={MIN_M:8,EVERY_MS:120000,MAX_ACC:30,MAX_PTS:4000,SAVE_MS:30000};
// Nieuwe lijst met dit punt erbij, of dezelfde lijst als het punt niets toevoegt. Punt: [lat, lon, tijd in ms].
function trailNext(pts,p,acc,t){
  if(!p||acc>TRAIL.MAX_ACC)return pts;
  const last=pts[pts.length-1];
  if(last&&dist([last[0],last[1]],p)<TRAIL.MIN_M&&t-last[2]<TRAIL.EVERY_MS)return pts;
  const out=pts.concat([[+p[0].toFixed(6),+p[1].toFixed(6),t]]);
  return out.length>TRAIL.MAX_PTS?out.filter((x,i)=>i%2===0||i===out.length-1):out; // te lang: om en om dunner maken
}
// Afstand in km en duur in minuten
function trailStats(pts){
  let m=0;for(let i=1;i<pts.length;i++)m+=dist(pts[i-1],pts[i]);
  return{km:m/1000,min:pts.length>1?Math.round((pts[pts.length-1][2]-pts[0][2])/60000):0,n:pts.length};
}
const xmlEsc=s=>String(s).replace(/[<>&"']/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;","'":"&apos;"}[c]));
// GPX 1.1, zoals Strava het verwacht bij Uploaden › Bestand
function gpxText(pts,name,desc){
  const t=ms=>new Date(ms).toISOString();
  return`<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Mijn Caddy" xmlns="http://www.topografix.com/GPX/1/1">
<metadata><name>${xmlEsc(name)}</name>${pts.length?`<time>${t(pts[0][2])}</time>`:""}</metadata>
<trk><name>${xmlEsc(name)}</name><desc>${xmlEsc(desc||"")}</desc><type>golf</type><trkseg>
${pts.map(p=>`<trkpt lat="${p[0]}" lon="${p[1]}"><time>${t(p[2])}</time></trkpt>`).join("\n")}
</trkseg></trk></gpx>
`;
}
/* Opslag: één route, met de ronde waar hij bij hoort */
let trailMem=null,trailSaved=0;
const trailRoundId=()=>round.tid||(round.started||"")+"|"+(round.course||""); // elke nieuwe ronde: nieuwe route
function trailPts(){
  if(!trailMem){try{trailMem=storeGet(LS+".trail",null);}catch(e){trailMem=null;}}
  if(!trailMem||trailMem.id!==trailRoundId())trailMem={id:trailRoundId(),pts:[]};
  return trailMem.pts;
}
function trailSave(){trailSaved=Date.now();storeSet(LS+".trail",JSON.stringify(trailMem),false);}
// Vanuit onPos (live.js): alleen tijdens een ronde op een gekozen baan
function trailAdd(pos){
  if(!pos||!course||!course.picked)return;
  const pts=trailPts(),next=trailNext(pts,[pos.lat,pos.lon],pos.acc,pos.t);
  if(next===pts)return;
  trailMem.pts=next;
  if(Date.now()-trailSaved>TRAIL.SAVE_MS)trailSave();
}
function trailReset(){trailMem={id:trailRoundId(),pts:[]};trailSave();}
/* Routes van bewaarde rondes (Eerdere rondes › Strava). Alleen de laatste TRAIL_KEEP, want de opslag van het apparaat is beperkt. */
const TRAIL_KEEP=5;
function trailStore(){try{const s=storeGet(LS+".trails",[]);return Array.isArray(s)?s:[];}catch(e){return[];}}
// Nieuwe lijst: deze route bij ronde id (vervangt een oudere versie), nieuwste eerst, hooguit TRAIL_KEEP
function trailKeep(list,id,pts){return pts.length<2?list:[{id,pts}].concat(list.filter(x=>x.id!==id)).slice(0,TRAIL_KEEP);}
function trailArchive(id){const pts=trailPts();if(pts.length<2)return;storeSet(LS+".trails",JSON.stringify(trailKeep(trailStore(),id,pts)),false);}
const trailOf=id=>{const x=trailStore().find(t=>t.id===id);return x?x.pts:null;};

/* ===== view-strava.js (samengevoegd) =====
   Overlay "Naar Strava" (Ronde): je looproute als GPX-bestand delen of bewaren. Rekenwerk in trail.js.
   Geen koppeling met een Strava-account: jij uploadt het bestand zelf, dus er gaat niets automatisch naar buiten. */
// Korte samenvatting van de ronde voor in de beschrijving van de activiteit
function stravaDesc(){
  const played=round.holes.filter(h=>h.score!=null),strokes=played.reduce((a,h)=>a+h.score,0);
  const par=played.reduce((a,h)=>a+(h.par||0),0),sf=roundStableford(hcpRound());
  const parts=[played.length?t("stv.desc",{h:played.length,s:strokes,vs:(strokes-par>=0?"+":"")+(strokes-par)}):""];
  if(sf&&sf.played)parts.push(t("stv.sf",{n:sf.total}));
  return parts.filter(Boolean).join(", ")+" · "+t("app.name");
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
  gpxShare(pts,`Golf ${x.course}`,t("stv.desc",{h:x.played,s:x.strokes,vs:(x.vs>0?"+":"")+x.vs})+" · "+t("app.name"),x.date);
}
// Delen via het deelmenu van de iPhone; lukt dat niet, dan gewoon downloaden. Zonder pts: de lopende ronde.
async function gpxShare(pts,name,desc,date){
  if(!pts){pts=trailPts();name=`Golf ${round.course||""}`.trim();desc=stravaDesc();date=round.started;}
  const txt=gpxText(pts,name,desc),fn=`golf-${date||"ronde"}.gpx`,msg=document.getElementById("gpxMsg");
  const file=typeof File==="function"?new File([txt],fn,{type:"application/gpx+xml"}):null;
  try{
    if(Plat.canShareFile(file)){await Plat.share({files:[file],title:name});return;}
  }catch(e){if(e&&e.name==="AbortError")return;}
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"application/gpx+xml"}));a.download=fn;
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);
  if(msg)msg.textContent=t("stv.saved",{fn});
}
