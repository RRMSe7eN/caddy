/* Mijn Caddy - view-account.js
   Kaart "Account" op het tabblad Tas: inloggen met een e-maillink, status van het synchroniseren, uitloggen. */
"use strict";
function accountCard(){
  const s=live.sync||{},busy=!!ui.acctBusy;
  const msg=ui.acctMsg?`<div class="${ui.acctMsg.err?"warnnote":"flagline soft"}" aria-live="polite">${ui.acctMsg.err?"":"<i></i>"}<div>${esc(ui.acctMsg.t)}</div></div>`:"";
  if(account){
    const when=syncMeta.last?new Date(syncMeta.last).toLocaleString("nl-NL",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):null;
    const status=s.state==="busy"?"Bezig met synchroniseren…":s.state==="err"?esc(s.msg):when?`✓ Gesynchroniseerd: ${esc(when)}`:"Nog niet gesynchroniseerd.";
    return`<section class="card"><div class="row" style="justify-content:space-between"><h2>Account</h2><span class="pill">☁ Cloud aan</span></div>
      ${msg}
      <div>Ingelogd als <b>${esc(account.email)}</b></div>
      <div class="small${s.state==="err"?" errtxt":""}" aria-live="polite">${status}</div>
      ${switchAskHtml()}${syncAskHtml()}${syncInfoHtml()}
      <div class="small">In de cloud: je tas en metingen, rondes, handicapdoel, notities en tee per baan, je hole-correcties en de banen die je gespeeld hebt. Log op een ander apparaat in met hetzelfde e-mailadres, dan heb je ze daar ook. Per onderdeel wint de nieuwste wijziging, dus een wijziging op het ene apparaat maakt de rest niet kapot.</div>
      ${ui.confirmSignOut?`<div class="confirm"><span>Uitloggen? Je gegevens blijven op dit apparaat staan, maar worden niet meer gesynchroniseerd. Geleend of gedeeld apparaat? Kies dan <b>Uitloggen en wissen</b>: alles gaat van dit apparaat af, in de cloud blijft het bewaard.${syncMeta.dirty?" Let op: je laatste wijziging staat nog niet in de cloud en gaat dan verloren.":""}</span><button class="btn warn" type="button" data-act="signOutYes">Uitloggen</button><button class="btn warn" type="button" data-act="signOutWipe">Uitloggen en wissen</button><button class="btn ghost" type="button" data-act="signOutNo">Annuleren</button></div>`
        :`<div class="row"><button class="btn ghost" type="button" data-act="syncNow" ${s.state==="busy"?"disabled":""} style="flex:1">↻ Nu synchroniseren</button><button class="btn ghost" type="button" data-act="signOut">Uitloggen</button></div>`}
      <button class="btn ghost wide" type="button" data-panel="privacy">Privacy, wissen en account verwijderen</button>
    </section>`;
  }
  const email=ui.acctEmail!=null?ui.acctEmail:storedLoginEmail();
  const emailField=`<label class="field"><span class="label">E-mailadres</span><span class="clearwrap"><input id="acctEmail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="jij@voorbeeld.nl" value="${esc(email)}"><button type="button" class="clearx" data-clearfor="acctEmail" aria-label="Veld leegmaken">✕</button></span></label>`;
  if(ui.acctStep==="sent")return`<section class="card"><h2>Inloggen</h2>
    ${msg}
    <div class="small">Er is een inloglink gestuurd naar <b>${esc(email)}</b>.</div>
    <ol class="steps small">
      <li>Open de mail van <b>noreply@mijn-caddy.firebaseapp.com</b>. Geen mail? Kijk in je spam.</li>
      <li>Houd de link ingedrukt en kies <b>Kopieer link</b>.</li>
      <li>Plak hem hieronder en tik op <b>Inloggen</b>.</li>
    </ol>
    <label class="field"><span class="label">Link uit je mail</span><span class="clearwrap"><input id="acctLink" type="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://mijn-caddy.firebaseapp.com/…" value="${esc(ui.acctLink||"")}"><button type="button" class="clearx" data-clearfor="acctLink" aria-label="Veld leegmaken">✕</button></span></label>
    ${emailField}
    <button class="btn wide" type="button" data-act="linkLogin" ${busy?"disabled":""}>${busy?"Bezig…":"Inloggen"}</button>
    <button class="btn ghost wide" type="button" data-act="acctBack">Nieuwe link of ander e-mailadres</button>
    <div class="small">Gebruik je Mijn Caddy in gewone Safari (niet via het beginscherm), dan kun je ook gewoon op de link in de mail tikken.</div>
  </section>`;
  return`<section class="card"><h2>Inloggen <span class="small">(niet verplicht)</span></h2>
    <div class="small">Log in met je e-mailadres om je tas, metingen en rondes in de cloud te bewaren en op meer apparaten te gebruiken. Zonder inloggen werkt alles gewoon; je gegevens staan dan alleen op dit apparaat.</div>
    ${msg}
    ${emailField}
    <button class="btn wide" type="button" data-act="sendLink" ${busy?"disabled":""}>${busy?"Bezig…":"Inloglink sturen"}</button>
    <div class="small">Je krijgt een mail met een link. Geen wachtwoord nodig.</div>
  </section>`;
}
// Kaart Uiterlijk: skin kiezen (skins.js). Het voorbeeldvlakje toont de kleuren van die skin.
function skinCard(){
  const cur=loadSkin();
  return`<section class="card"><h2>Uiterlijk</h2>
    <div class="skins">${SKINS.map(s=>`<button type="button" class="skin" data-skin="${s.id}" aria-pressed="${s.id===cur}"><span class="sw sw-${s.id}" aria-hidden="true"><i></i><i></i><i></i></span><b>${esc(s.name)}</b><span class="small">${esc(s.txt)}</span></button>`).join("")}</div>
    ${cur==="klassiek"?`<div class="field"><span class="label">Licht of donker</span><div class="seg" role="group">${THEMES.map(([v,t])=>`<button type="button" data-theme="${v}" aria-pressed="${loadTheme()===v}">${t}</button>`).join("")}</div><span class="small">Automatisch volgt je iPhone.</span></div>`:""}
  </section>`;
}// Net ingelogd en hier staat een andere tas dan in de cloud (sync.js fullSync): wat wil je houden?
function syncAskHtml(){
  const q=live.syncAsk;if(!q)return"";
  return`<div class="syncask"><b>Welke tas wil je houden?</b>
    <div class="small">Op dit apparaat: ${q.here} clubs en ${q.shotsHere} metingen. In de cloud: ${q.cloud} clubs en ${q.shotsCloud} metingen.</div>
    <button class="btn wide" type="button" data-act="syncChoice" data-v="cloud">Tas uit de cloud (aanbevolen)</button>
    <button class="btn ghost wide" type="button" data-act="syncChoice" data-v="merge">Samenvoegen (per club de nieuwste)</button>
    <button class="btn ghost wide" type="button" data-act="syncChoice" data-v="local">Tas van dit apparaat</button>
    <div class="small">Je rondes, notities en correcties worden altijd samengevoegd. De tas die je niet kiest, kun je daarna nog terugzetten.</div></div>`;
}
// Wat er de laatste keer gebeurde, en de vorige tas terugzetten
function syncInfoHtml(){
  const i=live.syncInfo,p=storeGet(LS+".prevBag",null);let t="";
  if(i){const got=syncCountText(Object.assign({},i.got||{},{rounds:i.rounds}));
    t=`Laatste keer: ${got?"opgehaald "+got:"niets nieuws opgehaald"}${i.pushed?" · je wijziging opgeslagen in de cloud":i.sentN?` · ${i.sentN} wijziging${i.sentN===1?"":"en"} opgeslagen in de cloud`:""}.`;}
  const when=p&&p.at?new Date(p.at).toLocaleString("nl-NL",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"";
  return(t?`<div class="small">${esc(t)}</div>`:"")+(p&&p.text?`<button class="btn ghost wide" type="button" data-act="undoCloudBag">↶ Tas van vóór ${esc(when)} terugzetten</button>`:"");
}
// Ingelogd met een ander account dan de vorige keer op dit apparaat (account.js): eerst kiezen, pas daarna synchroniseren
function switchAskHtml(){
  if(!syncMeta.switchFrom)return"";
  return`<div class="syncask"><b>Gegevens van een ander account</b>
    <div class="small">Op dit apparaat staan nog een tas, rondes en notities van ${esc(syncMeta.switchFrom)}. Wat wil je daarmee?</div>
    <button class="btn wide" type="button" data-act="switchChoice" data-v="wipe">Wissen en mijn eigen gegevens ophalen (aanbevolen)</button>
    <button class="btn ghost wide" type="button" data-act="switchChoice" data-v="merge">Toevoegen aan mijn account</button>
    <div class="small">Wissen haalt alles van dit apparaat weg; de gegevens van ${esc(syncMeta.switchFrom)} blijven in hun eigen cloud bewaard. Toevoegen zet ze in jouw cloud.</div></div>`;
}
