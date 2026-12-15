/* Mijn Caddy - mine.js
   Jouw eigen gegevens per baan: notities per hole en je tee (hoeveel langer of korter dan op de kaart).
   Bewaard onder caddy.v2.mine.<baan>. Dit is géén tijdelijke cache: "Opgeslagen banen › verwijderen" en het
   automatisch opruimen bij een volle opslag laten dit staan. */
"use strict";
const mineKey=()=>course?LS+".mine."+course.type+course.id:null;
function mine(){
  const k=mineKey();if(!k)return{notes:{},tee:0};
  if(!live.mine||live.mine.k!==k)live.mine={k,d:Object.assign({notes:{},tee:0},storeGet(k,{}))};
  return live.mine.d;
}
function saveMine(){const k=mineKey();if(k)storeSet(k,JSON.stringify(mine()),true);if(typeof syncSoon==="function")syncSoon("bag");} // ook naar de cloud (sync.js)
// Notitie per hole (de 2e keer rond bij een 9-holes baan: dezelfde notitie)
const noteKey=h=>(h.loop||"")+"|"+h.no;
const holeNote=h=>h?mine().notes[noteKey(h)]||"":"";
function setHoleNote(h,txt){
  if(!h)return;const n=mine().notes,t=String(txt||"").slice(0,500);
  if(t.trim())n[noteKey(h)]=t;else delete n[noteKey(h)];saveMine();
}
// Tee: gemiddeld zoveel meter langer (+) of korter (−) per hole dan de tee op de kaart. Telt alleen als je
// (nog) niet met GPS op de hole staat; met GPS rekent de app altijd vanaf je echte plek.
const TEE_MAX=120;
const teeAdj=()=>mine().tee||0;
function setTeeAdj(v){mine().tee=Math.max(-TEE_MAX,Math.min(TEE_MAX,Math.round(+v)||0));saveMine();}
const holeLen=h=>Math.max(30,h.len+teeAdj());
// Back-up: alle notities en tees van alle banen; en terugzetten (bestaande notities blijven, de back-up wint bij dezelfde hole)
function collectMine(){const out={},p=LS+".mine.";storeKeys().filter(k=>k&&k.startsWith(p)).forEach(k=>{const v=storeGet(k,null);if(v)out[k.slice(p.length)]=v;});return out;}
function restoreMine(m){Object.keys(m||{}).forEach(id=>{const k=LS+".mine."+id,cur=storeGet(k,{notes:{},tee:0});
  storeSet(k,JSON.stringify({notes:Object.assign({},cur.notes,m[id].notes),tee:m[id].tee||cur.tee||0}),true);});live.mine=null;}
