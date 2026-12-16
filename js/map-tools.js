/* Mijn Caddy - map-tools.js
   Knoppen op de kaart, 44×44 zoals de pijlknoppen. Links onder het weer en rechts onder de knop naar de volgende
   hole staan je vaste knoppen (ui.toolSides = {L:[…],R:[…]}, hooguit 4 per kant). Rechts als laatste ⋯ Meer: klapt
   omlaag open met de overige knoppen en ⚙ Wijzig. Wijzig = Instellingen › Knoppen op de kaart (toolsBody):
   drie groepen om te verslepen en per knop Links / Rechts / Meer, met een kleine voorbeeldtekening.
   Iconen: eigen lijntekeningen (ICON), zodat ze op elk apparaat hetzelfde uitzien. */
"use strict";
const SIDE_MAX=4,SIDES_DEFAULT={L:["layers","aim","spread"],R:["green","hazards"]};
// Kaartweergaven waar de knop doorheen wisselt
const MAP_VIEWS=["map","photo","persp"]; // Kaart, Satelliet, POV (bèta: gekantelde kaart achter de bal; mapzoom.js)
const mapViewNow=()=>ui.mapStyle==="persp"&&betaOn("pov")?"persp":ui.mapStyle==="map"||ui.mapStyle==="persp"||ui.saver?"map":"photo"; // batterij sparen: geen satelliet
// Pure (getest): beschikbare weergaven; bij Batterij sparen geen luchtfoto
const mapViews=saver=>MAP_VIEWS.filter(v=>!(saver&&v==="photo")&&(v!=="persp"||betaOn("pov")));
const layerOn=k=>(ui.mapLayers==null?"as":ui.mapLayers).includes(k); // a = mikpunt (met windboog), s = spreidingsovaal (map-wind.js tekent ze)
// Lijn-iconen (24×24, kleur = tekstkleur)
const ICON={
  back:`<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>`, // terug naar je eigen hole (holeplay.js)
  fit:`<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v4.5h-4.5"/>`, // hele hole weer in beeld (draaiende pijl)
  tee:`<circle cx="12" cy="6" r="3"/><path d="M8 11h8M12 11v9"/>`, // tee met bal (volgende tee)
  green:'<ellipse cx="12" cy="18.5" rx="8" ry="2.8"/><path d="M12 18.5V3.5l6.5 3.2L12 10"/>',
  hazards:'<path d="M3 8.5c1.5-1.6 3-1.6 4.5 0s3 1.6 4.5 0 3-1.6 4.5 0 3 1.6 4.5 0"/><path d="M3 20.5c1.6-4.2 5-6.5 9-6.5s7.4 2.3 9 6.5z"/>',
  note:'<path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3v5h5M8.5 13h7M8.5 17h4.5"/>',
  calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7.5h7"/><path d="M8.8 12h.01M12 12h.01M15.2 12h.01M8.8 16h.01M12 16h.01M15.2 16h.01" stroke-width="2.8"/>',
  advice:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.6"/><path d="M12 17h.01" stroke-width="2.8"/>',
  layers:'<path d="M12 3.5 3 8.5l9 5 9-5z"/><path d="m3 13.5 9 5 9-5"/>',
  aim:'<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/>',
  spread:'<ellipse cx="12" cy="12" rx="9.5" ry="6" stroke-dasharray="2.6 2.4"/><path d="M8.5 11.5h.01M12.5 14h.01M15 10.5h.01M11.5 9.5h.01" stroke-width="2.6"/>',
  more:'<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="3.4"/>',
  close:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/><circle cx="12" cy="12" r="6.5"/>',
  eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>', // Bekijken (plan.js)
  cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01" stroke-width="2.4"/>', // Plannen
  flag:'<path d="M6 21V3.5"/><path d="M6 4h11l-2.5 4L17 12H6"/>', // Spelen
  check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  expand:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  shrink:'<path d="M9 4v5H4M15 4v5h5M15 20v-5h5M9 20v-5H4"/>',
  // Weer (live.js wxKind, view-baan.js weatherBody)
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  cloud:'<path d="M7 18.5h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 18.5z"/>',
  rain:'<path d="M7 14.5h10a3.6 3.6 0 0 0 .3-7.2 5 5 0 0 0-9.6 1.4A2.9 2.9 0 0 0 7 14.5z"/><path d="M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5"/>',
  storm:'<path d="M7 14.5h10a3.6 3.6 0 0 0 .3-7.2 5 5 0 0 0-9.6 1.4A2.9 2.9 0 0 0 7 14.5z"/><path d="m12.5 15-2 3.5h3l-2 3.5"/>',
  fog:'<path d="M4 9h16M6 13h12M4 17h16"/>',
  snow:'<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',
  drop:'<path d="M12 3.5c3 4 5 6.6 5 9.3a5 5 0 0 1-10 0c0-2.7 2-5.3 5-9.3z" fill="currentColor"/>',
  drops:'<g fill="currentColor" stroke="none"><path d="M6.5 2.5c2 2.6 3.4 4.3 3.4 6.1a3.4 3.4 0 0 1-6.8 0c0-1.8 1.4-3.5 3.4-6.1z"/><path d="M17.5 2.5c2 2.6 3.4 4.3 3.4 6.1a3.4 3.4 0 0 1-6.8 0c0-1.8 1.4-3.5 3.4-6.1z"/><path d="M12 11.5c2 2.6 3.4 4.3 3.4 6.1a3.4 3.4 0 0 1-6.8 0c0-1.8 1.4-3.5 3.4-6.1z"/></g>',
  bolt:'<path d="M13.5 2 5 13.5h6L9.5 22 19 9.5h-6.2z" fill="currentColor" stroke="none"/>'};
