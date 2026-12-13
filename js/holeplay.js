/* Mijn Caddy - holeplay.js
   Slagen en score per hole tijdens de ronde (pure logica, zonder scherm).
   Score van een hole = slagen naar de green (gemeten of zelf geteld) + putts + strafslagen.
   Gemeten slagen staan in round.holes[i].shots; GPS-metingen zijn een voorstel, de golfer kan alles corrigeren. */
"use strict";
const holeShots=i=>{const h=round.holes[i];return h&&Array.isArray(h.shots)?h.shots:[];};
// Gemeten slag toevoegen aan de ronde. Dezelfde slag (zelfde starttijd) nooit twee keer.
function addRoundShot(i,s){
  const h=round.holes[i];if(!h)return null;
  h.shots=Array.isArray(h.shots)?h.shots:[];
  if(h.shots.some(x=>x.t===s.t))return null;
  const shot={t:s.t,club:s.club,name:s.name,d:s.d,q:s.q};
  h.shots.push(shot);
  return shot;
}
function removeRoundShot(i,t){const h=round.holes[i];if(!h||!Array.isArray(h.shots))return;h.shots=h.shots.filter(x=>x.t!==t);}
// Nummer van de volgende slag op deze hole (voor "Slag 2", "Slag 3" …)
const nextShotNo=i=>holeShots(i).length+1;
// Uitgangspunt voor het afronden van een hole. Putts worden niet aangenomen: die vul je zelf in.
function sheetStart(i,to){
  const h=round.holes[i]||{};const n=holeShots(i).length;
  if(h.score!=null){const putts=h.putts!=null?h.putts:0,pen=h.pen||0;
    return{from:i,to,shots:Math.max(0,h.score-putts-pen),putts:h.putts!=null?h.putts:null,pen,fw:h.fw||null,measured:n};}
  return{from:i,to,shots:n||null,putts:null,pen:0,fw:h.fw||null,measured:n};
}
// Totaal van het formulier; null zolang slagen of putts nog niet bekend zijn
const sheetTotal=s=>s&&s.shots!=null&&s.putts!=null?s.shots+s.putts+(s.pen||0):null;
// Kies je direct een totaalscore, dan passen we het aantal slagen naar de green aan (putts en straf blijven).
// Zijn de putts nog niet ingevuld, dan onthouden we het totaal tot je de putts kiest (we gokken geen putts).
function sheetSetTotal(s,v){
  if(s.putts==null){s.want=v;return s;}
  s.want=null;s.shots=Math.max(0,v-s.putts-(s.pen||0));return s;
}
// Een veld van het formulier aanpassen (slagen, putts, strafslagen) binnen redelijke grenzen
function sheetSet(s,k,v){
  if(k==="score")return sheetSetTotal(s,v);
  if(k==="putts"){s.putts=Math.max(0,Math.min(10,v));if(s.want!=null)sheetSetTotal(s,s.want);}
  else if(k==="shots"){s.shots=Math.max(0,Math.min(15,v));s.want=null;}
  else if(k==="pen")s.pen=Math.max(0,Math.min(10,v));
  return s;
}
// Opslaan in de ronde: score is altijd slagen + putts + straf
function sheetApply(s){
  const h=round.holes[s.from];const tot=sheetTotal(s);if(!h||tot==null||tot<1)return false;
  h.score=tot;h.putts=s.putts;h.pen=s.pen||0;if(h.par>3)h.fw=s.fw;
  return true;
}
