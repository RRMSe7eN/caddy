/* Mijn Caddy - views.js
   Schermen: Baan (met score-overlay), Slag (zelf rekenen), Ronde en Tas (HTML-opbouw). */
"use strict";
/* ---------- Baan ---------- */
function viewBaan(){
  if(live.loadMsg)return`<section class="card"><h2>Even geduld</h2><div>${esc(live.loadMsg)}</div></section>`;
  if(!course||ui.chooser)return chooser();
  const h=curHole();
  const top=`<section class="card"><div class="row" style="justify-content:space-between"><div style="min-width:0"><div class="label">Baan</div><h2>${esc(course.name)}</h2></div>
    ${courseSwitch()}</div></section>`;
  if(course.picked===false)return top+loopPicker();
  if(!h)return top+`<section class="card"><h2>Geen holedata</h2><div>Voor deze baan staan nog geen holes op OpenStreetMap. Je kunt wel het weer gebruiken en afstanden zelf invullen bij <b>Slag</b>.</div>${wxCard()}</section>`;
  const g=gpsInfo();
  const n=course.holes.length;
  const sug=live.suggest!=null?`<div class="flagline soft"><i></i><div style="flex:1">Je staat bij de tee van hole ${esc(holeName(course.holes[live.suggest]))}.</div><button class="btn" type="button" data-act="takeSuggest" style="min-height:36px;padding:6px 12px">Ga naar hole ${esc(course.holes[live.suggest].no)}</button></div>`:"";
  let yard;
  if(g&&!g.far)yard=`<div class="yard"><div><span class="label">Voor</span><b>${r(g.front)}</b></div><div class="c"><span class="label">Midden green</span><b>${r(g.center)}</b></div><div><span class="label">Achter</span><b>${r(g.back)}</b></div></div>`;
  else if(g)yard=`<div class="flagline soft"><i></i><div>Je bent ${(g.center/1000).toFixed(1)} km van deze green. Afstanden verschijnen zodra je op de hole staat.</div></div>`;
  else yard=`<div class="flagline soft"><i></i><div style="flex:1">${live.gpsErr?esc(live.gpsErr):"Zet GPS aan voor afstanden tot de green."}</div>${live.watch==null?`<button class="btn" type="button" data-act="gps" style="min-height:36px;padding:6px 12px">GPS aan</button>`:""}</div>`;
  const el=live.elevGreen[ui.hole]!=null&&live.elevMe!=null&&g&&!g.far?live.elevGreen[ui.hole]-live.elevMe:null;
  return `${top}
  <section class="card">
    <div class="holebar"><button type="button" data-act="prevHole" aria-label="Vorige hole" ${ui.hole===0?"disabled":""}>‹</button>
      <div class="mid"><span class="label">${h.loop?esc(h.loop)+" · ":""}Hole${h.lap===2?` ${esc(h.no)} · 2e keer`:""}</span><b>${h.lap===2?(course.startPos||1)+ui.hole:esc(h.no)}</b><span class="small">Par ${h.par}${h.parTagged===false?" (geschat)":""} · ${r(h.len)} m${h.hcp?` · SI ${h.hcp}`:""}</span></div>
      ${ui.hole>=n-1?`<button type="button" data-act="finishRound" aria-label="Ronde afronden" title="Ronde afronden">✓</button>`:`<button type="button" data-act="nextHole" aria-label="Volgende hole">›</button>`}</div>
    ${sug}
    ${yard}
    ${el!=null?`<div class="small" style="text-align:center">Green ligt ${Math.abs(el)<1?"op gelijke hoogte":`${Math.abs(r(el))} m ${el>0?"hoger":"lager"}`} dan jij</div>`:""}
    ${quickAdvice(h,g)}
    ${shotCard()}
    <div class="map" id="map">${mapSvg(h,g)}
      <div class="mapseg" role="group" aria-label="Kaartweergave"><button type="button" data-set="mapStyle" data-val="photo" aria-pressed="${ui.mapStyle!=="map"}">Foto</button><button type="button" data-set="mapStyle" data-val="map" aria-pressed="${ui.mapStyle==="map"}">Kaart</button></div>
      <span class="attr">${esc(mapAttr)}</span></div>
    ${live.placeGreen||live.placeTee?`<div class="flagline" style="background:var(--flag);color:var(--flag-ink)"><i style="background:var(--flag-ink)"></i><div><b>Tik op ${live.placeTee?"de afslagplaats (tee)":"het midden van de green"}</b> op de kaart. De app onthoudt de plek voor deze hole en rekent de lengte opnieuw uit.</div></div>`
      :`<div class="small" style="text-align:center;margin-top:-6px">${live.tap?"Tik nogmaals om het meetpunt te verplaatsen":"Tik op de kaart om een afstand te meten"}</div>`}
    <div class="maptools">
      <button type="button" class="pill" data-act="placeTee" aria-pressed="${!!live.placeTee}">${live.placeTee?"Annuleer":"▢ Tee verplaatsen"}</button>
      ${h.tfix?`<button type="button" class="pill" data-act="resetTee">Tee terugzetten</button>`:""}
      <button type="button" class="pill" data-act="placeGreen" aria-pressed="${!!live.placeGreen}">${live.placeGreen?"Annuleer":"◎ Green verplaatsen"}</button>
      ${h.gfix?`<button type="button" class="pill" data-act="resetGreen">Green terugzetten</button>`:""}
      <button type="button" class="pill" data-act="flipHole">⇅ Tee/green omdraaien${course.flips&&course.flips[h.loop+"|"+h.no]?" (aangepast)":""}</button>
    </div>
    ${live.tap?`<button class="btn ghost" type="button" data-act="clearTap">Meetpunt wissen</button>`:""}
    <button class="btn ghost wide" type="button" data-act="toSlag">Zelf narekenen in Slag →</button>
  </section>
  ${wxCard()}`;
}
/* ---------- Score invullen bij naar de volgende hole gaan ---------- */
const SCORE_NAMES={"-3":"Albatros","-2":"Eagle","-1":"Birdie","0":"Par","1":"Bogey","2":"Dubbel","3":"Triple"};
function scoreSheet(){
  const s=ui.sheet;if(!s)return"";
  const h=round.holes[s.from];if(!h)return"";
  const ch=course&&course.holes[s.from];
  const label=ch?(ch.lap===2?(course.startPos||1)+s.from:ch.no):s.from+1;
  const vals=[];for(let v=Math.max(1,h.par-2);v<=h.par+4;v++)vals.push(v);
  if(s.score!=null&&!vals.includes(s.score))vals.push(s.score);
  // Stand van de ronde als deze score erbij komt
  let tot=0,par=0,cnt=0;round.holes.forEach((x,i)=>{const sc=i===s.from?s.score:x.score;if(sc!=null){tot+=sc;par+=x.par;cnt++;}});
  const vs=tot-par,stand=cnt?`${vs===0?"Even par":(vs>0?"+":"−")+Math.abs(vs)} na ${cnt} hole${cnt>1?"s":""}`:"";
  const nextLbl=s.to==null?"Opslaan · ronde afronden":`Opslaan · naar hole ${esc(course&&course.holes[s.to]?(course.holes[s.to].lap===2?(course.startPos||1)+s.to:course.holes[s.to].no):s.to+1)}`;
  return`<div class="sheet-bg" data-act="sheetClose"></div>
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Score hole ${esc(label)}">
    <div class="sheet-head"><div><span class="label">Hole ${esc(label)} · par ${h.par}</span><h2>Hoe ging het?</h2></div><button type="button" class="sheet-x" data-act="sheetClose" aria-label="Sluiten">✕</button></div>
    ${s.hint?`<div class="small">${esc(s.hint)}</div>`:""}
    <div class="label">Slagen</div>
    <div class="scoregrid">${vals.sort((a,b)=>a-b).map(v=>{const d=v-h.par;return`<button type="button" data-sheet="score" data-val="${v}" aria-pressed="${s.score===v}" class="${d<0?"under":d>0?"over":"even"}"><b>${v}</b><span>${SCORE_NAMES[d]||("+"+d)}</span></button>`;}).join("")}</div>
    <div class="label">Putts</div>
    <div class="seg">${[0,1,2,3,4].map(v=>`<button type="button" data-sheet="putts" data-val="${v}" aria-pressed="${s.putts===v}">${v}</button>`).join("")}</div>
    ${h.par>3?`<div class="label">Afslag</div><div class="seg">${[["left","← Links"],["hit","Fairway"],["right","Rechts →"]].map(([v,t])=>`<button type="button" data-sheet="fw" data-val="${v}" aria-pressed="${s.fw===v}">${t}</button>`).join("")}</div>`:""}
    ${stand?`<div class="small" style="text-align:center">${s.score!=null?"Stand: ":""}${stand}</div>`:""}
    <button class="btn wide" type="button" data-act="sheetSave" ${s.score==null?"disabled":""}>${nextLbl}</button>
    <button class="btn ghost wide" type="button" data-act="sheetSkip">${s.to==null?"Nog niet afronden":"Later invullen"}</button>
  </div>`;
}
function courseSwitch(){
  if(ui.confirmCourse)return`<div class="confirm" style="width:100%"><span>Je ronde heeft scores. Ronde stoppen en ${ui.confirmCourse==="loops"?"andere lussen":"een andere baan"} kiezen?</span><button class="btn warn" type="button" data-act="chooserYes">Ja</button><button class="btn ghost" type="button" data-act="chooserNo">Nee</button></div>`;
  return`<div class="row">${course.allHoles&&(course.loops.length>1||course.allHoles.length>1)&&course.picked?`<button class="btn ghost" type="button" data-act="loops" style="min-height:38px;padding:6px 12px">Holes kiezen</button>`:""}<button class="btn ghost" type="button" data-act="chooser" style="min-height:38px;padding:6px 12px">Andere baan</button></div>`;
}
// Volle 9-holes lussen (geen par 3-baan) die je achter elkaar kunt spelen, zoals bij banen met 27 holes
const fullNine=l=>{const hs=course.allHoles.filter(h=>h.loop===l);return hs.length<=9&&hs.reduce((s,h)=>s+h.len,0)/Math.max(1,hs.length)>=200;};
function loopPicker(){
  const multi=course.loops.length>1;
  const prim=multi?(ui.loopSel||[])[0]:course.loops[0];
  const hs=prim!=null?selectedHoles():[],N=hs.length;
  const [a,b]=N?rangeOf(N):[0,0];
  const k=N?b-a+1:0;
  const mode=ui.rangeMode||"all";
  const primN=prim!=null?course.allHoles.filter(h=>h.loop===prim).length:0;
  const lbl=i=>{const h=hs[i];if(!h)return"";if(h.lap)return`Hole ${i+1}`;return h.loop!==prim?holeName(h):"Hole "+h.no;};
  const opts=(cur)=>hs.map((h,i)=>`<option value="${i+1}"${i+1===cur?" selected":""}>${esc(lbl(i))}</option>`).join("");
  // Bij een lus van 9 holes: tweede helft is dezelfde lus nog eens, of een andere volle 9-holes lus
  const seconds=primN&&primN<=9?[prim,...course.loops.filter(l=>l!==prim&&fullNine(prim)&&fullNine(l))]:[];
  const second=(ui.loopSel||[])[1]||prim;
  return`<section class="card"><h2>Wat speel je vandaag?</h2>
    ${multi?`<div class="small">Deze baan heeft meerdere banen of lussen. Kies er één.</div>
    <div class="list" role="radiogroup">${course.loops.map(l=>{const on=l===prim,cnt=course.allHoles.filter(h=>h.loop===l).length;
      return`<button type="button" role="radio" data-loop="${esc(l)}" aria-checked="${on}" aria-pressed="${on}" style="${on?"border-color:var(--green);border-width:2px":""}"><span><b>${esc(l||"Hoofdbaan")}</b></span><span>${cnt} holes${cnt<=9?" · 2× = 18":""}</span></button>`;}).join("")}</div>`:""}
    ${seconds.length>1?`<div class="field"><span class="label">Tweede 9 holes</span>${seg("loop2",seconds.map(l=>[l,l===prim?"Zelfde lus":l]),second)}</div>`:""}
    ${N>1?`<div class="field"><span class="label">Welke holes?</span>
      ${seg("rangeMode",[["all",`Alle ${N}`],["front",`Eerste ${Math.min(9,N)}`],...(N>9?[["back",`Laatste ${N-9}`]]:[]),["custom","Zelf kiezen"]],mode)}</div>
      ${mode==="custom"?`<div class="row"><label class="field"><span class="label">Van</span><select id="rangeFrom">${opts(a)}</select></label><label class="field"><span class="label">Tot en met</span><select id="rangeTo">${opts(b)}</select></label></div>
        <div class="small">Bijvoorbeeld hole 1 t/m 10 of 11 t/m 18 als je baan zo in tweeën is gedeeld. De app onthoudt je keuze.</div>`:""}`:""}
    ${primN&&primN<=9&&second===prim?`<div class="small">Deze lus heeft ${primN} holes. Voor 18 holes loop je hem twee keer: hole 10 t/m 18 zijn de holes 1 t/m 9 opnieuw.</div>`:""}
    ${k?`<div class="small">Je speelt ${k} hole${k>1?"s":""}: ${esc(lbl(a-1))}${k>1?` t/m ${esc(lbl(b-1))}`:""}.</div>`:""}
    <button class="btn wide" type="button" data-act="startLoops" ${k?"":"disabled"}>Start ronde${k?` (${k} holes)`:""}</button>
  </section>`;
}
// Weer: wordt automatisch ververst (bij openen en als het ouder is dan 10 minuten); met de knop kan het meteen
function wxCard(){
  const w=live.wx;
  const btn=`<button class="pill" type="button" data-act="refreshWx" ${live.wxBusy?"disabled":""}>${live.wxBusy?"Bezig…":"↻ Ververs"}</button>`;
  if(!w)return`<section class="card"><div class="row" style="justify-content:space-between"><h2>Weer</h2>${btn}</div><div class="small">${live.wxErr?esc(live.wxErr):"Weer wordt opgehaald zodra je locatie of baan bekend is."}</div></section>`;
  const mins=live.wxAt?Math.max(0,Math.round((Date.now()-live.wxAt)/60000)):null;
  const ago=mins==null?"":mins<1?"zojuist":`${mins} min geleden`;
  return`<section class="card"><div class="row" style="justify-content:space-between"><h2>Weer nu</h2>${btn}</div>
    <div class="wx">
      <div class="stat"><b>${r(w.temp)}°</b><span>Temperatuur</span></div>
      <div class="stat"><b>${r(w.spd)}</b><span>Wind km/u uit ${COMPASS[Math.round(w.dir/45)%8]}</span></div>
      <div class="stat"><b>${r(w.gust)}</b><span>Windstoten</span></div>
    </div>
    <div class="small">Meting van ${esc((w.time||"").slice(11,16))} (Open-Meteo werkt elk kwartier bij) · opgehaald ${ago}. Ververst vanzelf als het ouder is dan 10 minuten.${live.wxErr?" "+esc(live.wxErr):""}</div>
  </section>`;
}
function courseListHtml(){
  const s=live.search;
  if(live.searching&&!(s&&s.length))return`<div class="small">Zoeken…</div>`;
  if(s&&s.err)return`<div class="warnnote">${esc(s.err)}</div>`;
  if(s&&!s.length)return`<div class="small">Geen golfbaan gevonden${live.lastQ?` voor “${esc(live.lastQ)}”`:""}. Probeer een ander deel van de naam of de plaats.</div>`;
  if(s)return`<div class="list" role="listbox">${s.map((c,i)=>`<button type="button" role="option" data-course="${i}"><span><b>${esc(c.name)}</b>${c.place?`<br><span class="small">${esc(c.place)}</span>`:""}</span><span>${c.km!=null?c.km.toFixed(c.km<10?1:0)+" km":""}</span></button>`).join("")}</div>`;
  return"";
}
function chooser(){
  return`<section class="card">
    <h2>Kies je baan</h2>
    <label class="field"><span class="label">Zoek op naam of plaats</span>
      <input id="q" type="search" placeholder="Bijv. Kennemer of Zandvoort" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" value="${esc(live.lastQ||"")}"></label>
    <button class="btn ghost wide" type="button" data-act="nearby">Of: toon banen bij mij in de buurt</button>
    <div id="courseList">${courseListHtml()}</div>
    ${course?`<button class="btn ghost" type="button" data-act="chooserBack">Terug naar ${esc(course.name)}</button>`:""}
    <div class="small">Baan- en holegegevens komen van OpenStreetMap. Niet elke baan heeft daar holes ingetekend; dan werkt de app met weer en handmatige afstanden.</div>
  </section>`;
}
function shotCard(){
  const clubs=shotClubs();if(!clubs.length)return"";
  const gpsOk=live.pos&&Date.now()-live.pos.t<60000;
  const s=ui.shot;
  if(s&&live.prompt){
    const d=r(dist(s.start,live.askedAt||me()));
    return`<div class="shot prompt" role="alert"><div><span class="label">Ligt je bal hier?</span><b>${esc(s.name)}: ${d} m</b></div>
      <div class="row"><button class="btn" type="button" data-act="shotGood">👍 Goede slag</button><button class="btn warn" type="button" data-act="shotBad">👎 Mislukt</button><button class="btn ghost" type="button" data-act="shotNo">Nee</button></div></div>`;
  }
  if(s){
    const d=gpsOk?r(dist(s.start,me())):null;
    return`<div class="shot"><div><span class="label">Slag met ${esc(s.name)} loopt</span><b>${d!=null?d+" m van je slagplek":"wachten op GPS…"}</b>
      <span class="small">Loop naar je bal. Als je stilstaat vraagt de app of je bal daar ligt.</span></div>
      <div class="row"><button class="btn" type="button" data-act="shotHere">Mijn bal ligt hier</button><button class="btn ghost" type="button" data-act="shotCancel">Annuleer</button></div></div>`;
  }
  const adv=lastPlan&&lastPlan.marks&&lastPlan.marks[0]?bag.clubs.find(c=>c.name===lastPlan.marks[0].club):null;
  const sel=ui.shotClub&&clubs.some(c=>c.id===ui.shotClub)?ui.shotClub:(adv&&clubs.includes(adv)?adv.id:clubs[clubs.length-1].id);
  ui.shotClub=sel;
  return`<div class="shot">
    ${ui.lastShot?`<div class="small" style="color:var(--ink)">✓ ${esc(ui.lastShot.msg)}</div>`:""}
    <div class="row" style="flex-wrap:nowrap"><select id="shotClub" aria-label="Club voor deze slag">${clubs.map(c=>`<option value="${esc(c.id)}"${c.id===sel?" selected":""}>${esc(c.name)}</option>`).join("")}</select>
      <button class="btn" type="button" data-act="shotStart" ${gpsOk?"":"disabled"} style="white-space:nowrap">Ik sla nu</button></div>
    <div class="small">${gpsOk?"Tik vlak voor je slag. Daarna meet de app hoe ver je bal kwam.":"Zet GPS aan om je slagen te meten."}${ui.shotMsg?" "+esc(ui.shotMsg):""}</div>
  </div>`;
}
/* ---------- Slag: zelf rekenen ----------
   Voor als je geen GPS of holedata hebt, of een situatie wilt narekenen. Alles stel je hier zelf in;
   met "Neem over van Baan" krijg je de afstand, wind, temperatuur en hoogte van de huidige hole. */
