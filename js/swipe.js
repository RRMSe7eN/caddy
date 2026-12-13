/* Mijn Caddy - swipe.js
   Vensters (scoreformulier en overlays) omlaag vegen om te sluiten, zoals in iOS-apps. Alleen als het venster
   bovenaan staat (anders scroll je gewoon). Het venster volgt je vinger; ver genoeg of snel genoeg = dicht. */
"use strict";
const SWIPE={start:8,close:90,flick:0.6}; // px voordat vegen begint, px om te sluiten, px/ms voor een snelle veeg
let swipeT=null;
// Pure beslissing (getest): sluiten bij genoeg afstand, of bij een snelle veeg van minstens 30 px
function swipeCloses(dy,ms){return dy>=SWIPE.close||(dy>=30&&dy/Math.max(ms,1)>=SWIPE.flick);}
function swipeClose(){ui.sheet=null;ui.panel=null;render();}
document.addEventListener("touchstart",e=>{
  const sh=e.target.closest&&e.target.closest(".sheet");swipeT=null;
  if(!sh||e.touches.length>1||e.target.closest("input,textarea,select"))return;
  swipeT={el:sh,y:e.touches[0].clientY,t:Date.now(),dy:0,on:false,top:sh.scrollTop<=0};
},{passive:true});
document.addEventListener("touchmove",e=>{
  const s=swipeT;if(!s)return;
  const dy=e.touches[0].clientY-s.y;
  if(!s.on){
    if(Math.abs(dy)<SWIPE.start)return;
    if(dy<0||!s.top||s.el.scrollTop>0){swipeT=null;return;} // omhoog of midden in de inhoud: gewoon scrollen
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
document.addEventListener("touchcancel",swipeEnd,{passive:true});
