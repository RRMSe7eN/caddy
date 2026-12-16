/* Mijn Caddy - holeplay.js
   Slagen en score per hole tijdens de ronde (pure logica, zonder scherm).
   Score van een hole = slagen naar de green (gemeten of zelf geteld) + putts + strafslagen.
   Gemeten slagen staan in round.holes[i].shots; GPS-metingen zijn een voorstel, de golfer kan alles corrigeren. */
"use strict";
/* ===== Voorheen mine.js (samengevoegd zodat de upload onder 100 bestanden blijft) =====
   Jouw eigen gegevens per baan: notities per hole en je tee (hoeveel langer of korter dan op de kaart).
   Bewaard onder caddy.v2.mine.<baan>. Dit is géén tijdelijke cache: "Opgeslagen banen › verwijderen" en het
   automatisch opruimen bij een volle opslag laten dit staan. */
const mineKey=()=>course?LS+".mine."+course.type+course.id:null;
function mine(){
  const k=mineKey();if(!k)return{notes:{},tee:0};
  if(!live.mine||live.mine.k!==k)live.mine={k,d:Object.assign({notes:{},tee:0},storeGet(k,{}))};
  return live.mine.d;
}
function saveMine(){const k=mineKey();if(k)storeSet(k,JSON.stringify(mine()),true);if(typeof syncSoon==="function")syncSoon("bag");} // ook naar de cloud (sync.js)
// Notitie per hole (de 2e keer rond bij een 9-holes baan: dezelfde notitie)
const noteKey=h=>(h.loop||"")+"|"+h.no;
const holeNote=h=>h?mine().notes[noteKey(h)]||"":"";
function setHoleNote(h,txt){
  if(!h)return;const n=mine().notes,t=String(txt||"").slice(0,500);
  if(t.trim())n[noteKey(h)]=t;else delete n[noteKey(h)];saveMine();
}
// Tee: gemiddeld zoveel meter langer (+) of korter (−) per hole dan de tee op de kaart. Telt alleen als je
// (nog) niet met GPS op de hole staat; met GPS rekent de app altijd vanaf je echte plek.
const TEE_MAX=120;
const teeAdj=()=>mine().tee||0;
function setTeeAdj(v){mine().tee=Math.max(-TEE_MAX,Math.min(TEE_MAX,Math.round(+v)||0));saveMine();}
const holeLen=h=>Math.max(30,h.len+teeAdj());
// Back-up: alle notities en tees van alle banen; en terugzetten (bestaande notities blijven, de back-up wint bij dezelfde hole)
function collectMine(){const out={},p=LS+".mine.";storeKeys().filter(k=>k&&k.startsWith(p)).forEach(k=>{const v=storeGet(k,null);if(v)out[k.slice(p.length)]=v;});return out;}
function restoreMine(m){Object.keys(m||{}).forEach(id=>{const k=LS+".mine."+id,cur=storeGet(k,{notes:{},tee:0});
  storeSet(k,JSON.stringify({notes:Object.assign({},cur.notes,m[id].notes),tee:m[id].tee||cur.tee||0}),true);});live.mine=null;}
/* ===== holeplay.js ===== */
/* v3 (slag voor slag): een slag in de ronde heeft club, afstand en goed/mis, en sinds 3.0 ook waar je stond (from),
   de ligging (lie) en de afstand tot de vlag (toPin). Rondes van vóór 3.0 hebben die details niet; ze blijven zoals ze zijn. */
const ROUND_V=3,SHOT_LIES=["tee","fairway","rough","deep","bunker","green"];
// Lengte van je eerste putt (meter, gekozen bij het afronden van een hole; 12 = 12 m of meer). Voor Strokes Gained bij het putten.
const PUTT_D=[1,2,3,5,8,12];
// Pure (getest): slag zoals hij in een bewaarde ronde staat (kort: c = club, d = meters)
function archShot(x){const o={c:x.name,d:x.d};if(SHOT_LIES.includes(x.lie))o.lie=x.lie;if(x.toPin!=null&&isFinite(x.toPin))o.toPin=Math.round(x.toPin);return o;}
const holeShots=i=>{const h=round.holes[i];return h&&Array.isArray(h.shots)?h.shots:[];};
// Gemeten slag toevoegen aan de ronde. Dezelfde slag (zelfde starttijd) nooit twee keer.
function addRoundShot(i,s){
  const h=round.holes[i];if(!h)return null;
  h.shots=Array.isArray(h.shots)?h.shots:[];
  if(h.shots.some(x=>x.t===s.t))return null;
  const shot={t:s.t,club:s.club,name:s.name,d:s.d,q:s.q};
  // v3: waar je stond, ligging en afstand tot de vlag (alleen als bekend; oudere slagen hebben ze niet)
  if(Array.isArray(s.from))shot.from=s.from;if(SHOT_LIES.includes(s.lie))shot.lie=s.lie;if(s.toPin!=null&&isFinite(s.toPin))shot.toPin=Math.round(s.toPin);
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
    return{from:i,to,shots:Math.max(0,h.score-putts-pen),putts:h.putts!=null?h.putts:null,pen,fw:h.fw||null,measured:n,p1:PUTT_D.includes(h.p1)?h.p1:null};}
  return{from:i,to,shots:n||null,putts:null,pen:0,fw:h.fw||null,measured:n,p1:PUTT_D.includes(h.p1)?h.p1:null};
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
  else if(k==="p1")s.p1=s.p1===v||!PUTT_D.includes(v)?null:v; // nog een keer tikken = weer leeg
  return s;
}
// Opslaan in de ronde: score is altijd slagen + putts + straf
function sheetApply(s){
  const h=round.holes[s.from];const tot=sheetTotal(s);if(!h||tot==null||tot<1)return false;
  h.score=tot;h.putts=s.putts;h.pen=s.pen||0;if(h.par>3)h.fw=s.fw;
  if(s.putts>0&&PUTT_D.includes(s.p1))h.p1=s.p1;else delete h.p1; // zonder putts geen puttlengte
  return true;
}

