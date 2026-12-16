/* Mijn Caddy - view-tas.js
   Tabblad Tas: clubs en afstanden, club kiezen/wisselen, merk, overzicht, tasadvies, metingen en back-up.
   Clubnamen worden getoond met clubLbl (i18n.js): opgeslagen blijft "5-ijzer", in het Engels staat er "5-iron". */
"use strict";
const cN=c=>esc(clubLbl(c.name)); // clubnaam voor in beeld
/* ---------- Tas ---------- */
function brandChips(cur){
  const q=(ui.pickQ||"").trim().toLowerCase();
  const used=[...new Set(bag.clubs.map(c=>c.brand).filter(Boolean))];
  const all=[...used,...BRANDS.filter(b=>!used.some(u=>sameName(u,b)))];
  const hits=all.filter(b=>!q||b.toLowerCase().includes(q)||brandAbbr(b).toLowerCase()===q);
  let html=hits.slice(0,q?20:12).map(b=>`<button type="button" class="chip" data-setbrand="${esc(b)}" aria-pressed="${sameName(b,cur.brand||"")}">${esc(b)}</button>`).join("");
  const raw=(ui.pickQ||"").trim();
  if(raw&&!all.some(b=>sameName(b,raw))&&!CATALOG.some(o=>o.hay.includes(raw.toLowerCase())))
    html+=`<button type="button" class="chip" data-setbrand="${esc(raw.slice(0,24))}" aria-pressed="false">${t("tas.asBrand",{b:esc(raw.slice(0,24))})}</button>`;
  if(cur.brand)html+=`<button type="button" class="chip ghost" data-setbrand="" aria-pressed="false">${t("tas.noBrand")}</button>`;
  return html||`<span class="small">${t("tas.noBrandFound")}</span>`;
}
function pickerHtml(){
  const cur=!String(ui.picking).startsWith("new")&&bag.clubs.find(c=>c.id===ui.picking);
  return`<div class="picker">
    <span class="clearwrap"><input id="pickq" type="search" placeholder="${t(cur?"tas.searchBrand":"tas.searchClub")}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" value="${esc(ui.pickQ||"")}"><button type="button" class="clearx" data-clearfor="pickq" aria-label="${t("c.clearField")}">✕</button></span>
    ${cur?`<div class="label">${t("tas.brandOf",{club:cN(cur)})}${cur.brand?t("tas.brandNow",{b:esc(cur.brand)}):""}</div><div class="chips" id="brandChips">${brandChips(cur)}</div>`:""}
    <div class="label">${cur?t("tas.swapFor",{club:cN(cur)}):t("tas.tapAdd")}</div>
    <div class="picklist" id="pickList" role="listbox">${pickOptions()}</div>
    <div class="row">${cur?`<button class="btn ${ui.armed===cur.id?"warn":"ghost"}" type="button" data-del="${esc(cur.id)}">${t(ui.armed===cur.id?"tas.delAgain":"tas.del")}</button>`:""}<button class="btn ghost" type="button" data-act="pickCancel" style="flex:1">${t("c.done")}</button></div>
  </div>`;
}
function overviewHtml(){
  const list=allWithCarry(),odd=outliers();
  const oddHtml=Object.keys(odd).map(id=>{const a=bag.clubs.find(c=>c.id===id),b=odd[id];
    return`<div class="flagline" style="background:var(--surface-2)"><i></i><div>${t("tas.odd",{a:cN(a),am:a.carry,b:cN(b),bm:b.carry})}</div></div>`;}).join("");
  const max=Math.max(1,...list.map(c=>+c.total||+c.carry));
  const gaps=[];
  const gl=playable();
  for(let i=1;i<gl.length;i++){const g=gl[i].carry-gl[i-1].carry,v={g,a:cN(gl[i-1]),b:cN(gl[i])};if(g>18)gaps.push(t("tas.gapBig",v));if(g<5)gaps.push(t("tas.gapSmall",v));}
  return`${oddHtml}
    <div class="gapbar">${list.slice().reverse().map(c=>`<div class="gaprow"><span>${cN(c)}</span><span class="track"><b style="width:${(c.carry/max*100).toFixed(1)}%"></b>${c.total>c.carry?`<em style="left:${(c.carry/max*100).toFixed(1)}%;width:${((c.total-c.carry)/max*100).toFixed(1)}%"></em>`:""}</span><span class="num" style="font-size:17px;font-weight:600;text-align:right">${c.carry}</span></div>`).join("")}</div>
    <div class="small">${t("tas.legend")}</div>
    ${gaps.length?`<ul class="tips">${gaps.map(g=>`<li><span>${g}</span></li>`).join("")}</ul>`:""}`;
}
const ARROW_DOWN=`<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4v12M5 11l5 5 5-5"/></svg>`;
const ARROW_UP=`<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 16V4M5 9l5-5 5 5"/></svg>`;
function clubRow(c){
  const out=c.inBag===false,n=cN(c);
  return`<div class="club${ui.flash===c.id?" flash":""}${out?" out":""}" data-id="${esc(c.id)}">
    <button type="button" class="grip" aria-label="${t("tas.dragAria",{club:n})}"><svg viewBox="0 0 14 20" fill="currentColor" aria-hidden="true"><circle cx="4" cy="4" r="1.7"/><circle cx="10" cy="4" r="1.7"/><circle cx="4" cy="10" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="4" cy="16" r="1.7"/><circle cx="10" cy="16" r="1.7"/></svg></button>
    <button type="button" class="pick" data-picking="${esc(c.id)}" aria-haspopup="listbox" aria-expanded="${ui.picking===c.id}" aria-label="${t("tas.pickAria",{club:n+(c.brand?", "+esc(c.brand):"")})}"><span class="cn">${n}</span>${c.brand?`<em class="ab" title="${esc(c.brand)}">${esc(brandAbbr(c.brand))}</em>`:""}<i aria-hidden="true">▾</i></button>
    <input id="${esc(c.id)}-carry" class="n" type="text" inputmode="numeric" value="${c.carry||""}" data-f="carry" aria-label="${t("tas.carryAria",{club:n})}" placeholder="–">
    <input id="${esc(c.id)}-total" class="n" type="text" inputmode="numeric" value="${c.total||""}" data-f="total" aria-label="${t("tas.totalAria",{club:n})}" placeholder="–">
    <button type="button" class="mv" data-move="${esc(c.id)}" aria-label="${t(out?"tas.inAria":"tas.outAria",{club:n})}" title="${t(out?"tas.in":"tas.out")}">${out?ARROW_UP:ARROW_DOWN}</button>
  </div>${ui.picking===c.id?pickerHtml():""}`;
}
function bagAdviceCard(){
  // Geplande ronde op deze baan met weer (plan.js)? Dan rekent het advies met de verwachte wind en temperatuur
  const ps=ui.plan&&course&&planSame(ui.plan.c,course)?planSumNow():null,adv=bagAdvice(planWxOf(ps));
  if(!adv)return`<section class="card"><h2>${t("tas.advTitle")}</h2><div class="small">${t("tas.advNone")}</div></section>`;
  const same=bag.clubs.every(c=>(c.inBag!==false)===adv.keepIds.has(c.id));
  return`<section class="card">
    <h2>${t("tas.advTitle")}</h2>
    <div class="small">${t("tas.advSub",{course:esc(course.name),n:adv.holes})}${ps?` ${t("rp.tasNote",{when:esc(dayLbl(ui.plan.at)+" "+hhmm(ui.plan.at))})}`:""}</div>
    <div class="label">${t("tas.take",{n:adv.take.length})}</div>
    <div class="breakdown" style="grid-template-columns:auto 1fr;gap:5px 12px">${adv.take.map(({c,why})=>`<span><b>${cN(c)}</b></span><span class="small" style="text-align:left">${esc(why)}</span>`).join("")}</div>
    ${adv.leave.length?`<div class="label">${t("tas.leave",{n:adv.leave.length})}</div>
    <div class="breakdown" style="grid-template-columns:auto 1fr;gap:5px 12px">${adv.leave.map(({c,reason})=>`<span>${cN(c)}</span><span class="small" style="text-align:left">${esc(reason)}</span>`).join("")}</div>`:""}
    ${same?`<div class="small">${t("tas.ready")}</div>`:`<button class="btn" type="button" data-act="applyBagAdvice">${t("tas.apply")}</button>
    `}
  </section>`;
}
function viewTas(){
  const inBag=bag.clubs.filter(c=>c.inBag!==false),outBag=bag.clubs.filter(c=>c.inBag===false);
  const n=inBag.length;
  const head=`<div class="club head"><span></span><span>${t("tas.club")}</span><span>${t("tas.carry")}</span><span>${t("tas.total")}</span><span></span></div>`;
  return `
  <section class="card">
    <div class="row" style="justify-content:space-between"><h2>${t("tas.inBag")}</h2><span class="row" style="gap:6px;flex-wrap:nowrap"><button class="pill" type="button" data-panel="overview" aria-label="${t("pn.overview")}">📊</button><span class="pill num" style="font-size:14px${n>14?";color:var(--warn);border-color:var(--warn)":""}">${t("tas.nClubs",{n})}</span></span></div>
    ${bag.example?`<div class="flagline soft"><i></i><div>${t("tas.example",{acc:account?t("tas.exCloud"):t("tas.exLogin",{btn:`<button type="button" class="linkbtn" data-panel="account">${t("pn.login")}</button>`})})}</div></div>`:""}
    ${ui.swapMsg?`<div class="flagline soft" aria-live="polite"><i></i><div>${esc(swapText(ui.swapMsg))}</div></div>`:""}
    ${n>14?`<div class="warnnote">${t("tas.over14")}</div>`:""}
    <div class="bag" data-section="in">
      ${head}
      ${inBag.length?inBag.map(clubRow).join(""):`<div class="empty">${t("tas.empty")}</div>`}
    </div>
    ${ui.picking==="new"?pickerHtml():`<button class="btn" type="button" data-act="addClub">${t("tas.add")}</button>`}
    <div class="row"><span class="small">${t("tas.sort")}</span><button class="pill" type="button" data-act="sortClub" aria-pressed="${!bag.manual}">${t("tas.byClub")}</button><button class="pill" type="button" data-act="sortCarry">${t("tas.byDist")}</button>${bag.manual?`<span class="small">${t("tas.ownOrder")}</span>`:""}</div>
    <div class="row" style="flex-wrap:nowrap"><label for="fav" class="small" style="flex:1">${t("tas.fav")}</label><input id="fav" type="text" inputmode="numeric" value="${bag.fav}" style="width:72px;text-align:center" aria-label="${t("tas.favAria")}"><span class="small">m</span></div>
    <div class="small">${t("tas.hint")}</div>
  </section>
  <section class="card">
    <div class="row" style="justify-content:space-between"><h2>${t("tas.outBag")}</h2><span class="pill num" style="font-size:14px">${t("tas.nOut",{n:outBag.length})}</span></div>
    <div class="bag" data-section="out">
      ${outBag.length?head+outBag.map(clubRow).join(""):`<div class="empty">${t("tas.outEmpty")}</div>`}
    </div>
    ${ui.picking==="new-out"?pickerHtml():`<button class="btn ghost" type="button" data-act="addClubOut">${t("tas.add")}</button>`}
  </section>

  ${bagAdviceCard()}
  ${measuredCard()}
  ${spreadCard()}
  `;
}
// ui.swapMsg is [sleutel, {plaatshouders}] (of een oude tekst): pas bij het tonen vertalen, zodat taal wisselen meegaat
function swapText(m){
  if(!Array.isArray(m))return String(m);
  const v=Object.assign({},m[1]);["club","old","name"].forEach(k=>{if(v[k]!=null)v[k]=clubLbl(v[k]);});
  return t(m[0],v);
}
// Inhoud van de overlay "Back-up en herstel"
function backupBody(){
  // Strava-routes: schakelaar, standaard uit (trail.js). Met grootte, zodat je weet hoeveel langer de tekst wordt.
  const tr=trailStore(),kb=Math.max(1,Math.round(JSON.stringify(trailPacked(tr)).length/1024));
  return`
    <div class="small">${t("bk.intro")}</div>
    ${tr.length?`<button type="button" class="setrow setsw" data-act="bkTrails" role="switch" aria-checked="${!!ui.bkTrails}"><span>${t("bk.trails")}<small>${t("bk.trailsSub",{n:tr.length,kb})}</small></span><i class="sw" aria-hidden="true"></i></button>`:""}
    ${ui.confirmReset?`<div class="confirm"><span>${t("bk.resetQ")}</span><button class="btn warn" type="button" data-act="resetBagYes">${t("bk.resetYes")}</button><button class="btn ghost" type="button" data-act="resetBagNo">${t("c.cancel")}</button></div>`
      :`<button class="btn ghost" type="button" data-act="resetBag">${t("bk.reset")}</button>`}
    <div class="label">${t("bk.asText")}</div>
    <span class="clearwrap"><textarea id="backup" spellcheck="false" placeholder="${t("bk.ph")}">${esc(backupText(ui.bkTrails))}</textarea><button type="button" class="clearx" data-clearfor="backup" aria-label="${t("c.clearField")}">✕</button></span>
    <div class="row"><button class="btn ghost" type="button" data-act="copyBackup">${t("bk.copy")}</button><button class="btn ghost" type="button" data-act="restore">${t("bk.restore")}</button><span class="small" id="bkMsg" aria-live="polite"></span></div>
  `;
}
/* ===== Voorheen picker-options.js (samengevoegd zodat de upload onder 100 bestanden blijft) =====
   De lijst onder het zoekveld bij Club toevoegen / Reserveclub toevoegen / wisselen. Elke regel heeft een duidelijke
   knop; een club die je al hebt staat er ook, met "verplaatsen" in plaats van een stille "niets gevonden".
   Zoeken werkt in beide talen: de catalogus (config.js) heeft Engelse zoekwoorden (iron, wood, hybrid). */
