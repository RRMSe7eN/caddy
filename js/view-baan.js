/* Mijn Caddy - view-baan.js
   Tabblad Baan, ingericht voor op de baan: de kaart vult het scherm (je ziet waar je slaat, de wind en het mikpunt),
   bovenop staan hole en afstand, onderin club, mikpunt en "Ik sla nu". Veeg het onderpaneel omhoog voor de rest
   (plan, ligging, tips, hindernissen, green, notitie, tee). Schermhoogte en vegen: swipe.js. */
"use strict";
function viewBaan(){
  if(live.loadMsg)return loadCard();
  if(!course||ui.chooser)return welcomeCard()+planLine()+chooser(); // planLine: plan.js // welkomstkaart: view-settings.js
  const h=curHole();
  const top=`<section class="card coursebar"><div style="min-width:0"><span class="label">${t("nav.course")}</span><b>${esc(course.name)}</b></div>${courseSwitch()}</section>`;
  // Startscherm (3.17.0): eerst kiezen tussen Spelen, Bekijken en Plannen; Spelen toont daarna lus, holes en tee (plan.js startPlay)
  if(course.picked===false)return top+(startPlay()?loopPicker()+planCard():startChoice()+planCard());
  if(!h)return top+`<section class="card"><h2>${t("baan.noHoles")}</h2><div>${t("baan.noHolesTxt")}</div><button class="btn ghost" type="button" data-panel="calc">${t("tool.calc")}</button><h3>${t("baan.weather")}</h3>${weatherBody()}</section>`;
  const g=gpsInfo(),n=course.holes.length,on=g&&!g.far;
  const el=live.elevGreen[ui.hole]!=null&&live.elevMe!=null&&on?live.elevGreen[ui.hole]-live.elevMe:null;
  const zc=playZone(h,g); // tee-color.js: kleur van de gele kaart (en de ligging als je naar een andere plek loopt)
  const adv=holeAdvice(h,g);live.adv=adv; // live.adv: voor de overlays Waarom en Hindernissen
  const holeNo=holeNoOf(ui.hole);
  return`<div class="play" id="play">
    <div class="map${live.mapView?" zoomed":""}${perspOn()?" persp":""}" id="map">${mapSvg(h,g)}
      <div class="mapzoom" role="group" aria-label="${t("baan.zoomAria")}"><button type="button" class="zfit${live.mapView||live.peekTee===mapKey()?" act":""}" data-act="mapFit" aria-label="${t("baan.fitAria")}" title="${t("baan.fitAria")}">${ico("fit")}<small>${t("baan.fit")}</small></button>${fullBtn()}</div>
      <span class="attr">${esc(mapAttr)}</span></div>
    <div class="ptop">
      <button type="button" class="pbtn" data-act="prevHole" aria-label="${t("baan.prevHole")}" ${ui.hole===0?"disabled":""}>‹</button>
      <div class="pmid"><button type="button" class="holepick" data-act="pickHoles" aria-label="${t("baan.holePickAria",{no:esc(holeNo)})}">${t("c.holeN",{no:esc(holeNo)})}<small>▾</small></button>
        <button type="button" class="plbl" data-act="pickHoles" aria-label="${t("baan.holeMenuAria")}">Par ${h.par}${h.parTagged===false?"?":""} · ${r(holeLen(h))} m${h.hcp?` · SI ${h.hcp}`:""}${h.lap===2?" · "+t("baan.lap2"):""}</button></div>
      ${ui.hole>=n-1?`<button type="button" class="pbtn" data-act="finishRound" aria-label="${t("baan.lastHoleAria")}">🏁</button>`:`<button type="button" class="pbtn" data-act="nextHole" aria-label="${t("baan.nextHoleAria")}">›</button>`}
      ${distBox(h,g,el)}${placing()?"":viewPill()||backHoleHtml()||nextTeePill()}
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
  const fb=g.shape?`<span class="pd-long">${t("dist.fb",{f:r(g.front),b:r(g.back)})}</span><span class="pd-short">${r(g.front)}–${r(g.back)}</span>`:`<span class="pd-long">${t("dist.noFb")}</span>`;
  return`<div class="pdist" aria-label="${t(pin?"dist.ariaPin":"dist.ariaMid",{m})}${g.shape?t("dist.ariaFb",{f:r(g.front),b:r(g.back)}):""}"><b>${m}</b><span>${t(pin?"dist.flag":"dist.mid")}${hi}</span>${fb}</div>`;
}
// Iets aanwijzen op de kaart (vlag, tee of green): de gele kaart onderin wordt even een plaatsbalk met uitleg en
// Annuleren, zodat je niet per ongeluk "Ik sla nu" tikt. Het weer en de knoppen bovenin blijven staan.
const placing=()=>!!(live.placePin||live.placeTee||live.placeGreen||live.drawHz);
function placeBar(){
  if(!placing())return"";
  if(live.drawHz){const z=live.drawHz,n=z.pts.length; // bunker of water tekenen (play-actions.js)
    return`<div class="pcard placebar" role="status"><div class="pc-top"><span><b>${t(z.t==="water"?"place.hzWater":z.t==="green"?"place.hzGreen":"place.hzBunker")}</b><small>${n?t("place.points",{n}):t("place.zoomOk")} · ${t("place.min3")}</small></span></div>
    <div class="pc-btns hzb"><button class="btn ghost" type="button" data-act="hzCancel">${t("c.cancel")}</button><button class="btn ghost" type="button" data-act="hzUndo" ${n?"":"disabled"}>${t("place.undoPt")}</button><button class="btn" type="button" data-act="hzDone" ${n>2?"":"disabled"}>${t("c.done")}</button></div></div>`;}
  const pin=live.placePin,what=t(pin?"place.pin":live.placeTee?"place.tee":"place.green");
  const sub=pin?(live.pinMsg?esc(live.pinMsg):t("place.roundOnly")):t("place.remember");
  const act=pin?"placePin":live.placeTee?"placeTee":"placeGreen";
  return`<div class="pcard placebar" role="status"><div class="pc-top"><span><b>${what}</b><small>${sub}</small></span></div>
    <div class="pc-btns"><button class="btn ghost" type="button" data-act="${act}">${t("c.cancel")}</button>${pin&&pinOf(curHole())?`<button class="btn" type="button" data-act="clearPin">${t("place.clearPin")}</button>`:""}</div></div>`;
}
function suggestLine(){
  if(live.suggest==null)return"";
  const s=course.holes[live.suggest];
  return`<div class="flagline soft"><i></i><div style="flex:1">${t("baan.atTee",{name:esc(holeName(s))})}</div><button class="btn" type="button" data-act="takeSuggest">${t("baan.goHole",{no:esc(s.no)})}</button></div>`;
}
// Zonder GPS of ver van de hole: één regel, met de knop om GPS aan te zetten
function gpsLine(g){
  if(g&&!g.far)return"";
  if(g)return""; // ver van de hole: staat in het venster Meer (view-shot.js moreBody)
  return`<div class="flagline soft"><i></i><div style="flex:1">${live.gpsErr?esc(t(live.gpsErr)):t("baan.gpsForDist")}${live.gpsErr&&live.gpsDenied?` <button type="button" class="linkbtn" data-panel="gps">${t("baan.how")}</button>`:""}</div>${live.watch==null?`<button class="btn" type="button" data-act="gps">${t("baan.gpsOn")}</button>`:`<button class="btn ghost" type="button" data-panel="calc">${t("tool.calc")}</button>`}</div>`;
}
// Linksboven: wind (pijl ten opzichte van de hole), stoten en temperatuur. Tik = weervenster (weatherBody, "wx").
// Bolletje (zelfde stijl als bij Hindernis) alleen als er nu of binnen een uur iets valt: 1 druppel, 3 druppels (hard) of bliksem.
// Tijdens ophalen draait er een rondje; daarna licht het knopje even op (ook bij automatisch verversen).
function wxChip(){
  const w=live.wx,old=live.wxAt&&Date.now()-live.wxAt>3600000,age=live.wxFlash?Date.now()-live.wxFlash:9e9;
  const gust=w&&w.gust>=w.spd+8?r(w.gust):null; // flinke windstoten: erbij in de knop
  const cls=live.wxBusy?" busy":age<1200?" fresh":"",rk=rainKind(w); // bolletje: druppel, drie druppels of bliksem (live.js)
  return`<button type="button" class="pbtn wxchip${cls}" data-act="wxTap" ${age<1200?`style="animation-delay:-${age}ms"`:""} aria-label="${t("wx.chip")}${rk?t({light:"wx.chipRain",heavy:"wx.chipHeavy",storm:"wx.chipStorm"}[rk]):""}${w?t("wx.chipNow",{kmh:r(w.spd),temp:r(w.temp),g:gust?t("wx.gusts",{g:gust}):""}):""}">${w?`${windBadge()||`<b>${r(w.spd)}</b>`}${gust?`<small class="gst">↯${gust}</small>`:""}<small>${r(w.temp)}°${old?" !":""}</small>`:`<small>${t("wx.short")}</small>`}${live.wxBusy?`<i class="wxspin" aria-hidden="true"></i>`:""}${rk?`<em class="pbadge wxb ${rk}" aria-hidden="true">${ico({light:"drop",heavy:"drops",storm:"bolt"}[rk])}</em>`:""}</button>`;
}

// Baan ophalen (course.js): 2 stappen bij OpenStreetMap. De kaartserver zegt niet hoe ver hij is, dus de balk is een
// schatting (loadPct in course.js).
function loadCard(){
  const sec=Math.round((Date.now()-(live.loadT0||Date.now()))/1000),st=live.loadStep||1,p=loadPct(st,sec);
  const name=t(st===1?"load.step1":"load.step2");
  return`<section class="card loadcard"><h2>${t("load.wait")}</h2><div>${esc(live.loadMsg)}</div>
    <div class="lbar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div>
    <div class="lrow"><b>${t("load.stepOf",{st})}</b> · ${name}</div>
    <div class="small">${t("load.busy",{sec,p})}${sec>40?" · "+t("load.slow"):""}</div></section>`;
}
// Elke seconde de balk bijwerken zolang er geladen wordt
function loadTicker(){clearInterval(live.loadIv);live.loadIv=setInterval(()=>{if(!live.loadMsg){clearInterval(live.loadIv);return;}if(ui.tab==="baan"&&!ui.panel)render();},1000);}
// Weervenster (tik op het weerknopje): droog of nat in één zin, dan nu + de komende 4 uur per uur
// Eén rij van de weertabel (ook gebruikt door de geplande ronde, plan.js)
function wxRow(l,x,now){
  const arrow=d=>`<i class="wxar" style="transform:rotate(${r((d+180)%360)}deg)" aria-hidden="true">↑</i>`,dir=d=>COMPASS[Math.round(d/45)%8];
  return`<tr${now?' class="now"':""}><th>${l}</th><td class="wxk">${ico(wxKind(x.code))}</td>
    <td>${x.pp!=null?`${r(x.pp)}%${x.mm>=0.1?` <small>${fmtFix(x.mm,1)} mm</small>`:""}`:x.mm>=0.1?`${fmtFix(x.mm,1)} mm`:t("wx.dryCell")}</td>
    <td>${arrow(x.dir)} ${r(x.spd)}${x.gust>=x.spd+8?` <small>↯${r(x.gust)}</small>`:""} <small>${dir(x.dir)}</small></td><td>${r(x.temp)}°</td></tr>`;
}
function weatherBody(){
  const w=live.wx;if(!w)return`<div class="small">${live.wxBusy?t("wx.loading"):esc(t(live.wxErr||"wx.noneYet"))}</div>`;
  const row=wxRow;
  const at=live.wxAt?new Date(live.wxAt).toTimeString().slice(0,5):"";
  return`<div class="wxsum${wetNow(w)||(w.hours||[]).some(wetHour)?" wet":""}">${esc(wxSummary(w))}</div>
    <table class="wxtab"><thead><tr><th></th><th></th><th>${t("wx.colRain")}</th><th>${t("wx.colWind")}</th><th>${t("wx.colTemp")}</th></tr></thead>
    <tbody>${row(t("wx.now"),w,true)}${(w.hours||[]).map(h=>row(h.t,h)).join("")}</tbody></table>
    ${(w.hours||[]).length?"":`<div class="small">${t("wx.hourlyLater")}</div>`}
    <div class="small">${live.wxAt&&Date.now()-live.wxAt>3600000?t("wx.stale")+" ":""}${t("wx.foot",{at})}</div>
    <button type="button" class="btn ghost" data-act="wxRefresh" ${live.wxBusy?"disabled":""}>${live.wxBusy?t("pv.busy"):t("wx.refresh")}</button>`;
}
// Startscherm van een baan: wat wil je doen? Grote regels met een lijn-icoon (map-tools.js ICON), zoals de rest van de app
function startChoice(){
  const b=(k,ic,attr)=>`<button type="button" class="choice" ${attr}><span class="ch-ico">${ico(ic)}</span><span><b>${t("sc."+k)}</b><span class="small">${t("sc."+k+"Sub")}</span></span><i aria-hidden="true">›</i></button>`;
  return`<section class="card"><h2>${t("sc.title")}</h2><div class="choices">${b("play","flag",'data-act="modePlay"')}${b("view","eye",'data-act="viewStart"')}${b("plan","cal",'data-panel="plan"')}</div></section>`;
}