const ico=n=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[n]||""}</svg>`;
// Alle knoppen; short = label onder de knop (past in 44 px), show = alleen als er iets te zien is, badge = bolletje op de hoek
const MAP_TOOLS=[
  // Green: hellingen, bal en vlag. Geen hellingdata (bijv. buiten NL)? Dan zet de knop meteen de vlag op de kaart.
  {id:"green",panel:"green",act:h=>greenLabel(h)?null:"placePin",show:h=>!!(h&&(h.green||h.line))},
  {id:"hazards",panel:"hazards",show:(h,a)=>hazardRows(a).length>0,badge:(h,a)=>hazardRows(a).length},
  {id:"calc",panel:"calc",show:()=>true},
  {id:"note",panel:"note",show:()=>true,badge:h=>holeNote(h)?"✓":""},
  // Kaart: elke tik de volgende weergave (luchtfoto ↔ kaart); het label zegt wat je nu ziet
  {id:"layers",act:"mapView",show:()=>true,label:()=>t({map:"tool.layers",persp:"tool.persp"}[mapViewNow()]||"pn.photo")},
  // Mikpunt (met windboog) en spreidingsovaal aan/uit (map-wind.js layerOn)
  {id:"aim",act:"layerA",show:()=>true,on:()=>layerOn("a")},
  {id:"spread",act:"layerS",show:()=>true,on:()=>layerOn("s")}];
// Naam en kort label in de gekozen taal (lang-*.js: tool.<id> en tool.<id>.short; zonder .short is het label de naam)
MAP_TOOLS.forEach(o=>Object.defineProperties(o,{name:{get:()=>t("tool."+o.id)},short:{get:()=>I18N.nl["tool."+o.id+".short"]?t("tool."+o.id+".short"):""}}));
const toolIds=()=>MAP_TOOLS.map(o=>o.id);
// Pure (getest): welke knoppen links en rechts staan. Nieuw: links Kaart, rechts Green en Hindernis.
// Van vóór versie -38 (één rij vaste knoppen, ui.pins): die blijven rechts staan, zodat je niets kwijtraakt.
function sidesFrom(ts,pins,pinsV){
  const ids=toolIds(),seen=new Set(),clean=a=>(Array.isArray(a)?a:[]).filter(id=>ids.includes(id)&&!seen.has(id)&&seen.add(id)).slice(0,SIDE_MAX);
  if(ts&&typeof ts==="object"&&(Array.isArray(ts.L)||Array.isArray(ts.R))){const L=clean(ts.L);return{L,R:clean(ts.R)};}
  if(Array.isArray(pins)){
    const base=pinsV===2?pins:["layers",...pins];
    return{L:[],R:clean(base)};
  }
  return{L:[...SIDES_DEFAULT.L],R:[...SIDES_DEFAULT.R]};
}
const sidesNow=()=>sidesFrom(ui.toolSides,ui.pins,ui.pinsV);
// Pure (getest): volgorde onder ⋯ Meer. saved = ui.toolMore (zoals jij ze sleepte); nieuwe of onbekende knoppen achteraan
function moreOrder(ids,saved){const s=Array.isArray(saved)?saved:[],ix=id=>{const i=s.indexOf(id);return i<0?999+ids.indexOf(id):i;};return[...ids].sort((a,b)=>ix(a)-ix(b));}
const moreNow=s=>moreOrder(toolIds().filter(id=>!s.L.includes(id)&&!s.R.includes(id)),ui.toolMore);
// Pure (getest): knop naar links, rechts of Meer ("M"). Staat hij daar al? Dan verandert er niets. Vol? Dan null.
function sideSet(s,id,side){
  const cur=s.L.includes(id)?"L":s.R.includes(id)?"R":"M";if(cur===side)return{L:[...s.L],R:[...s.R]};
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
function toolBtn(o,h,a){
  const b=o.badge&&o.badge(h,a),act=typeof o.act==="function"?o.act(h):o.act,stop=act==="placePin"&&live.placePin,on=stop||!!(o.on&&o.on());
  const label=stop?t("tool.stop"):o.label?o.label():o.short||o.name;
  return`<button type="button" class="pbtn tool${on&&!stop?" on":""}" ${act?`data-act="${act}" aria-pressed="${!!on}"`:`data-panel="${o.panel}"`} aria-label="${esc(o.name)}">${ico(o.id)}<small${label.includes("\u00ad")?` class="lg wr"`:label.length>8?` class="lg"`:""}>${esc(label)}</small>${b?`<em class="pbadge">${esc(String(b))}</em>`:""}</button>`;
}
// Eén kolom vaste knoppen (links of rechts); alleen knoppen die er nu toe doen (geen green = geen Green-knop)
function toolCol(side,h,a){
  const s=sidesNow(),vis=MAP_TOOLS.filter(o=>o.show(h,a));
  return s[side].map(id=>vis.find(o=>o.id===id)).filter(Boolean).map(o=>toolBtn(o,h,a)).join("");
}
// Rechterkolom: vaste knoppen rechts, dan Meer; open = daaronder de rest en Aanpassen
function mapToolsHtml(h,a){
  const s=sidesNow(),vis=MAP_TOOLS.filter(o=>o.show(h,a)),rest=moreNow(s).map(id=>vis.find(o=>o.id===id)).filter(Boolean),open=!!ui.toolsOpen;
  // Niets verborgen? Dan geen Meer maar meteen Wijzig (tandwiel)
  if(!rest.length)return`<div class="ptools">${toolCol("R",h,a)}<button type="button" class="pbtn tool" data-panel="tools" aria-label="${t("tool.editAria")}">${ico("gear")}<small>${t("tool.edit")}</small></button></div>`;
  const more=`<button type="button" class="pbtn tool${open?" on":""}" data-act="toolsToggle" aria-expanded="${open}" aria-label="${t(open?"tool.lessAria":"tool.moreAria")}">${ico(open?"close":"more")}<small>${t(open?"tool.less":"c.more")}</small></button>`;
  const list=open?`<div class="ptoollist">${rest.map(o=>toolBtn(o,h,a)).join("")}<button type="button" class="pbtn tool" data-panel="tools" aria-label="${t("tool.editAria")}">${ico("gear")}<small>${t("tool.edit")}</small></button></div>`:"";
  return`<div class="ptools">${toolCol("R",h,a)}${more}${list}</div>`;
}
// Instellingen › Knoppen op de kaart: voorbeeldtekening en drie groepen (Links / Rechts / Meer) in de volgorde van
// het scherm. Verslepen met het greepje (zoals in de Tas, events-input.js) of per knop Links / Rechts / Meer kiezen.
const GRIP=`<svg viewBox="0 0 14 20" fill="currentColor" aria-hidden="true"><circle cx="4" cy="4" r="1.7"/><circle cx="10" cy="4" r="1.7"/><circle cx="4" cy="10" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="4" cy="16" r="1.7"/><circle cx="10" cy="16" r="1.7"/></svg>`;
function toolsBody(){
  const s=sidesNow(),mini=k=>s[k].map(id=>`<i>${ico(id)}</i>`).join("");
  const M=moreNow(s),tool=id=>MAP_TOOLS.find(o=>o.id===id);
  const row=(o,k)=>`<div class="tsrow" data-id="${o.id}"><button type="button" class="grip" aria-label="${esc(t("tool.dragAria",{name:o.name}))}">${GRIP}</button>
      <span class="tsic">${ico(o.id)}</span><span class="tsname">${esc(o.short||o.name)}${o.short&&o.short!==o.name?`<small>${esc(o.name)}</small>`:""}</span>
      <div class="seg tsseg" role="group" aria-label="${esc(t("tool.whereAria",{name:o.name}))}">${[["L","c.left"],["R","c.right"],["M","tool.hidden"]].map(([v,l])=>`<button type="button" data-toolside="${o.id}" data-v="${v}" aria-pressed="${k===v}">${t(l)}</button>`).join("")}</div></div>`;
  const group=(k,title,ids)=>`<h3 class="tshead">${title}${k==="M"?"":` <small>${ids.length}/${SIDE_MAX}</small>`}</h3>
    <div class="tsgroup" data-section="${k}">${ids.length?ids.map(id=>row(tool(id),k)).join(""):`<div class="empty">${t("tool.dropHere")}</div>`}</div>`;
  return`<div class="tsprev" aria-hidden="true"><div class="tsphone"><b class="tsarrow">‹</b><b class="tsarrow r">›</b><span class="tshole">${t("c.holeN",{no:1})}</span>
      <div class="tscol"><i class="tswx">${t("tool.wind")}</i>${mini("L")}</div><div class="tscol r">${mini("R")}<i>${ico(M.length?"more":"gear")}</i></div><span class="tscard">${t("shot.go")}</span></div></div>
    <div class="small">${t("tool.help",{max:SIDE_MAX})}</div>
    <div class="tslist">${group("L",t("tool.groupL"),s.L)}${group("R",t("tool.groupR"),s.R)}${group("M",t("tool.groupM"),M)}</div>
    <button type="button" class="btn" data-act="panelClose">${t("c.done")}</button>`;
}
// Na slepen (events-input.js): de nieuwe volgorde uit het scherm overnemen; te veel aan één kant = melding en terug
function toolsCommit(){
  const ids=k=>[...view.querySelectorAll(`.tsgroup[data-section="${k}"] .tsrow[data-id]`)].map(r=>r.dataset.id);
  const L=ids("L"),R=ids("R");
  if(L.length>SIDE_MAX||R.length>SIDE_MAX){toast(t(L.length>SIDE_MAX?"tool.maxL":"tool.maxR",{max:SIDE_MAX}),{sub:t("tool.maxSub")});return;}
  ui.toolSides={L,R};ui.toolMore=ids("M");persist();
}
function toolSide(id,side){
  const n=sideSet(sidesNow(),id,side);
  if(!n){toast(t(side==="L"?"tool.maxL":"tool.maxR",{max:SIDE_MAX}),{sub:t("tool.maxSub")});return;}
  const m=moreNow(sidesNow()).filter(x=>x!==id);ui.toolSides=n;ui.toolMore=side==="M"?[...m,id]:m;persist(); // naar Meer: onderaan
}
function toolMove(id,dir){const s=sidesNow(),m=moreNow(s),i=m.indexOf(id);
  if(i<0)ui.toolSides=sideMove(s,id,dir);else{const j=i+dir;if(j<0||j>=m.length)return;[m[i],m[j]]=[m[j],m[i]];ui.toolMore=m;}persist();}
// Groot scherm: kop en onderbalk weg, alleen de kaart. Niet bewaard: bij het openen van de app altijd gewoon.
const fullBtn=()=>`<button type="button" class="zfull${live.full?" on":""}" data-act="fullToggle" aria-pressed="${!!live.full}" aria-label="${t(live.full?"tool.fullOff":"tool.fullOn")}">${ico(live.full?"shrink":"expand")}<small>${t(live.full?"tool.small":"tool.full")}</small></button>`;
// Knoppen onder ⋯ Meer: onder elkaar; pas een tweede kolom (links ernaast) als ze niet meer onder elkaar passen
// Laag scherm: vallen Hele hole en Groot (links onderin) over de knoppenkolom? Dan rechts onderin naast elkaar, als daar ruimte is
function fitZoomBtns(p){
  const map=document.getElementById("map"),z=p.querySelector(".mapzoom"),dock=document.getElementById("pdock");if(!map||!z)return;
  map.classList.remove("zr");
  const zt=z.getBoundingClientRect().top-4,W=p.clientWidth,bs=[...p.querySelectorAll(".pbtn")].filter(b=>b.offsetParent&&!z.contains(b)&&!(dock&&dock.contains(b)));
  const low=right=>Math.max(0,...bs.map(b=>b.getBoundingClientRect()).filter(r=>right?r.left>W/2:r.right<W/2).map(r=>r.bottom));
  if(low(false)>zt&&low(true)<=z.getBoundingClientRect().bottom-40)map.classList.add("zr"); // rechts naast elkaar: één knop hoog, 6 px lager (play.css)
}
function fitToolList(){
  const l=document.querySelector(".ptoollist"),p=document.getElementById("play");if(p)fitZoomBtns(p);if(!l||!p)return;
  const peek=parseFloat(getComputedStyle(p).getPropertyValue("--peek"))||120;
  const avail=p.getBoundingClientRect().bottom-peek-l.getBoundingClientRect().top-6;
  const rows=Math.max(1,Math.floor((avail+6)/50)),n=l.children.length;
  l.style.gridTemplateRows=`repeat(${Math.min(n,rows)},44px)`;
}
