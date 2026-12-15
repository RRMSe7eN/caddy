/* Mijn Caddy - round-flow.js
   Een ronde afronden of stoppen. Afronden = bewaren bij Eerdere rondes en de samenvatting tonen (ook vanaf de
   laatste hole op Baan). Stoppen = eventueel bewaren tot zover en terug naar het startscherm van Baan.
   Daarna kiest Baan opnieuw de holes (course.picked=false); een baan zonder holes blijft gewoon open. */
"use strict";
const roundRunning=()=>!!(course&&course.picked&&course.holes&&course.holes.length);
function leaveRound(){
  if(course&&course.allHoles&&course.allHoles.length)course.picked=false;
  ui.backHole=null;ui.shot=null;ui.confirmFinish=false;ui.confirmStop=false;
  if(typeof saveCourse==="function")saveCourse();
}
function finishRoundNow(){
  if(archiveRound()){ui.roundMsg="Ronde afgerond en opgeslagen bij Eerdere rondes.";ui.summary=true;}
  leaveRound();ui.tab="ronde";persist();render();window.scrollTo(0,0);
}
function stopRound(save){
  if(save&&archiveRound())ui.roundMsg="Ronde opgeslagen bij Eerdere rondes.";else ui.roundMsg=null;
  round=freshRound();ui.hole=0;leaveRound();ui.tab="baan";persist();render();window.scrollTo(0,0);
}
// Knoppen onderaan Ronde (play-actions.js roept dit aan)
function roundFlowClick(a){
  if(a==="finishAsk"){ui.confirmFinish=true;ui.confirmStop=false;render();return true;}
  if(a==="finishYes"){finishRoundNow();return true;}
  if(a==="finishGo"){ui.tab="ronde";ui.confirmFinish=true;ui.confirmStop=false;render();window.scrollTo(0,0);return true;} // vanaf Baan, laatste hole
  if(a==="stopAsk"){ui.confirmStop=true;ui.confirmFinish=false;render();return true;}
  if(a==="stopSave"){stopRound(true);return true;}
  if(a==="stopDrop"){stopRound(false);return true;}
  if(a==="flowNo"){ui.confirmFinish=false;ui.confirmStop=false;render();return true;}
  return false;
}
// Het blok met Afronden en Stoppen (met bevestiging)
function roundActions(played,n){
  if(!roundRunning())return played?`<section class="card"><div class="small">${ui.roundMsg?`✓ ${esc(ui.roundMsg)} `:""}Start een nieuwe ronde op <b>Baan</b>.</div></section>`:"";
  const box=(q,btns)=>`<section class="card"><div class="confirm" style="flex-direction:column;align-items:stretch"><span>${q}</span>${btns}<button class="btn ghost" type="button" data-act="flowNo">Annuleren</button></div></section>`;
  const left=n-played;
  if(ui.confirmFinish)return box(`Ronde afronden en opslaan?${left?` Nog ${left} hole${left>1?"s":""} zonder score; die tellen niet mee.`:""}`,`<button class="btn" type="button" data-act="finishYes">Afronden en opslaan</button>`);
  if(ui.confirmStop)return box(played?`Ronde stoppen? Kies je Stoppen zonder opslaan, dan ben je de scores van ${played} hole${played>1?"s":""} kwijt.`:"Ronde stoppen?",played?`<button class="btn" type="button" data-act="stopSave">Opslaan tot hier (${played} hole${played>1?"s":""})</button><button class="btn warn" type="button" data-act="stopDrop">Stoppen zonder opslaan</button>`:`<button class="btn warn" type="button" data-act="stopDrop">Stoppen</button>`);
  return`<section class="card" id="roundend"><div class="row">${played?`<button class="btn" type="button" data-act="finishAsk" style="flex:1">Ronde afronden</button>`:""}<button class="btn ghost" type="button" data-act="stopAsk" style="flex:1">Ronde stoppen</button></div>${trailPts().length>1?`<button type="button" class="linkbtn" data-panel="strava">Route tot nu naar Strava ›</button>`:""}</section>`;
}
// Na de laatste hole: meteen afronden, of eerst vragen als er nog holes zonder score zijn
function finishOrAsk(){
  if(round.holes.some(h=>h.score==null)){ui.tab="ronde";ui.confirmFinish=true;ui.confirmStop=false;persist();render();window.scrollTo(0,0);}
  else finishRoundNow();
}
