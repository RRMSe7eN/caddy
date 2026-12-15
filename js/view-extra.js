/* Mijn Caddy - view-extra.js
   Kleine onderdelen rond een hole: notitie, je tee, de hole op de kaart corrigeren en de besparingsmodus.
   Notitie, tee en kaart openen als overlay (overlay.js) vanaf de knoppen rechtsonder op de kaart (map-tools.js).
   Gegevens in holeplay.js (notities, tee) en ui.saver; knoppen in play-actions.js en events.js. */
"use strict";
// Notitie bij deze hole: zichtbaar bovenaan als je er een hebt
const noteLine=h=>{const n=holeNote(h);return n?`<div class="noteline">📝 ${esc(n)}</div>`:"";};
const holeChanged=h=>!!(h.tfix||h.gfix||(course.flips&&course.flips[h.loop+"|"+h.no]));
function noteBody(h){
  return`<span class="clearwrap"><textarea id="holeNote" rows="4" maxlength="500" placeholder="${t("note.ph")}">${esc(holeNote(h))}</textarea><button type="button" class="clearx" data-clearfor="holeNote" aria-label="${t("c.clearField")}">✕</button></span>
    <div class="small">${t("note.help")}</div>
    <button type="button" class="btn" data-act="panelClose">${t("c.done")}</button>`;
}
// Je tee: speel je van een andere tee dan die op de kaart, dan kloppen lengtes en het afslagadvies niet
function teeBody(){
  const ta=teeAdj(),b=(v,l)=>`<button type="button" class="pill" data-tee="${v}">${l}</button>`;
  // Eerst de kleur (rating, kleur van de kaart onderin), daaronder of de holes langer of korter zijn dan op de kaart
  const col=course&&course.holes&&course.holes.length?teeColorRow(ratingKey()):"";
  return`${col}<div class="label" style="margin-top:12px">${t("teeb.length")}</div><div class="teenow">${ta?t(ta>0?"teeb.longer":"teeb.shorter",{m:Math.abs(ta)}):t("teeb.asMap")}</div>
    <div class="row" style="flex-wrap:wrap;gap:6px">${b(-20,"−20 m")}${b(-5,"−5 m")}${b(5,"+5 m")}${b(20,"+20 m")}${ta?b(0,t("teeb.likeMap")):""}</div>
    <p class="small">${t("teeb.help")}</p>
    <div class="fixrow"><span class="fixic" aria-hidden="true">▢</span><div class="fixtxt"><b>${t("teeb.elsewhere")}</b><span class="small">${t(curHole()&&curHole().tfix?"fix.movedByYou":"teeb.placeExact")}</span></div><div class="fixbtns"><button type="button" class="pill" data-act="placeTee">${t("fix.move")}</button></div></div>`;
}
// Klopt de hole op de kaart niet (tee of green verkeerd, achterstevoren)? Een knop sluit de overlay, daarna tik je op de kaart.
function holeFixBody(h){
  const flip=course.flips&&course.flips[h.loop+"|"+h.no];
  // Per onderdeel één rij: wat het is, of het aangepast is, en de knoppen. Verplaatsen sluit het venster; daarna tik je op de kaart.
  const row=(ic,name,state,btns)=>`<div class="fixrow"><span class="fixic" aria-hidden="true">${ic}</span><div class="fixtxt"><b>${name}</b><span class="small">${state}</span></div><div class="fixbtns">${btns}</div></div>`;
  const b=(act,l,ghost)=>`<button type="button" class="pill${ghost?" ghost":""}" data-act="${act}">${l}</button>`;
  return`<div class="fixrow"><span class="fixic" aria-hidden="true"><b>P</b></span><div class="fixtxt"><b>Par</b><span class="small">${t(h.parTagged===false?"fix.parEst":"fix.fromMap")}</span></div><div class="seg mini" role="group" aria-label="Par">${[3,4,5].map(v=>`<button type="button" data-parfix="${v}" data-pi="${ui.hole}" aria-pressed="${h.par===v}" aria-label="Par ${v}">${v}</button>`).join("")}</div></div>
    <div class="fixrow"><span class="fixic" aria-hidden="true"><b>SI</b></span><div class="fixtxt"><b>Stroke Index (SI)</b><span class="small">${t(h.siFix?"fix.siYou":h.hcp?"fix.fromMap":"fix.siUnknown")}</span></div><div class="fixbtns"><select class="sisel" data-sifix="1" aria-label="${t("fix.siAria")}"><option value="">–</option>${Array.from({length:18},(_,k)=>`<option value="${k+1}"${h.hcp===k+1?" selected":""}>${k+1}</option>`).join("")}</select>${h.siFix?b("siClear",t("fix.clear"),1):""}</div></div>
    ${row("▢","Tee",t(h.tfix?"fix.movedByYou":"fix.asMap"),b("placeTee",t("fix.move"))+(h.tfix?b("resetTee",t("fix.reset"),1):""))}
    ${row("◎","Green",t(h.gdraw?"fix.drawnByYou":h.gfix?"fix.movedByYou":h.green&&h.green.length>2?"fix.asMap":"fix.missing"),b("placeGreen",t("fix.move"))+`<button type="button" class="pill" data-act="hzDraw" data-t="green">${t("fix.draw")}</button>`+(h.gfix?b("resetGreen",t("fix.reset"),1):""))}
    ${row("⇅",t("fix.dir"),t(flip?"fix.flipped":"fix.asDrawn"),b("flipHole",t(flip?"fix.unflip":"fix.flip")))}
    ${row("≈",t("fix.hz"),t("fix.hzHelp"),`<button type="button" class="pill" data-act="hzDraw" data-t="bunker">${t("hz.bunker")}</button><button type="button" class="pill" data-act="hzDraw" data-t="water">${t("hz.water")}</button>`)}
    ${(course.feats||[]).filter(f=>f.own&&h.line&&featNearHole(f.pts,h.line,60)).map(f=>row(f.t==="water"?"≈":"◌",t(f.t==="water"?"hz.water":"hz.bunker"),t("fix.drawnByYou"),`<button type="button" class="pill ghost" data-hzdel="${esc(f.own)}">${t("fix.delete")}</button>`)).join("")}
    <div class="small">${t("fix.help")}</div>
    <button type="button" class="pill ghost bcall" data-panel="baancheck">${t("fix.allHoles")} ›</button>
    <button type="button" class="pill ghost bcall" data-act="repOpen" data-v="baan">${t("fix.report")} ›</button>`;
}
// Besparingsmodus (Tas): minder GPS, minder hertekenen, geen luchtfoto
function saverCard(){
  return`<div class="saver"><div><b>${t("saver.title")}</b><div class="small">${t("saver.sub")}</div></div>
    <button type="button" class="pill" data-saver="1" aria-pressed="${!!ui.saver}">${t(ui.saver?"c.on":"c.off")}</button></div>`;
}
// Par kiezen voor een hole van de baan (coursedata.js setParFix); i = index in course.holes
function parSeg(h,i){
  const idx=i!=null?i:ui.hole;
  return`<div class="seg" role="group">${[3,4,5].map(v=>`<button type="button" data-parfix="${v}" data-pi="${idx}" aria-pressed="${h.par===v}">Par ${v}</button>`).join("")}</div>`;
}
// Baangegevens per hole (coursedata.js courseCheck). Tik op een hole: naar die hole, met "Klopt de hole niet?" open.
const bcRound=()=>!!(course&&course.holes&&course.holes.length&&round.holes.length===course.holes.length);
function baancheckBody(){
  const hs=!course?[]:bcRound()?course.holes:selectedHoles();if(!hs.length)return`<p class="small">${t("bc.pickFirst")}</p>`;
  const cc=courseCheck(hs,course.feats),go=bcRound(),T={map:"✓",me:"✎",est:"~",none:"–"};
  const cell=v=>`<span class="bcst s-${v}" aria-label="${t("bc.st."+v)}">${T[v]}</span>`,no=(h,i)=>go?holeNoOf(i):h.no;
  const miss=[cc.par?t("bc.parEst",{n:cc.par}):"",cc.si?t("bc.siUnk",{n:cc.si}):"",cc.green?t("bc.greenMiss",{n:cc.green}):""].filter(Boolean).join(", ");
  return`<p><b>${cc.ok===hs.length?t("bc.allOk",{n:hs.length}):t("bc.someOk",{ok:cc.ok,n:hs.length})}</b>${miss?`<br><span class="small">${esc(miss)}.</span>`:""}</p>
  ${cc.si&&cc.si<hs.length?`<p class="small">${t("bc.siNote")}</p>`:""}
  <table class="bctab"><thead><tr><th>Hole</th><th>Par</th><th>SI</th><th>Green</th><th>${t("bc.hzCol")}</th></tr></thead><tbody>${hs.map((h,i)=>{const c=cc.list[i];
    return`<tr${c.ok?"":` class="miss"`}><td>${go?`<button type="button" class="bcgo" data-bchole="${i}" aria-label="${t("bc.editAria",{no:esc(no(h,i))})}">${esc(no(h,i))} ›</button>`:esc(no(h,i))}</td><td>${h.par} ${cell(c.par)}</td><td>${h.hcp||""} ${cell(c.si)}</td><td>${cell(c.green)}</td><td>${c.water||c.bunker?`${c.water} · ${c.bunker}`:`<span class="small">${t("bc.nothing")}</span>`}</td></tr>`;}).join("")}</tbody></table>
  <p class="small">${t("bc.legend")} ${t(go?"bc.tapHole":"bc.startFirst")} ${t("bc.hzNote")}</p>`;
}
// Regel bij "Wat speel je vandaag?" (view-course.js): hoe compleet zijn de gekozen holes, tik voor de lijst
function bcLine(hs){const cc=courseCheck(hs,course.feats),all=cc.ok===hs.length;
  return`<button type="button" class="bcline${all?"":" miss"}" data-panel="baancheck">${all?"✓ "+t("bc.lineOk"):t("bc.lineMiss",{x:hs.length-cc.ok,n:hs.length})}<span aria-hidden="true">›</span></button>`;}
