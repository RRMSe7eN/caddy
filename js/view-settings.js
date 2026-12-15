/* Mijn Caddy - view-settings.js
   Tabblad Meer (instellingen): account, uiterlijk, voorlezen, batterij, opgeslagen banen, back-up en versie.
   Elke regel opent een venster (overlay.js); de inhoud staat in de bestanden die daar genoemd worden. */
"use strict";
function viewSettings(){return settingsCard();}
// Eén kaart met regels; elke regel opent een venster (overlay.js)
function settingsCard(){
  const row=(p,t,v)=>`<button type="button" class="setrow" data-panel="${p}"><span>${t}</span><span class="small">${v} ›</span></button>`;
  const sk=SKINS.find(s=>s.id===loadSkin())||SKINS[0],n=savedCourses().length;
  return`<section class="card settings"><h2>Instellingen</h2>
    ${row("account",account?"Account":"Inloggen",account?"ingelogd":"niet verplicht")}
    ${canSpeak()?row("speak","Voorlezen",ui.speakAuto?"automatisch":"als je erom vraagt"):""}
    ${row("skin","Uiterlijk",esc(sk.name))}
    <div class="setrow setseg"><span>Onderbalk</span><div class="seg" role="group" aria-label="Onderbalk">${[["both","Met icoon"],["labels","Alleen woord"]].map(([v,t])=>`<button type="button" data-act="navStyle" data-val="${v}" aria-pressed="${(ui.navStyle==="labels")===(v==="labels")}">${t}</button>`).join("")}</div></div>
    ${row("tools","Knoppen op de kaart",(()=>{const s=sidesNow();return`${s.L.length} links · ${s.R.length} rechts`;})())}
    ${saverCard()}
    ${row("storage","Opgeslagen banen",n===1?"1 baan":n+" banen")}
    ${row("backup","Back-up en herstel","als tekst bewaren")}
    ${row("privacy","Privacy en gegevens","wat staat waar, wissen")}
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
