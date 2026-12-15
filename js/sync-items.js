/* Mijn Caddy - sync-items.js
   Samenvoegen per onderdeel in plaats van "de hele tas wint" (pure logica, getest in tests-data.js).
   Alles wat je zelf invoert wordt opgeknipt in losse onderdelen met een eigen sleutel:
     club:<id>  shot:<sleutel>  f:<instelling>  rating:<baan>  teecol:<baan>  review:<baan>  mine:<baan>  fix:<baan>  played:<baan>
   Elk onderdeel onthoudt wanneer het het laatst veranderde (st) en wanneer het weggehaald is (del).
   Bij samenvoegen wint per onderdeel de nieuwste wijziging. Zo verliest een wijziging op het ene apparaat nooit de rest.
   Een voorbeeldtas telt nooit mee tegen een echte tas; onaangeraakte voorbeeldclubs worden geen "extra" clubs. */
"use strict";
const BAG_FIELDS=["fav","autoLearn","manual","hcp","hcpTarget","hcpStart","order","mates"];
const isBagKey=k=>/^(club|shot|f|rating|teecol|review):/.test(k);
// Meting heeft geen eigen id: sleutel uit de inhoud, met een volgnummer voor twee gelijke metingen
function shotKeyed(shots){
  const seen={};
  return(shots||[]).map(s=>{const b=[s.date,s.club,s.d,s.hole,s.off==null?"":s.off,s.q].join("|");seen[b]=(seen[b]||0)+1;return[b+"#"+seen[b],s];});
}
// Tas (+ notities, correcties, gespeelde banen) → losse onderdelen
function toItems(b,extra){
  const it={};
  (b.clubs||[]).forEach(c=>{if(c&&c.id)it["club:"+c.id]=c;});
  shotKeyed(b.shots).forEach(([k,s])=>{it["shot:"+k]=s;});
  const f={fav:b.fav,autoLearn:b.autoLearn!==false,manual:!!b.manual,hcp:b.hcp??null,hcpTarget:b.hcpTarget??null,hcpStart:b.hcpStart??null,mates:b.mates||[],
    order:(b.clubs||[]).map(c=>c.id)};
  BAG_FIELDS.forEach(k=>{if(f[k]!==undefined)it["f:"+k]=f[k];});
  Object.keys(b.ratings||{}).forEach(k=>{it["rating:"+k]=b.ratings[k];});
  Object.keys(b.teeCols||{}).forEach(k=>{it["teecol:"+k]=b.teeCols[k];});
  Object.keys(b.reviews||{}).forEach(k=>{it["review:"+k]=b.reviews[k];});
  const x=extra||{};
  ["mine","fix","played"].forEach(p=>Object.keys(x[p]||{}).forEach(id=>{it[p+":"+id]=x[p][id];}));
  return it;
}
// Losse onderdelen → tas + extra's. Clubs in de bewaarde volgorde; metingen op datum.
function fromItems(it){
  const b={clubs:[],shots:[],ratings:{},teeCols:{},reviews:{}},x={mine:{},fix:{},played:{}};
  Object.keys(it).forEach(k=>{const i=k.indexOf(":"),p=k.slice(0,i),id=k.slice(i+1),v=it[k];
    if(p==="club")b.clubs.push(v);else if(p==="shot")b.shots.push(v);else if(p==="f")b[id]=v;
    else if(p==="rating")b.ratings[id]=v;else if(p==="teecol")b.teeCols[id]=v;else if(p==="review")b.reviews[id]=v;else if(x[p])x[p][id]=v;});
  const ord=Array.isArray(b.order)?b.order:[];delete b.order;
  const pos=id=>{const n=ord.indexOf(id);return n<0?999:n;};
  b.clubs.sort((a,c)=>pos(a.id)-pos(c.id));
  b.shots.sort((a,c)=>String(a.date||"").localeCompare(String(c.date||"")));
  return{bag:b,extra:x};
}
// Stempels bijwerken: wat is er sinds de vorige keer veranderd, toegevoegd of weggehaald?
// prev = {st:{key:{h,at}}, del:{key:at}}; baseAt = leeftijd voor een allereerste keer (0 = voorbeeldtas)
function stampItems(it,prev,now,baseAt){
  const first=!prev||!prev.st,st={},del=Object.assign({},prev&&prev.del);
  Object.keys(it).forEach(k=>{const h=hashStr(JSON.stringify(it[k])),o=first?null:prev.st[k];
    st[k]=o&&o.h===h?o:{h,at:first?baseAt:now};delete del[k];});
  if(!first)Object.keys(prev.st).forEach(k=>{if(!(k in it))del[k]=now;});
  // Oude verwijderingen hoeven niet eeuwig mee (half jaar, hooguit 2000)
  const keep=Object.keys(del).filter(k=>now-del[k]<183*864e5).sort((a,b)=>del[b]-del[a]).slice(0,2000),d2={};
  keep.forEach(k=>{d2[k]=del[k];});
  return{st,del:d2};
}
const changedStamps=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);
// Kant voor samenvoegen: {items, at:{key:tijd}, del:{key:tijd}, example}
function stampSide(items,st,del,example){const at={};Object.keys(st||{}).forEach(k=>{at[k]=typeof st[k]==="object"?st[k].at:st[k];});return{items,at,del:del||{},example:!!example};}
function mergeItems(L,C){
  const drop=(s,o)=>{ // voorbeeldtas tegen echte tas: tasdeel van het voorbeeld telt niet
    if(!(s.example&&!o.example))return s;const r={items:{},at:{},del:{},example:true};
    Object.keys(s.items).forEach(k=>{if(!isBagKey(k)){r.items[k]=s.items[k];r.at[k]=s.at[k]||0;}});
    Object.keys(s.del).forEach(k=>{if(!isBagKey(k))r.del[k]=s.del[k];});return r;};
  const l=drop(L,C),c=drop(C,L);
  const real=s=>Object.keys(s.at).some(k=>k.startsWith("club:")&&s.at[k]>0);
  const out={items:{},at:{},del:{}},keys=new Set([...Object.keys(l.items),...Object.keys(c.items),...Object.keys(l.del),...Object.keys(c.del)]);
  keys.forEach(k=>{
    const opts=[];
    if(k in l.items)opts.push({t:l.at[k]||0,v:l.items[k],side:"l"});
    if(k in c.items)opts.push({t:c.at[k]||0,v:c.items[k],side:"c"});
    if(k in l.del)opts.push({t:l.del[k],gone:true});
    if(k in c.del)opts.push({t:c.del[k],gone:true});
    // Nooit aangeraakt voorbeeldonderdeel (tijd 0) dat alleen aan één kant staat: niet toevoegen aan een echte tas
    if(opts.length===1&&!opts[0].gone&&opts[0].t===0&&isBagKey(k)&&real(opts[0].side==="l"?c:l))return;
    opts.sort((a,b)=>b.t-a.t||(a.side==="l"?-1:1));
    const w=opts[0];if(w.gone)out.del[k]=w.t;else{out.items[k]=w.v;out.at[k]=w.t;}
  });
  return out;
}
// Overzicht van wat er bij samenvoegen veranderde, voor "Opgehaald: …" (aantal onderdelen per soort)
function itemDiff(before,after){
  const n={club:0,shot:0,mine:0,fix:0,other:0},kind=k=>{const p=k.slice(0,k.indexOf(":"));return p in n?p:"other";};
  new Set([...Object.keys(before),...Object.keys(after)]).forEach(k=>{
    if(k==="f:order")return;
    if(JSON.stringify(before[k])!==JSON.stringify(after[k]))n[kind(k)]++;});
  return n;
}
// Korte tekst voor een melding of de status: "2 clubs, 5 metingen, 1 notitie"
function syncCountText(n){
  if(!n)return"";const p=[],w=(x,a,b)=>{if(x)p.push(x+" "+(x===1?a:b));};
  w(n.club,"wijziging in je clubs","wijzigingen in je clubs");w(n.shot,"meting","metingen");w(n.mine,"notitie of tee","notities of tees");w(n.fix,"hole-correctie","hole-correcties");
  if(n.rounds)w(n.rounds,"ronde","rondes");if(n.other)w(n.other,"instelling","instellingen");
  return p.join(", ");
}
