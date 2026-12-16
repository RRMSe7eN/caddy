/* Mijn Caddy - state.js
   Toestand van de app (tas, ronde, baan, scherm, live-gegevens) en opslag op het apparaat. */
"use strict";
/* ================= State ================= */
let bag=myBag();
let round=newRound(18);
let course=null; // {id,type,name,center,holes:[{ref,par,line,green,len}],feats:[{t,pts}]}
let ui={tab:"baan",dist:140,pin:"mid",lie:"fairway",wdx:0,wdy:0,wind:1,elev:0,temp:15,hole:0,
  planLen:360,planPar:4,armed:null,confirmCourse:false};
const live={pos:null,gpsErr:null,watch:null,wx:null,wxAt:0,wxErr:null,elevMe:null,elevMeAt:null,elevGreen:{},
  search:null,searching:false,loadMsg:null,tap:null,suggest:null};

const LS="caddy.v2";
function loadLocal(){try{const s=storeGet(LS,null);if(s){if(s.bag&&Array.isArray(s.bag.clubs))bag=s.bag;
  // Een tas die al op dit apparaat staat blijft altijd bewaard
  if(!bag.orderV){bag.orderV=1;bag.needsClubSort=true;}
  if(s.round&&Array.isArray(s.round.holes))round=s.round;if(s.ui)Object.assign(ui,uiKeep(s.ui));}
  const c=storeGet(LS+".course",null);if(c&&Array.isArray(c.holes)&&c.v>=2){course=c;
    // Opgeslagen baan: richting van de holes alsnog corrigeren
    if(course.v<8&&Array.isArray(course.feats)&&course.allHoles){
      try{course.flips=storeGet(LS+".flips."+course.type+course.id,null)||{};course.gfix=storeGet(LS+".gfix."+course.type+course.id,null)||{};course.tfix=storeGet(LS+".tfix."+course.type+course.id,null)||{};}catch(e){}
      orientHoles(course.allHoles,course.feats);syncHoles();
      storeSet(LS+".flips."+course.type+course.id,JSON.stringify(course.flips||{}),false);
      if(course.v>=3)course.v=8;storeSet(LS+".course",JSON.stringify(course),false);}}}catch(e){}}
// Tijdelijke schermtoestand (bevestigingen, meldingen, open lijsten) wordt niet bewaard
// Welke ui-velden blijven bewaard na herstart (toelatingslijst). Al het andere in ui is schermtoestand van
// dit moment en verdwijnt bij herladen. Nieuw veld? Zet het in UI_KEEP of UI_TEMP; tests-report.js controleert
// dat elk ui-veld in de code op precies één van de twee lijsten staat.
const UI_KEEP=["tab","hole","backHole","dist","pin","pins","pinsV","lie","wdx","wdy","wind","elev","temp","planLen","planPar",
  "shot","shotClub","lastShot","slagNote","loopSel","courseQ","mapLayers","mapStyle","navStyle","saver","toolMore","toolSides",
  "rangeFrom","rangeTo","rangeMode","beta","trailFine","trendM","trendPick","speakAuto","speakShort","welcomeDone","tourDone","acctEmail","acctStep","plan","viewOnly","tasFold"];
const UI_TEMP=["confirmFar","startMode","startView","armed","ballLie","shotLie","armedRound","confirmCourse","confirmReset","confirmShots","confirmSignOut",
  "confirmFinish","confirmStop","chooser","picking","pickQ","swapMsg","flash","shotMsg",
  "sheet","sheetAnim","panel","panelAnim","histOpen","roundMsg","acctLink","acctMsg","acctBusy","startHcpEdit","summary","toolsOpen","bkTrails"];
const uiKeep=o=>{const k={};UI_KEEP.forEach(n=>{if(o&&o[n]!==undefined)k[n]=o[n];});return k;};
function saveLocal(){try{storeSet(LS,JSON.stringify({bag,round,ui:uiKeep(ui)}),true);}catch(e){}}
function saveCourse(){if(course)storeSet(LS+".course",JSON.stringify(course),true);else storeDel(LS+".course");}
// Bewaren op dit apparaat; is de tas veranderd en ben je ingelogd, dan ook straks naar de cloud (sync.js)
const persist=()=>{saveLocal();if(typeof syncSoon==="function")syncSoon("bag");};

