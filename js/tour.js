/* Mijn Caddy - tour.js
   Uitleg en rondleidingen (Meer › Uitleg en rondleidingen). Een rondleiding maakt het scherm donker, licht één
   onderdeel uit en zet er een tekstballon bij (Terug / Volgende / Stoppen). Waar nodig wisselt hij zelf van tab.
   Hij wijst alleen aan: je ronde, tas en instellingen veranderen niet (alleen welke rondleidingen je al deed).
   Dit bestand wordt pas geladen als je een rondleiding opent (util.js loadScript); index.html zet het als prefetch
   klaar, zodat de service worker het bewaart en het ook zonder internet werkt.
   Teksten: tour.<id> (titel), tour.<id>.d (één zin), tour.<id>.<n> (stap n), tour.<id>.need (kan nu niet).
   Doelen zijn vaste kenmerken (data-tab, data-act, data-panel, data-tour, id): verandert een scherm, controleer
   dan in de console met tourCheck() of elke stap zijn onderdeel nog vindt. */
"use strict";
// Stap: sel = onderdeel (CSS; meerdere met komma, de eerste die er is), c = tekst midden in beeld, tab = eerst naar dat tab,
// clip = het gat stopt boven dit onderdeel (de kaart loopt door onder de gele kaart; die blijft zichtbaar)
const TOURS=[
  {id:"intro",min:1,steps:[{c:1},{sel:'[data-tab="baan"]'},{sel:'[data-tab="ronde"]'},{sel:'[data-tab="tas"]'},{sel:'[data-tab="set"]'},{sel:"#gpsBtn"},{sel:"#hdrVer"}]},
  {id:"start",min:1,tab:"baan",need:()=>!roundRunning(),steps:[{sel:"#q"},{sel:'[data-act="nearby"]'},{c:1}]},
  {id:"bag",min:1,tab:"tas",steps:[{sel:'[data-section="in"]'},{sel:'[data-section="out"],[data-fold="tasOut"]'},{sel:'[data-act="addClub"]'},{sel:'[data-act="sortCarry"]'}]},
  {id:"play",min:2,tab:"baan",need:()=>roundRunning(),alt:"start",steps:[{sel:"#map",clip:"#pdock"},{sel:'[data-act="nextHole"]'},{sel:'[data-act="mapView"]'},
    {sel:'[data-act="layerA"],[data-act="layerS"]'},{sel:".ptools"},{sel:"#pdock .qa-top,#pdock .pcard,#pdock"},{sel:'[data-act="shotStart"]'}]},
  {id:"score",min:1,tab:"ronde",need:()=>roundRunning(),alt:"start",steps:[{sel:".sc"},{sel:".stats"},{sel:'[data-panel="game"]'}]},
  {id:"stats",min:1,tab:"ronde",steps:[{sel:'[data-tour="stats"]'},{sel:".coach"},{sel:'[data-tour="hist"]'}]},
  {id:"more",min:1,tab:"set",steps:[{sel:'[data-panel="account"]'},{sel:'[data-saver]'},{sel:'[data-panel="tools"]'},{sel:'[data-panel="lang"]'},{sel:'[data-act="navStyle"]'},{sel:'[data-panel="backup"]'},{sel:'[data-panel="tours"]'}]}];
const tourOf=id=>TOURS.find(x=>x.id===id);
// Pure (getest): alle tekstsleutels die de rondleidingen gebruiken (de testpagina controleert ze in elke taal)
function tourKeys(){
  const k=["tour.next","tour.back","tour.stop","tour.done","tour.of","tour.min","tour.finished","tour.empty","tour.listSub","tour.goAlt"];
  TOURS.forEach(T=>{k.push("tour."+T.id,"tour."+T.id+".d");if(T.need)k.push("tour."+T.id+".need");T.steps.forEach((s,i)=>k.push("tour."+T.id+"."+i));});
  return k;
}
// Pure (getest): volgende stap in richting dir (+1/−1) die iets te tonen heeft (has(i) = onderdeel gevonden of tekst
// in het midden). Geen meer: steps.length (klaar) of −1 (vóór het begin).
function tourStep(steps,i,dir,has){for(let j=i+dir;j>=0&&j<steps.length;j+=dir)if(steps[j].c||has(j))return j;return dir>0?steps.length:-1;}
// Pure (getest): welke rondleidingen je al deed (ui.tourDone), zonder dubbele of onbekende
const tourDoneList=(a,id)=>[...new Set([...(Array.isArray(a)?a:[]),...(id?[id]:[])])].filter(x=>tourOf(x));

