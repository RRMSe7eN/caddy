/* Mijn Caddy - holepick.js
   Een andere hole bekijken. Tik op het holenummer op Baan: er schuift een overlay met alle holes omhoog (overlay.js).
   Kies je er een, dan onthoudt de app de hole waar je was (ui.backHole). Zolang je kijkt, staat er een balk
   "Je bekijkt hole 12 · Terug naar hole 7"; de pijlen bladeren dan alleen (zonder om je score te vragen).
   Kom je zelf weer op die hole, of neem je de GPS-suggestie over, dan verdwijnt de balk. */
"use strict";
function holeNoOf(i){const h=course&&course.holes[i];return h?(h.lap===2?(course.startPos||1)+i:h.no):i+1;}
function holeCount(){return course&&course.holes.length?course.holes.length:round.holes.length;}
// Het raster met holes (open na een tik op het nummer)
function holePickHtml(){
  const home=ui.backHole!=null?ui.backHole:ui.hole;
  const btns=Array.from({length:holeCount()},(_,i)=>{const rh=round.holes[i],done=rh&&rh.score!=null;
    return`<button type="button" data-gohole="${i}" class="${i===ui.hole?"cur":""}${done?" done":""}" aria-label="Hole ${esc(holeNoOf(i))}${i===home?" (hier ben je)":""}">${esc(holeNoOf(i))}${i===home?"<i>●</i>":""}</button>`;}).join("");
  return`<div class="holepickgrid" role="group" aria-label="Kies een hole">${btns}</div>
    <div class="small" style="text-align:center">● = de hole waar je bent. Groen = al gespeeld.</div>`;
}
// De balk om terug te gaan
function backHoleHtml(){
  if(ui.backHole==null||ui.backHole===ui.hole||ui.backHole>=holeCount())return"";
  return`<div class="backhole"><span>Je bekijkt hole <b>${esc(holeNoOf(ui.hole))}</b></span>
    <button type="button" class="btn" data-act="backHole">↩ Terug naar hole ${esc(holeNoOf(ui.backHole))}</button></div>`;
}
// Klikken: true = afgehandeld
function holePickClick(t){
  const d=t.dataset;
  if(d.act==="pickHoles"){openPanel("holes");return true;}
  if(d.gohole!=null){const i=+d.gohole; // eigen naam: data-pick is de clublijst (Tas)
    if(ui.backHole==null&&i!==ui.hole)ui.backHole=ui.hole;
    ui.panel=null;setHole(i);if(i===ui.backHole)ui.backHole=null;persist();render();window.scrollTo(0,0);return true;}
  if(d.act==="backHole"){const b=ui.backHole;ui.backHole=null;if(b!=null)setHole(b);persist();render();window.scrollTo(0,0);return true;}
  // Tijdens het kijken bladeren de pijlen alleen
  if(ui.backHole!=null&&(d.act==="prevHole"||d.act==="nextHole")){
    setHole(ui.hole+(d.act==="nextHole"?1:-1));if(ui.hole===ui.backHole)ui.backHole=null;persist();render();return true;}
  if(d.act==="takeSuggest"||d.act==="finishRound")ui.backHole=null; // events.js doet de rest
  return false;
}
