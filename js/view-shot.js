/* Mijn Caddy - view-shot.js
   De gele kaart onderin Baan, als een stappenreeks: advies en club → "Ik sla nu" → "Bal ligt hier" → "Ligt je bal hier?".
   Heb je een punt op de kaart getikt, dan toont de kaart het advies naar dat punt (✕ = weg).
   Daaronder "Hole af". Rekenwerk en GPS-volgen van de slag staan in bag.js (shotWatch). */
"use strict";
// Club voor de meting: volgt het advies (of je punt op de kaart), tenzij je zelf een andere kiest (tot de volgende slag of hole)
function shotSel(clubs){
  const tc=live.tap&&live.adv&&live.adv.tap&&live.adv.tap.club;
  const adv=tc?bag.clubs.find(c=>c.name===tc):lastPlan&&lastPlan.marks&&lastPlan.marks[0]?bag.clubs.find(c=>c.name===lastPlan.marks[0].club):null;
  const sel=ui.shotClub&&clubs.some(c=>c.id===ui.shotClub)?ui.shotClub:(adv&&clubs.includes(adv)?adv.id:clubs[clubs.length-1].id);
  live.shotSel=sel;return sel;
}
const gpsFresh=()=>!!(live.pos&&Date.now()-live.pos.t<60000);
function playCard(adv){
  const s=ui.shot;
  if(s&&live.prompt){
    const d=r(dist(s.start,live.askedAt||me()));
    const opts=["fairway","rough","bunker","green"],z=curHole()?zoneOf(live.askedAt||me(),curHole(),course.feats):null,cur=ui.ballLie||(opts.includes(z)?z:null); // voorstel van de kaart; jouw tik wint
    return`<div class="pcard" role="alert"><div class="pc-top"><span>${t("shot.ask")} <b>${esc(clubLbl(s.name))} · ${d} m</b></span></div>
      <div class="pc-lie" aria-label="${t("shot.lieAria")}">${seg("ballLie",opts.map(k=>[k,k==="green"?"Green":LIES[k].s]),cur)}</div>
      <div class="pc-btns three"><button class="btn" type="button" data-act="shotGood">👍 ${t("shot.good")}</button><button class="btn" type="button" data-act="shotBad">👎 ${t("shot.bad")}</button><button class="btn ghost" type="button" data-act="shotNo">${t("shot.no")}</button></div></div>`;
  }
  if(s){
    const d=gpsFresh()?r(dist(s.start,me())):null;
    return`<div class="pcard"><div class="pc-top"><span>${t("shot.n",{n:nextShotNo(ui.hole)})} · <b>${esc(clubLbl(s.name))}</b> · ${d!=null?t("shot.walked",{m:d}):t("shot.waitGps")}</span></div>
      <div class="pc-btns"><button class="btn" type="button" data-act="shotHere">${t("shot.here")}</button><button class="btn ghost" type="button" data-act="shotCancel" aria-label="${t("shot.stop")}">✕</button></div></div>`;
  }
  const clubs=shotClubs(),sel=clubs.length?shotSel(clubs):null,name=sel?(clubs.find(c=>c.id===sel)||{}).name:"";

  const go=clubs.length&&!ui.viewOnly?`<button class="btn pc-go" type="button" data-act="shotStart" ${(w=>w?offAttr(w[0],w[1]):"")(goWhy(live.pos,Date.now(),live.gpsErr,live.watch!=null))}>${t("shot.go")}</button>`:"";
  return`<div class="pcard">${playTop(adv,clubs,sel,name,go)}</div>`;
}
// Eén regel: club (tik = kiezen), het advies erachter (tik = Uitleg; of naar je punt op de kaart, ✕ = weg) en "Ik sla nu"
function playTop(a,clubs,sel,name,go){
  const pick=clubs.length?`<label class="clubpick"><b>${esc(clubLbl(name))+favMark(name)}</b> ▾<select id="shotClub" aria-label="${t("shot.pickClub")}">${clubs.map(c=>`<option value="${esc(c.id)}"${c.id===sel?" selected":""}>${esc(clubLbl(c.name))}</option>`).join("")}</select></label>`:"";
  if(!a)return`<div class="pc-top">${pick}<span>${t("shot.noAdvice")}</span>${go}</div>`;
  const tp=live.tap&&a.tap,s0=a.steps[0],advClub=tp?tp.club:s0.club;
  const other=name&&advClub&&name!==advClub?" · "+t("shot.advClub",{club:esc(clubLbl(advClub))}):"";
  let txt;
  const own=!tp&&other&&ui.shotClub&&bag.clubs.find(c=>c.id===ui.shotClub),op=own&&lastPlan&&ownPlan(pathLen(lastPlan.path),own);
  if(op)txt=`${op.first.m} m${op.first.over?" · "+t("shot.tooFar",{m:op.first.over}):op.next?" · "+t("shot.left",{m:op.next.left}):""}`; // eigen club: wat jij ermee haalt (aim.js)
  else if(tp)txt=`${t("shot.toPoint",{m:Math.round(tp.d)})}${Math.round(tp.plays)!==Math.round(tp.d)?" · "+t("shot.plays",{m:Math.round(tp.plays)}):""}${tp.short?" · "+t("shot.short"):""}`;
  // pl (speelt als) en as (mikpunt-pijl) uit de gegevens van het advies, niet uit de tekst: werkt in elke taal
  else{const pl=s0.plays!=null?[0,s0.plays]:null,as=a.aim?aimSide(a.aim.txt):null,shine=aimShine(live.aimSh||(live.aimSh={}),as?as.dir+as.m:null,Date.now(),!ui.saver); // glans meteen en daarna elke 30 s, niet bij Batterij sparen (aim.js)
    txt=esc(pl?t("shot.plays",{m:+pl[1]}):String(s0.txt||"").replace(/<[^>]+>/g,""))+(as?` <span class="aimtag ${as.dir}${shine!=null?" shine":""}${shine!=null&&!ui.saver?" rep":""}"${shine?` style="--shd:-${shine}ms"`:""} aria-label="${t(as.dir==="L"?"shot.aimL":"shot.aimR",{m:as.m})}">${as.m} m</span>`:"");} // pijlvorm met afstand; recht = niets
  const teeDot=live.lastZone==="tee"?`<button type="button" class="pc-tee" data-panel="tee" style="--tc:${teeColor(teeColNow()).bg}" aria-label="${t("shot.teeAria",{tee:esc(teeColor(teeColNow()).name)})}"></button>`:""; // tee-color.js
  return`<div class="pc-top${tp?" tapped":""}">${teeDot}${pick||`<b>${esc(advClub||"–")}</b>`}<span class="pc-txt" role="button" tabindex="0" aria-label="${t("shot.whyAria")}">${txt}${other}</span>${tp?`<button type="button" class="pc-x" data-act="clearTap" aria-label="${t("shot.clearTap")}">✕</button>`:""}${go}</div>`;
}
// Venster "Meer" (⋯ rechtsonder op de kaart): wat niet al in de gele kaart staat
function moreBody(){
  const a=live.adv,h=curHole(),g=gpsInfo();
  const far=g&&g.far?`<div class="small">${t("more.far",{km:Math.round(g.center/100)/10})}</div>`:"";
  const speak=a&&canSpeak()?`<button type="button" class="pill speak" data-act="speak">🔊 ${t("more.speak")}</button>`:"";
  if(!a)return`${far}<div class="small">${t("shot.noAdvice")}.</div>`;
  // Punt op de kaart gezet: eerst jouw slag naar dat punt (club, afstand, mikpunt, daarna), dan het advies van de app ter vergelijking
  if(live.tap&&a.tap)return`${far}${speak}${lieRow(a)}${tapBlock(a.tap)}<h3 class="advsep">${t("more.ideal")}</h3>${adviceMore(a,true)}`;
  return`${far}${speak}${adviceMore(a)}`; // knoppen voor de hole: map-tools.js
}