function viewSlag(){
  const lieF=LIES[ui.lie]?LIES[ui.lie].f:1;
  const flag=ui.dist,center=flag+{front:6,mid:0,back:-6}[ui.pin||"mid"];
  const pc=playsLike(center),pf=playsLike(flag);
  const pick=pickClub(pc.plays,lieF),pickF=pickClub(pf.plays,lieF);
  const w=windVec();
  const h=course&&course.picked?curHole():null;
  let res="";
  if(!pick)res=`<section class="card result"><div>Voeg eerst clubs met afstanden toe in de tas.</div></section>`;
  else{
    const tips=[];
    if(pick.short)tips.push(`Buiten bereik met één slag. Leg op zodat je je favoriete afstand van ${bag.fav} m overhoudt.`);
    if(Math.abs(pc.drift)>=2)tips.push(`De wind duwt je bal ~${r(Math.abs(pc.drift))} m naar ${pc.drift>0?"rechts":"links"}: mik zoveel ${pc.drift>0?"links":"rechts"} van je doel.`);
    if(w.head>15)tips.push("Tegenwind: neem liever een club extra en zwaai rustig. Hard slaan geeft meer spin en de bal klimt.");
    if(ui.pin==="front")tips.push("Vlag voor op de green: te kort is vaak de grootste straf. Speel naar het midden.");
    if(ui.pin==="back")tips.push("Vlag achter: lang gaan is zelden goed. Midden green laat een makkelijke putt over.");
    if(ui.lie==="bunker")tips.push("Fairwaybunker: sta stevig, bal iets naar achteren en raak eerst de bal.");
    if(ui.lie==="deep")tips.push("Zware rough: met een wedge terug naar de fairway is vaak de slimste slag.");
    if(ui.lie==="rough")tips.push("Lichte rough kan een 'flier' geven: minder spin, meer uitrol.");
    if(pick.alt)tips.push(`Tussen twee clubs? Een rustige ${esc(pick.club.name)} is betrouwbaarder dan een geforceerde ${esc(pick.alt.name)}.`);
    if(getTemp()<10)tips.push("Koud: de bal komt minder ver. Er is al voor gecorrigeerd.");
    if(!tips.length)tips.push("Kies je doel, één oefenzwaai, en vertrouw op de club.");
    const flagTxt=ui.pin!=="mid"&&pickF&&pickF.club.id!==pick.club.id?`<div class="flagline"><i></i><div>Direct op de vlag (${r(pf.plays)} m): <b>${esc(pickF.club.name)}</b></div></div>`:"";
    res=`<section class="card result" aria-live="polite">
      <div class="res-top">
        <div><div class="label">Advies</div><div class="club-big">${esc(pick.club.name)}</div>
          <div class="alt">${pick.alt?`of een stevige ${esc(pick.alt.name)}`:`carry ${r(pick.eff)} m${lieF<1?" in deze ligging":""}`}</div></div>
        <div class="plays"><div class="label">Speelt als</div><b class="num">${r(pc.plays)}</b> m</div>
      </div>
      ${ui.pin!=="mid"?`<div class="flagline"><i></i><div>Mik op het midden van de green: ${r(center)} m.</div></div>`:""}
      ${flagTxt}
      <div class="breakdown">
        <span>Doel (${ui.pin==="mid"?"vlag":"midden green"})</span><span>${r(center)} m</span>
        <span>Wind · ${windName(w)}${w.kmh>=3?" "+r(w.kmh)+" km/u":""}</span><span>${sgn(pc.wind)} m</span>
        <span>Hoogteverschil</span><span>${sgn(pc.elev)} m</span>
        <span>Temperatuur ${r(getTemp())}°C</span><span>${sgn(pc.temp)} m</span>
        <span>Ligging · ${LIES[ui.lie]?LIES[ui.lie].n:"Fairway"}</span><span>${lieF<1?"−"+r((1-lieF)*100)+"% carry":"normaal"}</span>
      </div>
    </section>
    <section class="card"><h2>Caddy zegt</h2><ul class="tips">${tips.map(t=>`<li><span>${t}</span></li>`).join("")}</ul></section>`;
  }
  const top=`<section class="card">
      <div class="row" style="justify-content:space-between;align-items:flex-start"><div style="min-width:0"><h2>Zelf rekenen</h2>
        <div class="small">Voor als je geen GPS of baangegevens hebt, of een slag wilt narekenen. Op de baan staat het advies al op <b>Baan</b>.</div></div></div>
      ${h?`<button class="btn ghost" type="button" data-act="copyBaan">Neem over van Baan (hole ${esc(holeName(h))})</button>`:""}
      ${ui.slagNote?`<div class="flagline soft"><i></i><div>${esc(ui.slagNote)}</div></div>`:""}
      <div class="label">Afstand tot de vlag (m)</div>
      <div class="stepper">
        <button type="button" data-step="-10">−10</button><button type="button" data-step="-1">−1</button>
        <input id="dist" class="num" type="text" inputmode="numeric" pattern="[0-9]*" value="${ui.dist}" aria-label="Afstand tot vlag in meters">
        <button type="button" data-step="1">+1</button><button type="button" data-step="10">+10</button>
      </div>
      <div class="field"><span class="label">Vlagpositie</span>${seg("pin",[["front","Voor"],["mid","Midden"],["back","Achter"]],ui.pin||"mid")}</div>
    </section>`;
  const arrows=[[-1,1,"↖"],[0,1,"↑"],[1,1,"↗"],[-1,0,"←"],[0,0,""],[1,0,"→"],[-1,-1,"↙"],[0,-1,"↓"],[1,-1,"↘"]];
  const lie=`<div class="field"><span class="label">Ligging</span>${seg("lie",Object.entries(LIES).map(([k,v])=>[k,v.n.replace("Lichte ","L. ").replace("Zware ","Z. ")]),ui.lie)}</div>`;
  const cond=`<section class="card"><h2>Omstandigheden</h2>${lie}
    <div class="field"><span class="label">Wind · pijl = richting waarin de wind waait, boven = naar de vlag</span>
      <div class="wind">
        <div class="compass" role="group" aria-label="Windrichting">${arrows.map(([x,y,a])=>`<button type="button" data-wind="${x},${y}" aria-pressed="${ui.wdx===x&&ui.wdy===y}" ${a?`aria-label="Wind ${a}"`:""} class="${a?"":"c"}">${a||"geen"}</button>`).join("")}</div>
        <div class="wind-side"><div class="wind-desc">${windName()}</div>${seg("wind",WINDS.map((w,i)=>[i,w.k]),ui.wind)}<div class="small">${WINDS[ui.wind].b} · ±${WINDS[ui.wind].v} km/u${live.wx?` · nu gemeten: ${r(live.wx.spd)} km/u uit ${COMPASS[Math.round(live.wx.dir/45)%8]}`:""}</div></div>
      </div>
    </div>
    <div class="row">
      <label class="field"><span class="label">Hoogteverschil (m)</span><input id="elev" type="text" inputmode="numeric" value="${ui.elev}"></label>
      <label class="field"><span class="label">Temperatuur (°C)</span><input id="temp" type="text" inputmode="numeric" value="${ui.temp}"></label>
    </div>
    <div class="small">Green hoger dan jij: positief getal. Lager: negatief (bijv. −5).</div></section>`;
  // Rekenhulp: kom je over een hindernis heen of blijf je ervoor?
  const H=+ui.hazard||0,H2=Math.max(H,+ui.hazardEnd||H+15);
  const hc=hazardClubs(H,H2,1);
  const hazard=`<section class="card">
    <h2>Rekenhulp: water of bunker in de weg?</h2>
    <div class="small">Op de baan doet het advies op <b>Baan</b> dit automatisch voor hindernissen op je lijn. Gebruik dit als de hindernis niet op de kaart staat.</div>
    <div class="row">
      <label class="field"><span class="label">Begint op (m)</span><input id="hazard" type="text" inputmode="numeric" value="${H}"></label>
      <label class="field"><span class="label">Eindigt op (m)</span><input id="hazardEnd" type="text" inputmode="numeric" value="${H2}"></label>
    </div>
    <div class="breakdown">
      <span>Veilig eroverheen (carry ≥ ${H2+10} m)</span><span>${hc.over?esc(hc.over.name)+" of langer":"geen"}</span>
      <span>Veilig ervoor blijven (totaal ≤ ${H-10} m)</span><span>${hc.under?esc(hc.under.name)+" of korter":"geen"}</span>
    </div>
    <div class="small">10 m marge, want ook een goede slag spreidt. Zonder wind; meet de afstanden door op de holekaart te tikken.</div>
  </section>`;
  // Lopende slag of vraag "ligt je bal hier?" ook op dit tabblad tonen
  const sc=ui.shot||live.prompt?`<section class="card">${shotCard()}</section>`:"";
  return sc+top+res+cond+hazard;
}

