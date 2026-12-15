/* Mijn Caddy - tee-color.js
   Van welke tee je speelt (wit, geel, blauw, rood, oranje, zwart): kiezen bij Start ronde, onthouden per baan
   (bag.teeCols, gaat mee in back-up en cloud). Bepaalt welke course rating erbij hoort (coursedata.js) en de kleur
   van de gele kaart op Baan als je op de tee staat. Elders kleurt die kaart naar waar je staat (zoneOf). */
"use strict";
const TEE_COLORS=[
  {id:"wit",name:"Wit",bg:"#F4F4EF",ink:"#1B1A0F"},{id:"geel",name:"Geel",bg:"#F0BE2C",ink:"#1B1A0F"},
  {id:"blauw",name:"Blauw",bg:"#1F5FBF",ink:"#FFFFFF"},{id:"rood",name:"Rood",bg:"#C8312B",ink:"#FFFFFF"},
  {id:"oranje",name:"Oranje",bg:"#F07A1A",ink:"#1B1A0F"},{id:"zwart",name:"Zwart",bg:"#1A1A1A",ink:"#FFFFFF"}];
// Naam in de gekozen taal (tee.col.<id>); id blijft de vaste code die ook in je opgeslagen keuze staat
TEE_COLORS.forEach(c=>Object.defineProperty(c,"name",{get:()=>t("tee.col."+c.id)}));
// Kleur van de gele kaart per plek op de baan (tee = jouw tee-kleur)
const ZONE_COLORS={fairway:{bg:"#A9D88A",ink:"#14251A"},rough:{bg:"#3E6B3A",ink:"#FFFFFF"},bunker:{bg:"#EADCA8",ink:"#1B1A0F"},green:{bg:"#7CF29A",ink:"#0B2414"},baan:{bg:"rgba(30,94,57,.88)",ink:"#FFFFFF"}};
const teeKey=()=>course?String(course.name||"").toLowerCase():"";
// Gekozen tee: je eigen keuze voor deze baan, anders de kleur van de rating die je koos, anders geel
function teeColNow(){
  const own=(bag.teeCols||{})[teeKey()];if(own)return own;
  const rt=(bag.ratings||{})[typeof ratingKey==="function"&&course&&course.holes&&course.holes.length?ratingKey():""]||{};
  const fromRt=rt.t&&TEE_COLORS.find(c=>rt.t.toLowerCase().startsWith(c.id));
  return fromRt?fromRt.id:"geel";
}
const teeColor=id=>TEE_COLORS.find(c=>c.id===id)||TEE_COLORS[1];
function teeColorRow(rk){
  const cur=teeColNow();
  return`<div class="teecols" role="group" aria-label="${t("tee.whichAria")}"><span class="label">Tee</span>${TEE_COLORS.map(c=>`<button type="button" data-teecol="${c.id}" data-rk="${esc(rk||"")}" aria-pressed="${c.id===cur}" aria-label="${c.name}" style="--tc:${c.bg};--ti:${c.ink}"><i></i><span>${c.name}</span></button>`).join("")}</div>`;
}
// Tee kiezen: onthouden, en past de rating van de scorekaart bij die kleur (eerste rij, bijv. "Geel · heren")
function teeColPick(id,rk){
  bag.teeCols=Object.assign({},bag.teeCols,{[teeKey()]:id});
  const cd=course&&courseData(course.name,((course.holes&&course.holes[0])||(course.allHoles&&course.allHoles[0])||{}).loop);
  const k=rk||ratingKey(),cur=(bag.ratings||{})[k]||{};
  if(cd&&!(cur.t&&cur.t.toLowerCase().startsWith(id))){
    const x=cd.tees.find(t=>t.t.toLowerCase().startsWith(id));
    const r2=Object.assign({},bag.ratings);if(x)r2[k]={t:x.t,cr:x.cr,slope:x.slope};else delete r2[k];bag.ratings=r2;
  }
  persist();
}
// Waar sta je? (getest) tee, green, bunker, fairway, rough, of "baan" (fairways niet op de kaart). Ver weg of zonder GPS = tee (je advies is vanaf de tee).
function zoneOf(p,h,feats){
  if(!p||!h||!h.line||dist(p,h.line[0])<25)return"tee";
  if(h.green&&h.green.length>2&&pip(p,h.green))return"green";
  const inF=t=>(feats||[]).some(f=>f.t===t&&f.pts&&f.pts.length>2&&pip(p,f.pts));
  if(inF("green"))return"green";if(inF("bunker"))return"bunker";if(inF("tee"))return"tee";if(inF("fairway"))return"fairway";
  // Rough alleen als de baan fairways op de kaart heeft; anders weten we het niet ("baan")
  return(feats||[]).some(f=>f.t==="fairway")?"rough":"baan";
}
// Kleuren van de gele kaart voor nu; zet ook de ligging als je naar een ander soort plek loopt (zelf kiezen blijft kan)
function playZone(h,g){
  const z=g&&!g.far?zoneOf(me(),h,course.feats):"tee";
  if(z!==live.lastZone){live.lastZone=z;if(!ui.shotLie&&(z==="fairway"||z==="rough"||z==="bunker"))ui.lie=z;} // zelf gekozen ligging (ui.shotLie) blijft staan
  return z==="tee"?teeColor(teeColNow()):ZONE_COLORS[z];
}