/* ===== Voorheen holepick.js (samengevoegd zodat de upload onder 100 bestanden blijft) ===== */
/* Mijn Caddy - holepick.js
   Een andere hole bekijken. Tik op het holenummer op Baan: er schuift een overlay met alle holes omhoog (overlay.js).
   Kies je er een, dan onthoudt de app de hole waar je was (ui.backHole). Zolang je kijkt, staat er een balk
   "Je bekijkt hole 12 · Terug naar hole 7"; de pijlen bladeren dan alleen (zonder om je score te vragen).
   Kom je zelf weer op die hole, of neem je de GPS-suggestie over, dan verdwijnt de balk. */
function holeNoOf(i){const h=course&&course.holes[i];return h?(h.lap===2?(course.startPos||1)+i:h.no):i+1;}
function holeCount(){return course&&course.holes.length?course.holes.length:round.holes.length;}
// Het raster met holes (open na een tik op het nummer)
// Holes in rijen van 9 (1–9, daaronder 10–18), met de par klein eronder. Daaronder de ronde als lijst zoals in Meer, afronden apart onderaan.
function holePickHtml(){
  const rondeOnly=live.holesMode==="ronde"&&course&&course.picked;
  const home=ui.backHole!=null?ui.backHole:ui.hole,n=holeCount();
  const btns=Array.from({length:n},(_,i)=>{const rh=round.holes[i],done=rh&&rh.score!=null,h=course&&course.holes[i];
    return`<button type="button" data-gohole="${i}" class="${i===ui.hole?"cur":""}${done?" done":""}" aria-label="${t(i===home?"hp.holeHere":"c.holeN",{no:esc(holeNoOf(i))})}${h&&h.par?", par "+h.par:""}">${esc(holeNoOf(i))}${h&&h.par?`<small>${h.par}</small>`:""}${i===home?"<i>●</i>":""}</button>`;}).join("");
  const rowB=(act,l)=>`<button type="button" class="setrow" data-act="${act}"><span>${l}</span><span class="small">›</span></button>`;
  const rows=ui.confirmCourse?courseSwitch():`<div class="setcard">${course.allHoles&&(course.loops.length>1||course.allHoles.length>1)&&course.picked?rowB("loops",t("cs.pickHoles")):""}${rowB("chooser",t("cs.otherCourse"))}${rowB("aboutCourse",t("hp.about"))}</div>`;
  const nh=`<span class="small">· ${t("hp.nHoles",{n})}</span>`;
  const rd=()=>`<div class="hpround${rondeOnly?" solo":""}">${rondeOnly?"":`<span class="label">${t("nav.round")}</span>`}<div><b>${esc(course.name)}</b> ${nh}</div>${rows}
    ${ui.viewOnly&&!ui.confirmCourse?`<button type="button" class="btn hpend" data-act="viewGo">${t("vo.start")}</button><button type="button" class="btn ghost" data-act="viewStop">${t("vo.stop")}</button>`
      :roundRunning()&&!ui.confirmCourse?`<button type="button" class="btn ghost hpend" data-act="roundEnd">${t("hp.roundEnd")}</button>`:""}</div>`;
  if(rondeOnly)return rd();
  return`<div class="holepickgrid" style="--n:${Math.min(9,n)}" role="group" aria-label="${t("hp.pickAria")}">${btns}</div>
    <div class="small hplegend">${t("hp.legend")}</div>
    <button type="button" class="linkbtn holefixlink" data-panel="holefix">${t("hp.fix",{no:esc(holeNoOf(ui.hole))})}${holeChanged(curHole())?" ✓":""} ›</button>
    ${course&&course.picked?rd():""}`;
}
// Menu "Hole en ronde" (Hole 1 ▾, ook via Par · lengte): naar een hole springen, de hole corrigeren, (vanaf Ronde › Wijzig alleen de ronde)
// en de ronde zelf: holes kiezen, andere baan, afronden of stoppen (courseSwitch in view-course.js, round-flow.js).
// Het pilletje om terug te gaan
function backHoleHtml(){
  if(ui.backHole==null||ui.backHole===ui.hole||ui.backHole>=holeCount())return"";
  return`<button type="button" class="backpill" data-act="backHole" aria-label="${t("hp.backAria",{now:esc(holeNoOf(ui.hole)),no:esc(holeNoOf(ui.backHole))})}">${ico("back")}${t("hp.back",{no:esc(holeNoOf(ui.backHole))})}</button>`; // klein pilletje onder Hole bovenaan (view-baan.js)
}
// Klikken: true = afgehandeld
function holePickClick(t){
  const d=t.dataset;
  if(d.act==="pickHoles"||d.act==="pickRound"){live.holesMode=d.act==="pickRound"?"ronde":"baan";openPanel("holes");return true;} // vanaf Ronde: alleen de ronde-knoppen
  if(d.gohole!=null){const i=+d.gohole; // eigen naam: data-pick is de clublijst (Tas)
    if(ui.backHole==null&&i!==ui.hole)ui.backHole=ui.hole;
    ui.panel=null;ui.tab="baan";setHole(i);if(i===ui.backHole)ui.backHole=null;persist();render();window.scrollTo(0,0);return true;} // ook vanuit Ronde: naar de kaart
  if(d.bchole!=null){const i=+d.bchole;if(ui.backHole==null&&i!==ui.hole)ui.backHole=ui.hole;ui.tab="baan";setHole(i);if(i===ui.backHole)ui.backHole=null;persist();openPanel("holefix");return true;} // baangegevens (view-extra.js)
  if(d.act==="backHole"){const b=ui.backHole;ui.backHole=null;if(b!=null)setHole(b);persist();render();window.scrollTo(0,0);return true;}
  // Tijdens het kijken bladeren de pijlen alleen
  if(ui.backHole!=null&&(d.act==="prevHole"||d.act==="nextHole")){
    setHole(ui.hole+(d.act==="nextHole"?1:-1));if(ui.hole===ui.backHole)ui.backHole=null;persist();render();return true;}
  if(d.act==="takeSuggest"||d.act==="finishRound")ui.backHole=null; // events.js doet de rest
  return false;
}
// Volgende tee (map-wind.js nextTeeLayer): het begin van de holelijn van de volgende hole in je ronde.
// Laatste hole of geen holelijn: niets tonen, nooit een plek verzinnen. Per tee-kleur is er geen plek bekend: de kaart
// heeft één begin per hole (of de plek die je zelf bij Hole corrigeren hebt gezet).
function nextTeeOf(i){const n=course&&course.holes&&course.holes[i+1];return n&&n.line&&n.line.length>1?{i:i+1,no:holeNoOf(i+1),pt:n.line[0]}:null;}
// Pure (getest): tekst bij de volgende tee. Ruim: "Volgende tee (hole 2) · 33 m"; kort (rand van de kaart, naast het pijltje): "Hole 2 · 33 m", zonder "van green".
// fromGreen: geen GPS, dus de afstand is gemeten vanaf de green. Zonder plek of afstand: alleen de naam.
function nextTeeText(nt,from,fromGreen,short){
  if(!nt)return"";const d=from&&nt.pt?Math.round(dist(from,nt.pt)):null;
  return t(short?"tee.short":"tee.next",{no:String(nt.no)})+(d!=null&&isFinite(d)?" · "+t(fromGreen&&!short?"tee.mGreen":"tee.m",{m:d}):"");
}
// Hole bijna klaar: score ingevuld, of je staat op of vlak bij de green (p = GPS, gc = midden green)
const nearDone=(i,p,gc)=>!!((round.holes[i]&&round.holes[i].score!=null)||(p&&gc&&dist(p,gc)<40));
// Pilletje bovenaan als de hole bijna klaar is: kaart toont even green én volgende tee; daarna terug naar de hele hole
function nextTeePill(){
  const nt=nextTeeOf(ui.hole),h=curHole(),no=esc(holeNoOf(ui.hole));if(!nt||!h||!nearDone(ui.hole,me(),greenCenter(h)))return"";
  return live.peekTee===mapKey()?`<button class="backpill" data-act="mapFit" aria-label="${t("tee.fitAria",{no})}">${ico("fit")}${t("tee.fit",{no})}</button>`
    :`<button class="backpill" data-act="peekTee" aria-label="${t("tee.peekAria",{no:esc(nt.no)})}">${ico("tee")}${t("tee.next",{no:esc(nt.no)})}</button>`;
}