/* ---------- Ronde ---------- */
function viewRonde(){
  const H=round.holes,hi=Math.min(ui.hole,H.length-1),h=H[hi];
  let strokes=0,par=0,putts=0,fwH=0,fwN=0,gir=0,played=0;
  H.forEach(x=>{if(x.score!=null){played++;strokes+=x.score;par+=x.par;if(x.putts!=null){putts+=x.putts;if(x.score-x.putts<=x.par-2)gir++;}if(x.par>3&&x.fw){fwN++;if(x.fw==="hit")fwH++;}}});
  const vs=strokes-par;
  const label=i=>course&&course.holes[i]?(course.holes.some(x=>x.lap===2)||new Set(course.holes.map(x=>x.loop)).size>1?(course.startPos||1)+i:course.holes[i].no):i+1;
  const holeBtns=H.map((x,i)=>{const d=x.score!=null?x.score-x.par:null;return`<button type="button" data-hole="${i}" class="${i===hi?"cur ":""}${d!=null?(d<0?"u":d>0?"o":""):""}" aria-label="Hole ${esc(label(i))}">${esc(label(i))}<small>${x.score!=null?x.score:"·"}</small></button>`;}).join("");
  const saved=round.archiveId&&history.some(x=>x.id===round.archiveId);
  const conf=ui.confirmNew?`<div class="confirm" style="flex-direction:column;align-items:stretch"><span>Nieuwe ronde beginnen?${played?" Wil je deze ronde eerst bewaren?":""}</span>
      ${played?`<button class="btn" type="button" data-act="newRoundSave">Bewaren en nieuwe ronde</button><button class="btn warn" type="button" data-act="newRoundYes">Niet bewaren, scores wissen</button>`:`<button class="btn" type="button" data-act="newRoundYes">Ja, nieuwe ronde</button>`}
      <button class="btn ghost" type="button" data-act="newRoundNo">Annuleer</button></div>`
    :`<div class="row">${played?`<button class="btn" type="button" data-act="saveRound" style="flex:1">${saved?"✓ Bewaard · opnieuw bewaren":"Ronde bewaren"}</button>`:""}<button class="btn ghost" type="button" data-act="newRound" style="flex:1">Nieuwe ronde</button></div>
      ${ui.roundMsg?`<div class="small">✓ ${esc(ui.roundMsg)}</div>`:""}`;
  return `
  <section class="card">
    <label class="field"><span class="label">Baan</span><input id="course" type="text" value="${esc(round.course||"")}" placeholder="Naam van de baan" autocomplete="off"></label>
    <div class="stats">
      <div class="stat"><b>${played?strokes:"–"}</b><span>Slagen</span></div>
      <div class="stat"><b>${!played?"–":vs===0?"E":(vs>0?"+":"−")+Math.abs(vs)}</b><span>T.o.v. par</span></div>
      <div class="stat"><b>${played?putts:"–"}</b><span>Putts</span></div>
      <div class="stat"><b>${played?gir+"/"+played:"–"}</b><span>GIR</span></div>
    </div>
    <div class="small">${fwN?`Fairways geraakt: ${fwH}/${fwN}`:"Vul per hole je score in."}${played?` · ${played} van ${H.length} holes`:""}</div>
  </section>
  <section class="card">
    <div class="holes">${holeBtns}</div>
    <div class="row" style="justify-content:space-between"><h2>Hole ${esc(label(hi))}</h2><div style="flex:0 0 190px">${seg("par",[[3,"Par 3"],[4,"4"],[5,"5"]],h.par)}</div></div>
    <div class="score-ctl">
      <div class="field"><span class="label">Score</span><div class="mini"><button type="button" data-inc="score:-1" aria-label="Score min">−</button><output class="num">${h.score??"–"}</output><button type="button" data-inc="score:1" aria-label="Score plus">+</button></div></div>
      <div class="field"><span class="label">Putts</span><div class="mini"><button type="button" data-inc="putts:-1" aria-label="Putts min">−</button><output class="num">${h.putts??"–"}</output><button type="button" data-inc="putts:1" aria-label="Putts plus">+</button></div></div>
    </div>
    ${h.par>3?`<div class="field"><span class="label">Afslag</span>${seg("fw",[["left","← Links"],["hit","Fairway"],["right","Rechts →"]],h.fw)}</div>`:""}
    <div class="row"><button class="btn ghost" type="button" data-act="prevHole" ${hi===0?"disabled":""}>← Vorige</button><button class="btn" style="flex:1" type="button" data-act="nextHole" ${hi>=H.length-1?"disabled":""}>Volgende hole →</button></div>
  </section>
  <section class="card">${conf}</section>
  ${historyCard()}`;
}
// Eerdere rondes: datum, baan, score; uitklappen voor de scorekaart; verwijderen met twee keer tikken
function historyCard(){
  if(!history.length)return`<section class="card"><h2>Eerdere rondes</h2><div class="small">Nog geen bewaarde rondes. Een ronde wordt bewaard als je op de laatste hole je score invult en afrondt, of met de knop <b>Ronde bewaren</b>.</div></section>`;
  const fmt=d=>{const p=String(d).split("-");return p.length===3?`${p[2]}-${p[1]}-${p[0]}`:d;};
  const vsTxt=v=>v===0?"E":(v>0?"+":"−")+Math.abs(v);
  return`<section class="card"><h2>Eerdere rondes (${history.length})</h2>
    <div class="hist">${history.map(x=>{const open=ui.histOpen===x.id,armed=ui.armedRound===x.id;
      return`<div class="hist-row">
        <button type="button" class="hist-main" data-hist="${esc(x.id)}" aria-expanded="${open}">
          <span><b>${esc(x.course)}</b>${x.loop?` <span class="small">· ${esc(x.loop)}</span>`:""}<br><span class="small">${esc(fmt(x.date))} · ${x.played} hole${x.played>1?"s":""}${x.putts?` · ${x.putts} putts`:""}</span></span>
          <span class="hist-score"><b>${x.strokes}</b><span class="${x.vs<0?"under":x.vs>0?"over":""}">${vsTxt(x.vs)}</span></span>
        </button>
        ${open?`<div class="hist-card">${x.holes.map(h=>`<div class="hc ${h.score==null?"":h.score<h.par?"u":h.score>h.par?"o":""}"><span>${esc(h.no)}</span><b>${h.score??"–"}</b><small>par ${h.par}</small></div>`).join("")}</div>
          <button type="button" class="btn ${armed?"warn":"ghost"}" data-delround="${esc(x.id)}">${armed?"Tik nogmaals om deze ronde te verwijderen":"Verwijder deze ronde"}</button>`:""}
      </div>`;}).join("")}</div>
  </section>`;
}

