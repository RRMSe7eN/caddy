/* Mijn Caddy - view-shots.js
   Tabblad Tas: je met GPS gemeten slagen (gemiddelde afstanden) en de spreiding per club (rekenwerk in spread.js). */
"use strict";
function measuredCard(){
  const rows=bag.clubs.map(c=>({c,st:clubStats(c)})).filter(x=>x.st.n);
  return`<section class="card">
    <div class="row" style="justify-content:space-between"><h2>Gemeten met GPS</h2>
      <button class="pill" type="button" data-act="autoLearn" aria-pressed="${bag.autoLearn!==false}">${bag.autoLearn!==false?"✓ Tas leert mee":"Tas leert niet mee"}</button></div>
    ${rows.length?`<div class="breakdown" style="grid-template-columns:1fr auto auto;gap:6px 12px">
      ${rows.map(({c,st})=>`<span>${esc(c.name)}</span><span class="small">${st.good} goed · ${st.bad} mislukt</span><span>${st.avg?r(st.avg)+" m":"–"}</span>`).join("")}</div>
      <div class="small">Gemiddelde totale afstand van je laatste 10 goede slagen. Mislukte slagen tellen niet mee. ${bag.autoLearn!==false?"Na 3 goede slagen past de app de afstand van die club automatisch aan.":"Automatisch bijwerken staat uit."}</div>
      <button class="btn ghost" type="button" data-act="clearShots">${ui.confirmShots?"Tik nogmaals: alle metingen wissen":"Metingen wissen"}</button>`
    :`<div class="small">Nog geen slagen gemeten. Op het tabblad <b>Baan</b> tik je vlak voor een slag op <b>Ik sla nu</b>. Loop naar je bal: als je stilstaat vraagt de app of je bal daar ligt en of het een goede slag was.</div>`}
  </section>`;
}
// Spreiding per club (rekenwerk in spread.js): plaatje met je slagen en in woorden hoe ver en hoe recht
function spreadCard(){
  const rows=bag.clubs.filter(c=>!/putter/i.test(c.name)).map(c=>({c,sp:clubSpread(c)})).filter(x=>x.sp.n>=SPREAD_SHOW);
  const intro=`Vanaf ${SPREAD_SHOW} gemeten slagen met een club zie je hier hoe ver en hoe recht je ermee slaat. Vanaf ${SPREAD_USE} slagen houdt het advies op Baan er rekening mee, bijvoorbeeld bij water naast de fairway.`;
  if(!rows.length)return(bag.shots||[]).length?`<section class="card"><h2>Spreiding per club</h2><div class="small">${intro} Slagen van vóór versie 2026.12.12-11 tellen hier niet mee: toen werd de richting nog niet bewaard.</div></section>`:"";
  const m=v=>r(Math.abs(v));
  const side=v=>Math.abs(v)<3?"recht":`${m(v)} m ${v>0?"rechts":"links"}`;
  return`<section class="card"><h2>Spreiding per club</h2>
    <div class="small">Elke stip is een slag: links/rechts van je lijn en verder/korter dan je gemiddelde. Het vlak = waar 8 van de 10 slagen landen. Rode stippen zijn mislukte slagen.</div>
    <div class="spread">${rows.map(({c,sp})=>`<div class="spread-row">${spreadPlot(sp)}<div>
      <b>${esc(c.name)}</b> <span class="small">${sp.n} slagen</span>
      <div class="small">Lengte ${r(sp.dLo)}–${r(sp.dHi)} m (gemiddeld ${r(sp.avgD)})</div>
      <div class="small">Breedte van ${side(sp.latLo)} tot ${side(sp.latHi)}${Math.abs(sp.avgOff)>=5?` · gaat meestal naar <b>${sp.avgOff>0?"rechts":"links"}</b>`:""}</div>
    </div></div>`).join("")}</div>
    <div class="small">${intro}</div>
  </section>`;
}
function spreadPlot(sp){
  const M=Math.max(20,...sp.shots.map(s=>Math.max(Math.abs(s.off),Math.abs(s.d-sp.avgD))))*1.15;
  const y=v=>-(v-sp.avgD); // boven = verder
  return`<svg class="spreadsvg" viewBox="${-M} ${-M} ${2*M} ${2*M}" role="img" aria-label="Spreiding: ${r(sp.dLo)} tot ${r(sp.dHi)} meter">
    <line x1="0" y1="${-M}" x2="0" y2="${M}" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>
    <line x1="${-M}" y1="0" x2="${M}" y2="0" stroke="var(--muted)" stroke-width="1" stroke-dasharray="1 3" vector-effect="non-scaling-stroke" opacity=".6"/>
    <rect x="${sp.latLo}" y="${y(sp.dHi)}" width="${Math.max(1,sp.latHi-sp.latLo)}" height="${Math.max(1,sp.dHi-sp.dLo)}" rx="${M*0.08}" fill="var(--green)" opacity=".45"/>
    ${sp.shots.map(s=>`<circle cx="${s.off}" cy="${y(s.d)}" r="${M*0.075}" fill="${s.q==="bad"?"var(--warn)":"var(--ink)"}" stroke="var(--surface)" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join("")}
  </svg>`;
}