/* Mijn Caddy - play-sheet.js
   Het scherm van Baan tijdens een ronde: precies één schermhoogte (geen scrollen), de kaart erachter, en het
   onderpaneel in drie standen (ui.playSnap): 0 = omlaag (alleen greep en één regel, kaart bijna vol beeld),
   1 = half (advies en knoppen), 2 = omhoog (plan, ligging, tips). Het paneel volgt je vinger bij vegen.
   render.js roept fitPlay aan na het tekenen; map.js past de hole tussen de knoppen bovenin en het paneel (data-it/ib). */
"use strict";
let playTouch=null;
const playSnapNow=()=>ui.playSnap==null?(ui.playOpen?2:1):ui.playSnap;
// Pure beslissing (getest): waar het paneel heen gaat na een veeg van dy px (negatief = omhoog)
function snapAfter(snap,dy){
  if(Math.abs(dy)<40)return snap;
  const steps=Math.abs(dy)>220?2:1;
  return Math.max(0,Math.min(2,snap+(dy<0?steps:-steps)));
}
function fitPlay(){
  const p=document.getElementById("play");
  document.body.classList.toggle("playing",!!p);
  if(!p)return;
  const tabs=document.querySelector("nav.tabs");
  const hgt=Math.max(420,Math.round(window.innerHeight-(p.getBoundingClientRect().top+window.scrollY)-(tabs?tabs.offsetHeight:0)));
  p.style.height=hgt+"px";
  const sh=document.getElementById("psheet"),dist=p.querySelector(".pdist,.pnote"),map=document.getElementById("map"),snap=playSnapNow();
  // Hoogte van het paneel onthouden; open (stand 2) blijft de kaart staan zoals bij half
  if(sh&&snap<2)live.peek=sh.offsetHeight;
  if(sh&&snap===1)live.peekHalf=sh.offsetHeight;
  const it=dist?Math.round(dist.getBoundingClientRect().bottom-p.getBoundingClientRect().top):100,ib=(snap===2?live.peekHalf:live.peek)||200;
  p.style.setProperty("--peek",ib+"px");
  const key=[map&&map.clientWidth,hgt,it,ib].join("|");
  if(map){map.dataset.it=it;map.dataset.ib=ib;}
  // De kaart is getekend met de vorige maten? Dan één keer opnieuw tekenen met de goede.
  if(live.playKey!==key){live.playKey=key;if(!live.refitting){live.refitting=true;render();live.refitting=false;}}
  if(sh&&!sh.dataset.bound){sh.dataset.bound="1";bindPlaySwipe(sh);}
}
// Vegen: omlaag mag als je bovenaan de inhoud staat (of aan de greep trekt), omhoog zolang het paneel nog niet open is
function bindPlaySwipe(sh){
  sh.addEventListener("touchstart",e=>{
    if(e.touches.length>1||e.target.closest("select,input"))return;
    const sc=sh.querySelector(".pscroll");
    playTouch={y:e.touches[0].clientY,h:sh.offsetHeight,on:false,dy:0,grab:!!e.target.closest(".grab,.plow"),top:!sc||sc.scrollTop<=0};
  },{passive:true});
  sh.addEventListener("touchmove",e=>{
    const s=playTouch;if(!s)return;
    const dy=e.touches[0].clientY-s.y,snap=playSnapNow();
    if(!s.on){
      if(Math.abs(dy)<8)return;
      const ok=dy>0?snap>0&&(s.grab||s.top):snap<2;
      if(!ok){playTouch=null;return;}
      s.on=true;sh.classList.add("dragging");
    }
    e.preventDefault();s.dy=dy;
    const max=sh.parentNode.clientHeight*0.78;
    if(dy<0)sh.style.height=Math.min(max,s.h-dy)+"px";else sh.style.transform=`translateY(${Math.min(dy,s.h-24)}px)`;
  },{passive:false});
  const end=()=>{
    const s=playTouch;playTouch=null;if(!s||!s.on)return;
    sh.classList.remove("dragging");sh.style.height="";sh.style.transform="";
    const to=snapAfter(playSnapNow(),s.dy);
    if(to!==playSnapNow())playSnapTo(to);
  };
  sh.addEventListener("touchend",end,{passive:true});sh.addEventListener("touchcancel",end,{passive:true});
}
function playSnapTo(n){ui.playSnap=n;ui.playOpen=n===2;persist();render();}
// Tik op de greep: omlaag → half → open → half
function playSheet(open){
  if(open!=null){playSnapTo(open?2:1);return;}
  const s=playSnapNow();playSnapTo(s===1?2:1);
}
window.addEventListener("resize",()=>{if(document.getElementById("play")){live.playKey=null;fitPlay();}});
