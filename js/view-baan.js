/* Mijn Caddy - view-baan.js
   Tabblad Baan, ingericht voor op de baan: de kaart vult het scherm (je ziet waar je slaat, de wind en het mikpunt),
   bovenop staan hole en afstand, onderin club, mikpunt en "Ik sla nu". Veeg het onderpaneel omhoog voor de rest
   (plan, ligging, tips, hindernissen, green, notitie, tee). Schermhoogte en vegen: play-sheet.js. */
"use strict";
function viewBaan(){
  if(live.loadMsg)return`<section class="card"><h2>Even geduld</h2><div>${esc(live.loadMsg)}</div></section>`;
  if(!course||ui.chooser)return chooser();
  const h=curHole();
  const top=`<section class="card coursebar"><div style="min-width:0"><span class="label">Baan</span><b>${esc(course.name)}</b></div>${courseSwitch()}</section>`;
  if(course.picked===false)return top+loopPicker();
  if(!h)return top+`<section class="card"><h2>Geen holedata</h2><div>Voor deze baan staan nog geen holes op OpenStreetMap. Je kunt wel afstanden zelf invullen bij <b>Slag</b>.</div>${wxBody()}</section>`;
  const g=gpsInfo(),n=course.holes.length,on=g&&!g.far;
  const el=live.elevGreen[ui.hole]!=null&&live.elevMe!=null&&on?live.elevGreen[ui.hole]-live.elevMe:null;
  const adv=holeAdvice(h,g);live.adv=adv; // live.adv: voor de overlays Waarom en Hindernissen
  const holeNo=holeNoOf(ui.hole),snap=ui.shot||live.suggest!=null?Math.max(1,playSnapNow()):playSnapNow(),open=snap===2;
  return`<div class="play" id="play">
    <div class="map${live.mapView?" zoomed":""}" id="map">${mapSvg(h,g)}
      <div class="mapzoom" role="group" aria-label="Zoomen"><button type="button" data-act="mapIn" aria-label="Inzoomen">+</button><button type="button" data-act="mapOut" aria-label="Uitzoomen" ${live.mapView?"":"disabled"}>−</button><button type="button" data-act="mapFit" aria-label="Hele hole in beeld" ${live.mapView?"":"disabled"}>⤢</button></div>
      <span class="attr">${esc(mapAttr)}</span></div>
    <div class="ptop">
      <button type="button" class="pbtn" data-act="prevHole" aria-label="Vorige hole" ${ui.hole===0?"disabled":""}>‹</button>
      <div class="pmid"><button type="button" class="holepick" data-act="pickHoles" aria-label="Hole ${esc(holeNo)}: tik om een andere hole te kiezen">Hole ${esc(holeNo)}<small>▾</small></button>
        <button type="button" class="plbl" data-panel="course">Par ${h.par}${h.parTagged===false?"?":""} · ${r(holeLen(h))} m${h.hcp?` · SI ${h.hcp}`:""}${h.lap===2?" · 2e keer":""}</button></div>
      <button type="button" class="pbtn" data-act="nextHole" aria-label="Volgende hole" ${ui.hole>=n-1?"disabled":""}>›</button>
    </div>
    ${placeBanner()||distBox(h,g,el)}
    ${tapChip(adv)}
    <div class="pright">${wxChip()}
      <button type="button" class="pbtn sm" data-act="placePin" aria-pressed="${!!live.placePin}">⚑<small>${live.placePin?"Stop":"Vlag"}</small></button>
      <button type="button" class="pbtn sm" data-panel="layers">≡<small>Kaart</small></button>
    </div>
    <div class="psheet${open?" open":snap===0?" low":""}" id="psheet">
      <button type="button" class="grab" data-act="playSheet" aria-expanded="${open}" aria-label="${open?"Minder tonen":"Meer tonen"}"><i></i></button>
      ${snap===0?`<div class="pscroll">${playLow(adv)}</div>`:`
      <div class="pscroll">
        ${backHoleHtml()}${suggestLine()}${gpsLine(g)}${noteLine(h)}
        ${adv?adviceHead(adv):`<div class="small">Geen advies voor deze hole.</div>`}

        ${shotCard()}
        ${open?`<div class="pmore">${live.tap&&adv?tapHtml(adv.tap):""}${adviceMore(adv)}${condLine(el)}${holeToolsRow(h,adv)}
          ${pinOf(h)&&!live.placePin?`<div class="maptools"><button type="button" class="pill" data-act="clearPin">Vlag weg</button></div>`:""}</div>`
          :`<button type="button" class="linkbtn pmorebtn" data-act="playSheet">Meer: plan, ligging, tips ▴</button>`}
      </div>`}
    </div>
  </div>`;
}
// Linksboven op de kaart: afstand groot, voor en achter klein (en het hoogteverschil als dat telt)
function distBox(h,g,el){
  if(g&&!g.far){
    const pin=g.pin!=null,hi=el!=null&&Math.abs(el)>=2?` · ${el>0?"↑":"↓"}${Math.abs(r(el))} m`:"";
    return`<div class="pdist"><b>${r(pin?g.pin:g.center)}</b><span>${pin?"⚑ vlag":"midden"}${hi}</span><span>${r(g.front)} voor · ${r(g.back)} achter</span></div>`;
  }
  return`<div class="pdist off"><b>${r(holeLen(h))}</b><span>m vanaf de tee</span></div>`;
}
// Rechtsboven: wind (pijl ten opzichte van de hole) en temperatuur; tik = overlay Weer
function wxChip(){
  const w=live.wx,old=live.wxAt&&Date.now()-live.wxAt>3600000;
  return`<button type="button" class="pbtn wxchip" data-panel="wx" aria-label="Weer">${w?`${windBadge()||`<b>${r(w.spd)}</b>`}<small>${r(w.temp)}°${old?" !":""}</small>`:`<small>${live.wxBusy?"…":"weer"}</small>`}</button>`;
}
// Melding over de kaart als je iets op de kaart aanwijst (vlag, tee of green)
function placeBanner(){
  if(live.placePin)return`<div class="pnote"><b>Tik op de plek van de vlag</b> op de green. Alleen voor deze ronde.${live.pinMsg?`<br>${esc(live.pinMsg)}`:""}</div>`;
  if(live.placeGreen||live.placeTee)return`<div class="pnote"><b>Tik op ${live.placeTee?"de afslagplaats (tee)":"het midden van de green"}</b>. <button type="button" class="btn" data-act="${live.placeTee?"placeTee":"placeGreen"}">Annuleer</button></div>`;
  return"";
}
function suggestLine(){
  if(live.suggest==null)return"";
  const s=course.holes[live.suggest];
  return`<div class="flagline soft"><i></i><div style="flex:1">Je staat bij de tee van hole ${esc(holeName(s))}.</div><button class="btn" type="button" data-act="takeSuggest">Naar hole ${esc(s.no)}</button></div>`;
}
// Zonder GPS of ver van de hole: één regel, met de knop om GPS aan te zetten
function gpsLine(g){
  if(g&&!g.far)return"";
  if(g)return`<div class="small">Je bent ${(g.center/1000).toFixed(1)} km van deze green; afstanden verschijnen op de hole.</div>`;
  return`<div class="flagline soft"><i></i><div style="flex:1">${live.gpsErr?esc(live.gpsErr):"Zet GPS aan voor afstanden."}${live.gpsErr&&live.gpsDenied?` <button type="button" class="linkbtn" data-panel="gps">Hoe?</button>`:""}</div>${live.watch==null?`<button class="btn" type="button" data-act="gps">GPS aan</button>`:""}</div>`;
}
// Geen balkje meer nodig: hole en afstand blijven altijd in beeld (render.js roept dit nog aan)
function bindMini(){document.body.classList.remove("show-minibar");}
// Eén regel onder de afstanden: hoogteverschil (alleen als het telt) en het weer. Tik = overlay met het weer.
// Het advies rekent het weer al mee; deze regel laat zien waarmee, en waarschuwt als het weer verouderd is.
function condLine(el){
  const w=live.wx,mins=live.wxAt?Math.round((Date.now()-live.wxAt)/60000):null;
  const parts=[];
  if(el!=null&&Math.abs(el)>=2)parts.push(`green ${Math.abs(r(el))} m ${el>0?"hoger":"lager"}`);
  if(w)parts.push(`${r(w.temp)}° · wind ${r(w.spd)} km/u ${COMPASS[Math.round(w.dir/45)%8]}${mins>60?` · <b>weer verouderd</b>`:""}`);
  else parts.push(live.wxBusy?"weer ophalen…":"weer onbekend");
  return`<button type="button" class="condline linkbtn" data-panel="wx">${parts.join(" · ")} ›</button>`;
}
// Inhoud van de overlay "Weer". Wordt automatisch ververst (bij openen en als het ouder is dan 10 minuten).
function wxBody(){
  const w=live.wx;
  const btn=`<button class="btn ghost" type="button" data-act="refreshWx" ${live.wxBusy?"disabled":""}>${live.wxBusy?"Bezig…":"↻ Nu verversen"}</button>`;
  if(!w)return`<div class="small">${live.wxErr?esc(live.wxErr):"Het weer wordt opgehaald zodra je locatie of baan bekend is."}</div>${btn}`;
  const mins=live.wxAt?Math.max(0,Math.round((Date.now()-live.wxAt)/60000)):null;
  const ago=mins==null?"":mins<1?"zojuist":mins<120?`${mins} min geleden`:`${Math.round(mins/60)} uur geleden`;
  return`<div class="wx">
      <div class="stat"><b>${r(w.temp)}°</b><span>Temp.</span></div>
      <div class="stat"><b>${r(w.spd)}</b><span>Wind uit ${COMPASS[Math.round(w.dir/45)%8]}</span></div>
      <div class="stat"><b>${r(w.gust)}</b><span>Stoten</span></div>
    </div>
    <div class="small">Het advies rekent dit automatisch mee. Meting van ${esc((w.time||"").slice(11,16))}, opgehaald ${ago}; ververst vanzelf elke 10 minuten.${mins>60?" <b>Verouderd</b> (geen internet?): het windadvies is minder zeker.":""}${live.wxErr?" "+esc(live.wxErr):""}</div>
    ${btn}`;
}
// Paneel helemaal omlaag: één regel met het advies; tik of veeg omhoog voor de knoppen
function playLow(adv){
  const s0=adv&&adv.steps&&adv.steps[0];
  return`<button type="button" class="plow" data-snap="1" aria-label="Advies en knoppen tonen"><b>${s0?esc(s0.club):"Advies"}</b><span>${s0?esc(adv.where)+" · ":""}veeg omhoog ▴</span></button>`;
}
// Je mikpunt op de kaart: één label boven het paneel (het paneel groeit er niet van). ✕ of tik op de stip = weg.
function tapChip(adv){
  const t=live.tap&&adv&&adv.tap;if(!t)return"";
  return`<div class="ptap"><span><b>${t.club?esc(t.club):"–"}</b> · ${Math.round(t.d)} m${Math.round(t.plays)!==Math.round(t.d)?` <small>(speelt ${Math.round(t.plays)})</small>`:""}${t.short?" · buiten bereik":""}</span><button type="button" data-act="clearTap" aria-label="Mikpunt weghalen">✕</button></div>`;
}
