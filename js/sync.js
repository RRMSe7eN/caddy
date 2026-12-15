/* Mijn Caddy - sync.js
   Je tas, metingen, rondes, notities, tee, handicapdoel en hole-correcties ook in de cloud (Firebase Firestore, REST).
   Op dit apparaat blijft alles bewaard, dus zonder internet werkt de app gewoon; daarna wordt alles gelijkgezet.
   Samenvoegen per onderdeel (sync-items.js): per club, meting, instelling en baan wint de nieuwste wijziging.
   Rondes: van beide kanten blijven bewaard, verwijderde blijven weg. Gespeelde banen zelf: sync-courses.js.
   Vangnet: wordt je tas door de cloud veranderd, dan bewaart de app de vorige versie (melding met Herstel). */
"use strict";
let syncMeta={bagAt:0,histHash:"",last:0,dirty:false};
let syncTimer=null,syncBusy=false,syncAgain=false,applying=false;
function loadSyncMeta(){Object.assign(syncMeta,storeGet(LS+".sync",{})||{});}
function saveSyncMeta(){storeSet(LS+".sync",JSON.stringify(syncMeta),true);}

// Korte vingerafdruk van een tekst, om snel te zien of iets veranderd is
function hashStr(s){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return(h>>>0).toString(36)+":"+s.length;}
// Het deel van de tas dat in de back-up en (oude vorm) in de cloud staat
const bagPart=b=>({clubs:b.clubs,fav:b.fav,shots:b.shots||[],autoLearn:b.autoLearn!==false,manual:!!b.manual,
  hcp:b.hcp!=null?b.hcp:null,hcpTarget:b.hcpTarget??null,hcpStart:b.hcpStart??null,ratings:b.ratings||{},teeCols:b.teeCols||{},reviews:b.reviews||{},mates:b.mates||[]});
const histHashNow=()=>hashStr(JSON.stringify([roundHistory,deletedRounds]));
const extraLocal=()=>({mine:collectMine(),fix:collectFixes(),played:playedCourses()}); // sync-courses.js
const itemsNow=()=>toItems(bag,extraLocal());
function localData(){
  const s=syncMeta.stamps||{st:{},del:{}};
  return{items:itemsNow(),at:stampSide({},s.st).at,del:s.del||{},example:!!bag.example,history:roundHistory,deleted:deletedRounds,bagAt:syncMeta.bagAt||0};
}
// Oude vorm (alleen "bag" en één tijd voor de hele tas) omzetten naar losse onderdelen
function asSide(d){
  if(!d)return{items:{},at:{},del:{},example:false,history:[],deleted:[],none:true};
  if(d.items)return d;
  const items=toItems(d.bag||{}),at={},t=d.example?0:(d.bagAt||1);Object.keys(items).forEach(k=>{at[k]=t;});
  return{items,at,del:{},example:!!d.example,history:d.history||[],deleted:d.deleted||[],bagAt:d.bagAt||0};
}
function mergeData(local,cloud){
  const L=asSide(local),C=asSide(cloud),m=mergeItems(L,C);
  const deleted=[...new Set([...(C.deleted||[]),...(L.deleted||[])])].slice(-500);
  const gone=new Set(deleted),byId=new Map();
  // Zelfde ronde op beide apparaten: de versie met de meeste gespeelde holes; bij gelijkspel die van dit apparaat
  [...(C.history||[]),...(L.history||[])].forEach(x=>{if(!x||gone.has(x.id))return;const o=byId.get(x.id);if(!o||(x.played||0)>=(o.played||0))byId.set(x.id,x);});
  const hist=[...byId.values()].sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.id).localeCompare(String(a.id))).slice(0,2000);
  const fi=fromItems(m.items);
  return{items:m.items,at:m.at,del:m.del,example:L.example&&(C.none||C.example),history:hist,deleted,
    bag:fi.bag,extra:fi.extra,bagAt:Math.max(L.bagAt||0,C.bagAt||0)};
}
// Opslag in Firestore: één document per gebruiker (users/<id>), alles als tekst in het veld "data".
// v2 = losse onderdelen; "bag" staat er ook in, zodat een oudere versie van de app op een ander apparaat blijft werken.
function encodeCloud(d){
  const fi=d.items?fromItems(d.items):{bag:d.bag};
  const data={v:2,items:d.items,at:d.at,del:d.del,example:!!d.example,history:d.history,deleted:d.deleted,bag:fi.bag?bagPart(fi.bag):null,bagAt:d.bagAt||0};
  return{fields:{data:{stringValue:JSON.stringify(data)},updated:{integerValue:String(Date.now())},v:{integerValue:"2"}}};
}
function decodeCloud(doc){
  const s=doc&&doc.fields&&doc.fields.data&&doc.fields.data.stringValue;if(!s)return null;
  const d=JSON.parse(s),fi=d.items?fromItems(d.items):{bag:d.bag||{},extra:{}};
  // Zelfde controle en opschoning als bij het terugzetten van een back-up
  const res=parseBackup(JSON.stringify(Object.assign({},fi.bag,{history:d.history||[],mine:fi.extra.mine})));
  const deleted=Array.isArray(d.deleted)?d.deleted.map(x=>String(x).slice(0,30)).slice(-500):[];
  if(!d.items)return{bag:bagPart(res.bag),example:!!d.example,bagAt:+d.bagAt||0,history:res.history||[],deleted};
  const items=toItems(res.bag,{mine:res.mine,fix:cleanFixes(fi.extra.fix),played:cleanPlayed(fi.extra.played)}),at={},del={};
  Object.keys(items).forEach(k=>{at[k]=+(d.at&&d.at[k])||0;});
  Object.keys(d.del||{}).slice(0,3000).forEach(k=>{const t=+d.del[k];if(t>0)del[String(k).slice(0,200)]=t;});
  return{items,at,del,example:!!d.example,history:res.history||[],deleted,bagAt:+d.bagAt||0,bag:bagPart(res.bag)};
}

