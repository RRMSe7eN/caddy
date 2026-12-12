/* Mijn Caddy - main.js
   Opstarten, tekenen van het scherm en alle knoppen/invoer. */
"use strict";
/* ================= Weergave ================= */
const view=document.getElementById("view");
let rq=false;
// Automatisch hertekenen (bij nieuwe GPS-positie, weer, enz.). Niet als je aan het typen bent, als de score-overlay
// openstaat, of op het scherm "Kies je baan": daar verandert GPS niets en zou het je invoer onderbreken.
function softRender(){
  gpsPill();
  if(ui.tab!=="baan"&&ui.tab!=="slag")return;
  if(ui.sheet)return;
  if(ui.tab==="baan"&&(!course||ui.chooser))return;
  const a=document.activeElement;if(a&&view.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;
  if(rq)return;rq=true;requestAnimationFrame(()=>{rq=false;render();});
}
function render(){
  document.querySelectorAll("nav.tabs button").forEach(b=>{if(b.dataset.tab===ui.tab)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});
  const act=document.activeElement,fid=act&&(act.tagName==="INPUT"||act.tagName==="TEXTAREA")&&view.contains(act)?act.id:null;
  const sel=fid&&act.selectionStart!=null?[act.selectionStart,act.selectionEnd]:null;
  if(ui.tab==="plan")ui.tab="slag"; // het tabblad Plan is opgegaan in Baan en Slag
  // Uitgeklapte uitleg (details met data-key) open houden als het scherm opnieuw getekend wordt (bijv. bij een GPS-update)
  const openKeys=new Set([...view.querySelectorAll("details[data-key][open]")].map(d=>d.dataset.key));
  view.innerHTML=({baan:viewBaan,slag:viewSlag,ronde:viewRonde,tas:viewTas}[ui.tab]||viewBaan)()+scoreSheet();
  view.querySelectorAll("details[data-key]").forEach(d=>{if(openKeys.has(d.dataset.key))d.open=true;});
  ui.sheetAnim=false;
  lockScroll(!!ui.sheet);
  if(fid){const n=document.getElementById(fid);if(n){n.focus({preventScroll:true});if(sel)try{n.setSelectionRange(sel[0],sel[1]);}catch(e){}}}
}
// Achtergrond vastzetten zolang de score-overlay openstaat (iPhone: overflow:hidden alleen is niet genoeg)
let lockY=null;
function lockScroll(on){
  if(on&&lockY==null){lockY=window.scrollY;document.body.style.top=(-lockY)+"px";document.body.classList.add("locked");}
  else if(!on&&lockY!=null){document.body.classList.remove("locked");document.body.style.top="";window.scrollTo(0,lockY);lockY=null;}
}
function seg(name,opts,cur){return`<div class="seg" role="group">${opts.map(([v,t])=>`<button type="button" data-set="${name}" data-val="${v}" aria-pressed="${String(v)===String(cur)}">${t}</button>`).join("")}</div>`;}

// Naar een volgende hole (of ronde afronden): heeft de huidige hole nog geen score, vraag die dan eerst
function goToHole(to){
  const cur=round.holes[Math.min(ui.hole,round.holes.length-1)];
  if(cur&&cur.score==null&&ui.tab!=="ronde"){
    const sug=scoreSuggestion(ui.hole);
    ui.sheet={from:ui.hole,to,score:sug?sug.score:null,putts:sug?2:null,fw:cur.fw||null,hint:sug?sug.hint:null};ui.sheetAnim=true;
    render();return;
  }
  ui.sheet=null;
  if(to==null){ui.tab="ronde";persist();render();window.scrollTo(0,0);return;}
  setHole(to);render();window.scrollTo(0,0);
}
function saveSheet(){
  const s=ui.sheet;if(!s||s.score==null)return;
  const h=round.holes[s.from];if(!h)return;
  h.score=s.score;h.putts=s.putts;if(h.par>3)h.fw=s.fw;
  persist();
  const to=s.to;ui.sheet=null;
  // Laatste hole: ronde afronden en meteen bewaren bij Eerdere rondes
  if(to==null){if(archiveRound())ui.roundMsg="Ronde afgerond en bewaard bij Eerdere rondes.";ui.tab="ronde";render();window.scrollTo(0,0);return;}
  setHole(to);render();window.scrollTo(0,0);
}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&ui.sheet){ui.sheet=null;render();}});
// Als je stilstaat stuurt de iPhone weinig nieuwe posities; daarom elke 4 s even controleren
setInterval(()=>{if(ui.shot&&live.pos&&!live.prompt){shotWatch();if(live.prompt)render();else softRender();}},4000);
/* ================= Interactie ================= */
document.querySelector("nav.tabs").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(!b)return;ui.tab=b.dataset.tab;ui.armed=null;ui.picking=null;ui.pickQ="";ui.swapMsg=null;persist();render();window.scrollTo(0,0);});
view.addEventListener("click",e=>{
  if(e.target.closest("#mapsvg")){mapTap(e);return;}
  if(e.target.classList.contains("sheet-bg")){ui.sheet=null;render();return;}
  const t=e.target.closest("button");if(!t||t.disabled)return;
  if(t.dataset.hist){ui.histOpen=ui.histOpen===t.dataset.hist?null:t.dataset.hist;ui.armedRound=null;render();return;}
  if(t.dataset.delround){const id=t.dataset.delround;if(ui.armedRound===id){deleteRound(id);ui.armedRound=null;ui.histOpen=null;}else ui.armedRound=id;render();return;}
  if(t.dataset.sheet&&ui.sheet){const k=t.dataset.sheet,v=t.dataset.val;ui.sheet[k]=k==="fw"?(ui.sheet.fw===v?null:v):+v;
    if(k==="score"&&ui.sheet.putts==null)ui.sheet.putts=2;render();return;}
  if(t.dataset.loop!=null){ui.loopSel=[t.dataset.loop];persist();render();return;}
  if(t.dataset.course){const c=live.search&&live.search[+t.dataset.course];if(c){ui.chooser=false;loadCourse(c);}return;}
  if(t.dataset.step){ui.dist=clampInt(ui.dist+ +t.dataset.step,1,600,140);persist();render();return;}
  if(t.dataset.set){
    const k=t.dataset.set,v=t.dataset.val,h=round.holes[Math.min(ui.hole,round.holes.length-1)];
    if(k==="par")h.par=+v;
    else if(k==="fw")h.fw=h.fw===v?null:v;
    else if(k==="wind"||k==="planPar")ui[k]=+v;
    else if(k==="loop2"){const p=(ui.loopSel||[])[0];ui.loopSel=v===p?[p]:[p,v];}
    else ui[k]=v;
    persist();render();return;
  }
  if(t.dataset.wind){const[x,y]=t.dataset.wind.split(",").map(Number);ui.wdx=x;ui.wdy=y;persist();render();return;}
  if(t.dataset.hole){setHole(+t.dataset.hole);render();return;}
  if(t.dataset.inc){
    const[f,d]=t.dataset.inc.split(":");const h=round.holes[Math.min(ui.hole,round.holes.length-1)];
    if(h[f]==null)h[f]=f==="score"?h.par:2;else h[f]=Math.max(f==="score"?1:0,Math.min(15,h[f]+ +d));
    if(f==="putts"&&h.score!=null&&h.putts>h.score)h.score=h.putts;
    persist();render();return;
  }
  if(t.dataset.move){const c=bag.clubs.find(x=>x.id===t.dataset.move);if(c){c.inBag=c.inBag===false;ui.flash=c.id;
      ui.swapMsg=c.inBag?`${c.name} zit nu in je tas.`:`${c.name} staat nu bij 'niet in mijn tas'.`;persist();}
    ui.picking=null;render();ui.flash=null;return;}
  if(t.dataset.setbrand!=null){const c=bag.clubs.find(x=>x.id===ui.picking);if(c){c.brand=t.dataset.setbrand;ui.flash=c.id;persist();}ui.picking=null;ui.pickQ="";render();ui.flash=null;return;}
  if(t.dataset.brandfor){if(ui.brandFor===t.dataset.brandfor){ui.brandFor=null;render();}else openBrand(t.dataset.brandfor);return;}
  if(t.dataset.brand){setBrand(t.dataset.brand);return;}
  if(t.dataset.brandcustom){setBrand(ui.brandQ);return;}
  if(t.dataset.picking){ui.brandFor=null;openPicker(ui.picking===t.dataset.picking?null:t.dataset.picking);return;}
  if(t.dataset.pick){applyPick(t.dataset.pick,false);return;}
  if(t.dataset.pickcustom){applyPick(ui.pickQ,true);return;}
  if(t.dataset.del){const id=t.dataset.del;if(ui.armed===id){bag.clubs=bag.clubs.filter(c=>c.id!==id);ui.armed=null;bag.example=false;persist();}else ui.armed=id;render();return;}
  const a=t.dataset.act;
  if(a==="nearby")findNearby();
  if(a==="searchName")searchName(document.getElementById("q").value);
  if(a==="gps")startGps();
  const pickLoops=()=>{course.picked=false;if(course.loops.length===1)ui.loopSel=[course.loops[0]];saveCourse();};
  if(a==="chooser"){if(round.holes.some(x=>x.score!=null))ui.confirmCourse="chooser";else{ui.chooser=true;live.search=null;}render();}
  if(a==="loops"){if(round.holes.some(x=>x.score!=null))ui.confirmCourse="loops";else pickLoops();render();}
  if(a==="chooserYes"){if(ui.confirmCourse==="loops")pickLoops();else{ui.chooser=true;live.search=null;}ui.confirmCourse=false;render();}
  if(a==="startLoops"&&selectedHoles().length){startRound();render();window.scrollTo(0,0);}
  if(a==="chooserNo"){ui.confirmCourse=false;render();}
  if(a==="chooserBack"){ui.chooser=false;render();}
  if(a==="takeSuggest"&&live.suggest!=null){goToHole(live.suggest);}
  if(a==="finishRound"){goToHole(null);}
  if(a==="sheetSave"){saveSheet();}
  if(a==="sheetSkip"){const to=ui.sheet&&ui.sheet.to;ui.sheet=null;if(to==null){ui.tab="ronde";persist();render();window.scrollTo(0,0);}else{setHole(to);render();window.scrollTo(0,0);}}
  if(a==="sheetClose"){ui.sheet=null;render();}
  if(a==="clearTap"){live.tap=null;render();}
  if(a==="refreshWx"){live.wxErr=null;ensureWeather(true);}
  if(a==="shotStart")startShot();
  if(a==="shotGood")recordShot("good");
  if(a==="shotBad")recordShot("bad");
  if(a==="shotNo"){live.prompt=false;render();}
  if(a==="shotHere"){if(me()){live.askedAt=me();live.prompt=true;}render();}
  if(a==="shotCancel"){ui.shot=null;live.prompt=false;live.askedAt=null;persist();render();}
  if(a==="applyBagAdvice"){const adv=bagAdvice();if(adv){bag.clubs.forEach(c=>{c.inBag=adv.keepIds.has(c.id);});ui.swapMsg=`Je tas staat klaar voor ${course.name}: ${adv.take.length} clubs mee.`;persist();render();window.scrollTo(0,0);}}
  if(a==="autoLearn"){bag.autoLearn=bag.autoLearn===false;persist();render();}
  if(a==="clearShots"){if(ui.confirmShots){bag.shots=[];ui.confirmShots=false;persist();}else ui.confirmShots=true;render();}
  if(a==="flipHole"){const h=curHole();const m=h&&course.allHoles&&course.allHoles.find(x=>x.loop===h.loop&&x.no===h.no);if(m){course.flips=course.flips||{};const k=h.loop+"|"+h.no;
      // Onthoud waar de tee moet liggen: het huidige eind wordt de nieuwe tee
      const newTee=m.line[m.line.length-1];course.flips[k]=[rd6(newTee[0]),rd6(newTee[1])];
      orientHoles(course.allHoles,course.feats);
      if(dist(m.line[0],newTee)<1)delete course.flips[k]; // komt overeen met de automatische richting: geen aanpassing nodig
      saveFixes();syncHoles();live.elevGreen={};live.tap=null;saveCourse();ensureElev();render();}}
  if(a==="placeGreen"){live.placeGreen=!live.placeGreen;live.placeTee=false;render();}
  if(a==="placeTee"){live.placeTee=!live.placeTee;live.placeGreen=false;render();}
  if(a==="resetTee"){setTeeFix(curHole(),null);render();}
  if(a==="resetGreen"){setGreenFix(curHole(),null);render();}
  if(a==="toSlag"){copyFromBaan();ui.tab="slag";persist();render();window.scrollTo(0,0);}
  if(a==="copyBaan"){copyFromBaan();persist();render();}
  if(a==="addClub"){openPicker("new");}
  if(a==="addClubOut"){openPicker("new-out");}
  if(a==="pickCancel"){ui.picking=null;ui.pickQ="";render();}
  if(a==="sortClub"){bag.manual=false;sortByClub();persist();render();}
  if(a==="sortCarry"){bag.manual=true;sortByCarry();persist();render();}
  if(a==="brandCancel"){ui.brandFor=null;ui.brandQ="";render();}
  if(a==="brandClear")setBrand("");
  if(a==="resetBag"){ui.confirmReset=true;ui.backupOpen=true;render();}
  if(a==="resetBagNo"){ui.confirmReset=false;render();}
  if(a==="resetBagYes"){const fav=bag.fav;bag=myBag();bag.fav=fav||90;ui.confirmReset=false;ui.swapMsg="Je begint opnieuw met de voorbeeldtas.";persist();render();window.scrollTo(0,0);}
  if(a==="prevHole"){setHole(ui.hole-1);render();}
  if(a==="nextHole"){goToHole(ui.hole+1);}
  if(a==="newRound"){ui.confirmNew=true;ui.roundMsg=null;render();}
  if(a==="newRoundNo"){ui.confirmNew=false;render();}
  if(a==="newRoundYes"){round=freshRound();ui.confirmNew=false;setHole(0);persist();render();}
  if(a==="newRoundSave"){archiveRound();round=freshRound();ui.confirmNew=false;ui.roundMsg="Vorige ronde bewaard bij Eerdere rondes.";setHole(0);persist();render();}
  if(a==="saveRound"){if(archiveRound())ui.roundMsg="Ronde bewaard bij Eerdere rondes. Ga je verder, dan werkt opnieuw bewaren dezelfde ronde bij.";render();}
  if(a==="copyBackup"){const ta=document.getElementById("backup"),m=document.getElementById("bkMsg");
    const done=()=>{m.textContent="Gekopieerd";};
    try{navigator.clipboard.writeText(ta.value).then(done,()=>{ta.select();m.textContent="Tekst geselecteerd, kies Kopieer";});}catch(err){ta.select();m.textContent="Tekst geselecteerd, kies Kopieer";}}
  if(a==="restore"){const m=document.getElementById("bkMsg");
    try{const d=JSON.parse(document.getElementById("backup").value);if(!Array.isArray(d.clubs))throw 0;
      bag={clubs:d.clubs.map((c,i)=>({id:String(c.id||"r"+i),name:String(c.name||"Club").slice(0,24),carry:clubNum(c.carry),total:clubNum(c.total),brand:String(c.brand||"").slice(0,24),inBag:c.inBag!==false})),fav:clampInt(d.fav,30,200,90),example:false,version:BAG_VERSION,orderV:1,manual:!!d.manual,autoLearn:d.autoLearn!==false,
        shots:Array.isArray(d.shots)?d.shots.filter(s=>s&&typeof s.d==="number").slice(-500):[]};sortBag();
      // Eerdere rondes uit de back-up: alleen geldige rondes, getallen en tekst opgeschoond
      if(Array.isArray(d.history)){history=d.history.filter(x=>x&&Array.isArray(x.holes)).slice(0,200).map(x=>({id:String(x.id||("r"+Math.random().toString(36).slice(2))),date:String(x.date||"").slice(0,10),course:String(x.course||"Ronde").slice(0,80),loop:String(x.loop||"").slice(0,40),
        holes:x.holes.slice(0,36).map(h=>({no:String(h.no||"").slice(0,4),par:clampInt(h.par,3,6,4),score:h.score==null?null:clampInt(h.score,1,20,null),putts:h.putts==null?null:clampInt(h.putts,0,10,null),fw:["left","hit","right"].includes(h.fw)?h.fw:null}))})).map(x=>Object.assign(x,roundTotals(x.holes)));saveHistory();}
      persist();render();document.getElementById("bkMsg").textContent="Tas hersteld";}
    catch(err){m.textContent="Deze tekst is geen geldige back-up.";}}
});
function openPicker(id){
  ui.picking=id;ui.pickQ="";ui.armed=null;ui.swapMsg=null;render();
  const q=document.getElementById("pickq");
  if(q){q.focus();q.scrollIntoView({block:"center",behavior:"smooth"});}
}
view.addEventListener("input",e=>{
  const el=e.target;
  if(el.id==="course"){round.course=el.value.slice(0,80);persist();return;}
  // Zoekveld: wat je typt meteen onthouden (zodat het nooit terugspringt), zoeken pas als je even stopt met typen
  if(el.id==="q"){ui.courseQ=el.value;clearTimeout(searchTimer);const v=el.value;searchTimer=setTimeout(()=>searchName(v),400);return;}
  if(el.id==="brandq"){ui.brandQ=el.value;const l=document.getElementById("brandList");if(l)l.innerHTML=brandOptions();return;}
  if(el.id==="pickq"){ui.pickQ=el.value;const l=document.getElementById("pickList");if(l)l.innerHTML=pickOptions();
    const bc=document.getElementById("brandChips"),cur=bag.clubs.find(c=>c.id===ui.picking);if(bc&&cur)bc.innerHTML=brandChips(cur);return;}
  const row=el.closest(".club");
  if(row){const c=bag.clubs.find(x=>x.id===row.dataset.id);if(!c)return;const f=el.dataset.f;
    c[f]=clubNum(el.value);bag.example=false;persist();
    const ov=document.getElementById("overview");if(ov)ov.innerHTML=overviewHtml();}
});
view.addEventListener("change",e=>{
  const el=e.target;
  const map={dist:["dist",1,600,140],elev:["elev",-80,80,0],temp:["temp",-10,45,15],planLen:["planLen",50,700,360]};
  if(map[el.id]){const[k,lo,hi,d]=map[el.id];ui[k]=clampInt(el.value,lo,hi,d);persist();render();return;}
  if(el.id==="fav"){bag.fav=clampInt(el.value,30,200,90);persist();render();return;}
  if(el.id==="shotClub"){ui.shotClub=el.value;persist();return;}
  if(el.id==="rangeFrom"||el.id==="rangeTo"){ui[el.id]=+el.value;persist();render();return;}
  if(el.closest(".club")){sortBag();persist();render();}
});
/* Slepen om de tas te sorteren (vinger, muis of pijltjestoetsen) */
let drag=null;
function commitOrder(){
  const order=[];
  view.querySelectorAll(".bag[data-section]").forEach(l=>l.querySelectorAll(".club[data-id]").forEach(r=>order.push({id:r.dataset.id,inBag:l.dataset.section==="in"})));
  const pos={};order.forEach((o,i)=>{pos[o.id]=i;});
  bag.clubs.forEach(c=>{const o=order[pos[c.id]];if(o)c.inBag=o.inBag;});
  bag.clubs.sort((a,b)=>(pos[a.id]??999)-(pos[b.id]??999));
  bag.manual=true;persist();
}
view.addEventListener("pointerdown",e=>{
  const g=e.target.closest(".grip");if(!g)return;
  e.preventDefault();
  const row=g.closest(".club");
  view.querySelectorAll(".picker").forEach(p=>p.remove());ui.picking=null;ui.brandFor=null;
  drag={row,grip:g,from:row.parentElement.dataset.section};
  try{g.setPointerCapture(e.pointerId);}catch(err){}
  row.classList.add("dragging");view.classList.add("is-dragging");
});
view.addEventListener("pointermove",e=>{
  if(!drag)return;e.preventDefault();
  const y=e.clientY;
  // Welke sectie zit de vinger in (of het dichtst bij)?
  const lists=[...view.querySelectorAll(".bag[data-section]")];
  let list=null,best=Infinity;
  lists.forEach(l=>{const b=l.getBoundingClientRect();const d=y<b.top?b.top-y:y>b.bottom?y-b.bottom:0;if(d<best){best=d;list=l;}});
  if(!list)return;
  const empty=list.querySelector(".empty");if(empty)empty.remove();
  const rows=[...list.querySelectorAll(".club[data-id]")].filter(r=>r!==drag.row);
  let before=null;
  for(const r of rows){const b=r.getBoundingClientRect();if(y<b.top+b.height/2){before=r;break;}}
  if(before){if(drag.row.nextElementSibling!==before)list.insertBefore(drag.row,before);}
  else{const last=rows[rows.length-1];if(last){if(last.nextElementSibling!==drag.row)last.after(drag.row);}else if(drag.row.parentElement!==list)list.appendChild(drag.row);}
  lists.forEach(l=>l.classList.toggle("drop",l===list&&l.dataset.section!==drag.from));
  if(y<90)window.scrollBy(0,-12);else if(y>window.innerHeight-130)window.scrollBy(0,12);
});
function endDrag(){
  if(!drag)return;
  drag.row.classList.remove("dragging");view.classList.remove("is-dragging");
  const moved=drag.row.parentElement.dataset.section!==drag.from,name=drag.row.querySelector(".cn").textContent;
  drag=null;commitOrder();
  if(moved)ui.swapMsg=bag.clubs.find(c=>c.name===name&&c.inBag!==false)?`${name} zit nu in je tas.`:`${name} staat nu bij 'niet in mijn tas'.`;
  render();
}
view.addEventListener("pointerup",endDrag);
view.addEventListener("pointercancel",endDrag);
view.addEventListener("keydown",e=>{
  const g=e.target.closest&&e.target.closest(".grip");if(!g||(e.key!=="ArrowUp"&&e.key!=="ArrowDown"))return;
  e.preventDefault();
  const row=g.closest(".club"),id=row.dataset.id,i=bag.clubs.findIndex(c=>c.id===id),j=i+(e.key==="ArrowUp"?-1:1);
  if(j<0||j>=bag.clubs.length)return;
  const [c]=bag.clubs.splice(i,1);bag.clubs.splice(j,0,c);bag.manual=true;persist();render();
  const ng=view.querySelector(`.club[data-id="${CSS.escape(id)}"] .grip`);if(ng)ng.focus();
});
view.addEventListener("toggle",e=>{if(e.target.id==="backupBox")ui.backupOpen=e.target.open;},true);
view.addEventListener("keydown",e=>{
  if(e.target.id==="pickq"&&e.key==="Escape"){ui.picking=null;ui.pickQ="";render();return;}
  if(e.target.id==="brandq"&&e.key==="Escape"){ui.brandFor=null;ui.brandQ="";render();return;}
  if(e.target.id==="brandq"&&e.key==="Enter"){e.preventDefault();const first=document.querySelector("#brandList button");if(first)first.click();return;}
  if(e.key!=="Enter"||e.target.tagName!=="INPUT")return;
  if(e.target.id==="q"){e.preventDefault();clearTimeout(searchTimer);searchName(e.target.value);e.target.blur();return;}
  if(e.target.id==="pickq"){e.preventDefault();const first=document.querySelector("#pickList button");if(first)first.click();return;}
  e.target.blur();
});

