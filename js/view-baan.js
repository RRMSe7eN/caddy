/* Mijn Caddy - view-baan.js
   Tabblad Baan, ingericht voor op de baan: de kaart vult het scherm (je ziet waar je slaat, de wind en het mikpunt),
   bovenop staan hole en afstand, onderin club, mikpunt en "Ik sla nu". Veeg het onderpaneel omhoog voor de rest
   (plan, ligging, tips, hindernissen, green, notitie, tee). Schermhoogte en vegen: swipe.js. */
"use strict";
function viewBaan(){
  if(live.loadMsg)return loadCard();
  if(!course||ui.chooser)return chooser();
  const h=curHole();
  const top=`<section class="card coursebar"><div style="min-width:0"><span class="label">Baan</span><b>${esc(course.name)}</b></div>${courseSwitch()}</section>`;
  if(course.picked===false)return top+loopPicker();
  if(!h)return top+`<section class="card"><h2>Geen holedata</h2><div>Voor deze baan staan nog geen holes op OpenStreetMap. Je kunt wel zelf rekenen met afstand en wind.</div><button class="btn ghost" type="button" data-panel="calc">Zelf rekenen</button><h3>Weer</h3>${weatherBody()}</section>`;
  const g=gpsInfo(),n=course.holes.length,on=g&&!g.far;
  const el=live.elevGreen[ui.hole]!=null&&live.elevMe!=null&&on?live.elevGreen[ui.hole]-live.elevMe:null;
  const zc=playZone(h,g); // tee-color.js: kleur van de gele kaart (en de ligging als je naar een andere plek loopt)
  const adv=holeAdvice(h,g);live.adv=adv; // live.adv: voor de overlays Waarom en Hindernissen
  const holeNo=holeNoOf(ui.hole);
  return`<div class="play" id="play">
    <div class="map${live.mapView?" zoomed":""}" id="map">${mapSvg(h,g)}
      <div class="mapzoom" role="group" aria-label="Hele hole en groot scherm"><button type="button" class="zfit${live.mapView||live.peekTee===mapKey()?" act":""}" data-act="mapFit" aria-label="Hele hole in beeld" title="Hele hole in beeld">${ico("fit")}<small>Hele hole</small></button>${fullBtn()}</div>
      <span class="attr">${esc(mapAttr)}</span></div>
    <div class="ptop">
      <button type="button" class="pbtn" data-act="prevHole" aria-label="Vorige hole" ${ui.hole===0?"disabled":""}>‹</button>
      <div class="pmid"><button type="button" class="holepick" data-act="pickHoles" aria-label="Hole ${esc(holeNo)}: tik om een andere hole te kiezen">Hole ${esc(holeNo)}<small>▾</small></button>
        <button type="button" class="plbl" data-act="pickHoles" aria-label="Hole en ronde: holes kiezen, andere baan, afronden">Par ${h.par}${h.parTagged===false?"?":""} · ${r(holeLen(h))} m${h.hcp?` · SI ${h.hcp}`:""}${h.lap===2?" · 2e keer":""}</button></div>
      ${ui.hole>=n-1?`<button type="button" class="pbtn" data-act="finishRound" aria-label="Laatste hole: score invullen en ronde opslaan">🏁</button>`:`<button type="button" class="pbtn" data-act="nextHole" aria-label="Volgende hole: score invullen en verder">›</button>`}
      ${distBox(h,g,el)}${placing()?"":backHoleHtml()||nextTeePill()}
    </div>
    <div class="pleft">${wxChip()}${toolCol("L",h,adv)}</div>
    ${mapToolsHtml(h,adv)}
    <div class="pdock" id="pdock" style="--pc-bg:${zc.bg};--pc-ink:${zc.ink}">
      ${placing()?"":suggestLine()||gpsLine(g)||noteLine(h)||greenNear(h,g)?`<div class="pnotes">${suggestLine()}${greenNear(h,g)}${gpsLine(g)}${noteLine(h)}</div>`:""}
      ${placeBar()||playCard(adv)}
    </div>
  </div>`;
}
// Platte strook onder Hole bovenaan (alleen met GPS op de hole): afstand groot en groen, daarnaast midden/vlag, hoogte en voor/achter.
// Voor/achter alleen als de green als vlak op de kaart staat; anders zou het lijken alsof dat gemeten is.
function distBox(h,g,el){
  if(!g||g.far)return""; // zonder GPS geen strook: lengte en par staan al onder Hole
  const pin=g.pin!=null,hi=el!=null&&Math.abs(el)>=2?` ${el>0?"↑":"↓"}${Math.abs(r(el))} m`:"",m=r(pin?g.pin:g.center);
  const fb=g.shape?`<span class="pd-long">${r(g.front)} voor · ${r(g.back)} achter</span><span class="pd-short">${r(g.front)}–${r(g.back)}</span>`:`<span class="pd-long">geen green-vlak</span>`;
  return`<div class="pdist" aria-label="${m} meter tot ${pin?"de vlag":"het midden van de green"}${g.shape?`, ${r(g.front)} tot de voorkant, ${r(g.back)} tot de achterkant`:""}"><b>${m}</b><span>${pin?"⚑ vlag":"midden"}${hi}</span>${fb}</div>`;
}
// Iets aanwijzen op de kaart (vlag, tee of green): de gele kaart onderin wordt even een plaatsbalk met uitleg en
// Annuleren, zodat je niet per ongeluk "Ik sla nu" tikt. Het weer en de knoppen bovenin blijven staan.
const placing=()=>!!(live.placePin||live.placeTee||live.placeGreen||live.drawHz);
function placeBar(){
  if(!placing())return"";
  if(live.drawHz){const z=live.drawHz,n=z.pts.length; // bunker of water tekenen (play-actions.js)
    return`<div class="pcard placebar" role="status"><div class="pc-top"><span><b>Tik punten rond ${z.t==="water"?"het water":z.t==="green"?"de green":"de bunker"}</b><small>${n?`${n} punt${n>1?"en":""}`:"Inzoomen mag"} · minstens 3 · onthouden voor deze baan</small></span></div>
    <div class="pc-btns hzb"><button class="btn ghost" type="button" data-act="hzCancel">Annuleren</button><button class="btn ghost" type="button" data-act="hzUndo" ${n?"":"disabled"}>Punt terug</button><button class="btn" type="button" data-act="hzDone" ${n>2?"":"disabled"}>Klaar</button></div></div>`;}
  const pin=live.placePin,what=pin?"⚑ Tik op de green waar de vlag staat":live.placeTee?"Tik op de afslagplaats (tee)":"Tik op het midden van de green";
  const sub=pin?(live.pinMsg?esc(live.pinMsg):"Alleen voor deze ronde"):"Onthouden voor deze baan";
  const act=pin?"placePin":live.placeTee?"placeTee":"placeGreen";
  return`<div class="pcard placebar" role="status"><div class="pc-top"><span><b>${what}</b><small>${sub}</small></span></div>
    <div class="pc-btns"><button class="btn ghost" type="button" data-act="${act}">Annuleren</button>${pin&&pinOf(curHole())?`<button class="btn" type="button" data-act="clearPin">Vlag verwijderen</button>`:""}</div></div>`;
}
function suggestLine(){
  if(live.suggest==null)return"";
  const s=course.holes[live.suggest];
  return`<div class="flagline soft"><i></i><div style="flex:1">Je staat bij de tee van hole ${esc(holeName(s))}.</div><button class="btn" type="button" data-act="takeSuggest">Naar hole ${esc(s.no)}</button></div>`;
}
// Zonder GPS of ver van de hole: één regel, met de knop om GPS aan te zetten
function gpsLine(g){
  if(g&&!g.far)return"";
  if(g)return""; // ver van de hole: staat in het venster Meer (view-shot.js moreBody)
  return`<div class="flagline soft"><i></i><div style="flex:1">${live.gpsErr?esc(live.gpsErr):"Zet GPS aan voor afstanden."}${live.gpsErr&&live.gpsDenied?` <button type="button" class="linkbtn" data-panel="gps">Hoe?</button>`:""}</div>${live.watch==null?`<button class="btn" type="button" data-act="gps">GPS aan</button>`:`<button class="btn ghost" type="button" data-panel="calc">Zelf rekenen</button>`}</div>`;
}
// Geen balkje meer nodig: hole en afstand blijven altijd in beeld (render.js roept dit nog aan)
function bindMini(){document.body.classList.remove("show-minibar");}
// Linksboven: wind (pijl ten opzichte van de hole), stoten en temperatuur. Tik = weervenster (weatherBody, "wx"); druppel = regen op komst.
// Tijdens ophalen draait er een rondje; daarna licht het knopje even op (ook bij automatisch verversen).
function wxChip(){
  const w=live.wx,old=live.wxAt&&Date.now()-live.wxAt>3600000,age=live.wxFlash?Date.now()-live.wxFlash:9e9;
  const gust=w&&w.gust>=w.spd+8?r(w.gust):null; // flinke windstoten: erbij in de knop
  const cls=live.wxBusy?" busy":age<1200?" fresh":"";
  return`<button type="button" class="pbtn wxchip${cls}" data-act="wxTap" ${age<1200?`style="animation-delay:-${age}ms"`:""} aria-label="Weer en de komende 4 uur${w&&rainSoon(w)?", regen op komst":""}${w?`: wind ${r(w.spd)} km/u${gust?`, stoten ${gust}`:""}, ${r(w.temp)} graden`:""}">${w?`${windBadge()||`<b>${r(w.spd)}</b>`}${gust?`<small class="gst">↯${gust}</small>`:""}<small>${r(w.temp)}°${old?" !":""}</small>`:`<small>weer</small>`}${live.wxBusy?`<i class="wxspin" aria-hidden="true"></i>`:""}${rainSoon(w)?`<em class="pbadge rain" aria-hidden="true">${ico("drop")}</em>`:""}</button>`;
}

