/* Mijn Caddy - render.js
   Het scherm tekenen: render() bouwt het huidige tabblad opnieuw op; softRender() doet dat automatisch
   (GPS, weer) maar niet als je aan het typen bent. Ook: achtergrond vastzetten en het knoppenblok seg(). */
"use strict";
/* ================= Weergave ================= */
const view=document.getElementById("view");
let rq=false;
// Automatisch hertekenen (bij nieuwe GPS-positie, weer, enz.). Niet als je aan het typen bent, als de score-overlay
// openstaat, of op het scherm "Kies je baan": daar verandert GPS niets en zou het je invoer onderbreken.
function softRender(){
  gpsPill();
  if(ui.tab!=="baan")return;
  if(ui.sheet||(ui.panel&&ui.panel!=="wx"))return; // open overlay niet onder je handen verversen (weer wel: dat wacht op nieuwe gegevens)
  if(typeof mapPtrs!=="undefined"&&mapPtrs.size)return; // niet hertekenen terwijl je de kaart verschuift of knijpt
  if(ui.tab==="baan"&&(!course||ui.chooser))return;
  const a=document.activeElement;if(a&&view.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;
  if(rq)return;rq=true;requestAnimationFrame(()=>{rq=false;render();});
}
function render(){
  document.querySelectorAll("nav.tabs button").forEach(b=>{if(b.dataset.tab===ui.tab)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});
  const act=document.activeElement,fid=act&&(act.tagName==="INPUT"||act.tagName==="TEXTAREA")&&view.contains(act)?act.id:null;
  const sel=fid&&act.selectionStart!=null?[act.selectionStart,act.selectionEnd]:null;
  {const hb=document.getElementById("hdrBeta"),on=typeof BETA!=="undefined"&&BETA.some(b=>betaOn(b.k));if(hb&&hb.hidden===on){hb.hidden=!on;hb.parentNode.parentNode.classList.toggle("beta",on);}} // label BÈTA bovenin
  if(ui.tab==="plan"||ui.tab==="slag")ui.tab="baan"; // Plan en Slag zijn opgegaan in Baan (Zelf rekenen is nu een venster)
  // Uitgeklapte uitleg (details met data-key) open houden als het scherm opnieuw getekend wordt (bijv. bij een GPS-update)
  const ss=view.querySelector(".sheet"),sst=ss?[ss.classList.contains("panel"),ss.scrollTop]:null; // venster: niet naar boven springen bij een tik
  const openKeys=new Set([...view.querySelectorAll("details[data-key][open]")].map(d=>d.dataset.key));
  // Lukte bewaren niet (opslag vol, store.js)? Dan bovenaan op elk tabblad een duidelijke melding
  const warn=live.storeErr?`<div class="warnnote" role="alert">${esc(live.storeErr)}</div>`:"";
  view.innerHTML=warn+({baan:viewBaan,ronde:viewRonde,tas:viewTas,set:viewSettings}[ui.tab]||viewBaan)()+scoreSheet()+panelHtml();
  view.querySelectorAll("details[data-key]").forEach(d=>{if(openKeys.has(d.dataset.key))d.open=true;});
  ui.sheetAnim=false;
  {const ss2=view.querySelector(".sheet");if(ss2&&sst&&sst[1]&&ss2.classList.contains("panel")===sst[0]&&!ss2.classList.contains("anim"))ss2.scrollTop=sst[1];}
  document.body.classList.toggle("navlabels",ui.navStyle==="labels"); // onderbalk met alleen woorden
  document.body.classList.toggle("full",!!live.full&&ui.tab==="baan"&&!!document.getElementById("play")); // groot scherm
  lockScroll(!!ui.sheet||!!ui.panel); // eerst: een vastgezette pagina (paneel open) geeft verkeerde maten aan fitPlay
  if(typeof fitPlay==="function")fitPlay(); // swipe.js
  if(typeof fitToolList==="function")fitToolList(); // map-tools.js: knoppen onder Meer onder elkaar
  if(typeof speakAuto==="function")speakAuto(live.inTap); // speak.js
  if(fid){const n=document.getElementById(fid);if(n){n.focus({preventScroll:true});if(sel)try{n.setSelectionRange(sel[0],sel[1]);}catch(e){}}}
}
// Achtergrond vastzetten zolang de score-overlay openstaat (iPhone: overflow:hidden alleen is niet genoeg)
let lockY=null;
function lockScroll(on){
  if(on&&lockY==null){lockY=window.scrollY;document.body.style.top=(-lockY)+"px";document.body.classList.add("locked");}
  else if(!on&&lockY!=null){document.body.classList.remove("locked");document.body.style.top="";window.scrollTo(0,lockY);lockY=null;}
}
function seg(name,opts,cur){return`<div class="seg" role="group">${opts.map(([v,t])=>`<button type="button" data-set="${name}" data-val="${v}" aria-pressed="${String(v)===String(cur)}">${t}</button>`).join("")}</div>`;}
// iPhone: na het toetsenbord (notitie, namen, zoeken) blijft Safari soms verschoven staan, met een zwart vlak onderin.
// Bij het verlaten van een tekstveld zetten we het beeld terug: bij een open venster naar boven, anders naar waar je was.
document.addEventListener("focusout",e=>{const t=e.target;if(!t||!/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;
  setTimeout(()=>{const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return; // naar een ander veld: niets doen
    if(document.body.classList.contains("locked")||document.getElementById("play"))window.scrollTo(0,0);},60);},true);
