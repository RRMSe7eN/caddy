/* Mijn Caddy - view-baan.js
   Tabblad Baan: hole, afstanden, advies, hindernissen, slag meten, kaart en weer. */
"use strict";
/* ---------- Baan ---------- */
function viewBaan(){
  if(live.loadMsg)return`<section class="card"><h2>Even geduld</h2><div>${esc(live.loadMsg)}</div></section>`;
  if(!course||ui.chooser)return chooser();
  const h=curHole();
  // Baan klein bovenaan: tijdens een ronde wissel je zelden van baan
  const top=`<section class="card coursebar"><div style="min-width:0"><span class="label">Baan</span><b>${esc(course.name)}</b></div>${courseSwitch()}</section>`;
  if(course.picked===false)return top+loopPicker();
  if(!h)return top+`<section class="card"><h2>Geen holedata</h2><div>Voor deze baan staan nog geen holes op OpenStreetMap. Je kunt wel het weer gebruiken en afstanden zelf invullen bij <b>Slag</b>.</div>${wxCard()}</section>`;
  const g=gpsInfo();
  const n=course.holes.length;
  const sug=live.suggest!=null?`<div class="flagline soft"><i></i><div style="flex:1">Je staat bij de tee van hole ${esc(holeName(course.holes[live.suggest]))}.</div><button class="btn" type="button" data-act="takeSuggest" style="min-height:36px;padding:6px 12px">Ga naar hole ${esc(course.holes[live.suggest].no)}</button></div>`:"";
  let yard;
  if(g&&!g.far)yard=`<div class="yard"><div><span class="label">Voor</span><b>${r(g.front)}</b></div><div class="c"><span class="label">${g.pin!=null?"⚑ Vlag":"Midden green"}</span><b>${r(g.pin!=null?g.pin:g.center)}</b></div><div><span class="label">Achter</span><b>${r(g.back)}</b></div></div>
    ${g.pin!=null?`<div class="small" style="text-align:center">Midden green ${r(g.center)} m · de vlag staat ${r(Math.abs(g.pin-g.center))} m ${g.pin<g.center-1?"voor":g.pin>g.center+1?"achter":"naast"} het midden</div>`:""}`;
  else if(g)yard=`<div class="flagline soft"><i></i><div>Je bent ${(g.center/1000).toFixed(1)} km van deze green. Afstanden verschijnen zodra je op de hole staat.</div></div>`;
  else yard=`<div class="flagline soft"><i></i><div style="flex:1">${live.gpsErr?esc(live.gpsErr):"Zet GPS aan voor afstanden tot de green."}${live.gpsErr&&live.gpsDenied?` <button type="button" class="linkbtn" data-panel="gps">Hoe zet ik dit aan?</button>`:""}</div>${live.watch==null?`<button class="btn" type="button" data-act="gps" style="min-height:36px;padding:6px 12px">GPS aan</button>`:""}</div>`;
  const el=live.elevGreen[ui.hole]!=null&&live.elevMe!=null&&g&&!g.far?live.elevGreen[ui.hole]-live.elevMe:null;
  const adv=holeAdvice(h,g);
  const s0=adv&&adv.steps[0],main=g&&!g.far?r(g.pin!=null?g.pin:g.center):null;
  const holeNo=h.lap===2?(course.startPos||1)+ui.hole:h.no;
  // Volgorde zoals je speelt: hole en afstand → advies → slag meten → kaart → details. Bij scrollen blijft bovenaan
  // een balkje met hole, afstand en club staan (minibar, zie bindMini).
  return `${top}
  <div class="minibar" id="minibar" aria-hidden="true"><span>Hole ${esc(holeNo)} · par ${h.par}</span><b>${main!=null?main+" m":r(holeLen(h))+" m"}</b><span>${s0?esc(s0.club):""}</span></div>
  <section class="card">
    <div class="holehead">
    <div class="holebar"><button type="button" data-act="prevHole" aria-label="Vorige hole" ${ui.hole===0?"disabled":""}>‹</button>
      <div class="mid"><span class="label">${h.loop?esc(h.loop)+" · ":""}Hole${h.lap===2?` ${esc(h.no)} · 2e keer`:""}</span><button type="button" class="holepick" data-act="pickHoles" aria-label="Hole ${esc(holeNo)}: tik om een andere hole te kiezen">${esc(holeNo)}<small>▾</small></button><span class="small">Par ${h.par}${h.parTagged===false?" (geschat)":""} · ${r(holeLen(h))} m${h.hcp?` · SI ${h.hcp}`:""}</span></div>
      ${ui.hole>=n-1&&ui.backHole==null?`<button type="button" data-act="finishRound" aria-label="Ronde afronden" title="Ronde afronden">✓</button>`:`<button type="button" data-act="nextHole" aria-label="Volgende hole" ${ui.hole>=n-1?"disabled":""}>›</button>`}</div>
    ${backHoleHtml()}
    ${sug}
    ${yard}
    ${noteLine(h)}
    ${el!=null?`<div class="small" style="text-align:center">Green ligt ${Math.abs(el)<1?"op gelijke hoogte":`${Math.abs(r(el))} m ${el>0?"hoger":"lager"}`} dan jij</div>`:""}
    </div>
    ${adviceHtml(adv)}
    ${adv?tapHtml(adv.tap):""}
    ${shotCard()}
    ${holeDoneBtn()}
    <div class="map${live.mapView?" zoomed":""}" id="map">${mapSvg(h,g)}${windBadge()}
      <div class="mapzoom" role="group" aria-label="Zoomen"><button type="button" data-act="mapIn" aria-label="Inzoomen">+</button><button type="button" data-act="mapOut" aria-label="Uitzoomen" ${live.mapView?"":"disabled"}>−</button><button type="button" data-act="mapFit" aria-label="Hele hole in beeld" ${live.mapView?"":"disabled"}>⤢</button></div>
      <div class="mapseg" role="group" aria-label="Kaartweergave"><button type="button" data-set="mapStyle" data-val="photo" aria-pressed="${ui.mapStyle!=="map"&&!ui.saver}" ${ui.saver?"disabled title=\"Uit in de besparingsmodus\"":""}>Foto</button><button type="button" data-set="mapStyle" data-val="map" aria-pressed="${ui.mapStyle==="map"}">Kaart</button></div>
      <span class="attr">${esc(mapAttr)}</span></div>
    ${live.placePin?`<div class="flagline" style="background:var(--flag);color:var(--flag-ink)"><i style="background:var(--flag-ink)"></i><div><b>Tik op de plek van de vlag</b> op de green. Zie je hem op de foto niet, schat dan: voor, midden of achter, links of rechts. Geldt alleen voor deze ronde.${live.pinMsg?`<br>${esc(live.pinMsg)}`:""}</div></div>`
      :live.placeGreen||live.placeTee?`<div class="flagline" style="background:var(--flag);color:var(--flag-ink)"><i style="background:var(--flag-ink)"></i><div><b>Tik op ${live.placeTee?"de afslagplaats (tee)":"het midden van de green"}</b> op de kaart. De app onthoudt de plek voor deze hole en rekent de lengte opnieuw uit.</div><button type="button" class="btn" data-act="${live.placeTee?"placeTee":"placeGreen"}" style="min-height:36px;padding:6px 12px">Annuleer</button></div>`
      :`<div class="small" style="text-align:center;margin-top:-6px">${live.tap?"Tik nogmaals om het meetpunt te verplaatsen":"Tik op de kaart om een afstand te meten"}</div>`}
    <div class="maptools">
      <button type="button" class="pill" data-act="placePin" aria-pressed="${!!live.placePin}">${live.placePin?"Annuleer":pinOf(h)?"⚑ Vlag verplaatsen":"⚑ Vlag plaatsen"}</button>
      ${pinOf(h)?`<button type="button" class="pill" data-act="clearPin">Vlag weghalen</button>`:""}
      ${live.tap?`<button type="button" class="pill" data-act="clearTap">Meetpunt wissen</button>`:""}
    </div>
    ${layerPills()}
    ${hazardList(adv)}
    ${greenCard(h,g)}
    ${holeToolsRow(h)}
    <button class="btn ghost wide" type="button" data-act="toSlag">Zelf narekenen in Slag →</button>
  </section>
  ${wxCard()}`;
}
// Balkje bovenaan tonen zodra hole en afstand uit beeld zijn gescrold (wordt na elke render opnieuw gekoppeld)
let miniObs=null;
function bindMini(){
  if(miniObs){miniObs.disconnect();miniObs=null;}
  const head=document.querySelector(".holehead");
  if(!head||!("IntersectionObserver" in window)){document.body.classList.remove("show-minibar");return;}
  miniObs=new IntersectionObserver(([e])=>document.body.classList.toggle("show-minibar",!e.isIntersecting&&e.boundingClientRect.top<0));
  miniObs.observe(head);
}
// Weer: wordt automatisch ververst (bij openen en als het ouder is dan 10 minuten); met de knop kan het meteen
function wxCard(){
  const w=live.wx;
  const btn=`<button class="pill" type="button" data-act="refreshWx" ${live.wxBusy?"disabled":""}>${live.wxBusy?"Bezig…":"↻ Ververs"}</button>`;
  if(!w)return`<section class="card"><div class="row" style="justify-content:space-between"><h2>Weer</h2>${btn}</div><div class="small">${live.wxErr?esc(live.wxErr):"Weer wordt opgehaald zodra je locatie of baan bekend is."}</div></section>`;
  const mins=live.wxAt?Math.max(0,Math.round((Date.now()-live.wxAt)/60000)):null;
  const ago=mins==null?"":mins<1?"zojuist":mins<120?`${mins} min geleden`:`${Math.round(mins/60)} uur geleden`;
  return`<section class="card"><div class="row" style="justify-content:space-between"><h2>Weer nu</h2>${btn}</div>
    <div class="wx">
      <div class="stat"><b>${r(w.temp)}°</b><span>Temperatuur</span></div>
      <div class="stat"><b>${r(w.spd)}</b><span>Wind km/u uit ${COMPASS[Math.round(w.dir/45)%8]}</span></div>
      <div class="stat"><b>${r(w.gust)}</b><span>Windstoten</span></div>
    </div>
    <div class="small">Meting van ${esc((w.time||"").slice(11,16))} (Open-Meteo werkt elk kwartier bij) · opgehaald ${ago}.${mins>60?` <b>Verouderd:</b> nieuw weer ophalen lukte niet (geen internet?). Het windadvies is daardoor minder zeker.`:""} Ververst vanzelf als het ouder is dan 10 minuten.${live.wxErr?" "+esc(live.wxErr):""}</div>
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
    return`<div class="shot"><div><span class="label">Slag ${nextShotNo(ui.hole)} met ${esc(s.name)} loopt</span><b>${d!=null?d+" m van je slagplek":"wachten op GPS…"}</b>
      <span class="small">Loop naar je bal. Als je stilstaat vraagt de app of je bal daar ligt.</span></div>
      <div class="row"><button class="btn" type="button" data-act="shotHere">Mijn bal ligt hier</button><button class="btn ghost" type="button" data-act="shotCancel">Annuleer</button></div></div>`;
  }
  const adv=lastPlan&&lastPlan.marks&&lastPlan.marks[0]?bag.clubs.find(c=>c.name===lastPlan.marks[0].club):null;
  // Volgt het advies, tenzij je zelf een andere club kiest (dat geldt dan tot de volgende slag of hole)
  const sel=ui.shotClub&&clubs.some(c=>c.id===ui.shotClub)?ui.shotClub:(adv&&clubs.includes(adv)?adv.id:clubs[clubs.length-1].id);
  live.shotSel=sel;
  return`<div class="shot">
    ${ui.lastShot?`<div class="small" style="color:var(--ink)">✓ ${esc(ui.lastShot.msg)}</div>`:""}
    <div class="row" style="flex-wrap:nowrap"><select id="shotClub" aria-label="Club voor deze slag">${clubs.map(c=>`<option value="${esc(c.id)}"${c.id===sel?" selected":""}>${esc(c.name)}</option>`).join("")}</select>
      <button class="btn" type="button" data-act="shotStart" ${gpsOk?"":"disabled"} style="white-space:nowrap">Ik sla nu · slag ${nextShotNo(ui.hole)}</button></div>
    <div class="small">${gpsOk?"Tik vlak voor je slag. Daarna meet de app hoe ver je bal kwam.":"Zet GPS aan om je slagen te meten."}${ui.shotMsg?" "+esc(ui.shotMsg):""}</div>
  </div>`;
}
// Hole afronden: altijd bereikbaar onder "Ik sla nu"; toont de score als je die al hebt ingevuld (aanpassen kan)
function holeDoneBtn(){
  const h=round.holes[Math.min(ui.hole,round.holes.length-1)];if(!h||ui.shot)return"";
  const n=holeShots(ui.hole).length;
  return`<button class="btn ${h.score!=null?"ghost":""} wide" type="button" data-act="holeDone">${h.score!=null?`✓ Score ${h.score} · aanpassen`:`Hole afronden${n?` · ${n} slag${n>1?"en":""} gemeten`:""}`}</button>`;
}
