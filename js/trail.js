/* Mijn Caddy - trail.js
   Je looproute tijdens een ronde, om als GPX-bestand naar Strava te sturen (overlay "Naar Strava", onderaan dit bestand).
   Alleen punten met goede GPS: elke 15 m (Normaal) of elke 8 m (Meer › Strava-route nauwkeurig). Zuiniger opslaan spaart
   geen batterij (de GPS staat in een ronde toch aan), alleen ruimte. De lopende route blijft op dit apparaat; na het afronden
   gaat hij ingepakt naar het archief van de laatste TRAIL_KEEP rondes, dat ingelogd via de cloud meegaat en in de tekstback-up kan.
   Begint opnieuw bij elke nieuwe ronde (startRound in course.js roept trailReset aan). */
"use strict";
const TRAIL={MIN_M:8,NORMAL_M:15,EVERY_MS:120000,MAX_ACC:30,MAX_PTS:4000,SAVE_MS:30000,NEAR_M:300,MAX_KMH:25};
// Pure (getest): telt dit punt mee? Alleen bij de baan (binnen NEAR_M van een holelijn of green; thuis of in de auto niet)
// en niet sneller dan MAX_KMH sinds het vorige punt (autorijden of een GPS-sprong; een golfkarretje mag wel). holes leeg = niet controleren.
function trailOk(last,p,t,holes){
  if(holes&&holes.length&&!holes.some(h=>trailNearHole(p,h,TRAIL.NEAR_M)))return false;
  return!(last&&t>last[2]&&dist([last[0],last[1]],p)/((t-last[2])/1000)*3.6>TRAIL.MAX_KMH);
}
function trailNearHole(p,h,maxM){
  const kx=M_DEG*Math.cos(p[0]*DEG),xy=q=>[(q[1]-p[1])*kx,(q[0]-p[0])*M_DEG];
  const segD=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,u=l?Math.max(0,Math.min(1,-(a[0]*dx+a[1]*dy)/l)):0;return Math.hypot(a[0]+u*dx,a[1]+u*dy);};
  const L=(h.line||[]).map(xy);if(L.length===1&&Math.hypot(...L[0])<=maxM)return true;
  for(let i=1;i<L.length;i++)if(segD(L[i-1],L[i])<=maxM)return true;
  return(h.green||[]).some(q=>Math.hypot(...xy(q))<=maxM);
}
const trailMinM=()=>ui.trailFine?TRAIL.MIN_M:TRAIL.NORMAL_M; // Nauwkeurig 8 m, Normaal 15 m
// Nieuwe lijst met dit punt erbij, of dezelfde lijst als het punt niets toevoegt. Punt: [lat, lon, tijd in ms]. minM: zonder = 8 m.
function trailNext(pts,p,acc,t,minM){
  if(!p||acc>TRAIL.MAX_ACC)return pts;
  const last=pts[pts.length-1];
  if(last&&dist([last[0],last[1]],p)<(minM||TRAIL.MIN_M)&&t-last[2]<TRAIL.EVERY_MS)return pts;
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
  if(!pos||!course||!course.picked||ui.viewOnly)return; // Alleen bekijken (plan.js): geen route
  const pts=trailPts(),p=[pos.lat,pos.lon];
  if(!trailOk(pts[pts.length-1],p,pos.t,course.allHoles||course.holes))return; // niet bij de baan of te snel
  const next=trailNext(pts,p,pos.acc,pos.t,trailMinM());
  if(next===pts)return;
  trailMem.pts=next;
  if(Date.now()-trailSaved>TRAIL.SAVE_MS)trailSave();
}
function trailReset(){trailMem={id:trailRoundId(),pts:[]};trailSave();}
/* Routes van bewaarde rondes (Eerdere rondes › Strava). Alleen de laatste TRAIL_KEEP, want de opslag van het apparaat is beperkt. */
const TRAIL_KEEP=5;
/* Ingepakt (getest): per punt het verschil met het vorige, in 0,00001 graad (±1 m) en hele seconden, als "dlat,dlon,ds;…".
   Zo'n 4× kleiner dan losse getallen: een ronde van 18 holes is ±5 kB (Normaal) of ±10 kB (Nauwkeurig). */