// Bij het opstarten: huidige stand vastleggen. Eerste keer: alles krijgt de leeftijd van de tas (voorbeeldtas = 0).
function initSync(){
  loadSyncMeta();
  if(!syncMeta.stamps){syncMeta.stamps=stampItems(itemsNow(),null,Date.now(),bag.example?0:(syncMeta.bagAt||1));}
  if(!syncMeta.histHash)syncMeta.histHash=histHashNow();
  saveSyncMeta();
}
// Na elke wijziging: is er echt iets veranderd? Dan krijgt alleen dát onderdeel een nieuwe tijd en gaat het straks mee.
function noteLocalChange(kind){
  if(applying)return false;
  if(kind==="bag"){const now=Date.now(),ns=stampItems(itemsNow(),syncMeta.stamps,now,0);
    if(!changedStamps(ns,syncMeta.stamps))return false;syncMeta.stamps=ns;syncMeta.bagAt=now;}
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
// Ander account of net ingelogd: niet meer uitgaan van wat we van de vorige cloud wisten; eerste keer = eventueel vragen
function forgetCloud(){syncMeta.updateTime=null;syncMeta.lastCheck=0;syncMeta.fresh=true;syncMeta.choice=null;saveSyncMeta();}

function applyData(m){
  const before=itemsNow(),oldBag=backupText();
  applying=true;
  try{
    Object.assign(bag,m.bag,{example:!!m.example});sortBag();
    roundHistory=m.history;deletedRounds=m.deleted;
    applyExtras(m.extra,m.del); // sync-courses.js: notities, tee, correcties, gespeelde banen
    saveLocal();saveHistory();
    const now=itemsNow(),st={};Object.keys(now).forEach(k=>{st[k]={h:hashStr(JSON.stringify(now[k])),at:m.at[k]||0};});
    syncMeta.stamps={st,del:m.del};syncMeta.bagAt=m.bagAt;syncMeta.histHash=histHashNow();saveSyncMeta();
  }finally{applying=false;}
  const n=itemDiff(before,itemsNow());
  // Vangnet: tas veranderd door de cloud? Vorige versie bewaren, met Herstel in de melding
  if(n.club||n.shot){storeSet(LS+".prevBag",JSON.stringify({at:Date.now(),text:oldBag}),true);
    toast("Tas bijgewerkt uit de cloud",{kind:"info",sub:syncCountText(n),undo:undoCloudBag});}
  return n;
}
// query: bijv. "?currentDocument.updateTime=…" = alleen schrijven als de cloud nog zo is als wij hem kennen
async function dbFetch(method,body,query,retried,path){
  const t=await idToken(retried);
  const res=await fetchT(FB_DB+"users/"+encodeURIComponent(account.uid)+(path||"")+(query||""),{method,
    headers:body?{Authorization:"Bearer "+t,"Content-Type":"application/json"}:{Authorization:"Bearer "+t},body:body?JSON.stringify(body):undefined},20000);
  if(res.status===401&&!retried)return dbFetch(method,body,query,true,path);
  if(method==="GET"&&res.status===404)return null;
  const j=await res.json().catch(()=>({}));
  if(!res.ok){
    const st=j.error&&j.error.status;
    // Cloud is intussen veranderd (door een ander apparaat): geen fout, dan eerst ophalen en samenvoegen
    if(st==="FAILED_PRECONDITION"||st==="ALREADY_EXISTS"||res.status===409){const e=new Error("cloud veranderd");e.precondition=true;throw e;}
    if(typeof logError==="function")logError("Synchroniseren: HTTP "+res.status,"sync.js"); // code alleen in het foutlogboek
    throw new Error(res.status===403?"Geen toegang tot je gegevens in de cloud. Log uit en weer in. Helpt dat niet, meld het via Meer › Probleem melden.":res.status===429?"De gratis daglimiet van Firebase is bereikt. Morgen werkt synchroniseren weer; je gegevens blijven op dit apparaat.":"Synchroniseren lukte niet. Je gegevens staan veilig op dit apparaat; de app probeert het later opnieuw.");
  }
  return j;
}
const preTime=t=>"?currentDocument.updateTime="+encodeURIComponent(t);
function remember(doc){
  if(doc&&doc.updateTime)syncMeta.updateTime=doc.updateTime;
  syncMeta.dirty=false;syncMeta.fresh=false;syncMeta.choice=null;syncMeta.last=syncMeta.lastCheck=Date.now();saveSyncMeta();
}
function setSync(state,msg){
  live.sync={state,msg:msg||null,at:Date.now()};
  // Alleen Instellingen en Tas (en het accountvenster) tonen de status; niet hertekenen als je aan het typen bent
  const a=document.activeElement;
  if(typeof render==="function"&&(ui.tab==="set"||ui.tab==="tas"||ui.panel==="account"||state==="ask")&&!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))render();
}
// Volledig: ophalen (1× lezen), samenvoegen, lokaal toepassen, en alleen schrijven als dat nodig is
async function fullSync(){
  const before=JSON.stringify(syncMeta.stamps)+syncMeta.histHash;
  const doc=await dbFetch("GET");
  // Tijdens het ophalen hier iets veranderd? Dan straks opnieuw, zodat we niets overschrijven
  noteLocalChange("bag");noteLocalChange("hist");
  if(JSON.stringify(syncMeta.stamps)+syncMeta.histHash!==before){syncAgain=true;return;}
  // Niets veranderd, hier niet en in de cloud niet: klaar zonder te schrijven
  if(doc&&doc.updateTime&&doc.updateTime===syncMeta.updateTime&&!syncMeta.dirty){remember(doc);live.syncInfo={got:null,sent:0,at:Date.now()};return;}
  const cloud=doc?decodeCloud(doc):null,local=localData();
  // Net ingelogd en hier staat een andere echte tas dan in de cloud? Eerst vragen wat je wilt houden.
  if(syncMeta.fresh&&cloud&&!cloud.example&&!local.example&&!syncMeta.choice){
    const a=fromItems(local.items).bag,b=fromItems(asSide(cloud).items).bag,sig=x=>JSON.stringify([x.clubs,x.shots]);
    if(sig(a)!==sig(b)){live.syncAsk={here:a.clubs.length,cloud:b.clubs.length,shotsHere:a.shots.length,shotsCloud:b.shots.length};setSync("ask");return"ask";}
  }
  const L=Object.assign({},local),C=cloud?Object.assign({},asSide(cloud)):null;
  if(syncMeta.choice==="cloud"&&C){L.example=true;C.example=false;}
  if(syncMeta.choice==="local"&&C){C.example=true;L.example=false;}
  const merged=mergeData(L,C);
  if(syncMeta.choice)merged.example=false;
  // Voor "Opgehaald: … · Weggeschreven: …" (view-account.js)
  const got=applyIfNeeded(merged,local),cs=cloud?asSide(cloud):null;
  live.syncInfo={got,rounds:Math.max(0,merged.history.length-local.history.length),at:Date.now(),
    sentN:cs?countDiff(cs.items,merged.items)+Math.max(0,merged.history.length-(cs.history||[]).length):Object.keys(merged.items).length};
  // Vergelijken in dezelfde (opgeschoonde) vorm als waarin de cloud is gelezen
  if(cloud&&cloud.items&&JSON.stringify(decodeCloud(encodeCloud(merged)))===JSON.stringify(cloud)){remember(doc);return;}
  try{remember(await dbFetch("PATCH",encodeCloud(merged),doc&&doc.updateTime?preTime(doc.updateTime):"?currentDocument.exists=false"));}
  catch(e){if(e.precondition){syncAgain=true;return;}throw e;}
}
function applyIfNeeded(merged,local){
  if(JSON.stringify([merged.items,merged.history,merged.deleted])===JSON.stringify([local.items,local.history,local.deleted])&&merged.example===local.example)return null;
  return applyData(merged);
}
const countDiff=(a,b)=>{const n=itemDiff(a,b);return n.club+n.shot+n.mine+n.fix+n.other;};
// mode "push": eigen wijziging wegschrijven zonder eerst te lezen (lukt dat niet, dan alsnog volledig)
async function syncNow(mode){
  if(!account)return;
  if(live.deleting)return; // account wordt verwijderd (account.js)
  if(syncMeta.switchFrom){setSync("ask");return;} // eerst kiezen: gegevens van een ander account wissen of samenvoegen
  if(syncBusy){syncAgain=true;return;}
  clearTimeout(syncTimer);syncBusy=true;setSync("busy");let r=null;
  try{
    noteLocalChange("bag");noteLocalChange("hist");
    let done=false;
    if(mode==="push"&&syncMeta.updateTime&&!syncMeta.fresh){
      try{remember(await dbFetch("PATCH",encodeCloud(mergeData(localData(),null)),preTime(syncMeta.updateTime)));done=true;
        live.syncInfo={got:null,sentN:null,pushed:true,at:Date.now()};}
      catch(e){if(!e.precondition)throw e;}
    }
    if(!done)r=await fullSync();
    if(r!=="ask"){setSync("ok");live.syncAsk=null;if(typeof syncCourses==="function")syncCourses();} // sync-courses.js
  }catch(e){setSync("err",e instanceof TypeError?"Geen verbinding. Je gegevens worden gesynchroniseerd zodra je weer internet hebt.":(e.message||"Synchroniseren lukte niet. Je gegevens staan veilig op dit apparaat; de app probeert het later opnieuw."));}finally{syncBusy=false;} // altijd vrijgeven, ook na een fout
  if(syncAgain){syncAgain=false;syncTimer=setTimeout(()=>syncNow(),1500);}
}
// Keuze na inloggen (view-account.js): "cloud", "local" of "merge"
function syncChoose(v){syncMeta.choice=v;if(v==="merge")syncMeta.fresh=false;saveSyncMeta();live.syncAsk=null;syncNow("full");}
// Terug na "Tas bijgewerkt uit de cloud": vorige tas terugzetten (wordt daarna weer gewoon gesynchroniseerd)
function undoCloudBag(){
  const p=storeGet(LS+".prevBag",null);if(!p||!p.text)return;
  try{const res=parseBackup(p.text);bag=res.bag;sortBag();if(res.mine)restoreMine(res.mine);persist();render();toast("Vorige tas teruggezet",{kind:"ok"});}catch(e){}
}
