/* Mijn Caddy - view-settings.js
   Tabblad Meer (instellingen): account, uiterlijk, voorlezen, batterij, opgeslagen banen, back-up, privacy en versie. Ook de welkomstkaart voor de eerste keer.
   Elke regel opent een venster (overlay.js); de inhoud staat in de bestanden die daar genoemd worden. */
"use strict";
function viewSettings(){return settingsCard();}
// Eén kaart met regels; elke regel opent een venster (overlay.js)
function settingsCard(){
  const row=(p,t,v)=>`<button type="button" class="setrow" data-panel="${p}"><span>${t}</span><span class="small">${v} ›</span></button>`;
  const sk=SKINS.find(s=>s.id===loadSkin())||SKINS[0],n=savedCourses().length;
  return`<section class="card settings"><h2>Instellingen</h2>
    <div class="setrow setseg"><span>${t("set.language")}</span><div class="seg" role="group" aria-label="${t("set.language")}">${Object.keys(LANGS).map(l=>`<button type="button" data-act="lang" data-val="${l}" lang="${l}" aria-pressed="${l===LANG}">${LANGS[l].name}</button>`).join("")}</div></div>
    ${row("account",account?"Account":"Inloggen",account?"ingelogd":"niet verplicht")}
    ${canSpeak()?row("speak","Voorlezen",ui.speakAuto?"automatisch":"als je erom vraagt"):""}
    ${row("skin","Uiterlijk",esc(sk.name))}
    <div class="setrow setseg"><span>Onderbalk</span><div class="seg" role="group" aria-label="Onderbalk">${[["both","Met icoon"],["labels","Alleen woord"]].map(([v,t])=>`<button type="button" data-act="navStyle" data-val="${v}" aria-pressed="${(ui.navStyle==="labels")===(v==="labels")}">${t}</button>`).join("")}</div></div>
    ${row("tools","Knoppen op de kaart",(()=>{const s=sidesNow();return`${s.L.length} links · ${s.R.length} rechts`;})())}
    ${saverCard()}
    ${row("storage","Opgeslagen banen",n===1?"1 baan":n+" banen")}
    ${row("backup","Back-up en herstel","als tekst bewaren")}
    ${row("privacy","Privacy en gegevens","wat staat waar, wissen")}
    <button type="button" class="setrow" data-act="repOpen"><span>Probleem melden</span><span class="small">klopt er iets niet? ›</span></button>
    ${row("changelog","Versie "+esc(versionLabel(APP_VERSION)),"wat is er nieuw?")}
    <div class="madeby">Mijn Caddy · gemaakt door R.M. · © 2026</div>
  </section>`;
}

/* ===== Voorheen view-storage.js (samengevoegd zodat de upload onder 100 bestanden blijft) ===== */
/* Mijn Caddy - view-storage.js
   Kaart "Opgeslagen banen" op Tas: welke banen staan op dit apparaat (offline te gebruiken), hoeveel ruimte,
   en verwijderen. Rondes, je tas en je eigen tee/green-aanpassingen blijven altijd bewaard (store.js). */
function storageCard(){
  const list=savedCourses();
  const rows=list.length?list.map(c=>`<li><div><b>${esc(c.name)}</b><span class="small">${c.holes} holes · ±${c.kb} kB${c.current?" · nu in gebruik":""}</span></div>
      ${c.current?"":`<button type="button" class="pill" data-forget="${esc(c.id)}">Verwijderen</button>`}</li>`).join("")
    :`<li><span class="small">Nog geen banen opgeslagen.</span></li>`;
  return`<section class="card"><h2>Opgeslagen banen</h2>
    <div class="small">Een baan die je hebt geopend staat op dit apparaat, zodat je hem zonder internet kunt spelen. Verwijderen maakt ruimte vrij; je rondes, je tas en je eigen tee/green-aanpassingen blijven bewaard. Totaal in gebruik: ±${storeKb()} kB.</div>
    <ul class="courses">${rows}</ul>
  </section>`;
}

