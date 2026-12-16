/* Mijn Caddy - backup.js
   Back-up als tekst: je tas, metingen en eerdere rondes. Bij terugzetten wordt alles gecontroleerd en opgeschoond,
   want de tekst kan door iedereen zijn aangepast. Pure logica (geen scherm), zodat het te testen is. */
"use strict";

function backupText(withTrails){
  // fmt 3 = v3 (slag voor slag); back-ups zonder fmt (v2) worden net zo gelezen. trails: alleen als je dat aanzet (trail.js)
  return JSON.stringify({fmt:3,...(withTrails&&typeof trailPacked==="function"?{trails:trailPacked(trailStore())}:{}),clubs:bag.clubs,fav:bag.fav,shots:bag.shots||[],autoLearn:bag.autoLearn!==false,manual:bag.manual==="dist"?"dist":!!bag.manual,
    hcp:bag.hcp!=null?bag.hcp:null,hcpTarget:bag.hcpTarget??null,hcpStart:bag.hcpStart??null,ratings:bag.ratings||{},teeCols:bag.teeCols||{},reviews:bag.reviews||{},mates:bag.mates||[],
    mine:typeof collectMine==="function"?collectMine():{},history:roundHistory});
}
const numOr=(v,lo,hi)=>typeof v==="number"&&isFinite(v)?Math.max(lo,Math.min(hi,v)):null;
// Een gemeten slag opschonen (alleen bekende velden, getallen binnen redelijke grenzen)
function cleanShot(s){
  const o={club:String(s.club||"").slice(0,30),name:String(s.name||"").slice(0,24),d:Math.max(0,Math.min(500,Math.round(s.d))),
    q:s.q==="bad"?"bad":"good",hole:clampInt(s.hole,0,40,0),date:String(s.date||"").slice(0,10)};
  const off=numOr(s.off,-200,200);if(off!=null)o.off=Math.round(off);
  return o;
}
// Slag in een bewaarde ronde: club en meters, sinds v3 ook ligging en afstand tot de vlag (onbekende velden vallen weg)
function cleanArchShot(x){const o={c:String(x&&x.c||"").slice(0,24),d:clampInt(x&&x.d,0,500,0)};
  if(x&&SHOT_LIES.includes(x.lie))o.lie=x.lie;const p=numOr(x&&x.toPin,0,1000);if(p!=null)o.toPin=Math.round(p);return o;}
