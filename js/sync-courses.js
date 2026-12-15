/* Mijn Caddy - sync-courses.js
   Wat er per baan meegaat naar de cloud:
   - In het gewone document (sync.js): je notities en tee per baan (holeplay.js), je hole-correcties (tee/green verplaatst,
     hole omgedraaid, par) en welke banen je gespeeld hebt.
   - Elke gespeelde baan zelf (holes, greens, hindernissen) als eigen document users/<id>/courses/<baan>. Op een nieuw
     apparaat komt de baan dan in ±1 s uit je cloud, in plaats van 10–60 s bij OpenStreetMap.
   Alleen banen waar je een ronde op begon; geen luchtfoto's of hellingen (te groot, en die zijn snel genoeg op te halen). */
"use strict";
const FIX_KINDS={t:".tfix.",g:".gfix.",f:".flips.",p:".parfix.",s:".sifix.",h:".hzfix.",r:".grfix."}; // s = eigen strokeindex, h = eigen bunkers en water, r = zelf getekende green (coursedata.js)
// Alle correcties van dit apparaat, per baan: {baan:{t,g,f,p}} (lege soorten weggelaten)
function collectFixes(){
  const out={};
  Object.keys(FIX_KINDS).forEach(s=>{const p=LS+FIX_KINDS[s];
    storeKeys().filter(k=>k&&k.startsWith(p)).forEach(k=>{const v=storeGet(k,null);if(v&&typeof v==="object"&&Object.keys(v).length){
      const id=k.slice(p.length);(out[id]=out[id]||{})[s]=v;}});});
  return out;
}
// Opschonen wat uit de cloud komt: alleen getallen, ja/nee en [breedte, lengte]
function cleanFixVal(v){
  if(typeof v==="boolean")return v;
  if(typeof v==="number"&&isFinite(v))return Math.max(-1000,Math.min(1000,v));
  if(Array.isArray(v)&&v.length===2&&v.every(n=>typeof n==="number"&&isFinite(n)&&Math.abs(n)<=180))return[v[0],v[1]];
  const ll=q=>Array.isArray(q)&&q.length===2&&q.every(n=>typeof n==="number"&&isFinite(n)&&Math.abs(n)<=180);
  if(v&&typeof v==="object"&&(v.t==="water"||v.t==="bunker")&&Array.isArray(v.p)){const p=v.p.filter(ll).slice(0,60).map(q=>[q[0],q[1]]);return p.length>2?{t:v.t,p}:undefined;} // eigen hindernis
  if(Array.isArray(v)&&v.length>2&&Array.isArray(v[0])){const p=v.filter(ll).slice(0,60).map(q=>[q[0],q[1]]);return p.length>2?p:undefined;} // zelf getekende green
  return undefined;
}
function cleanFixes(x){
  const out={};if(!x||typeof x!=="object")return out;
  Object.keys(x).slice(0,200).forEach(id=>{const o={};
    Object.keys(FIX_KINDS).forEach(s=>{const src=x[id]&&x[id][s];if(!src||typeof src!=="object")return;const r={};
      Object.keys(src).slice(0,80).forEach(k=>{const v=cleanFixVal(src[k]);if(v!==undefined)r[String(k).slice(0,60)]=v;});
      if(Object.keys(r).length)o[s]=r;});
    if(Object.keys(o).length)out[String(id).slice(0,80)]=o;});
  return out;
}
// Gespeelde banen: {baan:{name, d:datum}}
const playedCourses=()=>storeGet(LS+".played",{})||{};
function cleanPlayed(x){const out={};if(x&&typeof x==="object")Object.keys(x).slice(0,300).forEach(id=>{const v=x[id]||{};
  out[String(id).slice(0,80)]={name:String(v.name||"Baan").slice(0,80),d:String(v.d||"").slice(0,10)};});return out;}
function markPlayed(){
  if(!course||!course.id)return;const id=course.type+course.id,p=playedCourses();
  if(p[id]&&p[id].d===today())return;
  p[id]={name:String(course.name||"Baan").slice(0,80),d:today()};storeSet(LS+".played",JSON.stringify(p),true);
  if(typeof syncSoon==="function")syncSoon("bag");
}
const today=()=>new Date().toISOString().slice(0,10);
// Na samenvoegen: notities, tee, correcties en gespeelde banen precies zo neerzetten als de samengevoegde stand
function applyExtras(x,del){
  x=x||{};const gone=k=>del&&k in del;
  Object.keys(x.mine||{}).forEach(id=>storeSet(LS+".mine."+id,JSON.stringify(x.mine[id]),true));
  Object.keys(del||{}).forEach(k=>{if(k.startsWith("mine:"))storeDel(LS+".mine."+k.slice(5));});
  const ids=new Set([...Object.keys(collectFixes()),...Object.keys(x.fix||{})]);
  ids.forEach(id=>{const f=(x.fix||{})[id];if(!f&&!gone("fix:"+id))return;
    Object.keys(FIX_KINDS).forEach(s=>{const k=LS+FIX_KINDS[s]+id;if(f&&f[s])storeSet(k,JSON.stringify(f[s]),true);else storeDel(k);});});
  storeSet(LS+".played",JSON.stringify(x.played||{}),true);
  live.mine=null;
  // Baan die nu open is: correcties meteen gebruiken
  if(course&&course.allHoles){const id=course.type+course.id;
    course.flips=storeGet(LS+".flips."+id,{})||{};course.gfix=storeGet(LS+".gfix."+id,{})||{};course.tfix=storeGet(LS+".tfix."+id,{})||{};
    try{syncHoles();parDataInit();}catch(e){}}
}
/* ---------- Gespeelde banen zelf in de cloud ---------- */
const COURSE_MAX=900000; // Firestore: hooguit 1 MB per document
// Na elke geslaagde synchronisatie: gespeelde banen die hier staan en nog niet (of anders) in de cloud staan, wegschrijven
async function syncCourses(){
  if(!account)return;const up=syncMeta.courseUp||(syncMeta.courseUp={});
  for(const id of Object.keys(playedCourses())){
    const raw=storeLS().getItem(LS+".c8."+id);if(!raw||raw.length>COURSE_MAX)continue;
    const h=hashStr(raw);if(up[id]===h)continue;
    try{await dbFetch("PATCH",{fields:{data:{stringValue:raw},at:{integerValue:String(Date.now())}}},null,false,"/courses/"+encodeURIComponent(id));
      up[id]=h;saveSyncMeta();}catch(e){return;}
  }
}
// Een baan uit je cloud halen (course.js, vóór OpenStreetMap). Geeft de baan terug, of null.
async function cloudCourse(id){
  if(!account)return null;
  try{
    const doc=await Promise.race([dbFetch("GET",null,null,false,"/courses/"+encodeURIComponent(id)),new Promise(r=>setTimeout(()=>r(null),8000))]);
    const s=doc&&doc.fields&&doc.fields.data&&doc.fields.data.stringValue;if(!s)return null;
    const d=JSON.parse(s);return validCourse(d)?d:null;
  }catch(e){return null;}
}
// Pure controle (getest): ziet dit eruit als een baan van deze app?
function validCourse(d){
  return!!d&&typeof d==="object"&&typeof d.name==="string"&&Array.isArray(d.allHoles)&&d.allHoles.length<=80&&
    d.allHoles.every(h=>h&&Array.isArray(h.line)&&h.line.length>=2&&h.line.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>typeof n==="number"&&isFinite(n))))&&
    (!d.feats||Array.isArray(d.feats));
}
