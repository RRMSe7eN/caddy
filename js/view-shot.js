/* Mijn Caddy - view-shot.js
   De gele kaart onderin Baan, als een stappenreeks: advies en club → "Ik sla nu" → "Bal ligt hier" → "Ligt je bal hier?".
   Heb je een punt op de kaart getikt, dan toont de kaart het advies naar dat punt (✕ = weg).
   Daaronder "Hole af". Rekenwerk en GPS-volgen van de slag staan in bag.js (shotWatch). */
"use strict";
// Club voor de meting: volgt het advies (of je punt op de kaart), tenzij je zelf een andere kiest (tot de volgende slag of hole)
function shotSel(clubs){
  const tc=live.tap&&live.adv&&live.adv.tap&&live.adv.tap.club;
  const adv=tc?bag.clubs.find(c=>c.name===tc):lastPlan&&lastPlan.marks&&lastPlan.marks[0]?bag.clubs.find(c=>c.name===lastPlan.marks[0].club):null;
  const sel=ui.shotClub&&clubs.some(c=>c.id===ui.shotClub)?ui.shotClub:(adv&&clubs.includes(adv)?adv.id:clubs[clubs.length-1].id);
  live.shotSel=sel;return sel;
}
const gpsFresh=()=>!!(live.pos&&Date.now()-live.pos.t<60000);
function playCard(adv){
  const s=ui.shot;
  if(s&&live.prompt){
    const d=r(dist(s.start,live.askedAt||me()));
    return`<div class="pcard" role="alert"><div class="pc-top"><span>Ligt je bal hier? <b>${esc(s.name)} · ${d} m</b></span></div>
      <div class="pc-btns three"><button class="btn" type="button" data-act="shotGood">👍 Goed</button><button class="btn" type="button" data-act="shotBad">👎 Mislukt</button><button class="btn ghost" type="button" data-act="shotNo">Nee</button></div></div>`;
  }
  if(s){
    const d=gpsFresh()?r(dist(s.start,me())):null;
    return`<div class="pcard"><div class="pc-top"><span>Slag ${nextShotNo(ui.hole)} · <b>${esc(s.name)}</b> · ${d!=null?d+" m gelopen":"wachten op GPS…"}</span></div>
      <div class="pc-btns"><button class="btn" type="button" data-act="shotHere">Bal ligt hier</button><button class="btn ghost" type="button" data-act="shotCancel" aria-label="Meting stoppen">✕</button></div></div>`;
  }
  const clubs=shotClubs(),sel=clubs.length?shotSel(clubs):null,name=sel?(clubs.find(c=>c.id===sel)||{}).name:"";
  const msg=ui.lastShot?`✓ ${esc(ui.lastShot.msg)}`:ui.shotMsg?esc(ui.shotMsg):"";
  return`<div class="pcard">${playTop(adv,clubs,sel,name)}${msg?`<div class="pc-msg">${msg}</div>`:""}
    <div class="pc-btns">${clubs.length?`<button class="btn" type="button" data-act="shotStart" ${gpsFresh()?"":"disabled"}>Ik sla nu</button>`:""}${holeDoneBtn()}</div></div>`;
}
// Bovenste regel: club (tik = kiezen) met het advies erachter, of het advies naar je punt op de kaart
function playTop(a,clubs,sel,name){
  const pick=clubs.length?`<label class="clubpick"><b>${esc(name)}</b> ▾<select id="shotClub" aria-label="Club kiezen">${clubs.map(c=>`<option value="${esc(c.id)}"${c.id===sel?" selected":""}>${esc(c.name)}</option>`).join("")}</select></label>`:"";
  if(!a)return`<div class="pc-top">${pick}<span>Geen advies voor deze hole</span></div>`;
  const t=live.tap&&a.tap,s0=a.steps[0],advClub=t?t.club:s0.club;
  const other=name&&advClub&&name!==advClub?` · advies ${esc(advClub)}`:"";
  let txt;
  if(t)txt=`${Math.round(t.d)} m naar je punt${Math.round(t.plays)!==Math.round(t.d)?` · speelt ${Math.round(t.plays)}`:""}${t.short?" · te ver":""}`;
  else{const pl=/speelt als (\d+) m/.exec(s0.txt||""),aim=a.aim?shortAim(a.aim.txt.head):"";
    txt=esc([pl?`speelt ${pl[1]}`:String(s0.txt||"").replace(/<[^>]+>/g,""),aim].filter(Boolean).join(" · "));}
  return`<div class="pc-top${t?" tapped":""}">${pick||`<b>${esc(advClub||"–")}</b>`}<span>${txt}${other}</span>${t?`<button type="button" class="pc-x" data-act="clearTap" aria-label="Mikpunt weghalen">✕</button>`:""}</div>`;
}
function holeDoneBtn(){
  const h=round.holes[Math.min(ui.hole,round.holes.length-1)],last=ui.hole>=round.holes.length-1&&ui.backHole==null;
  if(!h)return"";
  if(last&&h.score!=null)return`<button class="btn ghost" type="button" data-act="finishGo">Ronde opslaan</button>`;
  return`<button class="btn ghost" type="button" data-act="holeDone">${h.score!=null?`✓ ${h.score} · wijzig`:last?"Hole af · opslaan":"Hole af"}</button>`;
}
// Venster "Meer" (⋯ rechtsonder op de kaart): het hele advies, ligging, vlag, tips en de hulpmiddelen van de hole
function moreBody(){
  const a=live.adv,h=curHole();
  return`${a?adviceHead(a):`<div class="small">Geen advies voor deze hole.</div>`}${live.tap&&a&&a.tap?tapHtml(a.tap):""}${a?adviceMore(a):""}${h?holeToolsRow(h,a):""}`;
}