let tourNow=null,tourTimer=null;
const tourEl=s=>{if(!s||!s.sel)return null;for(const q of s.sel.split(",")){const e=document.querySelector(q);if(e&&e.getClientRects().length)return e;}return null;};
// Ander tabblad: eerst naar boven scrollen en dan pas tekenen (zoals de onderbalk), anders rekent het kaartscherm met
// de oude scrollstand van bijv. Meer en valt de gele kaart onder het scherm
function tourTab(T,s){const tab=s.tab||T.tab;if(tab&&ui.tab!==tab){ui.tab=tab;window.scrollTo(0,0);render();}}
function tourStart(id){
  const T=tourOf(id);if(!T)return;
  if(ui.panel){ui.panel=null;live.panelStack=[];}if(ui.sheet)ui.sheet=null;
  if(lockY!=null)lockY=0; // paneel dicht: terug naar boven, niet naar de oude scrollstand van Meer
  if(T.tab&&ui.tab!==T.tab)ui.tab=T.tab;
  window.scrollTo(0,0);render();window.scrollTo(0,0);
  tourNow={id,i:-1};
  if(T.need&&!T.need()){tourNow.msg="tour."+id+".need";tourShow();return;}
  tourGo(1);
}
function tourGo(dir){
  const T=tourOf(tourNow.id),has=j=>{tourTab(T,T.steps[j]);return!!tourEl(T.steps[j]);};
  const j=tourStep(T.steps,tourNow.i,dir,has);
  if(j<0)return; // al bij de eerste stap
  if(j>=T.steps.length){if(tourNow.i<0){tourNow.msg="tour.empty";tourShow();return;}tourEnd(true);return;}
  tourTab(T,T.steps[j]);tourNow.i=j;tourNow.msg=null;tourShow();
}
function tourShow(){
  const T=tourOf(tourNow.id);let box=document.getElementById("tour");
  if(!box){box=document.createElement("div");box.id="tour";box.className="tour";box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");box.setAttribute("aria-labelledby","tourT");
    box.addEventListener("click",tourClick);document.addEventListener("keydown",tourKey);window.addEventListener("resize",tourPlace);document.body.appendChild(box);
    tourTimer=setInterval(tourPlace,400);} // de kaart kan opnieuw tekenen: plek bijhouden
  // vis: is stap j te tonen (op een ander tab: aannemen van wel). last = Klaar in plaats van Volgende, first = Terug uit
  const vis=j=>{const s=T.steps[j],tb=s.tab||T.tab;return tb&&tb!==ui.tab?true:!!tourEl(s);};
  const n=T.steps.length,msg=tourNow.msg,i=tourNow.i,last=!msg&&tourStep(T.steps,i,1,vis)>=n,first=tourStep(T.steps,i,-1,vis)<0;
  const alt=msg&&T.alt&&msg.endsWith(".need")?`<button type="button" class="btn" data-tour-act="alt">${t("tour.goAlt",{name:t("tour."+T.alt)})}</button>`:"";
  box.innerHTML=`<div class="tourhole${msg||T.steps[i].c?" off":""}"></div><div class="tourbox" tabindex="-1">
    <span class="label">${esc(t("tour."+T.id))}${msg?"":` · ${t("tour.of",{i:i+1,n})}`}</span>
    <p id="tourT" aria-live="polite">${t(msg||"tour."+T.id+"."+i)}</p>
    <div class="tourbtns">${msg?`<button type="button" class="btn ghost" data-tour-act="stop">${t("tour.stop")}</button>${alt}`
      :`<button type="button" class="btn ghost" data-tour-act="stop" aria-label="${t("tour.stop")}">✕</button><button type="button" class="btn ghost" data-tour-act="back"${first?" disabled":""}>${t("tour.back")}</button><button type="button" class="btn" data-tour-act="next">${t(last?"tour.done":"tour.next")}</button>`}</div></div>`;
  const e=msg?null:tourEl(T.steps[i]);if(e){const d=e.closest("details:not([open])");if(d)d.open=true;tourScroll(e);} // ingeklapt vlak (Meer, Tas): eerst open
  tourPlace();box.querySelector(".tourbox").focus({preventScroll:true});
}
// Kaartscherm (body.playing): staat alles al in beeld en mag niet verschuiven (je kunt het zelf niet terugschuiven),
// dus nooit scrollen. Elders alleen als het onderdeel buiten beeld valt; een lang onderdeel met de bovenkant in beeld.
// Geen scrollIntoView: die verschuift op de iPhone ook vlakken die niet mogen scrollen (zoals de kaart).
function tourScroll(e){
  if(document.body.classList.contains("playing"))return;
  const r=e.getBoundingClientRect(),H=innerHeight,top=70,bot=H-90;
  if(r.top>=top&&r.bottom<=bot)return;
  window.scrollBy(0,r.height>bot-top?r.top-top:r.top-(top+bot-r.height)/2);
}
// Gat rond het onderdeel en de ballon eronder of erboven. Past dat niet (lange lijst, kaart): op het kaartscherm de
// ballon bovenin (dan blijven de gele kaart en de onderbalk zichtbaar), elders onderin; het gat stopt waar de ballon
// begint, zodat die nooit over het uitgelichte stuk valt
function tourPlace(){
  const box=document.getElementById("tour");if(!box||!tourNow)return;
  const T=tourOf(tourNow.id),hole=box.querySelector(".tourhole"),b=box.querySelector(".tourbox"),e=tourNow.msg?null:tourEl(T.steps[tourNow.i]);
  const H=innerHeight,bh=b.offsetHeight;
  if(!e){b.style.top=Math.max(12,(H-bh)/2)+"px";return;}
  const r=e.getBoundingClientRect(),p=6;
  const s=T.steps[tourNow.i],cl=s.clip&&document.querySelector(s.clip),cb=cl?cl.getBoundingClientRect().top-p:r.bottom+p; // onderkant van het gat
  // Kaartscherm: de ballon mag niet over de gele kaart (pdock), tenzij die zelf wordt uitgelegd
  const play=document.body.classList.contains("playing"),dk=play&&!e.closest("#pdock")&&document.getElementById("pdock"),lim=dk?dk.getBoundingClientRect().top-8:H-8;
  const below=cb+12,above=r.top-p-12-bh,fit=below+bh<lim?below:above>8?above:null;
  let top=fit!=null?fit:play?8:H-bh-16;
  const dr=dk&&dk.getBoundingClientRect();if(dr&&top<dr.bottom&&top+bh>dr.top)top=8; // onderbalk uitleggen tijdens een ronde: ballon bovenin
  const y0=top<r.top?Math.max(r.top-p,top+bh+12):Math.max(r.top-p,4),y1=fit==null&&!play?Math.max(y0+44,Math.min(cb,top-12)):Math.max(y0+44,cb);
  Object.assign(hole.style,{left:r.left-p+"px",top:y0+"px",width:r.width+2*p+"px",height:y1-y0+"px"});
  b.style.top=top+"px";
}
function tourClick(e){
  e.stopPropagation();const a=e.target.closest("[data-tour-act]");if(!a||a.disabled)return;
  const k=a.dataset.tourAct;
  if(k==="next")tourGo(1);else if(k==="back")tourGo(-1);else if(k==="stop")tourEnd(false);
  else if(k==="alt"){const alt=tourOf(tourNow.id).alt;tourEnd(false);tourStart(alt);}
}
function tourKey(e){if(!tourNow)return;if(e.key==="Escape")tourEnd(false);else if(e.key==="ArrowRight")tourGo(1);else if(e.key==="ArrowLeft")tourGo(-1);}
function tourEnd(done){
  const id=tourNow&&tourNow.id;tourNow=null;clearInterval(tourTimer);
  const box=document.getElementById("tour");if(box)box.remove();
  document.removeEventListener("keydown",tourKey);window.removeEventListener("resize",tourPlace);
  if(document.getElementById("play")){window.scrollTo(0,0);if(typeof fitPlay==="function"){live.playKey=null;fitPlay();}} // kaartscherm altijd terug in de beginstand
  if(done&&id){ui.tourDone=tourDoneList(ui.tourDone,id);persist();toast(t("tour.finished",{name:t("tour."+id)}),{kind:"ok"});openPanel("tours");} // terug naar de lijst: kies de volgende
}
// Venster Uitleg en rondleidingen: kies wat je wilt leren; ✓ = al gedaan
function toursBody(){
  const done=tourDoneList(ui.tourDone);
  return`<p class="small">${t("tour.listSub")}</p><div class="tourlist">${TOURS.map(T=>`<button type="button" class="setrow tourrow" data-act="tour" data-val="${T.id}">
    <span><b>${esc(t("tour."+T.id))}</b><small>${esc(t("tour."+T.id+".d"))}</small></span><span class="small">${done.includes(T.id)?"✓ ":""}${t("tour.min",{n:T.min})} ›</span></button>`).join("")}</div>`;
}
// Voor de ontwikkelaar (console): per stap of het onderdeel nu op het scherm te vinden is
function tourCheck(){return TOURS.map(T=>T.id+": "+T.steps.map((s,i)=>s.c?"·":tourEl(s)?"✓":"✗"+i).join(" ")).join("\n");}
