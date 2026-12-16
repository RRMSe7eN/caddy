/* Mijn Caddy - view-slag.js
   Venster "Zelf rekenen" (overlay.js, paneel calc): afstand, wind en ligging zelf invullen, los van GPS of baangegevens.
   Voor een baan zonder holedata, zonder GPS of op de driving range. Op de baan staat het advies op Baan. */
"use strict";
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
  if(!pick)res=`<section class="card result"><div>${t("sl.noClubs")}</div></section>`;
  else{
    const tips=[];
    if(pick.short)tips.push(t("sl.short",{m:bag.fav}));
    if(Math.abs(pc.drift)>=2)tips.push(t(pc.drift>0?"sl.driftR":"sl.driftL",{m:r(Math.abs(pc.drift))}));
    if(w.head>15)tips.push(t("sl.head"));
    if(ui.pin==="front")tips.push(t("sl.pinFront"));
    if(ui.pin==="back")tips.push(t("sl.pinBack"));
    if(["bunker","deep","rough"].includes(ui.lie))tips.push(t("sl."+ui.lie));
    if(pick.alt)tips.push(t("sl.between",{club:esc(clubLbl(pick.club.name)),alt:esc(clubLbl(pick.alt.name))}));
    if(getTemp()<10)tips.push(t("sl.cold"));

    const flagTxt=ui.pin!=="mid"&&pickF&&pickF.club.id!==pick.club.id?`<div class="flagline"><i></i><div>${t("sl.direct",{m:r(pf.plays),club:esc(clubLbl(pickF.club.name))})}</div></div>`:"";
    res=`<section class="card result" aria-live="polite">
      <div class="res-top">
        <div><div class="label">${t("sl.advice")}</div><div class="club-big">${esc(clubLbl(pick.club.name))+favMark(pick.club.name)}</div>
          <div class="alt">${pick.alt?t("sl.orFirm",{club:esc(clubLbl(pick.alt.name))}):t("sl.carry",{m:r(pick.eff)})+(lieF<1?t("sl.inLie"):"")}</div></div>
        <div class="plays"><div class="label">${t("sl.playsLike")}</div><b class="num">${r(pc.plays)}</b> m</div>
      </div>
      ${ui.pin!=="mid"?`<div class="flagline"><i></i><div>${t("sl.aimMid",{m:r(center)})}</div></div>`:""}
      ${flagTxt}
      <details class="fold calcfold" data-fold="calcHow"${foldOpen("calcHow")}><summary><span>${t("sl.how")}</span></summary><div class="breakdown">
        <span>${t("sl.target",{w:t(ui.pin==="mid"?"sl.flag":"sl.midGreen")})}</span><span>${r(center)} m</span>
        <span>${t("sl.wind")} · ${windName(w)}${w.kmh>=3?" "+r(w.kmh)+" "+t("u.kmh"):""}</span><span>${sgn(pc.wind)} m</span>
        <span>${t("sl.elev")}</span><span>${sgn(pc.elev)} m</span>
        <span>${t("sl.temp",{c:r(getTemp())})}</span><span>${sgn(pc.temp)} m</span>
        <span>${t("sl.lie")} · ${LIES[ui.lie]?LIES[ui.lie].n:"Fairway"}</span><span>${lieF<1?"−"+r((1-lieF)*100)+"% carry":t("sl.normal")}</span>
      </div></details>
      ${tips.length?`<ul class="tips">${tips.slice(0,2).map(x=>`<li><span>${x}</span></li>`).join("")}</ul>`:""}
    </section>
`;
  }
  const top=`<section class="card">
      <h2>${t("tool.calc")}</h2>
      ${h?`<button class="btn ghost" type="button" data-act="copyBaan">${t("sl.copy",{no:esc(holeNoOf(ui.hole))})}</button>`:""}
      ${ui.slagNote?`<div class="flagline soft"><i></i><div>${esc(ui.slagNote)}</div></div>`:""}
      <div class="label">${t("sl.distFlag")}</div>
      <div class="diststep">
        <button type="button" data-step="-10">−10</button><button type="button" data-step="-1">−1</button>
        <input id="dist" class="num" type="text" inputmode="numeric" pattern="[0-9]*" value="${ui.dist}" aria-label="${t("sl.distAria")}">
        <button type="button" data-step="1">+1</button><button type="button" data-step="10">+10</button>
      </div>
    </section>`;
  const arrows=[[-1,1,"↖"],[0,1,"↑"],[1,1,"↗"],[-1,0,"←"],[0,0,""],[1,0,"→"],[-1,-1,"↙"],[0,-1,"↓"],[1,-1,"↘"]];
  const lie=`<div class="field"><span class="label">${t("sl.lie")}</span>${seg("lie",lieOpts(Object.keys(LIES)),ui.lie)}</div>`;
  // Alles wat het advies bijstuurt in één uitklapblok; dicht zie je in één regel wat er nu staat
  const pinN=t("sl.pinN."+(ui.pin||"mid")),wNow=windVec(),kmh=t("u.kmh");
  const sumLine=[pinN,LIES[ui.lie]?LIES[ui.lie].n:"Fairway",wNow.kmh>=3?`${windName(wNow)} ${r(wNow.kmh)} ${kmh}`:t("sl.noWind"),`${sgn(+ui.elev||0)} m`,`${r(getTemp())} °C`].join(" · ");
  const cond=`<details class="fold condfold" data-fold="calcCond"${foldOpen("calcCond")}><summary><h3>${t("sl.cond")}</h3><span class="small">${esc(sumLine)}</span></summary>
    <div class="field"><span class="label">${t("sl.pinPos")}</span>${seg("pin",["front","mid","back"].map(p=>[p,t("sl.pin."+p)]),ui.pin||"mid")}</div>${lie}
    <div class="field"><span class="label">${t("sl.windHdr")}</span>
      <div class="wind">
        <div class="compass" role="group" aria-label="${t("sl.windDir")}">${arrows.map(([x,y,a])=>`<button type="button" data-wind="${x},${y}" aria-pressed="${ui.wdx===x&&ui.wdy===y}" ${a?`aria-label="${t("sl.wind")} ${a}"`:""} class="${a?"":"c"}">${a||t("sl.none")}</button>`).join("")}</div>
        <div class="wind-side"><div class="wind-desc">${windName()}</div><div class="small">${WINDS[ui.wind].b} · ±${WINDS[ui.wind].v} ${kmh}${live.wx?t("sl.measured",{kmh:r(live.wx.spd),dir:COMPASS[Math.round(live.wx.dir/45)%8]}):""}</div></div>
      </div>
      ${seg("wind",WINDS.map((w,i)=>[i,w.k]),ui.wind)}
    </div>
    <div class="row">
      <label class="field"><span class="label">${t("sl.elevF")}</span><input id="elev" type="text" inputmode="numeric" value="${ui.elev}"></label>
      <label class="field"><span class="label">${t("sl.tempF")}</span><input id="temp" type="text" inputmode="numeric" value="${ui.temp}"></label>
    </div>
    <div class="small">${t("sl.elevHint")}</div></details>`;
  // Hindernissen (water/bunker) staan automatisch in het advies op Baan


  return top+res+cond;
}