function pickOptions(){
  const q=(ui.pickQ||"").toLowerCase().replace(/[-°]/g," ").trim();
  const toks=q.split(/\s+/).filter(Boolean),adding=String(ui.picking).startsWith("new"),out=ui.picking==="new-out";
  const verb=t(adding?"tas.addVerb":"tas.choose");
  const own=o=>bag.clubs.find(c=>sameName(c.name,o.name)||nameKey(c.name)===nameKey(o.name));
  const hits=CATALOG.filter(o=>toks.every(w=>o.hay.includes(w)));
  let html=hits.map(o=>{const c=own(o);
    if(c){ // heb je al: bij toevoegen meteen naar de goede sectie kunnen verplaatsen
      const wrong=adding&&(out?c.inBag!==false:c.inBag===false);
      return wrong?`<button type="button" role="option" data-move="${esc(c.id)}"><span>${cN(c)} <small>${t(out?"tas.isIn":"tas.isOut")}</small></span><b class="pk-go">${t(out?"tas.toOut":"tas.toIn")}</b></button>`
        :`<div class="pk-have"><span>${cN(c)}</span><span>${t("tas.have")}</span></div>`;}
    const e=estimate(o);
    return`<button type="button" role="option" data-pick="${esc(o.name)}"><span>${cN(o)}${e.carry?` <small>± ${e.carry} m</small>`:""}</span><b class="pk-go">${verb}</b></button>`;}).join("");
  const raw=(ui.pickQ||"").trim();
  if(raw&&!CATALOG.some(o=>nameKey(o.name)===nameKey(raw)||nameKey(clubLbl(o.name))===nameKey(raw))&&!bag.clubs.some(c=>nameKey(c.name)===nameKey(raw)||nameKey(clubLbl(c.name))===nameKey(raw)))
    html+=`<button type="button" role="option" data-pickcustom="1"><span>“${esc(raw.slice(0,24))}” <small>${t("tas.custom")}</small></span><b class="pk-go">${verb}</b></button>`;
  if(!html)html=`<div class="small" style="padding:8px">${t("tas.noClub")}</div>`;
  return html;
}
// Op iPhone: tik op een regel niet laten "opeten" door het toetsenbord dat dichtgaat (zoekveld houdt de focus)
view.addEventListener("pointerdown",e=>{if(e.target.closest(".picklist button"))e.preventDefault();});
