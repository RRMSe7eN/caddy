/* Mijn Caddy - events.js
   Alle knoppen en invoer: wat er gebeurt als je tikt of typt. Rekenwerk staat in de andere bestanden;
   hier wordt alleen de toestand aangepast en het scherm opnieuw getekend. */
"use strict";
// Naar een volgende hole (of ronde afronden): heeft de huidige hole nog geen score, vraag die dan eerst
function goToHole(to){
  const cur=round.holes[Math.min(ui.hole,round.holes.length-1)];
  if(cur&&cur.score==null&&ui.tab!=="ronde"){openSheet(ui.hole,to);return;}
  ui.sheet=null;
  if(to==null){finishOrAsk();return;} // round-flow.js
  setHole(to);render();window.scrollTo(0,0);
}
// Hole afronden: formulier met de gemeten slagen; je vult putts en eventuele strafslagen in (holeplay.js)
function openSheet(i,to){ui.sheet=sheetStart(i,to);ui.sheetAnim=true;render();}
const nextIdx=()=>ui.hole>=round.holes.length-1?null:ui.hole+1;
function saveSheet(){
  const s=ui.sheet;if(!s)return;const ok=sheetApply(s); // eigen score
  const gd=gameDraftApply(s); // flightscores van deze hole (view-game.js)
  if(!ok&&!(gd&&s.to==="stay"))return;
  if(ok)scoreToast(s.from); // toast.js
  persist();
  const to=s.to;ui.sheet=null;
  if(to==="stay"){render();return;} // vanaf de scorekaart (Ronde): alleen opslaan
  // Laatste hole: ronde afronden, bewaren bij Eerdere rondes en de samenvatting tonen
  if(to==null){finishOrAsk();return;} // round-flow.js
  setHole(to);render();window.scrollTo(0,0);
}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&ui.sheet){ui.sheet=null;render();}});
// Als je stilstaat stuurt de iPhone weinig nieuwe posities; daarom elke 4 s even controleren
setInterval(()=>{if(ui.shot&&live.pos&&!live.prompt){shotWatch();if(live.prompt)render();else softRender();}},4000);
/* ================= Interactie ================= */
document.querySelector("nav.tabs").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(!b)return;ui.tab=b.dataset.tab;ui.armed=null;ui.picking=null;ui.pickQ="";ui.swapMsg=null;persist();render();window.scrollTo(0,0);});
view.addEventListener("click",e=>{live.inTap=true;try{onViewClick(e);}finally{live.inTap=false;}});
function onViewClick(e){
  // Rijtje knoppen open (map-tools.js)? Een tik op de kaart klapt het alleen dicht
  if(ui.toolsOpen&&!e.target.closest(".ptools")){ui.toolsOpen=false;if(e.target.closest("#mapsvg")){render();return;}}
  if(e.target.closest("#mapsvg")){mapTap(e);return;}
  {const gsv=e.target.closest(".greensvg.tap");if(gsv){greenTap(e,gsv);return;}} // view-green.js: vlag of bal op de green
  if(e.target.closest(".pc-txt")){openPanel("more");return;} // tik op het advies in de gele balk = Uitleg (view-shot.js)
  {const pt=e.target.closest("[data-pt]");if(pt){ui.trendPick=ui.trendPick===+pt.dataset.pt?null:+pt.dataset.pt;render();return;}}
  if(e.target.classList.contains("sheet-bg")){ui.sheet=null;ui.panel=null;live.panelStack=[];render();return;}
  const btn=e.target.closest("button");if(!btn||btn.disabled)return;
  if(btn.getAttribute("aria-disabled")==="true"){if(btn.dataset.why)toast(t(btn.dataset.why),{kind:"info",sub:btn.dataset.whysub?t(btn.dataset.whysub):""});return;} // grijs: zeg waarom (util.js offAttr)
  if(playClick(btn))return; // fase 2: play-actions.js
  if(btn.dataset.hist){ui.histOpen=ui.histOpen===btn.dataset.hist?null:btn.dataset.hist;ui.armedRound=null;render();return;}
  if(btn.dataset.delround){const id=btn.dataset.delround;if(ui.armedRound===id){deleteRound(id);ui.armedRound=null;ui.histOpen=null;}else ui.armedRound=id;render();return;}
  if(btn.dataset.sheet&&ui.sheet){const k=btn.dataset.sheet,v=btn.dataset.val;if(k==="fw")ui.sheet.fw=ui.sheet.fw===v?null:v;else sheetSet(ui.sheet,k,+v);render();return;}
  // Gemeten slag weghalen (bijv. een dubbele of foute meting); telde het formulier precies de metingen, dan telt het mee terug
  if(btn.dataset.delshot&&ui.sheet){const s=ui.sheet,n0=holeShots(s.from).length;removeRoundShot(s.from,+btn.dataset.delshot);
    s.measured=holeShots(s.from).length;if(s.shots===n0)s.shots=s.measured||null;persist();render();return;}
  if(btn.dataset.loop!=null){ui.loopSel=[btn.dataset.loop];persist();render();return;}
  if(btn.dataset.course){const c=live.search&&live.search[+btn.dataset.course];if(c)openCourseInfo(c,true);return;} // eerst het baanblad (view-course.js)
  if(btn.dataset.act==="cinfoPick"){const c=live.cinfo;closePanel();if(c){ui.chooser=false;loadCourse(c);}return;}
  if(btn.dataset.cstar){const n=+btn.dataset.cstar,cur=((bag.reviews||{})[courseKey(live.cinfo)]||{}).s;setReview(live.cinfo,n===cur?0:n,null);
    document.querySelectorAll("[data-cstar]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.cstar<=(n===cur?0:n)));return;}
  if(btn.dataset.step){ui.dist=clampInt(ui.dist+ +btn.dataset.step,1,600,140);persist();render();return;}
  if(btn.dataset.skin){setSkin(btn.dataset.skin);render();return;}
  if(btn.dataset.theme){setTheme(btn.dataset.theme);render();return;} // skins.js
  // Opgeslagen baan verwijderen: meteen weg, met "Ongedaan maken" in de melding (toast.js)
  if(btn.dataset.forget){const id=btn.dataset.forget,c=savedCourses().find(x=>x.id===id),keys=[LS+".c8."+id,LS+".slope."+id],snap=keys.map(k=>[k,storeLS().getItem(k)]);
    if(forgetCourse(id)){render();toast(t("msg.courseDel",{name:c?c.name:t("nav.course")}),{undo:()=>{snap.forEach(([k,v])=>{if(v!=null)storeLS().setItem(k,v);});render();}});}return;}
  if(btn.dataset.set){
    const k=btn.dataset.set,v=btn.dataset.val,h=round.holes[Math.min(ui.hole,round.holes.length-1)];
    if(k==="par")h.par=+v;
    else if(k==="fw")h.fw=h.fw===v?null:v;
    else if(k==="wind"||k==="planPar")ui[k]=+v;
    else if(k==="loop2"){const p=(ui.loopSel||[])[0];ui.loopSel=v===p?[p]:[p,v];}
    else ui[k]=v;
    if(k==="lie")ui.shotLie=v; // zelf gekozen: geldt ook voor je volgende gemeten slag (bag.js)
    persist();render();return;
  }
  if(btn.dataset.wind){const[x,y]=btn.dataset.wind.split(",").map(Number);ui.wdx=x;ui.wdy=y;persist();render();return;}
  if(btn.dataset.hole){openSheet(+btn.dataset.hole,"stay");return;} // Ronde: score van een hole bekijken of wijzigen; Baan blijft op je hole
  if(btn.dataset.inc){
    const[f,d]=btn.dataset.inc.split(":");const h=round.holes[Math.min(ui.hole,round.holes.length-1)];
    // Strafslag erbij/eraf telt ook mee in de score (score = slagen + putts + straf)
    if(f==="pen"){const p=Math.max(0,Math.min(10,(h.pen||0)+ +d)),dd=p-(h.pen||0);h.pen=p;if(h.score!=null)h.score=Math.max(1,h.score+dd);persist();render();return;}
    if(h[f]==null)h[f]=f==="score"?h.par:2;else h[f]=Math.max(f==="score"?1:0,Math.min(15,h[f]+ +d));
    if(f==="putts"&&h.score!=null&&h.putts>h.score)h.score=h.putts;
    persist();render();return;
  }
  if(btn.dataset.move){const c=bag.clubs.find(x=>x.id===btn.dataset.move);if(c){c.inBag=c.inBag===false;ui.flash=c.id;
      ui.swapMsg=[c.inBag?"tas.nowIn":"tas.nowOut",{club:c.name}];persist();}
    ui.picking=null;render();ui.flash=null;return;}
  if(btn.dataset.setbrand!=null){const c=bag.clubs.find(x=>x.id===ui.picking);if(c){c.brand=btn.dataset.setbrand;ui.flash=c.id;persist();}ui.picking=null;ui.pickQ="";render();ui.flash=null;return;}
  if(btn.dataset.picking){openPicker(ui.picking===btn.dataset.picking?null:btn.dataset.picking);return;}
  if(btn.dataset.pick){applyPick(btn.dataset.pick,false);return;}
  if(btn.dataset.pickcustom){applyPick(ui.pickQ,true);return;}
  if(btn.dataset.del){const id=btn.dataset.del;if(ui.armed===id){bag.clubs=bag.clubs.filter(c=>c.id!==id);ui.armed=null;bag.example=false;persist();}else ui.armed=id;render();return;}
  const a=btn.dataset.act;
  if(a==="nearby")findNearby();
  if(a==="searchName")searchName(document.getElementById("q").value);
  if(a==="gps")startGps();
  const pickLoops=()=>{course.picked=false;if(course.loops.length===1)ui.loopSel=[course.loops[0]];saveCourse();};
  const closeP=()=>{ui.panel=null;live.panelStack=[];}; // vanuit het menu Hole en ronde
  if(a==="chooser"){if(round.holes.some(x=>x.score!=null))ui.confirmCourse="chooser";else{ui.chooser=true;live.search=null;closeP();}render();}
  if(a==="loops"){if(round.holes.some(x=>x.score!=null))ui.confirmCourse="loops";else{pickLoops();closeP();}render();}
  if(a==="chooserYes"){if(ui.confirmCourse==="loops")pickLoops();else{ui.chooser=true;live.search=null;}ui.confirmCourse=false;closeP();render();}
  if(a==="aboutCourse"&&course){openCourseInfo({type:course.type,id:course.id,name:course.name,place:"",km:null},false);return;}
  if(a==="goBaan"){ui.tab="baan";persist();render();window.scrollTo(0,0);return;}
  if(a==="roundEnd"){closeP();ui.tab="ronde";ui.confirmFinish=false;ui.confirmStop=false;render();const el=document.getElementById("roundend");if(el)el.scrollIntoView({block:"center"});}
  if(a==="startHcpEdit"){ui.startHcpEdit=true;render();return;}
  if(a==="startLoops"&&selectedHoles().length){ui.startHcpEdit=false;startRound();render();window.scrollTo(0,0);}
  if(a==="chooserNo"){ui.confirmCourse=false;render();}
  if(a==="chooserBack"){ui.chooser=false;render();}
  if(a==="takeSuggest"&&live.suggest!=null){goToHole(live.suggest);}
  if(a==="finishRound"){goToHole(null);}
  if(a==="sheetSave"){saveSheet();}
  if(a==="sheetClear"&&ui.sheet){const h=round.holes[ui.sheet.from];const old=h?{score:h.score,putts:h.putts,pen:h.pen,fw:h.fw}:null;if(h){h.score=null;h.putts=null;h.pen=0;h.fw=null;}ui.sheet=null;persist();render();
    toast(t("msg.scoreCleared"),{undo:old?()=>{Object.assign(h,old);persist();render();}:null});} // Herstel zet hem terug
  if(a==="sheetSkip"){const to=ui.sheet&&ui.sheet.to;ui.sheet=null;if(to==null){ui.tab="ronde";persist();render();window.scrollTo(0,0);}else{setHole(to);render();window.scrollTo(0,0);}}
  if(a==="sheetClose"){ui.sheet=null;render();}
  if(a==="holeDone")openSheet(ui.hole,nextIdx());
  if(a==="mapFit"){if(!live.mapView&&live.peekTee!==mapKey()){toast(t("bt.fitAlready"),{kind:"info"});return;}live.mapView=live.peekTee=null;render();}
  if(a==="peekTee"){live.peekTee=mapKey();live.mapView=null;render();} // volgende tee in beeld (holeplay.js) // alleen het beeld, verder niets
  if(a==="summaryClose"){ui.summary=false;render();}
  if(a==="clearTap"){const was=live.tap;live.tap=null;render();toast(t("bt.pointDeleted"),{undo:()=>{live.tap=was;render();}});}
  if(a==="wxTap"){openPanel("wx");ensureWeather();} // weervenster (view-baan.js); ververst als het weer ouder is dan 10 min
  if(a==="wxRefresh"){wxTap();} // live.js (weer verversen)
  // Account (inloggen met e-maillink) en synchroniseren
  if(a==="sendLink")acctSend();
  if(a==="linkLogin")acctLogin();
  if(a==="acctBack"){ui.acctStep=null;ui.acctMsg=null;ui.acctLink="";persist();render();}
  if(a==="syncNow")syncNow(); // knop: altijd ophalen en samenvoegen
  if(a==="syncChoice")syncChoose(btn.dataset.v); // sync.js: keuze na inloggen
  if(a==="switchChoice")switchChoose(btn.dataset.v); // account.js: ander account dan de vorige keer
  if(a==="signOutWipe")signOutWipe();
  if(a==="repOpen")openReport(btn.dataset.v);if(a==="repShare"||a==="repCopy")reportSend(a==="repShare"?"share":"copy"); // view-settings.js
  if((a==="repKind"||a==="repErrs")&&live.report){if(a==="repKind")live.report.kind=btn.dataset.v;else live.report.errs=!live.report.errs;render();}
  if(a==="welcomeDone"||a==="welcomeTas"){ui.welcomeDone=true;if(a==="welcomeTas")ui.tab="tas";persist();render();} // view-settings.js
  if(/^priv/.test(a||""))privClick(a); // account.js: wissen en account verwijderen
  if(a==="undoCloudBag")undoCloudBag(); // sync.js: vorige tas terug
  if(a==="signOut"){ui.confirmSignOut=true;render();}
  if(a==="signOutNo"){ui.confirmSignOut=false;render();}
  if(a==="signOutYes"){signOut();forgetCloud();ui.confirmSignOut=false;ui.acctStep=null;live.sync=null;ui.acctMsg={t:t("msg.signedOut")};render();}
  if(a==="shotStart")startShot();
  if(a==="shotGood")recordShot("good");
  if(a==="shotBad")recordShot("bad");
  if(a==="shotNo"){live.prompt=false;ui.ballLie=null;render();}
  if(a==="shotHere"){if(me()){live.askedAt=me();live.prompt=true;}render();}
  if(a==="shotCancel"){ui.shot=null;live.prompt=false;live.askedAt=null;persist();render();}
  if(a==="applyBagAdvice"){const adv=bagAdvice();if(adv){bag.clubs.forEach(c=>{c.inBag=adv.keepIds.has(c.id);});ui.swapMsg=["tas.applied",{course:course.name,n:adv.take.length}];persist();render();window.scrollTo(0,0);}}
  if(a==="autoLearn"){bag.autoLearn=bag.autoLearn===false;persist();render();}
  if(a==="clearShots"){if(ui.confirmShots){bag.shots=[];ui.confirmShots=false;persist();}else ui.confirmShots=true;render();}
  if(a==="flipHole"){const h=curHole();const m=h&&course.allHoles&&course.allHoles.find(x=>x.loop===h.loop&&x.no===h.no);if(m){course.flips=course.flips||{};const k=h.loop+"|"+h.no;
      // Onthoud waar de tee moet liggen: het huidige eind wordt de nieuwe tee
      const newTee=m.line[m.line.length-1];course.flips[k]=[rd6(newTee[0]),rd6(newTee[1])];
      orientHoles(course.allHoles,course.feats);
      if(dist(m.line[0],newTee)<1)delete course.flips[k]; // komt overeen met de automatische richting: geen aanpassing nodig
      saveFixes();syncHoles();live.elevGreen={};live.tap=null;saveCourse();ensureElev();render();}}
  if(a==="greenPin"){live.greenPinMode=true;render();return;} // view-green.js: een tik op de green zet nu de vlag
  if(a==="greenBallMode"){live.greenPinMode=false;render();return;} // … of de bal
  if(a==="greenReset"){greenReset();return;} // bal en vlag wissen
  if(a==="placePin"){live.placePin=!live.placePin;live.pinMsg=null;live.placeGreen=false;live.placeTee=false;render();}
  if(a==="clearPin"){const hi=ui.hole,was=pinOf(curHole());setPin(hi,null);live.placePin=false;live.pinMsg=null;render();if(was)toast(t("bt.flagDeleted"),{undo:()=>{setPin(hi,was);render();}});}
  if(a==="placeGreen"){live.placeGreen=!live.placeGreen;live.placeTee=false;live.placePin=false;render();}
  if(a==="placeTee"){live.placeTee=!live.placeTee;live.placeGreen=false;live.placePin=false;render();}
  if(a==="resetTee"){setTeeFix(curHole(),null);render();}
  if(a==="resetGreen"){setGreenFix(curHole(),null);render();}
  if(a==="copyBaan"){copyFromBaan();persist();render();}
  if(a==="addClub"){openPicker("new");}
  if(a==="addClubOut"){openPicker("new-out");}
  if(a==="pickCancel"){ui.picking=null;ui.pickQ="";render();}
  if(a==="sortClub"){bag.manual=false;sortByClub();persist();render();}
  if(a==="sortCarry"){bag.manual=true;sortByCarry();persist();render();}
  if(a==="resetBag"){ui.confirmReset=true;render();}
  if(a==="resetBagNo"){ui.confirmReset=false;render();}
  if(a==="resetBagYes"){const fav=bag.fav;bag=myBag();bag.fav=fav||90;ui.confirmReset=false;ui.swapMsg=["tas.resetDone"];persist();render();window.scrollTo(0,0);}
  if(a==="prevHole"){setHole(ui.hole-1);render();}
  if(a==="nextHole"){goToHole(ui.hole+1);}
  if(a==="copyBackup"){const ta=document.getElementById("backup"),m=document.getElementById("bkMsg");
    const done=()=>{m.textContent=t("msg.copied");toast(t("msg.copied"),{kind:"ok",sub:t("msg.pasteNotes")});};
    try{Plat.copy(ta.value).then(done,()=>{ta.select();m.textContent=t("msg.selected");});}catch(err){ta.select();m.textContent=t("msg.selected");}}
  if(a==="restore"){const m=document.getElementById("bkMsg");
    try{const res=parseBackup(document.getElementById("backup").value);
      bag=res.bag;sortBag();
      if(res.history){roundHistory=res.history;saveHistory();}
      if(res.mine)restoreMine(res.mine);
      persist();render();document.getElementById("bkMsg").textContent=t("msg.bagRestored");}
    catch(err){m.textContent=t("msg.badBackup");}}
}
