/* Mijn Caddy - view-settings.js
   Tabblad Meer (instellingen): account, uiterlijk, voorlezen, batterij, opgeslagen banen, back-up, privacy en versie. Ook de welkomstkaart voor de eerste keer.
   Elke regel opent een venster (overlay.js); de inhoud staat in de bestanden die daar genoemd worden. */
"use strict";
function viewSettings(){return settingsCard();}
// Eén kaart met regels; elke regel opent een venster (overlay.js)
function settingsCard(){
  const row=(p,l,v)=>`<button type="button" class="setrow" data-panel="${p}"><span>${l}</span><span class="small">${v} ›</span></button>`;
  const sk=SKINS.find(s=>s.id===loadSkin())||SKINS[0],n=savedCourses().length;
  return`<section class="card settings"><h2>${t("set.title")}</h2>
    ${row("lang",t("set.language"),esc(langInfo().name))}
    ${row("tours",t("set.tours"),t("set.toursSub"))}
    ${row("account",t(account?"pn.account":"pn.login"),t(account?"set.loggedIn":"set.optional"))}
    ${canSpeak()?row("speak",t("pn.speak"),t(ui.speakAuto?"set.auto":"set.onAsk")):""}
    ${row("skin",t("pn.skin"),esc(sk.name))}
    <div class="setrow setseg"><span>${t("set.navbar")}</span><div class="seg" role="group" aria-label="${t("set.navbar")}">${[["both",t("set.navBoth")],["labels",t("set.navLabels")]].map(([v,l])=>`<button type="button" data-act="navStyle" data-val="${v}" aria-pressed="${(ui.navStyle==="labels")===(v==="labels")}">${l}</button>`).join("")}</div></div>
    ${row("tools",t("pn.tools"),(()=>{const s=sidesNow();return t("set.sides",{l:s.L.length,r:s.R.length});})())}
    ${saverCard()}
    ${row("storage",t("pn.storage"),t("set.nCourses",{n}))}
    ${row("backup",t("pn.backup"),t("set.asText"))}
    ${row("privacy",t("pn.privacy"),t("set.privSub"))}
    <button type="button" class="setrow" data-act="repOpen"><span>${t("pn.report")}</span><span class="small">${t("set.repSub")} ›</span></button>
    ${row("changelog",t("set.version",{v:esc(versionLabel(APP_VERSION))}),t("set.whatsNew"))}
    <div class="madeby">${t("set.madeBy")}</div>
  </section>`;
}

/* ===== Voorheen view-storage.js (samengevoegd zodat de upload onder 100 bestanden blijft) ===== */
/* Mijn Caddy - view-storage.js
   Kaart "Opgeslagen banen" op Tas: welke banen staan op dit apparaat (offline te gebruiken), hoeveel ruimte,
   en verwijderen. Rondes, je tas en je eigen tee/green-aanpassingen blijven altijd bewaard (store.js). */
function storageCard(){
  const list=savedCourses();
  const rows=list.length?list.map(c=>`<li><div><b>${esc(c.name)}</b><span class="small">${c.holes} holes · ±${c.kb} kB${c.current?t("sto.inUse"):""}</span></div>
      ${c.current?"":`<button type="button" class="pill" data-forget="${esc(c.id)}">${t("sto.del")}</button>`}</li>`).join("")
    :`<li><span class="small">${t("sto.none")}</span></li>`;
  return`<section class="card"><h2>${t("pn.storage")}</h2>
    <div class="small">${t("sto.info",{kb:storeKb()})}</div>
    <ul class="courses">${rows}</ul>
  </section>`;
}

/* Venster "Privacy en gegevens": wat de app bewaart en waar, wat er naar andere diensten gaat, en wissen (account.js) */
function privacyBody(){
  const m=live.privMsg,ask=live.privAsk,busy=!!live.privBusy;
  const msg=m?`<div class="${m.err?"warnnote":"flagline soft"}" aria-live="polite">${m.err?"":"<i></i>"}<div>${esc(m.t)}</div></div>${m.relogin?`<button class="btn wide" type="button" data-act="privRelogin">${t("pv.relogin")}</button>`:""}`:"";
  const confirm=(q,yes,lbl)=>`<div class="confirm"><span>${q}</span><button class="btn warn" type="button" data-act="${yes}" ${busy?"disabled":""}>${busy?t("pv.busy"):lbl}</button><button class="btn ghost" type="button" data-act="privNo" ${busy?"disabled":""}>${t("c.cancel")}</button></div>`;
  return`<section class="card"><h2>${t("pv.title")}</h2>
    <ul class="tips small">
      <li><span>${t("pv.device")}</span></li>
      <li><span>${t("pv.cloud")}</span></li>
      <li><span>${t("pv.other")}</span></li>
      <li>${t("pv.noAds")}</li>
    </ul>
    <button class="btn ghost wide" type="button" data-panel="backup">${t("pv.backupBtn")}</button>
  </section>
  <section class="card"><h2>${t("pv.wipeTitle")}</h2>
    ${msg}
    ${ask==="privWipe"?confirm(t("pv.wipeQ",{out:account?t("pv.wipeOut"):"",tail:t(account?"pv.wipeCloud":"pv.wipeBackup")}),"privWipeYes",t("pv.wipeYes"))
      :`<button class="btn ghost wide" type="button" data-act="privWipe">${t("pv.wipe")}</button>`}
    ${account?(ask==="privDel"?confirm(t("pv.delQ",{email:esc(account.email)}),"privDelYes",t("pv.delYes"))
      :`<button class="btn ghost wide" type="button" data-act="privDel">${t("pv.del")}</button>`):""}
  </section>`;
}

