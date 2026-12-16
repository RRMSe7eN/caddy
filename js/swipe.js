/* Mijn Caddy - swipe.js
   Vensters (scoreformulier en overlays) omlaag vegen om te sluiten, zoals in iOS-apps. Alleen als het venster
   bovenaan staat (anders scroll je gewoon). Het venster volgt je vinger; ver genoeg of snel genoeg = dicht. */
"use strict";
const SWIPE={start:8,close:90,flick:0.6}; // px voordat vegen begint, px om te sluiten, px/ms voor een snelle veeg
let swipeT=null;
// Pure beslissing (getest): sluiten bij genoeg afstand, of bij een snelle veeg van minstens 30 px
function swipeCloses(dy,ms){return dy>=SWIPE.close||(dy>=30&&dy/Math.max(ms,1)>=SWIPE.flick);}
// Pure beslissing (getest, 3.21.0): omlaag vegen sluit vanaf de kop altijd, vanuit de inhoud alleen als het venster bovenaan staat
function swipeCanStart(dy,onHead,scrollTop){return dy>0&&(onHead||scrollTop<=0);}
function swipeClose(){ui.sheet=null;ui.panel=null;live.panelStack=[];render();}
document.addEventListener("touchstart",e=>{
  const sh=e.target.closest&&e.target.closest(".sheet");swipeT=null;
  if(!sh||e.touches.length>1||e.target.closest("input,textarea,select,.greensvg [data-mk],.grip"))return;
  swipeT={el:sh,y:e.touches[0].clientY,t:Date.now(),dy:0,on:false,top:sh.scrollTop<=0,head:!!e.target.closest(".sheet-head")};
},{passive:true});
document.addEventListener("touchmove",e=>{
  const s=swipeT;if(!s)return;
  const dy=e.touches[0].clientY-s.y;
  if(!s.on){
    if(Math.abs(dy)<SWIPE.start)return;
    if(!swipeCanStart(dy,s.head,s.top?s.el.scrollTop:1)){swipeT=null;return;} // omhoog of midden in de inhoud: gewoon scrollen
    s.on=true;s.el.classList.add("dragging");s.y=e.touches[0].clientY;s.t=Date.now();
  }
  e.preventDefault();s.dy=Math.max(0,e.touches[0].clientY-s.y);
  s.el.style.transform=`translateY(${s.dy}px)`;
},{passive:false});
function swipeEnd(){
  const s=swipeT;swipeT=null;if(!s||!s.on)return;
  s.el.classList.remove("dragging");
  if(swipeCloses(s.dy,Date.now()-s.t)){swipeClose();return;}
  s.el.classList.add("settle");s.el.style.transform="";setTimeout(()=>s.el.classList.remove("settle"),220);
}
document.addEventListener("touchend",swipeEnd,{passive:true});
// Kop compacter zodra je in een venster scrollt (met marge, zodat hij niet heen en weer springt)
document.addEventListener("scroll",e=>{const s=e.target;if(!s.classList||!s.classList.contains("sheet"))return;
  const y=s.scrollTop,on=s.classList.contains("scrolled");if(!on&&y>24)s.classList.add("scrolled");else if(on&&y<4)s.classList.remove("scrolled");},true);
document.addEventListener("touchcancel",swipeEnd,{passive:true});

/* ===== Voorheen play-sheet.js (samengevoegd zodat de upload onder 100 bestanden blijft) ===== */
/* Mijn Caddy - play-sheet.js
   Het scherm van Baan tijdens een ronde: precies één schermhoogte (geen scrollen), de kaart vult alles.
   Onderin zweeft de gele kaart (view-shot.js playCard); de rest zit achter "⋯ Meer" (venster more).
   render.js roept fitPlay aan na het tekenen; map.js past de hole tussen de knoppen bovenin en de gele kaart (data-it/ib). */
function fitPlay(){
  const p=document.getElementById("play");
  document.body.classList.toggle("playing",!!p);
  if(!p)return;
  const tabs=document.querySelector("nav.tabs"); // minimaal 320 px (was 420): op een laag scherm blijft de gele kaart zo boven de onderbalk
  // Bovenrand ten opzichte van de pagina (niet van het scherm): klopt ook als de scrollstand nog niet is bijgewerkt,
  // en ook als de pagina vastgezet is omdat er een paneel openstaat (body.locked schuift dan omhoog met style.top)
  const b=document.body,lk=b.classList.contains("locked")?-(parseFloat(b.style.top)||0):0;
  const top=p.getBoundingClientRect().top-document.documentElement.getBoundingClientRect().top+lk;
  const hgt=Math.max(320,Math.round(window.innerHeight-top-(tabs?tabs.offsetHeight:0)));
  p.style.height=hgt+"px";
  const dock=document.getElementById("pdock"),map=document.getElementById("map"),pt=p.getBoundingClientRect().top;
  // Bovenrand van de vrije kaart: onder het afstandsblok, en onder het pilletje (Volgende tee / Hele hole) als dat er staat
  const tops=[...p.querySelectorAll(".pdist,.pnote,.ptop .backpill")].map(e=>e.getBoundingClientRect().bottom-pt);
  const it=tops.length?Math.round(Math.max(...tops)):100,ib=dock?dock.offsetHeight+16:120;
  p.style.setProperty("--peek",ib+"px");
  const key=[map&&map.clientWidth,hgt,it,ib].join("|");
  if(map){map.dataset.it=it;map.dataset.ib=ib;}
  // De kaart is getekend met de vorige maten? Dan één keer opnieuw tekenen met de goede.
  if(live.playKey!==key){live.playKey=key;if(!live.refitting){live.refitting=true;render();live.refitting=false;}}
}
window.addEventListener("resize",()=>{if(document.getElementById("play")){live.playKey=null;fitPlay();}});