/* Scherm aan houden */
let lock=null;const wb=document.getElementById("wakeBtn");
async function wake(on){
  try{if(on){lock=await navigator.wakeLock.request("screen");wb.setAttribute("aria-pressed","true");wb.textContent="Scherm blijft aan";}
    else{if(lock)await lock.release();lock=null;wb.setAttribute("aria-pressed","false");wb.textContent="Scherm aan";}}
  catch(err){wb.textContent="Niet beschikbaar";wb.disabled=true;}
}
if(!("wakeLock" in navigator))wb.hidden=true;
wb.addEventListener("click",()=>wake(wb.getAttribute("aria-pressed")!=="true"));
document.addEventListener("visibilitychange",()=>{if(document.hidden)return;if(wb.getAttribute("aria-pressed")==="true")wake(true);ensureWeather();});
setInterval(()=>{gpsPill();ensureWeather();},60000);
window.addEventListener("resize",()=>{if(ui.tab==="baan")softRender();});

/* Start: bij openen meteen GPS vragen (iPhone toont de toestemmingsvraag de eerste keer) */
loadLocal();
loadHistory();
if(bag.needsClubSort){delete bag.needsClubSort;bag.manual=false;sortByClub();persist();}
render();
startGps();
if(course){ensureWeather(true);refreshFeats();}
