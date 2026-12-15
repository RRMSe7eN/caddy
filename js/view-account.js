/* Mijn Caddy - view-account.js
   Kaart "Account" op het tabblad Tas: inloggen met een e-maillink, status van het synchroniseren, uitloggen. */
"use strict";
function accountCard(){
  const s=live.sync||{},busy=!!ui.acctBusy;
  const msg=ui.acctMsg?`<div class="${ui.acctMsg.err?"warnnote":"flagline soft"}" aria-live="polite">${ui.acctMsg.err?"":"<i></i>"}<div>${esc(msgText(ui.acctMsg.t))}</div></div>`:"";
  if(account){
    const when=syncMeta.last?fmtDayTime(syncMeta.last):null;
    const status=s.state==="busy"?t("acc.syncing"):s.state==="err"?esc(msgText(s.msg)):when?t("acc.synced",{when:esc(when)}):t("acc.notSynced");
    return`<section class="card"><div class="row" style="justify-content:space-between"><h2>${t("pn.account")}</h2><span class="pill">${t("acc.cloudOn")}</span></div>
      ${msg}
      <div>${t("acc.as",{email:esc(account.email)})}</div>
      <div class="small${s.state==="err"?" errtxt":""}" aria-live="polite">${status}</div>
      ${switchAskHtml()}${syncAskHtml()}${syncInfoHtml()}
      <div class="small">${t("acc.cloudInfo")}</div>
      ${ui.confirmSignOut?`<div class="confirm"><span>${t("acc.outQ")}${syncMeta.dirty?t("acc.outDirty"):""}</span><button class="btn warn" type="button" data-act="signOutYes">${t("acc.out")}</button><button class="btn warn" type="button" data-act="signOutWipe">${t("acc.outWipe")}</button><button class="btn ghost" type="button" data-act="signOutNo">${t("c.cancel")}</button></div>`
        :`<div class="row"><button class="btn ghost" type="button" data-act="syncNow" ${s.state==="busy"?"disabled":""} style="flex:1">${t("acc.syncNow")}</button><button class="btn ghost" type="button" data-act="signOut">${t("acc.out")}</button></div>`}
      <button class="btn ghost wide" type="button" data-panel="privacy">${t("acc.privBtn")}</button>
    </section>`;
  }
  const email=ui.acctEmail!=null?ui.acctEmail:storedLoginEmail();
  const emailField=`<label class="field"><span class="label">${t("acc.email")}</span><span class="clearwrap"><input id="acctEmail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${t("acc.emailPh")}" value="${esc(email)}"><button type="button" class="clearx" data-clearfor="acctEmail" aria-label="${t("c.clearField")}">✕</button></span></label>`;
  if(ui.acctStep==="sent")return`<section class="card"><h2>${t("pn.login")}</h2>
    ${msg}
    <div class="small">${t("acc.sent",{email:esc(email)})}</div>
    <ol class="steps small">
      <li>${t("acc.step1")}</li>
      <li>${t("acc.step2")}</li>
      <li>${t("acc.step3")}</li>
    </ol>
    <label class="field"><span class="label">${t("acc.link")}</span><span class="clearwrap"><input id="acctLink" type="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://mijn-caddy.firebaseapp.com/…" value="${esc(ui.acctLink||"")}"><button type="button" class="clearx" data-clearfor="acctLink" aria-label="${t("c.clearField")}">✕</button></span></label>
    ${emailField}
    <button class="btn wide" type="button" data-act="linkLogin" ${busy?"disabled":""}>${busy?t("pv.busy"):t("pn.login")}</button>
    <button class="btn ghost wide" type="button" data-act="acctBack">${t("acc.back")}</button>
    <div class="small">${t(Plat.isApp()?"acc.inApp":"acc.safari")}</div>
  </section>`;
  return`<section class="card"><h2>${t("pn.login")} <span class="small">${t("acc.optional")}</span></h2>
    <div class="small">${t("acc.intro")}</div>
    ${msg}
    ${emailField}
    <button class="btn wide" type="button" data-act="sendLink" ${busy?"disabled":""}>${busy?t("pv.busy"):t("acc.send")}</button>
    <div class="small">${t("acc.noPw")}</div>
  </section>`;
}
// Kaart Uiterlijk: skin kiezen (skins.js). Het voorbeeldvlakje toont de kleuren van die skin.
function skinCard(){
  const cur=loadSkin();
  return`<section class="card"><h2>${t("pn.skin")}</h2>
    <div class="skins">${SKINS.map(s=>`<button type="button" class="skin" data-skin="${s.id}" aria-pressed="${s.id===cur}"><span class="sw sw-${s.id}" aria-hidden="true"><i></i><i></i><i></i></span><b>${esc(s.name)}</b><span class="small">${esc(s.txt)}</span></button>`).join("")}</div>
    ${cur==="klassiek"?`<div class="field"><span class="label">${t("skin.theme")}</span><div class="seg" role="group">${THEMES.map(([v,l])=>`<button type="button" data-theme="${v}" aria-pressed="${loadTheme()===v}">${l}</button>`).join("")}</div><span class="small">${t("skin.autoInfo")}</span></div>`:""}
  </section>`;
}// Net ingelogd en hier staat een andere tas dan in de cloud (sync.js fullSync): wat wil je houden?
function syncAskHtml(){
  const q=live.syncAsk;if(!q)return"";
  return`<div class="syncask"><b>${t("sa.q")}</b>
    <div class="small">${t("sa.counts",{h:q.here,hs:q.shotsHere,c:q.cloud,cs:q.shotsCloud})}</div>
    <button class="btn wide" type="button" data-act="syncChoice" data-v="cloud">${t("sa.cloud")}</button>
    <button class="btn ghost wide" type="button" data-act="syncChoice" data-v="merge">${t("sa.merge")}</button>
    <button class="btn ghost wide" type="button" data-act="syncChoice" data-v="local">${t("sa.local")}</button>
    <div class="small">${t("sa.info")}</div></div>`;
}
// Wat er de laatste keer gebeurde, en de vorige tas terugzetten
function syncInfoHtml(){
  const i=live.syncInfo,p=storeGet(LS+".prevBag",null);let x="";
  if(i){const got=syncCountText(Object.assign({},i.got||{},{rounds:i.rounds}));
    x=t("si.last",{got:got?t("si.got",{what:got}):t("si.nothing"),sent:i.pushed?t("si.pushed"):i.sentN?t("si.sentN",{n:i.sentN}):""});}
  const when=p&&p.at?fmtDayTime(p.at):"";
  return(x?`<div class="small">${esc(x)}</div>`:"")+(p&&p.text?`<button class="btn ghost wide" type="button" data-act="undoCloudBag">${t("si.undo",{when:esc(when)})}</button>`:"");
}
// Ingelogd met een ander account dan de vorige keer op dit apparaat (account.js): eerst kiezen, pas daarna synchroniseren
function switchAskHtml(){
  if(!syncMeta.switchFrom)return"";
  const who=esc(syncMeta.switchFrom);
  return`<div class="syncask"><b>${t("swa.title")}</b>
    <div class="small">${t("swa.q",{who})}</div>
    <button class="btn wide" type="button" data-act="switchChoice" data-v="wipe">${t("swa.wipe")}</button>
    <button class="btn ghost wide" type="button" data-act="switchChoice" data-v="merge">${t("swa.merge")}</button>
    <div class="small">${t("swa.info",{who})}</div></div>`;
}
