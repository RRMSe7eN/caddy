/* Mijn Caddy - view-shot.js
   Onderin Baan: slag meten ("Ik sla nu") en hole afronden. Loopt er een meting, dan staat die hier in plaats van de knoppen.
   Rekenwerk en GPS-volgen van de slag staan in bag.js (shotWatch). */
"use strict";
// Club voor de meting: volgt het advies, tenzij je zelf een andere kiest (dat geldt tot de volgende slag of hole)
function shotSel(clubs){
  const tc=live.tap&&live.adv&&live.adv.tap&&live.adv.tap.club; // punt op de kaart getikt? Dan die club
  const adv=tc?bag.clubs.find(c=>c.name===tc):lastPlan&&lastPlan.marks&&lastPlan.marks[0]?bag.clubs.find(c=>c.name===lastPlan.marks[0].club):null;
  const sel=ui.shotClub&&clubs.some(c=>c.id===ui.shotClub)?ui.shotClub:(adv&&clubs.includes(adv)?adv.id:clubs[clubs.length-1].id);
  live.shotSel=sel;return sel;
}
// Knoppen of lopende meting (altijd zichtbaar)
function shotCard(){
  const clubs=shotClubs();
  const gpsOk=live.pos&&Date.now()-live.pos.t<60000,s=ui.shot;
  if(s&&live.prompt){
    const d=r(dist(s.start,live.askedAt||me()));
    return`<div class="shot prompt" role="alert"><div><span class="label">Ligt je bal hier?</span><b>${esc(s.name)}: ${d} m</b></div>
      <div class="row"><button class="btn" type="button" data-act="shotGood">👍 Goed</button><button class="btn warn" type="button" data-act="shotBad">👎 Mislukt</button><button class="btn ghost" type="button" data-act="shotNo">Nee</button></div></div>`;
  }
  if(s){
    const d=gpsOk?r(dist(s.start,me())):null;
    return`<div class="shot"><div><span class="label">Slag ${nextShotNo(ui.hole)} · ${esc(s.name)}</span><b>${d!=null?d+" m gelopen":"wachten op GPS…"}</b></div>
      <div class="row"><button class="btn" type="button" data-act="shotHere">Bal ligt hier</button><button class="btn ghost" type="button" data-act="shotCancel">Annuleer</button></div></div>`;
  }
  const h=round.holes[Math.min(ui.hole,round.holes.length-1)],last=ui.hole>=round.holes.length-1&&ui.backHole==null;
  const sel=clubs.length?shotSel(clubs):null,name=sel?(clubs.find(c=>c.id===sel)||{}).name:"";
  const msg=ui.lastShot?`✓ ${esc(ui.lastShot.msg)}`:ui.shotMsg?esc(ui.shotMsg):clubs.length&&!gpsOk?"Zet GPS aan om je slagen te meten.":"";
  return`${msg?`<div class="small shotmsg">${msg}</div>`:""}<div class="pbtns">
    ${clubs.length?`<div class="split">${clubChip(clubs,sel,name)}<button class="btn" type="button" data-act="shotStart" ${gpsOk?"":"disabled"}>Ik sla nu</button></div>`:""}
    ${!h?"":last&&h.score!=null?`<button class="btn ghost" type="button" data-act="finishGo">Ronde opslaan</button>`
      :`<button class="btn ghost" type="button" data-act="holeDone">${h.score!=null?`✓ ${h.score} · wijzig`:last?"Hole af · opslaan":"Hole af"}</button>`}
  </div>`;
}
// Club voor de meting, links in de knop "Ik sla nu": tik = keuzewiel van de iPhone (volgt het advies tot je zelf kiest)
function clubChip(clubs,sel,name){
  return`<label class="clubchip"><span>${esc(name)}</span> ▾<select id="shotClub" aria-label="Club voor de meting">${clubs.map(c=>`<option value="${esc(c.id)}"${c.id===sel?" selected":""}>${esc(c.name)}</option>`).join("")}</select></label>`;
}