// Course rating en slope per baan
function cleanRatings(r){
  const out={};if(!r||typeof r!=="object")return out;
  Object.keys(r).slice(0,100).forEach(k=>{const v=r[k]||{},cr=numOr(v.cr,20,90),slope=numOr(v.slope,55,155);
    if(cr!=null||slope!=null){out[String(k).slice(0,120)]={cr,slope:slope!=null?Math.round(slope):null};if(typeof v.t==="string")out[String(k).slice(0,120)].t=v.t.slice(0,40);}});
  return out;
}
// Leest een back-up. Geeft {bag, history} terug (history = null als de back-up geen rondes had), of gooit een fout.
function parseBackup(text){
  const d=JSON.parse(text);
  if(!d||!Array.isArray(d.clubs))throw new Error("geen clubs");
  const newBag={
    clubs:d.clubs.slice(0,40).map((c,i)=>({id:String(c&&c.id||"r"+i).slice(0,30),name:String(c&&c.name||"Club").slice(0,24),carry:clubNum(c&&c.carry),total:clubNum(c&&c.total),brand:String(c&&c.brand||"").slice(0,24),inBag:!c||c.inBag!==false,...(c&&c.fav?{fav:true}:{})})),
    fav:clampInt(d.fav,30,200,90),example:false,version:BAG_VERSION,orderV:1,manual:d.manual==="dist"?"dist":!!d.manual,autoLearn:d.autoLearn!==false,
    shots:Array.isArray(d.shots)?d.shots.filter(s=>s&&typeof s.d==="number"&&isFinite(s.d)).slice(-500).map(cleanShot):[],
    hcp:numOr(d.hcp,-10,54),hcpTarget:numOr(d.hcpTarget,-10,54),hcpStart:numOr(d.hcpStart,-10,54),ratings:cleanRatings(d.ratings),teeCols:cleanTeeCols(d.teeCols),reviews:cleanReviews(d.reviews),mates:cleanMates(d.mates)
  };
  let rounds=null;
  if(Array.isArray(d.history)){
    rounds=d.history.filter(x=>x&&Array.isArray(x.holes)).slice(0,2000).map(x=>({
      id:String(x.id||("r"+Math.random().toString(36).slice(2))).slice(0,30),date:String(x.date||"").slice(0,10),
      course:String(x.course||"Ronde").slice(0,80),loop:String(x.loop||"").slice(0,40),
      cr:numOr(x.cr,20,90),slope:x.slope!=null?clampInt(x.slope,55,155,null):null,hi:numOr(x.hi,-10,54),game:cleanGame(x.game),v:x.v!=null?clampInt(x.v,1,9,null):null, // v: 3 = slag voor slag (holeplay.js)
      holes:x.holes.slice(0,36).map(h=>({no:String(h&&h.no||"").slice(0,4),par:clampInt(h&&h.par,3,6,4),
        score:h&&h.score!=null?clampInt(h.score,1,20,null):null,putts:h&&h.putts!=null?clampInt(h.putts,0,10,null):null,
        fw:h&&["left","hit","right"].includes(h.fw)?h.fw:null,si:h&&h.si!=null?clampInt(h.si,1,36,null):null,
        pen:h&&h.pen?clampInt(h.pen,0,10,0):0,...(h&&PUTT_D.includes(h.p1)?{p1:h.p1}:{}),...(h&&h.len>0?{len:clampInt(h.len,30,900,null)}:{}),shots:h&&Array.isArray(h.shots)?h.shots.slice(0,15).map(cleanArchShot):[]}))
    })).map(x=>Object.assign(x,roundTotals(x.holes)));
  }
  return{bag:newBag,history:rounds,mine:cleanMine(d.mine)};
}
// Notities en tee per baan (holeplay.js): alleen tekst en een getal, met grenzen
function cleanMine(m){
  const out={};if(!m||typeof m!=="object")return out;
  Object.keys(m).slice(0,200).forEach(id=>{const v=m[id]||{},notes={};
    if(v.notes&&typeof v.notes==="object")Object.keys(v.notes).slice(0,60).forEach(k=>{const t=String(v.notes[k]||"").slice(0,500);if(t.trim())notes[String(k).slice(0,60)]=t;});
    const tee=clampInt(v.tee,-120,120,0);if(Object.keys(notes).length||tee)out[String(id).slice(0,80)]={notes,tee};});
  return out;
}
// Tee-kleur per baan (tee-color.js): alleen bekende kleuren
// Vaste flightgenoten en de spelvorm bij een bewaarde ronde (games.js, view-game.js)
const cleanMates=m=>Array.isArray(m)?m.filter(p=>p&&p.name).slice(0,8).map(p=>({name:String(p.name).slice(0,20),hi:numOr(p.hi,-10,54)})):[];
function cleanGame(g){
  if(!g||typeof g!=="object"||!["flight","match","skins","scramble"].includes(g.mode))return undefined;
  return{mode:g.mode,text:String(g.text||"").slice(0,200),players:(Array.isArray(g.players)?g.players:[]).slice(0,3).map(p=>({name:String(p&&p.name||"").slice(0,20),hi:numOr(p&&p.hi,-10,54),
    scores:(Array.isArray(p&&p.scores)?p.scores:[]).slice(0,36).map(s=>s!=null?clampInt(s,1,20,null):null)}))};
}
// Eigen beoordeling per baan (baanblad): 1-5 sterren en een korte notitie
function cleanReviews(r){
  const out={};if(!r||typeof r!=="object")return out;
  Object.keys(r).slice(0,300).forEach(k=>{const v=r[k];if(!v||typeof v!=="object")return;const s=Math.round(+v.s);
    if((s>=1&&s<=5)||v.t)out[String(k).slice(0,40)]={s:s>=1&&s<=5?s:0,t:String(v.t||"").slice(0,300),d:String(v.d||"").slice(0,10)};});
  return out;
}
function cleanTeeCols(t){
  const out={};if(!t||typeof t!=="object")return out;
  Object.keys(t).slice(0,200).forEach(k=>{if(/^(wit|geel|blauw|rood|oranje|zwart)$/.test(t[k]))out[String(k).slice(0,120)]=t[k];});
  return out;
}
