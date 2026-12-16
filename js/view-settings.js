/* Mijn Caddy - view-settings.js
   Tabblad Meer (instellingen) in zes groepen: Account, In de baan, Weergave, Gegevens, Bèta (proeffuncties, config.js BETA), Hulp en info. Ook de welkomstkaart voor de eerste keer.
   Aan/uit (voorlezen, batterij) en de onderbalk stel je direct in de lijst in; een regel met › opent een venster (overlay.js). */
"use strict";
function viewSettings(){return settingsCard();}
// Eén kaart met kopjes. row = opent een venster (›, met de huidige waarde); sw = schakelaar (role="switch", hele regel tikbaar)
function settingsCard(){
  const row=(p,l,v)=>`<button type="button" class="setrow" data-panel="${p}"><span>${l}</span><span class="small">${v} ›</span></button>`;
  const sw=(attr,on,l,sub)=>`<button type="button" class="setrow setsw" ${attr} role="switch" aria-checked="${!!on}"><span>${l}${sub?`<small>${sub}</small>`:""}</span><i class="sw" aria-hidden="true"></i></button>`;
  // Per groep een eigen vlak, met het kopje erboven (zoals Instellingen op de iPhone)
  // 3.20.0: elk vlak klapt in (onthouden, overlay.js foldOpen); dicht zie je onder de kop een korte samenvatting
  const grp=(k,body)=>`<details class="setfold" data-fold="set-${k}"${foldOpen("set-"+k)}><summary><h3 class="setgrp" id="sg-${k}">${t("set.g."+k)}</h3><span class="small setsum">${setSum(k)}</span></summary><div class="card setcard" role="group" aria-labelledby="sg-${k}">${body}</div></details>`;
  const n=savedKeys().length,th=loadTheme();
  const speak=canSpeak()?`${sw('data-act="speakAuto"',ui.speakAuto,t("set.spkAuto"),t("spk.auto"))}
    ${ui.speakAuto?sw('data-act="speakShort"',ui.speakShort,t("set.spkShort"),t("spk.short")):""}
    <button type="button" class="setrow" data-act="speak"><span>${t("set.spkTry")}</span></button>
    <p class="small setinfo">${t("spk.info")}</p>`:"";
  const nav=ui.navStyle==="labels";
  // Titel alleen voor VoiceOver: onderin staat Meer al gemarkeerd
  return`<section class="settings"><h2 class="vh">${t("set.title")}</h2>
    ${grp("acct",row("account",t(account?"pn.account":"pn.login"),t(account?"set.loggedIn":"set.optional")))}
    ${grp("play",`<label class="setrow setfield"><span>${t("set.hcp")}<small>${t("set.hcpSub")}</small></span><input id="hcpIdx" type="text" inputmode="decimal" autocomplete="off" value="${esc(hcpText(bag.hcp))}" placeholder="${t("hc.ph",{v:24.5})}"></label>
    ${speak}
    ${sw('data-saver="1"',ui.saver,t("saver.title"),t("saver.sub"))}
    ${sw('data-act="trailFine"',ui.trailFine,t("set.trailFine"),t("set.trailFineSub"))}
    ${row("tools",t("pn.tools"),(()=>{const s=sidesNow();return t("set.sides",{l:s.L.length,r:s.R.length});})())}
    ${row("rules",t("pn.rules"),t("set.rulesSub"))}`)}
    ${grp("look",`${row("lang",t("set.language"),esc(langInfo().name))}
    ${sw('data-act="themeAuto"',th==="auto",t("set.themeAuto"),t("set.themeAutoSub"))}
    ${th!=="auto"?sw('data-act="themeDark"',th==="dark",t("theme.dark"),t("set.themeDarkSub")):""}
    ${sw(`data-act="navStyle" data-val="${nav?"both":"labels"}"`,nav,t("set.navCompact"),t("set.navSub"))}`)}
    ${grp("data",`${row("storage",t("pn.storage"),t("sto.rowSub",{kb:fmtSize(storeKbNow()*1024),n:t("set.nCourses",{n})}))}
    ${row("backup",t("pn.backup"),t("set.asText"))}
    ${row("privacy",t("pn.privacy"),t("set.privSub"))}`)}
    ${grp("beta",`${BETA.map(b=>sw(`data-beta="${b.k}"`,betaOn(b.k),t("beta."+b.k),t("beta."+b.k+"Sub"))).join("")}
    <p class="small setinfo">${t("beta.info")}</p>`)}
    ${grp("help",`${row("tours",t("set.tours"),t("set.toursSub"))}
    <button type="button" class="setrow" data-act="repOpen"><span>${t("pn.report")}</span><span class="small">${t("set.repSub")} ›</span></button>
    ${row("changelog",t("set.version",{v:esc(versionLabel(APP_VERSION))}),t("set.whatsNew"))}`)}
    <div class="madeby">${t("set.madeBy")}</div>
  </section>`;
}