function trailPack(pts){
  let a=0,b=0,c=0;
  return pts.map(p=>{const x=Math.round(p[0]*1e5),y=Math.round(p[1]*1e5),s=Math.round(p[2]/1000),o=(x-a)+","+(y-b)+","+(s-c);a=x;b=y;c=s;return o;}).join(";");
}
function trailUnpack(z){
  let a=0,b=0,c=0;const out=[];
  for(const q of String(z||"").split(";")){const v=q.split(",").map(Number);if(v.length!==3||!v.every(Number.isFinite))return[];
    a+=v[0];b+=v[1];c+=v[2];out.push([+(a/1e5).toFixed(5),+(b/1e5).toFixed(5),c*1000]);}
  return out.every(p=>Math.abs(p[0])<=90&&Math.abs(p[1])<=180)?out:[];
}
// Opslag ingepakt ({id,z}); oudere opslag ({id,pts}) wordt net zo gelezen. Uit de opslag komt altijd [{id,pts}].
const trailFromList=s=>Array.isArray(s)?s.filter(x=>x&&typeof x.id==="string"&&x.id.length<=40).slice(0,TRAIL_KEEP*2)
  .map(x=>({id:x.id,pts:typeof x.z==="string"?trailUnpack(x.z.slice(0,400000)):Array.isArray(x.pts)?x.pts:[]})).filter(x=>x.pts.length>=2):[];
const trailPacked=list=>list.map(x=>({id:x.id,z:trailPack(x.pts)}));
function trailStore(){try{return trailFromList(storeGet(LS+".trails",[]));}catch(e){return[];}}
function trailSaveList(list){storeSet(LS+".trails",JSON.stringify(trailPacked(list)),false);}
// Pure (getest): twee lijsten samenvoegen (apparaat + cloud of back-up): per ronde de langste route, nieuwste eerst, hooguit TRAIL_KEEP
function trailMerge(a,b){
  const m=new Map();a.concat(b).forEach(x=>{const o=m.get(x.id);if(!o||x.pts.length>o.pts.length)m.set(x.id,x);});
  return[...m.values()].sort((x,y)=>y.pts[0][2]-x.pts[0][2]).slice(0,TRAIL_KEEP);
}
// Nieuwe lijst: deze route bij ronde id (vervangt een oudere versie), nieuwste eerst, hooguit TRAIL_KEEP
function trailKeep(list,id,pts){return pts.length<2?list:[{id,pts}].concat(list.filter(x=>x.id!==id)).slice(0,TRAIL_KEEP);}
function trailArchive(id){const pts=trailPts();if(pts.length<2)return;trailSaveList(trailKeep(trailStore(),id,pts));}
// Ingelogd (sync.js, na elke synchronisatie): routes in één eigen document users/<id>/trails/last, los van je tas,
// zodat het gewone synchroniseren klein en snel blijft. Alleen als er hier iets veranderde, of bij volledig ophalen.
async function trailSync(full){
  if(!account)return;
  const local=trailStore(),h=hashStr(JSON.stringify(trailPacked(local)));
  if(!full&&syncMeta.trailUp===h)return;
  try{
    const doc=await dbFetch("GET",null,null,false,"/trails/last"),s=doc&&doc.fields&&doc.fields.data&&doc.fields.data.stringValue;
    let cloud=[];try{cloud=s?trailFromList(JSON.parse(s)):[];}catch(e){}
    const m=trailMerge(local,cloud),raw=JSON.stringify(trailPacked(m));
    if(raw!==JSON.stringify(trailPacked(local)))storeSet(LS+".trails",raw,false);
    if(raw!==JSON.stringify(trailPacked(cloud)))await dbFetch("PATCH",{fields:{data:{stringValue:raw},at:{integerValue:String(Date.now())}}},null,false,"/trails/last");
    syncMeta.trailUp=hashStr(raw);saveSyncMeta();
  }catch(e){}
}
// Tekstback-up (backup.js, view-tas.js): routes erbij als je dat aanzet, en terugzetten (play-actions.js, vóór events.js)
function trailFromBackup(text){
  let d;try{d=JSON.parse(text);}catch(e){return;}
  const got=trailFromList(d&&d.trails);if(!got.length)return;
  trailSaveList(trailMerge(trailStore(),got));if(typeof toast==="function")toast(t("bk.trailsGot",{n:got.length}),{kind:"ok"});
}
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
