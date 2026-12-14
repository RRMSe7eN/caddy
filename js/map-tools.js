/* Mijn Caddy - map-tools.js
   Knoppen op de kaart, 44×44 zoals de pijlknoppen. Links onder het weer en rechts onder de knop naar de volgende
   hole staan je vaste knoppen (ui.toolSides = {L:[…],R:[…]}, hooguit 4 per kant). Rechts als laatste ⋯ Meer: klapt
   omlaag open met de overige knoppen en ⚙ Aanpassen. Aanpassen = Instellingen › Knoppen op de kaart (toolsBody):
   per knop Links / Rechts / Meer en ↑↓ voor de volgorde, met een kleine voorbeeldtekening.
   Iconen: eigen lijntekeningen (ICON), zodat ze op elk apparaat hetzelfde uitzien. */
"use strict";
const SIDE_MAX=4,SIDES_DEFAULT={L:["pin","layers"],R:["green","hazards"]};
// Lijn-iconen (24×24, kleur = tekstkleur)
const ICON={
  green:'<ellipse cx="12" cy="18.5" rx="8" ry="2.8"/><path d="M12 18.5V3.5l6.5 3.2L12 10"/>',
  hazards:'<path d="M3 8.5c1.5-1.6 3-1.6 4.5 0s3 1.6 4.5 0 3-1.6 4.5 0 3 1.6 4.5 0"/><path d="M3 20.5c1.6-4.2 5-6.5 9-6.5s7.4 2.3 9 6.5z"/>',
  note:'<path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3v5h5M8.5 13h7M8.5 17h4.5"/>',
  holefix:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7.5h7"/><path d="M8.8 12h.01M12 12h.01M15.2 12h.01M8.8 16h.01M12 16h.01M15.2 16h.01" stroke-width="2.8"/>',
  advice:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.6"/><path d="M12 17h.01" stroke-width="2.8"/>',
  pin:'<path d="M6 21V3.5"/><path d="M6 4h11.5l-2.8 4 2.8 4H6"/>',
  layers:'<path d="M12 3.5 3 8.5l9 5 9-5z"/><path d="m3 13.5 9 5 9-5"/>',
  more:'<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="3.4"/>',
  close:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/><circle cx="12" cy="12" r="6.5"/>',
  check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>'};
const ico=n=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[n]||""}</svg>`;
// Alle knoppen; short = label onder de knop (past in 44 px), show = alleen als er iets te zien is, badge = bolletje op de hoek
const MAP_TOOLS=[
  {id:"pin",name:"Vlag zetten",short:"Vlag",act:"placePin",show:()=>true},
  {id:"green",name:"Green",panel:"green",show:h=>!!greenLabel(h)},
  {id:"hazards",name:"Hindernissen",short:"Gevaar",panel:"hazards",show:(h,a)=>hazardRows(a).length>0,badge:(h,a)=>hazardRows(a).length},
  {id:"calc",name:"Zelf rekenen",short:"Rekenen",panel:"calc",show:()=>true},
  {id:"advice",name:"Uitleg advies",short:"Uitleg",panel:"more",show:()=>true},
  {id:"note",name:"Notitie",panel:"note",show:()=>true,badge:h=>holeNote(h)?"✓":""},
  {id:"holefix",name:"Hole aanpassen",short:"Hole",panel:"holefix",show:()=>true,badge:h=>holeChanged(h)?"✓":""},
  {id:"layers",name:"Kaart",panel:"layers",show:()=>true}];
const toolIds=()=>MAP_TOOLS.map(t=>t.id);
// Pure (getest): welke knoppen links en rechts staan. Nieuw: links Vlag en Kaart, rechts Green en Gevaar.
// Van vóór versie -38 (één rij vaste knoppen, ui.pins): die blijven rechts staan, zodat je niets kwijtraakt.
function sidesFrom(ts,pins,pinsV){
  const ids=toolIds(),seen=new Set(),clean=a=>(Array.isArray(a)?a:[]).filter(id=>ids.includes(id)&&!seen.has(id)&&seen.add(id)).slice(0,SIDE_MAX);
  if(ts&&typeof ts==="object"&&(Array.isArray(ts.L)||Array.isArray(ts.R))){const L=clean(ts.L);return{L,R:clean(ts.R)};}
  if(Array.isArray(pins)){
    const base=pinsV===2?pins:["pin","layers",...pins];
    return{L:[],R:clean(base)};
  }
  return{L:[...SIDES_DEFAULT.L],R:[...SIDES_DEFAULT.R]};
}
const sidesNow=()=>sidesFrom(ui.toolSides,ui.pins,ui.pinsV);
// Pure (getest): knop naar links, rechts of Meer ("M"). Vol? Dan null.
function sideSet(s,id,side){
  const L=s.L.filter(x=>x!==id),R=s.R.filter(x=>x!==id);
  if(side==="L"){if(L.length>=SIDE_MAX)return null;L.push(id);}
  if(side==="R"){if(R.length>=SIDE_MAX)return null;R.push(id);}
  return{L,R};
}
// Pure (getest): een plek omhoog (−1) of omlaag (+1) binnen zijn kant
function sideMove(s,id,dir){
  const k=s.L.includes(id)?"L":s.R.includes(id)?"R":null;if(!k)return s;
  const a=[...s[k]],i=a.indexOf(id),j=i+dir;if(j<0||j>=a.length)return s;
  [a[i],a[j]]=[a[j],a[i]];return{...s,[k]:a};
}
function toolBtn(t,h,a){
  const b=t.badge&&t.badge(h,a),on=t.id==="pin"&&live.placePin;
  const label=on?"Stop":t.short||t.name;
  return`<button type="button" class="pbtn tool" ${t.act?`data-act="${t.act}" aria-pressed="${!!on}"`:`data-panel="${t.panel}"`} aria-label="${esc(t.name)}">${ico(t.id)}<small>${esc(label)}</small>${b?`<em class="pbadge">${esc(String(b))}</em>`:""}</button>`;
}
// Eén kolom vaste knoppen (links of rechts); alleen knoppen die er nu toe doen (geen green = geen Green-knop)
function toolCol(side,h,a){
  const s=sidesNow(),vis=MAP_TOOLS.filter(t=>t.show(h,a));
  return s[side].map(id=>vis.find(t=>t.id===id)).filter(Boolean).map(t=>toolBtn(t,h,a)).join("");
}
// Rechterkolom: vaste knoppen rechts, dan Meer; open = daaronder de rest en Aanpassen
function mapToolsHtml(h,a){
  const s=sidesNow(),vis=MAP_TOOLS.filter(t=>t.show(h,a)),rest=vis.filter(t=>!s.L.includes(t.id)&&!s.R.includes(t.id)),open=!!ui.toolsOpen;
  const more=`<button type="button" class="pbtn tool${open?" on":""}" data-act="toolsToggle" aria-expanded="${open}" aria-label="${open?"Minder knoppen":"Meer knoppen"}">${ico(open?"close":"more")}<small>${open?"Minder":"Meer"}</small></button>`;
  const list=open?`<div class="ptoollist">${rest.map(t=>toolBtn(t,h,a)).join("")}<button type="button" class="pbtn tool" data-panel="tools" aria-label="Knoppen op de kaart aanpassen">${ico("gear")}<small>Wijzig</small></button></div>`:"";
  return`<div class="ptools">${toolCol("R",h,a)}${more}${list}</div>`;
}
// Instellingen › Knoppen op de kaart: voorbeeldtekening en per knop Links / Rechts / Meer, met ↑↓
function toolsBody(){
  const s=sidesNow(),mini=k=>s[k].map(id=>`<i title="${esc(MAP_TOOLS.find(t=>t.id===id).name)}">${ico(id)}</i>`).join("");
  const sideOf=id=>s.L.includes(id)?"L":s.R.includes(id)?"R":"M";
  const order=[...s.L,...s.R,...MAP_TOOLS.map(t=>t.id).filter(id=>sideOf(id)==="M")].map(id=>MAP_TOOLS.find(t=>t.id===id));
  const row=t=>{const k=sideOf(t.id),arr=k==="M"?[]:s[k],i=arr.indexOf(t.id);
    return`<div class="tsrow"><span class="tsic">${ico(t.id)}</span><span class="tsname">${esc(t.name)}${t.short&&t.short!==t.name?`<small>knop: ${esc(t.short)}</small>`:""}</span>
      <div class="seg tsseg" role="group" aria-label="${esc(t.name)}: waar">${[["L","Links"],["R","Rechts"],["M","Meer"]].map(([v,l])=>`<button type="button" data-toolside="${t.id}" data-v="${v}" aria-pressed="${k===v}">${l}</button>`).join("")}</div>
      <span class="tsmv">${k==="M"?"":`<button type="button" class="pill ghost" data-toolmove="${t.id}" data-dir="-1" aria-label="${esc(t.name)} omhoog" ${i===0?"disabled":""}>↑</button><button type="button" class="pill ghost" data-toolmove="${t.id}" data-dir="1" aria-label="${esc(t.name)} omlaag" ${i===arr.length-1?"disabled":""}>↓</button>`}</span></div>`;};
  return`<div class="tsprev" aria-hidden="true"><div class="tsphone"><b class="tsarrow">‹</b><b class="tsarrow r">›</b><span class="tshole">Hole 1</span>
      <div class="tscol"><i class="tswx">wind</i>${mini("L")}</div><div class="tscol r">${mini("R")}<i>${ico("more")}</i></div><span class="tscard">Ik sla nu</span></div></div>
    <div class="small">Kies per knop: <b>Links</b> (onder het weer), <b>Rechts</b> (boven Meer) of <b>Meer</b> (uitklappen). Hooguit ${SIDE_MAX} per kant; met ↑↓ bepaal je de volgorde van boven naar beneden.</div>
    <div class="tslist">${order.map(row).join("")}</div>
    <button type="button" class="btn" data-act="panelClose">Klaar</button>`;
}
function toolSide(id,side){
  const n=sideSet(sidesNow(),id,side);
  if(!n){toast(`Hooguit ${SIDE_MAX} knoppen ${side==="L"?"links":"rechts"}`,{sub:"Zet er eerst één op Meer of de andere kant"});return;}
  ui.toolSides=n;persist();
}
function toolMove(id,dir){ui.toolSides=sideMove(sidesNow(),id,dir);persist();}