/* Welkomstkaart bij de eerste keer (boven Kies je baan, view-baan.js): handicap, je tas en inloggen op één plek.
   Verdwijnt na "Aan de slag", of vanzelf zodra je een baan, ronde of account hebt. */
const showWelcome=()=>!ui.welcomeDone&&!account&&!course&&bag.example&&!(typeof roundHistory!=="undefined"&&roundHistory.length);
function welcomeCard(){
  if(!showWelcome())return"";
  return`<section class="card welcome"><h2>${t("wel.title")}</h2>
    <div class="small">${t("wel.sub")}</div>
    <ol class="steps">
      <li><label class="field"><span class="label">${t("wel.hcp")}</span><input id="hcpIdx" type="text" inputmode="decimal" autocomplete="off" value="${esc(hcpText(bag.hcp))}" placeholder="${t("hc.ph",{v:24.5})}"></label>
        <span class="small">${t("wel.hcpInfo")}</span></li>
      <li><b>${t("wel.bag")}</b><br><span class="small">${t("wel.bagInfo")}</span>
        <button class="btn ghost wide" type="button" data-act="welcomeTas">${t("wel.toBag")}</button></li>
      <li><b>${t("wel.before")}</b><br><span class="small">${t("wel.beforeInfo")}</span>
        <button class="btn ghost wide" type="button" data-panel="account">${t("pn.login")}</button></li>
    </ol>
    <button class="btn ghost wide" type="button" data-act="tour" data-val="intro">${t("wel.tour")}</button>
    <button class="btn wide" type="button" data-act="welcomeDone">${t("wel.go")}</button>
  </section>`;
}

/* Venster "Probleem melden": de app maakt een tekst, jij kiest of en met wie je hem deelt (deelmenu of kopiëren).
   Er gaat niets vanzelf weg; geen e-mailadres, account of locatie. Tekst: reportText in toast.js. */
const REP_KINDS=[["baan","Baan of hole klopt niet"],["advies","Advies of afstand"],["app","App doet iets raars"],["anders","Anders"]];
function openReport(kind){live.report={kind:kind||"app",note:"",errs:true,from:ui.panel||ui.tab};openPanel("report");}
function reportNow(){
  const rp=live.report||{kind:"app",note:"",errs:true},h=course&&typeof curHole==="function"?curHole():null;
  const tabs={baan:"Baan",ronde:"Ronde",tas:"Tas",set:"Meer"},from=rp.from&&PANELS[rp.from]?PANELS[rp.from].title():tabs[rp.from]||rp.from||"";
  return reportText({v:APP_VERSION,kind:(REP_KINDS.find(k=>k[0]===rp.kind)||REP_KINDS[2])[1],where:from,
    course:course?course.name:"",hole:h?`hole ${h.no}${h.par?` (par ${h.par}${h.len?`, ${r(h.len)} m`:""})`:""}`:"",
    device:`${innerWidth}×${innerHeight}${Plat.isApp()?", als app":Plat.standalone()?", vanaf beginscherm":""}`,note:rp.note,errs:rp.errs?errLog():null});
}
function reportBody(){
  const r=live.report||(live.report={kind:"app",note:"",errs:true,from:"set"}),n=errLog().length;
  return`<section class="card"><div class="small">${t("rep.intro")}</div>
    <div class="field"><span class="label">${t("rep.kind")}</span><div class="seg wrap" role="group">${REP_KINDS.map(([v])=>`<button type="button" data-act="repKind" data-v="${v}" aria-pressed="${r.kind===v}">${t("rep.k."+v)}</button>`).join("")}</div></div>
    <label class="field"><span class="label">${t("rep.what")}</span><textarea id="repNote" rows="4" maxlength="1000" placeholder="${t("rep.ph")}">${esc(r.note||"")}</textarea></label>
    <button type="button" class="pill" data-act="repErrs" aria-pressed="${!!r.errs}">${r.errs?"✓ ":""}${t("rep.errs",{n})}</button>
    <div class="label" style="margin-top:10px">${t("rep.shared")}</div><pre id="repPrev" class="reppre">${esc(reportNow())}</pre>
    <div class="row">${Plat.canShare()?`<button class="btn" type="button" data-act="repShare" style="flex:1">${t("rep.share")}</button>`:""}<button class="btn ghost" type="button" data-act="repCopy" style="flex:1">${t("bk.copy")}</button></div>
  </section>`;
}
async function reportSend(how){
  const text=reportNow();
  if(how==="share"&&Plat.canShare()){try{await Plat.share({title:"Mijn Caddy · probleem",text});}catch(e){}return;} // Annuleren in het deelmenu is geen fout
  try{await Plat.copy(text);toast(t("rep.copied"),{kind:"ok"});}
  catch(e){toast(t("rep.copyFail"),{kind:"warn"});}
}
// Venster Taal / Language: elke taal in haar eigen naam, ✓ bij je keuze. Past ook als er later veel talen bij komen.
function langBody(){
  return`<div class="langlist" role="radiogroup" aria-label="${t("set.language")}">${Object.keys(LANGS).map(l=>`<button type="button" class="setrow langrow" role="radio" data-act="lang" data-val="${l}" lang="${l}" aria-checked="${l===LANG}"><span>${esc(LANGS[l].name)}</span><span class="small">${l===LANG?"✓":""}</span></button>`).join("")}</div>
    <p class="small">${t("set.langHelp")}</p>`;
}
