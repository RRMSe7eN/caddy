/* Mijn Caddy - map-tools.js
   Knoppen rechtsonder op de kaart. "Meer" klapt open tot een rijtje (Tee, Green, Hindernissen, Notitie, Hole,
   Rekenen, Advies) en wordt dan "Minder". Knoppen die je in Instellingen vastzet (ui.pins, hooguit 3) staan altijd
   boven Meer. Elke knop opent zijn venster (overlay.js). */
"use strict";
const TOOLS_PIN_MAX=3;
// Alle knoppen; short = naam op een vastgezette knop, show = alleen tonen als er iets te zien is, badge = klein extraatje
const MAP_TOOLS=[
  {id:"green",icon:"⛳",name:"Green",panel:"green",show:h=>!!greenLabel(h)},
  {id:"hazards",icon:"⚠",name:"Hindernissen",short:"Hindernis",panel:"hazards",show:(h,a)=>hazardRows(a).length>0,badge:(h,a)=>hazardRows(a).length},
  {id:"note",icon:"📝",name:"Notitie",panel:"note",show:()=>true,badge:h=>holeNote(h)?"✓":""},
  {id:"holefix",icon:"✎",name:"Hole aanpassen",short:"Hole",panel:"holefix",show:()=>true,badge:h=>holeChanged(h)?"✓":""},
  {id:"calc",icon:"🧮",name:"Zelf rekenen",short:"Rekenen",panel:"calc",show:()=>true},
  {id:"advice",icon:"💡",name:"Uitleg advies",short:"Uitleg",panel:"more",show:()=>true}];
const pinsNow=()=>(Array.isArray(ui.pins)?ui.pins:[]).filter(id=>MAP_TOOLS.some(t=>t.id===id)).slice(0,TOOLS_PIN_MAX);
// Pure (getest): welke knoppen vast staan en welke in het uitklaprijtje
function toolSplit(pins,visible){
  const pinned=visible.filter(t=>pins.includes(t.id)),rest=visible.filter(t=>!pins.includes(t.id));
  return{pinned,rest};
}
function mapToolsHtml(h,a){
  const vis=MAP_TOOLS.filter(t=>t.show(h,a)),{pinned,rest}=toolSplit(pinsNow(),vis);
  const ic=t=>t.id==="tee"?`<i class="teeic" style="--tc:${teeColor(teeColNow()).bg}"></i>`:`<span aria-hidden="true">${t.icon}</span>`;
  const bd=t=>{const b=t.badge&&t.badge(h,a);return b?` <em>${esc(String(b))}</em>`:"";};
  const pin=pinned.map(t=>`<button type="button" class="pbtn sm" data-panel="${t.panel}" aria-label="${esc(t.name)}">${ic(t)}<small>${esc(t.short||t.name)}${bd(t)}</small></button>`).join("");
  const list=ui.toolsOpen?`<div class="ptoollist">${rest.map(t=>`<button type="button" class="ptool" data-panel="${t.panel}">${esc(t.name)}${bd(t)} ${ic(t)}</button>`).join("")}</div>`:"";
  return`<div class="ptools">${list}${pin}<button type="button" class="pbtn sm pmorebtn${ui.toolsOpen?" open":""}" data-act="toolsToggle" aria-expanded="${!!ui.toolsOpen}" aria-label="${ui.toolsOpen?"Minder knoppen":"Meer knoppen"}">${ui.toolsOpen?"✕":"⋯"}<small>${ui.toolsOpen?"Minder":"Meer"}</small></button></div>`;
}
// Instellingen › Knoppen op de kaart: aanvinken wat altijd zichtbaar is
function pinsBody(){
  const p=pinsNow();
  return`<div class="small">Vastgezette knoppen staan altijd rechtsonder op de kaart. De rest vind je onder Meer. Hooguit ${TOOLS_PIN_MAX}, zodat er niets over de afstanden of de kaart onderin valt.</div>
    <div class="pincount"><b>${p.length} van ${TOOLS_PIN_MAX}</b> vastgezet${p.length>=TOOLS_PIN_MAX?" · haal er eerst één weg om een andere vast te zetten":" · tik om vast te zetten of weg te halen"}</div>
    <div class="pinlist">${MAP_TOOLS.map(t=>{const on=p.includes(t.id);return`<button type="button" class="pinrow${on?" on":""}" data-pin="${t.id}" aria-pressed="${on}" ${!on&&p.length>=TOOLS_PIN_MAX?"disabled":""}><span class="pinic" aria-hidden="true">${t.icon}</span><span class="pinname">${esc(t.name)}</span><span class="pinstate">${on?"✓ Vast op de kaart":"Onder Meer"}</span></button>`;}).join("")}</div>
    <button type="button" class="btn" data-act="panelClose">Klaar</button>`;
}
function pinToggle(id){
  const p=pinsNow();ui.pins=p.includes(id)?p.filter(x=>x!==id):p.length<TOOLS_PIN_MAX?[...p,id]:p;persist();
}