/* Venster "Privacy en gegevens": wat de app bewaart en waar, wat er naar andere diensten gaat, en wissen (account.js) */
function privacyBody(){
  const m=live.privMsg,ask=live.privAsk,busy=!!live.privBusy;
  const msg=m?`<div class="${m.err?"warnnote":"flagline soft"}" aria-live="polite">${m.err?"":"<i></i>"}<div>${esc(m.t)}</div></div>${m.relogin?`<button class="btn wide" type="button" data-act="privRelogin">Uitloggen en opnieuw inloggen</button>`:""}`:"";
  const confirm=(t,yes,lbl)=>`<div class="confirm"><span>${t}</span><button class="btn warn" type="button" data-act="${yes}" ${busy?"disabled":""}>${busy?"Bezig…":lbl}</button><button class="btn ghost" type="button" data-act="privNo" ${busy?"disabled":""}>Annuleren</button></div>`;
  return`<section class="card"><h2>Wat de app bewaart</h2>
    <ul class="tips small">
      <li><span><b>Op dit apparaat:</b> je tas en metingen, rondes, handicap, flightgenoten, notities en correcties per baan, opgeslagen banen, je looproute en je instellingen.</span></li>
      <li><span><b>In de cloud</b> (alleen als je bent ingelogd): je e-mailadres, tas en metingen, rondes, handicap en doel, flightgenoten, notities, correcties en gespeelde banen. Je looproute, de ronde die nu loopt en je instellingen blijven op het apparaat.</span></li>
      <li><span><b>Naar andere diensten:</b> je positie voor het weer en de hoogte (Open-Meteo) en bij banen in de buurt (OpenStreetMap), en wat je zoekt. De luchtfoto komt van PDOK (buiten Nederland van Esri), de lettertypen van Google Fonts. Die zien alleen welk stukje kaart je bekijkt. Er gaat geen naam of e-mailadres mee.</span></li>
      <li>Geen advertenties en geen meetcode die bijhoudt wat je doet.</li>
    </ul>
    <button class="btn ghost wide" type="button" data-panel="backup">Alles bewaren als tekst (back-up)</button>
  </section>
  <section class="card"><h2>Wissen</h2>
    ${msg}
    ${ask==="privWipe"?confirm(`Alles van dit apparaat wissen? Je tas, rondes, notities, banen en route gaan weg${account?" en je wordt uitgelogd":""}. Dit kan niet ongedaan worden gemaakt${account?"; wat in de cloud staat blijft bewaard":". Maak eerst een back-up als je iets wilt houden"}.`,"privWipeYes","Alles wissen")
      :`<button class="btn ghost wide" type="button" data-act="privWipe">Alles op dit apparaat wissen</button>`}
    ${account?(ask==="privDel"?confirm(`Account ${esc(account.email)} en alles in de cloud definitief verwijderen? Dit kan niet ongedaan worden gemaakt. Op dit apparaat blijven je gegevens staan; die kun je daarna apart wissen.`,"privDelYes","Definitief verwijderen")
      :`<button class="btn ghost wide" type="button" data-act="privDel">Account en cloudgegevens verwijderen</button>`):""}
  </section>`;
}

/* Welkomstkaart bij de eerste keer (boven Kies je baan, view-baan.js): handicap, je tas en inloggen op één plek.
   Verdwijnt na "Aan de slag", of vanzelf zodra je een baan, ronde of account hebt. */
const showWelcome=()=>!ui.welcomeDone&&!account&&!course&&bag.example&&!(typeof roundHistory!=="undefined"&&roundHistory.length);
function welcomeCard(){
  if(!showWelcome())return"";
  return`<section class="card welcome"><h2>Welkom bij Mijn Caddy</h2>
    <div class="small">Drie dingen om mee te beginnen. Alles kun je later nog aanpassen.</div>
    <ol class="steps">
      <li><label class="field"><span class="label">Je handicap</span><input id="hcpIdx" type="text" inputmode="decimal" autocomplete="off" value="${esc(hcpText(bag.hcp))}" placeholder="bijv. 24,5"></label>
        <span class="small">Voor je Stablefordpunten en de slagen die je per hole krijgt. Geen handicap? Maak het veld leeg.</span></li>
      <li><b>Je tas</b><br><span class="small">Er staat een voorbeeldtas klaar. Zet er je eigen clubs en afstanden in, dan klopt het clubadvies.</span>
        <button class="btn ghost wide" type="button" data-act="welcomeTas">Naar Mijn Tas</button></li>
      <li><b>Al eerder gebruikt?</b><br><span class="small">Log in om je tas, rondes en banen van een ander apparaat op te halen. Niet verplicht.</span>
        <button class="btn ghost wide" type="button" data-panel="account">Inloggen</button></li>
    </ol>
    <button class="btn wide" type="button" data-act="welcomeDone">Aan de slag: kies je baan</button>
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
    device:`${innerWidth}×${innerHeight}${matchMedia("(display-mode: standalone)").matches?", vanaf beginscherm":""}`,note:rp.note,errs:rp.errs?errLog():null});
}
function reportBody(){
  const r=live.report||(live.report={kind:"app",note:"",errs:true,from:"set"}),n=errLog().length;
  return`<section class="card"><div class="small">Klopt er iets niet? Beschrijf het kort. De app maakt er een tekst van die je zelf deelt, bijvoorbeeld per mail of bericht. Er gaat niets vanzelf weg.</div>
    <div class="field"><span class="label">Soort probleem</span><div class="seg wrap" role="group">${REP_KINDS.map(([v,t])=>`<button type="button" data-act="repKind" data-v="${v}" aria-pressed="${r.kind===v}">${t}</button>`).join("")}</div></div>
    <label class="field"><span class="label">Wat gebeurde er?</span><textarea id="repNote" rows="4" maxlength="1000" placeholder="Bijv. hole 7 staat achterstevoren, of de afstand tot de green klopt niet">${esc(r.note||"")}</textarea></label>
    <button type="button" class="pill" data-act="repErrs" aria-pressed="${!!r.errs}">${r.errs?"✓ ":""}Laatste fouten meesturen (${n})</button>
    <div class="label" style="margin-top:10px">Dit wordt gedeeld</div><pre id="repPrev" class="reppre">${esc(reportNow())}</pre>
    <div class="row">${navigator.share?`<button class="btn" type="button" data-act="repShare" style="flex:1">Delen…</button>`:""}<button class="btn ghost" type="button" data-act="repCopy" style="flex:1">Kopiëren</button></div>
  </section>`;
}
async function reportSend(how){
  const text=reportNow();
  if(how==="share"&&navigator.share){try{await navigator.share({title:"Mijn Caddy · probleem",text});}catch(e){}return;} // Annuleren in het deelmenu is geen fout
  try{await navigator.clipboard.writeText(text);toast("Gekopieerd. Plak het in een mail of bericht.",{kind:"ok"});}
  catch(e){toast("Kopiëren lukte niet. Selecteer de tekst en kopieer hem zelf.",{kind:"warn"});}
}