// Baan ophalen (course.js): 2 stappen bij OpenStreetMap. De kaartserver zegt niet hoe ver hij is, dus de balk is een
// schatting (loadPct in course.js).
function loadCard(){
  const sec=Math.round((Date.now()-(live.loadT0||Date.now()))/1000),st=live.loadStep||1,p=loadPct(st,sec);
  const name=st===1?"Buitenrand van de baan zoeken":"Holes, greens en hindernissen ophalen";
  return`<section class="card loadcard"><h2>Even geduld</h2><div>${esc(live.loadMsg)}</div>
    <div class="lbar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div>
    <div class="lrow"><b>Stap ${st} van 2</b> · ${name}</div>
    <div class="small">${sec} s bezig · ±${p}% (geschat)${sec>40?" · de kaartserver is druk, het kan tot ruim een minuut duren":""}</div></section>`;
}
// Elke seconde de balk bijwerken zolang er geladen wordt
function loadTicker(){clearInterval(live.loadIv);live.loadIv=setInterval(()=>{if(!live.loadMsg){clearInterval(live.loadIv);return;}if(ui.tab==="baan"&&!ui.panel)render();},1000);}
// Weervenster (tik op het weerknopje): droog of nat in één zin, dan nu + de komende 4 uur per uur
function weatherBody(){
  const w=live.wx;if(!w)return`<div class="small">${live.wxBusy?"Weer wordt opgehaald…":esc(live.wxErr||"Nog geen weer. Zet GPS aan of kies een baan.")}</div>`;
  const arrow=d=>`<i class="wxar" style="transform:rotate(${r((d+180)%360)}deg)" aria-hidden="true">↑</i>`,dir=d=>COMPASS[Math.round(d/45)%8];
  const row=(t,x,now)=>`<tr${now?' class="now"':""}><th>${t}</th><td class="wxk">${ico(wxKind(x.code))}</td>
    <td>${x.pp!=null?`${r(x.pp)}%${x.mm>=0.1?` <small>${x.mm.toFixed(1).replace(".",",")} mm</small>`:""}`:x.mm>=0.1?`${x.mm.toFixed(1).replace(".",",")} mm`:"droog"}</td>
    <td>${arrow(x.dir)} ${r(x.spd)}${x.gust>=x.spd+8?` <small>↯${r(x.gust)}</small>`:""} <small>${dir(x.dir)}</small></td><td>${r(x.temp)}°</td></tr>`;
  const at=live.wxAt?new Date(live.wxAt).toTimeString().slice(0,5):"";
  return`<div class="wxsum${wetNow(w)||(w.hours||[]).some(wetHour)?" wet":""}">${esc(wxSummary(w))}</div>
    <table class="wxtab"><thead><tr><th></th><th></th><th>Regen</th><th>Wind km/u</th><th>Temp</th></tr></thead>
    <tbody>${row("Nu",w,true)}${(w.hours||[]).map(h=>row(h.t,h)).join("")}</tbody></table>
    ${(w.hours||[]).length?"":`<div class="small">De verwachting per uur komt bij de volgende keer verversen.</div>`}
    <div class="small">${live.wxAt&&Date.now()-live.wxAt>3600000?"<b>Verouderd</b> (geen internet?): het windadvies is minder zeker. ":""}Bijgewerkt ${at} · bron Open-Meteo. Regen = kans op regen in dat uur. ↯ = windstoten.</div>
    <button type="button" class="btn ghost" data-act="wxRefresh" ${live.wxBusy?"disabled":""}>${live.wxBusy?"Bezig…":"Verversen"}</button>`;
}
