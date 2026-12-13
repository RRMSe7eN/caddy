/* Mijn Caddy - play-sheet.js
   Het scherm van Baan tijdens een ronde: precies één schermhoogte (geen scrollen), de kaart erachter,
   het onderpaneel dat je omhoog veegt voor meer en omlaag voor minder (ui.playOpen).
   render.js roept fitPlay aan na het tekenen; map.js gebruikt de randen (data-it/data-ib) om de hole
   tussen de knoppen bovenin en het paneel onderin te passen. */
"use strict";
let playTouch=null;
function fitPlay(){
  const p=document.getElementById("play");
  document.body.classList.toggle("playing",!!p);
  if(!p)return;
  const tabs=document.querySelector("nav.tabs");
  const hgt=Math.max(420,Math.round(window.innerHeight-(p.getBoundingClientRect().top+window.scrollY)-(tabs?tabs.offsetHeight:0)));
  p.style.height=hgt+"px";
  const sh=document.getElementById("psheet"),dist=p.querySelector(".pdist,.pnote"),map=document.getElementById("map");
  // Hoogte van het dichte paneel onthouden; open blijft de kaart op dezelfde plek staan
  if(sh&&!ui.playOpen)live.peek=sh.offsetHeight;
  const it=dist?Math.round(dist.getBoundingClientRect().bottom-p.getBoundingClientRect().top):100,ib=live.peek||200;
  p.style.setProperty("--peek",ib+"px");
  const key=[map&&map.clientWidth,hgt,it,ib].join("|");
  if(map){map.dataset.it=it;map.dataset.ib=ib;}
  // De kaart is getekend met de vorige maten? Dan één keer opnieuw tekenen met de goede.
  if(live.playKey!==key){live.playKey=key;if(!live.refitting){live.refitting=true;render();live.refitting=false;}}
  if(sh&&!sh.dataset.bound){sh.dataset.bound="1";
    sh.addEventListener("touchstart",e=>{playTouch=e.touches[0].clientY;},{passive:true});
    sh.addEventListener("touchend",e=>{
      if(playTouch==null)return;const dy=e.changedTouches[0].clientY-playTouch;playTouch=null;
      const sc=sh.querySelector(".pscroll");
      if(dy<-40&&!ui.playOpen)playSheet(true);
      else if(dy>40&&ui.playOpen&&(!sc||sc.scrollTop<=0))playSheet(false);
    },{passive:true});
  }
}
function playSheet(open){ui.playOpen=open==null?!ui.playOpen:open;persist();render();}
window.addEventListener("resize",()=>{if(document.getElementById("play")){live.playKey=null;fitPlay();}});
