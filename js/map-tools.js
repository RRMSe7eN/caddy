/* Mijn Caddy - map-tools.js
   Knoppen rechtsonder op de kaart. Je vaste knoppen (ui.pins, hooguit 4, in de volgorde waarin je ze vastzette)
   staan altijd boven ⋯ Meer. Meer klapt de overige knoppen open, in dezelfde vorm. Met ⚙ Aanpassen krijgt elke
   knop een + (op de kaart zetten) of − (naar Meer); tik op de knop zelf om te wisselen, Klaar om te stoppen.
   Iconen: eigen lijntekeningen (ICON), zodat ze op elk apparaat hetzelfde uitzien. */
"use strict";
const TOOLS_PIN_MAX=4,PINS_DEFAULT=["pin","green","hazards"];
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
// Alle knoppen; short = label onder de knop, show = alleen als er iets te zien is, badge = klein bolletje op de hoek
const MAP_TOOLS=[
  {id:"pin",name:"Vlag zetten",short:"Vlag",act:"placePin",show:()=>true},
  {id:"green",name:"Green",panel:"green",show:h=>!!greenLabel(h)},
  {id:"hazards",name:"Hindernissen",short:"Hindernis",panel:"hazards",show:(h,a)=>hazardRows(a).length>0,badge:(h,a)=>hazardRows(a).length},
  {id:"calc",name:"Zelf rekenen",short:"Rekenen",panel:"calc",show:()=>true},
  {id:"advice",name:"Uitleg advies",short:"Uitleg",panel:"more",show:()=>true},
  {id:"note",name:"Notitie",panel:"note",show:()=>true,badge:h=>holeNote(h)?"✓":""},
  {id:"holefix",name:"Hole aanpassen",short:"Hole",panel:"holefix",show:()=>true,badge:h=>holeChanged(h)?"✓":""},
  {id:"layers",name:"Kaart",panel:"layers",show:()=>true}];
// Pure (getest): je vaste knoppen. Nog nooit gekozen = Vlag, Green, Hindernissen. Van vóór versie -34 (toen
// Vlag en Kaart altijd rechtsboven stonden): die twee komen er vooraan bij, zodat je niets kwijtraakt.
function pinsFrom(pins,ver){
  const ids=MAP_TOOLS.map(t=>t.id);
  const base=!Array.isArray(pins)?PINS_DEFAULT:ver===2?pins:["pin","layers",...pins];
  return base.filter((id,i)=>ids.includes(id)&&base.indexOf(id)===i).slice(0,TOOLS_PIN_MAX);
}
const pinsNow=()=>pinsFrom(ui.pins,ui.pinsV);
// Pure (getest): welke knoppen vast staan en welke onder Meer
function toolSplit(pins,visible){
  const pinned=pins.map(id=>visible.find(t=>t.id===id)).filter(Boolean),rest=visible.filter(t=>!pins.includes(t.id));
  return{pinned,rest};
}
function toolBtn(t,h,a,edit,on){
  const b=t.badge&&t.badge(h,a),pressed=t.id==="pin"&&live.placePin;
  const label=t.id==="pin"&&live.placePin?"Stop":t.short||t.name;
  const what=edit?`data-pintool="${t.id}" aria-label="${esc(t.name)}: ${on?"van de kaart halen":"op de kaart zetten"}"`
    :`${t.act?`data-act="${t.act}" aria-pressed="${!!pressed}"`:`data-panel="${t.panel}"`} aria-label="${esc(t.name)}"`;
  return`<button type="button" class="pbtn sm tool${edit?" editing":""}" ${what}>${ico(t.id)}<small>${esc(label)}</small>${!edit&&b?`<em class="pbadge">${esc(String(b))}</em>`:""}${edit?`<i class="pedit ${on?"rm":"add"}" aria-hidden="true">${on?"−":"+"}</i>`:""}</button>`;
}
function mapToolsHtml(h,a){
  const vis=MAP_TOOLS.filter(t=>t.show(h,a)),pins=pinsNow(),{pinned,rest}=toolSplit(pins,vis),open=!!ui.toolsOpen,edit=open&&!!live.toolsEdit;
  if(!open)return`<div class="ptools">${pinned.map(t=>toolBtn(t,h,a)).join("")}
    <button type="button" class="pbtn sm" data-act="toolsToggle" aria-expanded="false" aria-label="Meer knoppen">${ico("more")}<small>Meer</small></button></div>`;
  // Open: alle knoppen in één kolom (bovenaan wat onder Meer zit, daaronder je vaste knoppen); onderaan Aanpassen en Minder
  const list=edit?[...rest.map(t=>toolBtn(t,h,a,true,false)),...pinned.map(t=>toolBtn(t,h,a,true,true))]:[...rest.map(t=>toolBtn(t,h,a)),...pinned.map(t=>toolBtn(t,h,a))];
  return`<div class="ptools open${edit?" edit":""}">
    ${edit?`<div class="pedithint"><b>+</b> op de kaart · <b>−</b> onder Meer<br>${pins.length} van ${TOOLS_PIN_MAX} op de kaart</div>`:""}
    <div class="ptoollist">${list.join("")}</div>
    <div class="pbottom"><button type="button" class="pbtn sm${edit?" on":""}" data-act="toolsEdit" aria-pressed="${edit}" aria-label="${edit?"Klaar met aanpassen":"Knoppen op de kaart aanpassen"}">${ico(edit?"check":"gear")}<small>${edit?"Klaar":"Aanpassen"}</small></button>
    <button type="button" class="pbtn sm pmorebtn open" data-act="toolsToggle" aria-expanded="true" aria-label="Minder knoppen">${ico("close")}<small>Minder</small></button></div></div>`;
}
// Aanpassen: knop op de kaart zetten of naar Meer. Vol? Dan een melding.
function pinToggle(id){
  const p=pinsNow();
  if(!p.includes(id)&&p.length>=TOOLS_PIN_MAX){toast(`Hooguit ${TOOLS_PIN_MAX} knoppen op de kaart`,{sub:"Haal er eerst één weg (−)"});return;}
  ui.pins=p.includes(id)?p.filter(x=>x!==id):[...p,id];ui.pinsV=2;persist();
}
