/* Mijn Caddy - sync.js
   Je tas (met metingen) en eerdere rondes ook in de cloud (Firebase Firestore, via de REST-API).
   Op dit toestel blijft alles bewaard, dus zonder internet werkt de app gewoon; daarna wordt alles gelijkgezet.
   Samenvoegen (mergeData, pure logica en getest): rondes van beide kanten blijven bewaard, verwijderde rondes blijven
   weg, en bij de tas wint de laatst gewijzigde (een voorbeeldtas wint nooit van een echte tas). */
"use strict";
let syncMeta={bagAt:0,bagHash:"",histHash:"",last:0,dirty:false};
let syncTimer=null,syncBusy=false,syncAgain=false,applying=false;
function loadSyncMeta(){try{Object.assign(syncMeta,JSON.parse(localStorage.getItem(LS+".sync")||"{}"));}catch(e){}}
function saveSyncMeta(){try{localStorage.setItem(LS+".sync",JSON.stringify(syncMeta));}catch(e){}}

// Korte vingerafdruk van een tekst, om snel te zien of iets veranderd is
function hashStr(s){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return(h>>>0).toString(36)+":"+s.length;}
// Het deel van de tas dat gesynchroniseerd wordt (zelfde velden als de back-up)
const bagPart=b=>({clubs:b.clubs,fav:b.fav,shots:b.shots||[],autoLearn:b.autoLearn!==false,manual:!!b.manual,
  hcp:b.hcp!=null?b.hcp:null,ratings:b.ratings||{},teeCols:b.teeCols||{}});
const bagHashNow=()=>hashStr(JSON.stringify(bagPart(bag)));
const histHashNow=()=>hashStr(JSON.stringify([history,deletedRounds]));
function localData(){return{bag:bagPart(bag),example:!!bag.example,bagAt:syncMeta.bagAt||0,history,deleted:deletedRounds};}

function mergeData(local,cloud){
  if(!cloud)return local;
  let useCloud=(cloud.bagAt||0)>(local.bagAt||0);
  if(local.example&&!cloud.example)useCloud=true;
  else if(cloud.example&&!local.example)useCloud=false;
  const deleted=[...new Set([...(cloud.deleted||[]),...(local.deleted||[])])].slice(-500);
  const gone=new Set(deleted),byId=new Map();
  // Zelfde ronde op beide toestellen: de versie met de meeste gespeelde holes; bij gelijkspel die van dit toestel
  [...(cloud.history||[]),...(local.history||[])].forEach(x=>{if(!x||gone.has(x.id))return;const o=byId.get(x.id);if(!o||(x.played||0)>=(o.played||0))byId.set(x.id,x);});
  const hist=[...byId.values()].sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.id).localeCompare(String(a.id))).slice(0,2000); // geen rondes weggooien bij samenvoegen
  const src=useCloud?cloud:local;
  return{bag:src.bag,example:!!src.example,bagAt:Math.max(local.bagAt||0,cloud.bagAt||0),history:hist,deleted};
}
// Opslag in Firestore: één document per gebruiker (users/<id>) met alles als tekst in het veld "data"
function encodeCloud(d){return{fields:{data:{stringValue:JSON.stringify(d)},updated:{integerValue:String(Date.now())},v:{integerValue:"1"}}};}
function decodeCloud(doc){
  const s=doc&&doc.fields&&doc.fields.data&&doc.fields.data.stringValue;if(!s)return null;
  const d=JSON.parse(s);
  // Zelfde controle en opschoning als bij het terugzetten van een back-up
  const res=parseBackup(JSON.stringify(Object.assign({},d.bag,{history:d.history||[]})));
  return{bag:bagPart(res.bag),example:!!d.example,bagAt:+d.bagAt||0,history:res.history||[],
    deleted:Array.isArray(d.deleted)?d.deleted.map(x=>String(x).slice(0,30)).slice(-500):[]};
}

// Bij het opstarten: huidige stand vastleggen (een tas waarvan we de leeftijd niet kennen telt als heel oud)
function initSync(){
  loadSyncMeta();
  if(!syncMeta.bagHash){syncMeta.bagHash=bagHashNow();syncMeta.bagAt=bag.example?0:1;}
  if(!syncMeta.histHash)syncMeta.histHash=histHashNow();
  saveSyncMeta();
}
// Na elke wijziging (persist / saveHistory): is de tas of zijn de rondes echt veranderd? Dan straks synchroniseren.
function noteLocalChange(kind){
  if(applying)return false;
  if(kind==="bag"){const h=bagHashNow();if(h===syncMeta.bagHash)return false;syncMeta.bagHash=h;syncMeta.bagAt=Date.now();}
  else{const h=histHashNow();if(h===syncMeta.histHash)return false;syncMeta.histHash=h;}
  syncMeta.dirty=true;saveSyncMeta();return true;
}
/* ---------- Zuinig met de gratis daglimiet (Firestore: 50.000 keer lezen, 20.000 keer schrijven per dag) ----------
   - Na een wijziging: na 10 s rust één keer schrijven, zonder eerst te lezen. Firestore controleert zelf of de cloud
     sinds onze vorige keer niet veranderd is (updateTime); is dat wel zo, dan pas ophalen en samenvoegen.
   - Automatisch ophalen (opstarten, app weer openen) hooguit elk kwartier. "Nu synchroniseren" haalt altijd op.
   - Na ophalen alleen schrijven als er echt iets anders moet staan dan in de cloud. */