/* ---------- Tas ---------- */
function pickOptions(){
  const q=(ui.pickQ||"").toLowerCase().replace(/[-°]/g," ").trim();
  const toks=q.split(/\s+/).filter(Boolean);
  const free=CATALOG.filter(o=>!bag.clubs.some(c=>sameName(c.name,o.name)));
  const hits=free.filter(o=>toks.every(t=>o.hay.includes(t)));
  let html=hits.map(o=>{const e=estimate(o);return`<button type="button" role="option" data-pick="${esc(o.name)}"><span>${esc(o.name)}</span><span>${e.carry?`± ${e.carry} m`:""}</span></button>`;}).join("");
  const raw=(ui.pickQ||"").trim();
  if(raw&&!CATALOG.some(o=>sameName(o.name,raw))&&!bag.clubs.some(c=>sameName(c.name,raw)))
    html+=`<button type="button" role="option" data-pickcustom="1"><span>“${esc(raw.slice(0,24))}” als eigen club</span><span>afstand zelf invullen</span></button>`;
  if(!html)html=`<div class="small" style="padding:8px">${raw&&bag.clubs.some(c=>sameName(c.name,raw))?"Deze club zit al in je tas.":"Geen club gevonden."}</div>`;
  return html;
}
function brandChips(cur){
  const q=(ui.pickQ||"").trim().toLowerCase();
  const used=[...new Set(bag.clubs.map(c=>c.brand).filter(Boolean))];
  const all=[...used,...BRANDS.filter(b=>!used.some(u=>sameName(u,b)))];
  const hits=all.filter(b=>!q||b.toLowerCase().includes(q)||brandAbbr(b).toLowerCase()===q);
  let html=hits.slice(0,q?20:12).map(b=>`<button type="button" class="chip" data-setbrand="${esc(b)}" aria-pressed="${sameName(b,cur.brand||"")}">${esc(b)}</button>`).join("");
  const raw=(ui.pickQ||"").trim();
  if(raw&&!all.some(b=>sameName(b,raw))&&!CATALOG.some(o=>o.hay.includes(raw.toLowerCase())))
    html+=`<button type="button" class="chip" data-setbrand="${esc(raw.slice(0,24))}" aria-pressed="false">“${esc(raw.slice(0,24))}” als merk</button>`;
  if(cur.brand)html+=`<button type="button" class="chip ghost" data-setbrand="" aria-pressed="false">Geen merk</button>`;
  return html||`<span class="small">Geen merk gevonden.</span>`;
}
function pickerHtml(){
  const cur=!String(ui.picking).startsWith("new")&&bag.clubs.find(c=>c.id===ui.picking);
  return`<div class="picker">
    <input id="pickq" type="search" placeholder="${cur?"Zoek merk of club…":"Zoek club, bijv. hybride 7"}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" value="${esc(ui.pickQ||"")}">
    ${cur?`<div class="label">Merk van ${esc(cur.name)}${cur.brand?` · nu ${esc(cur.brand)}`:""}</div><div class="chips" id="brandChips">${brandChips(cur)}</div>`:""}
    <div class="label">${cur?`${esc(cur.name)} wisselen voor`:ui.picking==="new-out"?"Reserveclub toevoegen":"Club toevoegen"}</div>
    <div class="picklist" id="pickList" role="listbox">${pickOptions()}</div>
    <div class="row">${cur?`<button class="btn ${ui.armed===cur.id?"warn":"ghost"}" type="button" data-del="${esc(cur.id)}">${ui.armed===cur.id?"Tik nogmaals om te verwijderen":"Verwijder club"}</button>`:""}<button class="btn ghost" type="button" data-act="pickCancel" style="flex:1">Sluiten</button></div>
  </div>`;
}
function applyPick(name,custom){
  const opt=custom?{name:String(name).trim().slice(0,24),carry:0,total:0}:CATALOG.find(x=>x.name===name);
  if(!opt||!opt.name)return;
  const est=custom?{carry:0,total:0}:estimate(opt);
  let id;
  if(String(ui.picking).startsWith("new")){id="c"+Date.now().toString(36);const out=ui.picking==="new-out";
    bag.clubs.push({id,name:opt.name,carry:est.carry,total:est.total,brand:"",inBag:!out});
    ui.swapMsg=`${opt.name} toegevoegd${out?" bij 'niet in mijn tas'":""}${est.carry?` met een geschatte carry van ${est.carry} m`:""}. Vul je eigen afstand in als die anders is.`;}
  else{const c=bag.clubs.find(x=>x.id===ui.picking);if(!c)return;id=c.id;const old=c.name,oldCarry=+c.carry;
    c.name=opt.name;if(!custom){c.carry=est.carry;c.total=est.total;}
    const diff=est.carry-oldCarry;
    ui.swapMsg=`${old} vervangen door ${opt.name}${est.carry?`: geschat ${est.carry} m carry (${diff>0?diff+" m langer":diff<0?(-diff)+" m korter":"even ver"})`:""}. De lijst is bijgewerkt; pas de afstand aan als die anders is.`;}
  bag.example=false;sortBag();ui.flash=id;ui.picking=null;ui.pickQ="";persist();render();
  ui.flash=null;
}
function overviewHtml(){
  const list=allWithCarry(),odd=outliers();
  const oddHtml=Object.keys(odd).map(id=>{const a=bag.clubs.find(c=>c.id===id),b=odd[id];
    return`<div class="flagline" style="background:var(--surface-2)"><i></i><div><b>${esc(a.name)}</b> (${a.carry} m) komt korter dan je ${esc(b.name)} (${b.carry} m). Klopt die meting? Tot je hem aanpast telt de ${esc(a.name)} niet mee in het clubadvies.</div></div>`;}).join("");
  const max=Math.max(1,...list.map(c=>+c.total||+c.carry));
  const gaps=[];
  const gl=playable();
  for(let i=1;i<gl.length;i++){const g=gl[i].carry-gl[i-1].carry;if(g>18)gaps.push(`Groot gat (${g} m) tussen ${esc(gl[i-1].name)} en ${esc(gl[i].name)}.`);if(g<5)gaps.push(`${esc(gl[i-1].name)} en ${esc(gl[i].name)} liggen maar ${g} m uit elkaar.`);}
  return`<h2>Afstanden overzicht</h2>${oddHtml}
    <div class="gapbar">${list.slice().reverse().map(c=>`<div class="gaprow"><span>${esc(c.name)}</span><span class="track"><b style="width:${(c.carry/max*100).toFixed(1)}%"></b>${c.total>c.carry?`<em style="left:${(c.carry/max*100).toFixed(1)}%;width:${((c.total-c.carry)/max*100).toFixed(1)}%"></em>`:""}</span><span class="num" style="font-size:17px;font-weight:600;text-align:right">${c.carry}</span></div>`).join("")}</div>
    <div class="small">Groen = carry, geel = uitrol.</div>
    ${gaps.length?`<ul class="tips">${gaps.map(g=>`<li><span>${g}</span></li>`).join("")}</ul>`:""}`;
}
const ARROW_DOWN=`<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4v12M5 11l5 5 5-5"/></svg>`;
const ARROW_UP=`<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 16V4M5 9l5-5 5 5"/></svg>`;
function clubRow(c){
  const out=c.inBag===false;
  return`<div class="club${ui.flash===c.id?" flash":""}${out?" out":""}" data-id="${esc(c.id)}">
    <button type="button" class="grip" aria-label="Versleep ${esc(c.name)} (of gebruik pijltjes omhoog/omlaag)"><svg viewBox="0 0 14 20" fill="currentColor" aria-hidden="true"><circle cx="4" cy="4" r="1.7"/><circle cx="10" cy="4" r="1.7"/><circle cx="4" cy="10" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="4" cy="16" r="1.7"/><circle cx="10" cy="16" r="1.7"/></svg></button>
    <button type="button" class="pick" data-picking="${esc(c.id)}" aria-haspopup="listbox" aria-expanded="${ui.picking===c.id}" aria-label="${esc(c.name)}${c.brand?", "+esc(c.brand):""}: club of merk wijzigen"><span class="cn">${esc(c.name)}</span>${c.brand?`<em class="ab" title="${esc(c.brand)}">${esc(brandAbbr(c.brand))}</em>`:""}<i aria-hidden="true">▾</i></button>
    <input id="${esc(c.id)}-carry" class="n" type="text" inputmode="numeric" value="${c.carry||""}" data-f="carry" aria-label="Carry ${esc(c.name)}" placeholder="–">
    <input id="${esc(c.id)}-total" class="n" type="text" inputmode="numeric" value="${c.total||""}" data-f="total" aria-label="Totaal ${esc(c.name)}" placeholder="–">
    <button type="button" class="mv" data-move="${esc(c.id)}" aria-label="${out?`${esc(c.name)} in de tas doen`:`${esc(c.name)} uit de tas halen`}" title="${out?"In de tas":"Uit de tas"}">${out?ARROW_UP:ARROW_DOWN}</button>
  </div>${ui.picking===c.id?pickerHtml():""}`;
}
function bagAdviceCard(){
  const adv=bagAdvice();
  if(!adv)return`<section class="card"><h2>Tasadvies voor je ronde</h2><div class="small">Kies eerst je baan en wat je speelt op het tabblad <b>Baan</b>. Dan rekent de app per hole uit welke clubs je nodig hebt.</div></section>`;
  const same=bag.clubs.every(c=>(c.inBag!==false)===adv.keepIds.has(c.id));
  return`<section class="card">
    <h2>Tasadvies voor je ronde</h2>
    <div class="small">${esc(course.name)} · ${adv.holes} holes. Gebaseerd op de holelengtes, je afstanden en je favoriete approach van ${bag.fav} m. Wind en ligging tellen niet mee.</div>
    <div class="label">Meenemen (${adv.take.length})</div>
    <div class="breakdown" style="grid-template-columns:auto 1fr;gap:5px 12px">${adv.take.map(({c,why})=>`<span><b>${esc(c.name)}</b></span><span class="small" style="text-align:left">${esc(why)}</span>`).join("")}</div>
    ${adv.leave.length?`<div class="label">Thuislaten (${adv.leave.length})</div>
    <div class="breakdown" style="grid-template-columns:auto 1fr;gap:5px 12px">${adv.leave.map(({c,reason})=>`<span>${esc(c.name)}</span><span class="small" style="text-align:left">${esc(reason)}</span>`).join("")}</div>`:""}
    ${same?`<div class="small">✓ Je tas staat al zo klaar.</div>`:`<button class="btn" type="button" data-act="applyBagAdvice">Zet mijn tas zo klaar</button>
    <div class="small">De clubs gaan naar "In mijn tas" en "Niet in mijn tas". Je kunt ze daarna altijd terugzetten.</div>`}
  </section>`;
}
function measuredCard(){
  const rows=bag.clubs.map(c=>({c,st:clubStats(c)})).filter(x=>x.st.n);
  return`<section class="card">
    <div class="row" style="justify-content:space-between"><h2>Gemeten met GPS</h2>
      <button class="pill" type="button" data-act="autoLearn" aria-pressed="${bag.autoLearn!==false}">${bag.autoLearn!==false?"✓ Tas leert mee":"Tas leert niet mee"}</button></div>
    ${rows.length?`<div class="breakdown" style="grid-template-columns:1fr auto auto;gap:6px 12px">
      ${rows.map(({c,st})=>`<span>${esc(c.name)}</span><span class="small">${st.good} goed · ${st.bad} mislukt</span><span>${st.avg?r(st.avg)+" m":"–"}</span>`).join("")}</div>
      <div class="small">Gemiddelde totale afstand van je laatste 10 goede slagen. Mislukte slagen tellen niet mee. ${bag.autoLearn!==false?"Na 3 goede slagen past de app de afstand van die club automatisch aan.":"Automatisch bijwerken staat uit."}</div>
      <button class="btn ghost" type="button" data-act="clearShots">${ui.confirmShots?"Tik nogmaals: alle metingen wissen":"Metingen wissen"}</button>`
    :`<div class="small">Nog geen slagen gemeten. Op het tabblad <b>Baan</b> tik je vlak voor een slag op <b>Ik sla nu</b>. Loop naar je bal: als je stilstaat vraagt de app of je bal daar ligt en of het een goede slag was.</div>`}
  </section>`;
}
function viewTas(){
  const inBag=bag.clubs.filter(c=>c.inBag!==false),outBag=bag.clubs.filter(c=>c.inBag===false);
  const n=inBag.length;
  const head=`<div class="club head"><span></span><span>Club</span><span>Carry</span><span>Totaal</span><span></span></div>`;
  return `
  <section class="card">
    <div class="row" style="justify-content:space-between"><h2>In mijn tas</h2><span class="pill num" style="font-size:14px${n>14?";color:var(--warn);border-color:var(--warn)":""}">${n}/14 clubs</span></div>
    ${bag.example?`<div class="flagline soft"><i></i><div>Dit is een <b>voorbeeldtas</b>. Vul je eigen clubs en afstanden in, of zet je eigen tas terug via <b>Back-up en herstel</b> onderaan.</div></div>`:""}
    ${ui.swapMsg?`<div class="flagline soft" aria-live="polite"><i></i><div>${esc(ui.swapMsg)}</div></div>`:""}
    ${n>14?`<div class="warnnote">Je hebt meer dan 14 clubs in je tas: in een wedstrijd is dat niet toegestaan. Haal er een uit met de pijl.</div>`:""}
    <div class="bag" data-section="in">
      ${head}
      ${inBag.length?inBag.map(clubRow).join(""):`<div class="empty">Je tas is leeg. Sleep clubs hierheen of tik op de pijl omhoog.</div>`}
    </div>
    ${ui.picking==="new"?pickerHtml():`<button class="btn" type="button" data-act="addClub">+ Club toevoegen</button>`}
    <div class="row"><span class="small">Sorteer:</span><button class="pill" type="button" data-act="sortClub" aria-pressed="${!bag.manual}">Op club</button><button class="pill" type="button" data-act="sortCarry">Op afstand</button>${bag.manual?`<span class="small">· eigen volgorde</span>`:""}</div>
    <div class="row" style="flex-wrap:nowrap"><label for="fav" class="small" style="flex:1">Favoriete afstand voor je approach (gebruikt bij layups)</label><input id="fav" type="text" inputmode="numeric" value="${bag.fav}" style="width:72px;text-align:center" aria-label="Favoriete approach-afstand in meters"><span class="small">m</span></div>
    <div class="small">Sleep aan <b>⠿</b> om te sorteren of naar de andere sectie. De pijl haalt een club uit je tas. Tik op een club om het merk te kiezen, de club te wisselen of te verwijderen. Alleen clubs in je tas tellen mee in het advies.</div>
  </section>
  <section class="card">
    <div class="row" style="justify-content:space-between"><h2>Niet in mijn tas</h2><span class="pill num" style="font-size:14px">${outBag.length} club${outBag.length===1?"":"s"}</span></div>
    <div class="bag" data-section="out">
      ${outBag.length?head+outBag.map(clubRow).join(""):`<div class="empty">Clubs die je hebt maar vandaag niet meeneemt. Sleep ze hierheen of tik op de pijl omlaag bij een club.</div>`}
    </div>
    ${ui.picking==="new-out"?pickerHtml():`<button class="btn ghost" type="button" data-act="addClubOut">+ Reserveclub toevoegen</button>`}
  </section>
  <section class="card" id="overview">${overviewHtml()}</section>
  ${bagAdviceCard()}
  ${measuredCard()}
  <details class="card backup" id="backupBox" ${ui.backupOpen?"open":""}>
    <summary><h2>Back-up en herstel</h2><span class="small">Tik om te openen</span></summary>
    <div class="small">Je tas, metingen en merken staan alleen op deze telefoon. Kopieer de tekst hieronder af en toe naar Notities; met "Herstel uit tekst" zet je hem terug, ook op een nieuwe telefoon.</div>
    ${ui.confirmReset?`<div class="confirm"><span>Huidige tas wissen en opnieuw beginnen met de voorbeeldtas?</span><button class="btn warn" type="button" data-act="resetBagYes">Ja, opnieuw beginnen</button><button class="btn ghost" type="button" data-act="resetBagNo">Annuleer</button></div>`
      :`<button class="btn ghost" type="button" data-act="resetBag">Opnieuw beginnen met voorbeeldtas</button>`}
    <div class="label">Of als tekst (voor Notities)</div>
    <textarea id="backup" spellcheck="false">${esc(JSON.stringify({clubs:bag.clubs,fav:bag.fav,shots:bag.shots||[],autoLearn:bag.autoLearn!==false,manual:!!bag.manual,history}))}</textarea>
    <div class="row"><button class="btn ghost" type="button" data-act="copyBackup">Kopieer</button><button class="btn ghost" type="button" data-act="restore">Herstel uit tekst</button><span class="small" id="bkMsg" aria-live="polite"></span></div>
  </details>
  <div class="small" style="text-align:center">Mijn Caddy · versie ${esc(APP_VERSION)}</div>`;
}
function brandOptions(){
  const q=(ui.brandQ||"").trim().toLowerCase();
  const used=[...new Set(bag.clubs.map(c=>c.brand).filter(Boolean))];
  const all=[...used,...BRANDS.filter(b=>!used.some(u=>sameName(u,b)))];
  const hits=all.filter(b=>!q||b.toLowerCase().includes(q));
  let html=hits.map(b=>`<button type="button" role="option" data-brand="${esc(b)}"><span>${esc(b)}</span><span>${used.some(u=>sameName(u,b))?"al in je tas":""}</span></button>`).join("");
  const raw=(ui.brandQ||"").trim();
  if(raw&&!all.some(b=>sameName(b,raw)))html+=`<button type="button" role="option" data-brandcustom="1"><span>“${esc(raw.slice(0,24))}” gebruiken</span><span>eigen merk</span></button>`;
  return html||`<div class="small" style="padding:8px">Geen merk gevonden.</div>`;
}
function brandPickerHtml(c){
  return`<div class="picker">
    <div class="label">Merk van ${esc(c.name)}</div>
    <input id="brandq" type="search" placeholder="Typ om te zoeken, bijv. Titleist" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" value="${esc(ui.brandQ||"")}">
    <div class="picklist" id="brandList" role="listbox">${brandOptions()}</div>
    <div class="row">${c.brand?`<button class="btn ghost" type="button" data-act="brandClear">Merk weghalen</button>`:""}<button class="btn ghost" type="button" data-act="brandCancel">Annuleer</button></div>
  </div>`;
}
function setBrand(b){
  const c=bag.clubs.find(x=>x.id===ui.brandFor);if(c){c.brand=String(b||"").trim().slice(0,24);persist();}
  ui.brandFor=null;ui.brandQ="";render();
}
function openBrand(id){
  ui.brandFor=id;ui.brandQ="";ui.picking=null;ui.armed=null;render();
  const q=document.getElementById("brandq");if(q){q.focus();q.scrollIntoView({block:"center",behavior:"smooth"});}
}

