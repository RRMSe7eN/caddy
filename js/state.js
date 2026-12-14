/* Mijn Caddy - state.js
   Toestand van de app (tas, ronde, baan, scherm, live-gegevens) en opslag op het apparaat. */
"use strict";
/* ================= State ================= */
let bag=myBag();
let round=newRound(18);
let course=null; // {id,type,name,center,holes:[{ref,par,line,green,len}],feats:[{t,pts}]}
let ui={tab:"baan",dist:140,pin:"mid",lie:"fairway",wdx:0,wdy:0,wind:1,elev:0,temp:15,hole:0,
  planLen:360,planPar:4,armed:null,confirmNew:false,confirmCourse:false};
const live={pos:null,gpsErr:null,watch:null,wx:null,wxAt:0,wxErr:null,elevMe:null,elevMeAt:null,elevGreen:{},
  search:null,searching:false,loadMsg:null,tap:null,suggest:null};

const LS="caddy.v2";
function loadLocal(){try{const s=JSON.parse(localStorage.getItem(LS)||"null");if(s){if(s.bag&&Array.isArray(s.bag.clubs))bag=s.bag;
  // Een tas die al op dit apparaat staat blijft altijd bewaard
  if(!bag.orderV){bag.orderV=1;bag.needsClubSort=true;}
  if(s.round&&Array.isArray(s.round.holes))round=s.round;if(s.ui)Object.assign(ui,s.ui,{armed:null,confirmNew:false,confirmCourse:false});}
  const c=JSON.parse(localStorage.getItem(LS+".course")||"null");if(c&&Array.isArray(c.holes)&&c.v>=2){course=c;
    // Opgeslagen baan: richting van de holes alsnog corrigeren
    if(course.v<8&&Array.isArray(course.feats)&&course.allHoles){
      try{course.flips=JSON.parse(localStorage.getItem(LS+".flips."+course.type+course.id)||"null")||{};course.gfix=JSON.parse(localStorage.getItem(LS+".gfix."+course.type+course.id)||"null")||{};course.tfix=JSON.parse(localStorage.getItem(LS+".tfix."+course.type+course.id)||"null")||{};}catch(e){}
      orientHoles(course.allHoles,course.feats);syncHoles();
      try{localStorage.setItem(LS+".flips."+course.type+course.id,JSON.stringify(course.flips||{}));}catch(e){}
      if(course.v>=3)course.v=8;try{localStorage.setItem(LS+".course",JSON.stringify(course));}catch(e){}}}}catch(e){}}
// Tijdelijke schermtoestand (bevestigingen, meldingen, open lijsten) wordt niet bewaard
function saveLocal(){try{const {toolsOpen,summary,armedForget,armed,confirmNew,confirmCourse,chooser,picking,pickQ,swapMsg,flash,brandFor,brandQ,confirmReset,backupOpen,shotMsg,confirmShots,sheet,sheetAnim,panel,panelAnim,histOpen,armedRound,roundMsg,acctLink,acctMsg,acctBusy,confirmSignOut,startHcpEdit,confirmFinish,confirmStop,...keep}=ui;storeSet(LS,JSON.stringify({bag,round,ui:keep}),true);}catch(e){}}
function saveCourse(){if(course)storeSet(LS+".course",JSON.stringify(course),true);else storeDel(LS+".course");}
// Bewaren op dit apparaat; is de tas veranderd en ben je ingelogd, dan ook straks naar de cloud (sync.js)
const persist=()=>{saveLocal();if(typeof syncSoon==="function")syncSoon("bag");};

