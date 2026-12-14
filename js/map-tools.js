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
  const pinned=pins.map(id=>visible.find(t=>t.id===id)).filter(Boolean),rest=visible.filter(t=>!pins.includes(t.id)); // vast: in jouw volgorde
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
  const p=pinsNow(),full=p.length>=TOOLS_PIN_MAX;
  // Eerst de vaste knoppen in jouw volgorde (met ↑↓), daarna de rest
  const order=[...p.map(id=>MAP_TOOLS.find(t=>t.id===id)),...MAP_TOOLS.filter(t=>!p.includes(t.id))];
  const row=(t,i)=>{const on=p.includes(t.id);
    return`<div class="pinrow${on?" on":""}"><button type="button" class="pintog" data-pin="${t.id}" aria-pressed="${on}" ${!on&&full?"disabled":""}><span class="pinic" aria-hidden="true">${t.icon}</span><span class="pinname">${esc(t.name)}</span><span class="pinstate">${on?"✓ Op de kaart":"Onder Meer"}</span></button>
      ${on?`<span class="pinmv"><button type="button" class="pill ghost" data-pinmove="${t.id}" data-dir="-1" aria-label="${esc(t.name)} omhoog" ${i===0?"disabled":""}>↑</button><button type="button" class="pill ghost" data-pinmove="${t.id}" data-dir="1" aria-label="${esc(t.name)} omlaag" ${i===p.length-1?"disabled":""}>↓</button></span>`:""}</div>`;};
  return`<div class="small">Kies welke knoppen je direct op de kaart wilt zien, hooguit ${TOOLS_PIN_MAX}. De rest staat onder Meer. Met ↑↓ bepaal je de volgorde op de kaart (bovenaan = bovenste knop).</div>
    <div class="pincount"><b>${p.length} van ${TOOLS_PIN_MAX}</b> op de kaart${full?" · haal er eerst één weg om een andere te kiezen":""}</div>
    <div class="pinlist">${order.map(row).join("")}</div>
    <button type="button" class="btn" data-act="panelClose">Klaar</button>`;
}
function pinToggle(id){
  const p=pinsNow();ui.pins=p.includes(id)?p.filter(x=>x!==id):p.length<TOOLS_PIN_MAX?[...p,id]:p;persist();
}
// Pure (getest): een vaste knop een plek omhoog (dir −1) of omlaag (+1)
function pinOrder(pins,id,dir){
  const p=[...pins],i=p.indexOf(id),j=i+dir;if(i<0||j<0||j>=p.length)return p;
  [p[i],p[j]]=[p[j],p[i]];return p;
}
function pinMove(id,dir){ui.pins=pinOrder(pinsNow(),id,dir);persist();}
