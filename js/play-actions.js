/* Mijn Caddy - play-actions.js
   Knoppen en invoer van fase 2 (lijnen op de kaart, tee, besparingsmodus, notities, naar Baan).
   events.js roept playClick/playInput eerst aan; geven die true terug, dan is de actie afgehandeld. */
"use strict";
function playClick(t){
  const d=t.dataset;
  if(d.layer){const cur=ui.mapLayers==null?"tfa":ui.mapLayers;ui.mapLayers=cur.includes(d.layer)?cur.replace(d.layer,""):cur+d.layer;persist();render();return true;}
  if(d.tee!=null){setTeeAdj(+d.tee===0?0:teeAdj()+ +d.tee);render();return true;}
  if(d.saver){ui.saver=!ui.saver;persist();if(typeof restartGps==="function")restartGps();render();return true;}
  if(d.set==="trendM")ui.trendPick=null; // andere maatstaf: gekozen punt vergeten (de rest doet events.js)
  if(d.goto){ui.tab=d.goto;persist();render();window.scrollTo(0,0);return true;}
  return false;
}
function playInput(el){
  if(el.id==="holeNote"){setHoleNote(curHole(),el.value);return true;}
  return false;
}
function playChange(el){
  // Doelhandicap: bij een nieuw doel onthouden waar je toen stond, voor de voortgangsbalk
  if(el.id==="hcpTarget"){const v=decNum(el.value,-10,54);
    if(v!==bag.hcpTarget){const o=hcpOverview(history,bag.hcp,v,null,null);bag.hcpTarget=v;bag.hcpStart=v==null?null:o.now;}
    persist();render();return true;}
  return false;
}