// Venster Regels en etiquette (Meer › In de baan, sinds 3.17.0): korte tips van de app zelf, daaronder officiële links (gecontroleerd 16-12-2026)
const RULE_LINKS={etq:"https://www.golf.nl/golfsport/regels/etiquette",rog:{nl:"https://www.randa.org/nl-NL/rog/the-rules-of-golf",en:"https://www.randa.org/en/rog/the-rules-of-golf"},app:"https://apps.apple.com/app/id1435204099"};
function rulesBody(){
  const li=ks=>`<ul class="tips">${ks.map(k=>`<li><span>${t("rl."+k)}</span></li>`).join("")}</ul>`;
  const a=(k,u)=>`<a class="setrow" href="${u}" target="_blank" rel="noopener"><span>${t("rl."+k)}<small>${t("rl."+k+"Sub")}</small></span><span class="small">↗</span></a>`;
  return`<p class="small">${t("rl.intro")}</p>
    <h3>${t("rl.safe")}</h3>${li(["fore","storm","reach"])}
    <h3>${t("rl.care")}</h3>${li(["pitch","bunker","pace"])}
    <h3>${t("rl.links")}</h3><div class="setcard">${a("etq",RULE_LINKS.etq)}${a("rog",RULE_LINKS.rog[LANG==="nl"?"nl":"en"])}${a("app",RULE_LINKS.app)}</div>
    <p class="small">${t("rl.ext")}</p>`;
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
// Samenvatting onder een dichtgeklapt vlak van Meer: de stand in één regel
function setSum(k){
  const th=loadTheme(),on=BETA.filter(b=>betaOn(b.k)).length;
  return k==="acct"?t(account?"set.loggedIn":"set.optional"):k==="play"?(bag.hcp!=null?"Handicap "+esc(hcpText(bag.hcp)):t("set.noHcp"))
    :k==="look"?esc(langInfo().name)+" · "+t("theme."+th):k==="data"?fmtSize(storeKbNow()*1024)+" · "+t("set.nCourses",{n:savedKeys().length})
    :k==="beta"?t("set.betaOn",{n:on,m:BETA.length}):k==="help"?t("set.version",{v:esc(versionLabel(APP_VERSION))}):"";
}

// Tasadvies ingedeeld voor het scherm (sinds 3.22.2 hier i.p.v. bag.js, dat vol zat)
// Na "Zet je tas zo klaar": advies volgen, en een voorgestelde extra die al in je tas zit mag blijven
const bagAdvKeep=(adv,c)=>adv.keepIds.has(c.id)||(c.inBag!==false&&adv.extra.some(x=>x.c.id===c.id));
// Ingedeeld voor het scherm (view-shots.js): erbij pakken, eruit halen, wat blijft, en extra's die nog thuis liggen
function bagAdvGroups(adv){
  const inB=c=>c.inBag!==false,ex=new Set(adv.extra.map(x=>x.c.id));
  return{add:adv.take.filter(x=>!inB(x.c)),
    stay:adv.take.filter(x=>inB(x.c)).concat(adv.extra.filter(x=>inB(x.c)).map(x=>({c:x.c,why:t("ba.may",{why:x.why})}))),
    out:adv.leave.filter(x=>inB(x.c)&&!ex.has(x.c.id)),home:adv.leave.filter(x=>!inB(x.c)&&!ex.has(x.c.id)),room:adv.extra.filter(x=>!inB(x.c))};
}