const PULL_EVERY=15*60000,PUSH_DELAY=10000;
function syncSoon(kind){if(noteLocalChange(kind)&&account){clearTimeout(syncTimer);syncTimer=setTimeout(()=>syncNow("push"),PUSH_DELAY);}}
// Wat moet er automatisch gebeuren? "push" (eigen wijziging wegschrijven), "full" (ophalen en samenvoegen) of niets
function syncPlan(meta,now,loggedIn){
  if(!loggedIn)return null;
  if(meta.dirty)return"push";
  return now-(meta.lastCheck||0)>PULL_EVERY?"full":null;
}
function autoSync(){const p=syncPlan(syncMeta,Date.now(),!!account);if(p)syncNow(p);}
// Ander account of uitgelogd: niet meer uitgaan van wat we van de vorige cloud wisten
function forgetCloud(){syncMeta.updateTime=null;syncMeta.lastCheck=0;saveSyncMeta();}

function applyData(d){
  applying=true;
  try{
    Object.assign(bag,d.bag,{example:!!d.example});sortBag();
    history=d.history;deletedRounds=d.deleted;
    saveLocal();saveHistory();
    syncMeta.bagAt=d.bagAt;syncMeta.bagHash=bagHashNow();syncMeta.histHash=histHashNow();saveSyncMeta();
  }finally{applying=false;}
}
// query: bijv. "?currentDocument.updateTime=…" = alleen schrijven als de cloud nog zo is als wij hem kennen
async function dbFetch(method,body,query,retried){
  const t=await idToken(retried);
  const res=await fetch(FB_DB+"users/"+encodeURIComponent(account.uid)+(query||""),{method,
    headers:body?{Authorization:"Bearer "+t,"Content-Type":"application/json"}:{Authorization:"Bearer "+t},body:body?JSON.stringify(body):undefined});
  if(res.status===401&&!retried)return dbFetch(method,body,query,true);
  if(method==="GET"&&res.status===404)return null;
  const j=await res.json().catch(()=>({}));
  if(!res.ok){
    const st=j.error&&j.error.status;
    // Cloud is intussen veranderd (door een ander toestel): geen fout, dan eerst ophalen en samenvoegen
    if(st==="FAILED_PRECONDITION"||st==="ALREADY_EXISTS"||res.status===409){const e=new Error("cloud veranderd");e.precondition=true;throw e;}
    throw new Error(res.status===403?"Geen toegang tot de database. Staan de regels (Rules) in Firestore goed?":res.status===429?"De gratis daglimiet van Firebase is bereikt. Morgen werkt synchroniseren weer; je gegevens blijven op deze telefoon.":`Synchroniseren lukte niet (${res.status}).`);
  }
  return j;
}
const preTime=t=>"?currentDocument.updateTime="+encodeURIComponent(t);
function remember(doc){
  if(doc&&doc.updateTime)syncMeta.updateTime=doc.updateTime;
  syncMeta.dirty=false;syncMeta.last=syncMeta.lastCheck=Date.now();saveSyncMeta();
}
function setSync(state,msg){
  live.sync={state,msg:msg||null,at:Date.now()};
  // Alleen Instellingen (en Tas) tonen de status; niet hertekenen als je daar aan het typen bent
  const a=document.activeElement;
  if(typeof render==="function"&&(ui.tab==="set"||ui.tab==="tas")&&!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))render();
}
// Volledig: ophalen (1× lezen), samenvoegen, lokaal toepassen, en alleen schrijven als dat nodig is
async function fullSync(){
  const before=syncMeta.bagHash+syncMeta.histHash;
  const doc=await dbFetch("GET");
  // Tijdens het ophalen hier iets veranderd? Dan straks opnieuw, zodat we niets overschrijven
  noteLocalChange("bag");noteLocalChange("hist");
  if(syncMeta.bagHash+syncMeta.histHash!==before){syncAgain=true;return;}
  // Niets veranderd, hier niet en in de cloud niet: klaar zonder te schrijven
  if(doc&&doc.updateTime&&doc.updateTime===syncMeta.updateTime&&!syncMeta.dirty){remember(doc);return;}
  const cloud=doc?decodeCloud(doc):null,local=localData(),merged=mergeData(local,cloud);
  if(JSON.stringify(merged)!==JSON.stringify(local))applyData(merged);
  // Vergelijken in dezelfde (opgeschoonde) vorm als waarin de cloud is gelezen
  if(cloud&&JSON.stringify(decodeCloud(encodeCloud(merged)))===JSON.stringify(cloud)){remember(doc);return;}
  try{remember(await dbFetch("PATCH",encodeCloud(merged),doc&&doc.updateTime?preTime(doc.updateTime):"?currentDocument.exists=false"));}
  catch(e){if(e.precondition){syncAgain=true;return;}throw e;}
}
// mode "push": eigen wijziging wegschrijven zonder eerst te lezen (lukt dat niet, dan alsnog volledig)
async function syncNow(mode){
  if(!account)return;
  if(syncBusy){syncAgain=true;return;}
  clearTimeout(syncTimer);syncBusy=true;setSync("busy");
  try{
    noteLocalChange("bag");noteLocalChange("hist");
    let done=false;
    if(mode==="push"&&syncMeta.updateTime){
      try{remember(await dbFetch("PATCH",encodeCloud(localData()),preTime(syncMeta.updateTime)));done=true;}
      catch(e){if(!e.precondition)throw e;}
    }
    if(!done)await fullSync();
    setSync("ok");
  }catch(e){setSync("err",e instanceof TypeError?"Geen verbinding. Je gegevens worden gesynchroniseerd zodra je weer internet hebt.":(e.message||"Synchroniseren lukte niet."));}
  syncBusy=false;
  if(syncAgain){syncAgain=false;syncTimer=setTimeout(()=>syncNow(),1500);}
}
