/* Mijn Caddy - play-sheet.js
   Het scherm van Baan tijdens een ronde: precies één schermhoogte (geen scrollen), de kaart vult alles.
   Onderin zweeft de gele kaart (view-shot.js playCard); de rest zit achter "⋯ Meer" (venster more).
   render.js roept fitPlay aan na het tekenen; map.js past de hole tussen de knoppen bovenin en de gele kaart (data-it/ib). */
"use strict";
function fitPlay(){
  const p=document.getElementById("play");
  document.body.classList.toggle("playing",!!p);
  if(!p)return;
  const tabs=document.querySelector("nav.tabs");
  const hgt=Math.max(420,Math.round(window.innerHeight-(p.getBoundingClientRect().top+window.scrollY)-(tabs?tabs.offsetHeight:0)));
  p.style.height=hgt+"px";
  const dock=document.getElementById("pdock"),dist=p.querySelector(".pdist,.pnote"),map=document.getElementById("map");
  const it=dist?Math.round(dist.getBoundingClientRect().bottom-p.getBoundingClientRect().top):100,ib=dock?dock.offsetHeight+16:120;
  p.style.setProperty("--peek",ib+"px");
  const key=[map&&map.clientWidth,hgt,it,ib].join("|");
  if(map){map.dataset.it=it;map.dataset.ib=ib;}
  // De kaart is getekend met de vorige maten? Dan één keer opnieuw tekenen met de goede.
  if(live.playKey!==key){live.playKey=key;if(!live.refitting){live.refitting=true;render();live.refitting=false;}}
}
window.addEventListener("resize",()=>{if(document.getElementById("play")){live.playKey=null;fitPlay();}});
