/* Mijn Caddy - swipe.js
   Vensters (scoreformulier en overlays) omlaag vegen om te sluiten, zoals in iOS-apps. Alleen als het venster
   bovenaan staat (anders scroll je gewoon). Het venster volgt je vinger; ver genoeg of snel genoeg = dicht.
   Sinds 3.22.1 zoals iOS: loslaten voor de helft = terugveren, voorbij de helft = dicht. Een snelle veeg telt mee
   via de "projectie": waar zou het venster uitkomen als het met deze snelheid doorschuift (SWIPE.proj ms).
   Tijdens het trekken wordt de donkere achtergrond lichter. */
"use strict";
const SWIPE={start:8,min:40,half:0.5,proj:300,calm:0.5}; // px voor vegen begint, min. px om te sluiten, deel van de hoogte, ms vooruitkijken, onder calm px/ms = rustig (geen flick)
let swipeT=null;
// Pure beslissing (getest): dy = getrokken px, v = snelheid bij loslaten (px/ms, + = omlaag), h = hoogte van het venster
function swipeCloses(dy,v,h){v=v||0;if(v>0&&v<SWIPE.calm)v=0;return dy>=SWIPE.min&&dy+Math.max(-2,Math.min(3,v))*SWIPE.proj>=h*SWIPE.half;}
// Snelheid uit de laatste ±100 ms van de veeg (niet de hele veeg: rustig trekken en dan loslaten = geen flick)
function swipeVel(pts){const a=pts[pts.length-1];if(!a)return 0;const b=pts.find(p=>a.t-p.t<=100)||a;return a.t>b.t?(a.y-b.y)/(a.t-b.t):0;}
// Pure beslissing (getest, 3.21.0): omlaag vegen sluit vanaf de kop altijd, vanuit de inhoud alleen als het venster bovenaan staat
function swipeCanStart(dy,onHead,scrollTop){return dy>0&&(onHead||scrollTop<=0);}
function swipeClose(){ui.sheet=null;ui.panel=null;live.panelStack=[];render();}
const swipeBg=(s,o)=>{if(s.bg){s.bg.style.opacity=o==null?"":String(o);}};
document.addEventListener("touchstart",e=>{
  const sh=e.target.closest&&e.target.closest(".sheet");swipeT=null;
  if(!sh||e.touches.length>1||e.target.closest("input,textarea,select,.greensvg [data-mk],.grip"))return;
  const bg=sh.previousElementSibling;
  swipeT={el:sh,y:e.touches[0].clientY,t:Date.now(),dy:0,on:false,top:sh.scrollTop<=0,head:!!e.target.closest(".sheet-head"),pts:[],bg:bg&&bg.classList.contains("sheet-bg")?bg:null};
},{passive:true});
document.addEventListener("touchmove",e=>{
  const s=swipeT;if(!s)return;
  const dy=e.touches[0].clientY-s.y;
  if(!s.on){
    if(Math.abs(dy)<SWIPE.start)return;
    if(!swipeCanStart(dy,s.head,s.top?s.el.scrollTop:1)){swipeT=null;return;} // omhoog of midden in de inhoud: gewoon scrollen
    s.on=true;s.el.classList.add("dragging");if(s.bg)s.bg.classList.add("dragging");s.y=e.touches[0].clientY;s.t=Date.now();s.h=s.el.offsetHeight||600;
  }
  e.preventDefault();s.dy=Math.max(0,e.touches[0].clientY-s.y);
  s.el.style.transform=`translateY(${s.dy}px)`;
  const now=Date.now();s.pts.push({y:s.dy,t:now});while(s.pts.length>2&&now-s.pts[0].t>160)s.pts.shift();
  swipeBg(s,Math.max(0.15,1-s.dy/s.h));
},{passive:false});
function swipeEnd(){
  const s=swipeT;swipeT=null;if(!s||!s.on)return;
  s.el.classList.remove("dragging");if(s.bg)s.bg.classList.remove("dragging");
  const el=s.el;el.classList.add("settle");if(s.bg)s.bg.classList.add("settle");
  if(swipeCloses(s.dy,swipeVel(s.pts),s.h)){ // eerst helemaal omlaag schuiven, dan pas weg
    el.style.transform="translateY(100%)";swipeBg(s,0);setTimeout(swipeClose,190);return;}
  el.style.transform="";swipeBg(s,null);setTimeout(()=>{el.classList.remove("settle");if(s.bg)s.bg.classList.remove("settle");},260);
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
