/* Mijn Caddy - view-game.js
   Tabblad Ronde: kaart "Spelvorm" (matchplay, skins, scramble) en per hole de scores van je flightgenoten.
   Rekenwerk in games.js; gegevens in round.game = {mode, players:[{name,hi,scores}]}; knoppen in play-actions.js. */
"use strict";
const gameOf=()=>round.game&&round.game.mode?round.game:null;
function gameResult(){
  const g=gameOf();if(!g)return null;
  const rd=hcpRound(),ps=gamePlayers(rd,bag.hcp,g.players);
  if(g.mode==="match")return ps.length>=2?{mode:"match",ps,r:matchPlay(rd,ps.slice(0,2))}:null;
  if(g.mode==="skins")return ps.length>=2?{mode:"skins",ps,r:skinsGame(rd,ps)}:null;
  return{mode:"scramble",ps,r:scrambleHcp(rd,ps)};
}
function gameCard(){
  const g=round.game||{},mode=g.mode||"",others=g.players||[];
  const mb=(v,t)=>`<button type="button" data-gmode="${v}" aria-pressed="${mode===v}">${t}</button>`;
  const rows=others.map((p,i)=>`<div class="gplayer"><input id="gname${i}" type="text" maxlength="20" value="${esc(p.name||"")}" placeholder="Naam" autocomplete="off">
    <input id="ghcp${i}" type="text" inputmode="decimal" value="${p.hi!=null?esc(nlNum(p.hi)):""}" placeholder="hcp" autocomplete="off" aria-label="Handicap ${esc(p.name||"speler")}">
    <button type="button" class="pill" data-gdel="${i}" aria-label="Speler weghalen">✕</button></div>`).join("");
  const need=mode==="match"?1:mode?1:0,max=mode==="match"?1:GAME_MAX-1;
  return`<details class="card game" data-key="game"${mode?" open":""}><summary><h2 style="display:inline">Spelvorm${mode?`: ${GAME_MODES[mode]}`:""}</h2></summary>
    <div class="seg" role="group">${mb("","Geen")}${mb("match","Matchplay")}${mb("skins","Skins")}${mb("scramble","Scramble")}</div>
    ${mode?`<div class="label">Met${mode==="match"?" (tegenstander)":""}</div>${rows}
      ${others.length<max?`<button type="button" class="pill" data-gadd="1">+ Speler</button>`:""}
      ${others.length<need?`<div class="small">Voeg ${mode==="match"?"je tegenstander":"minstens één speler"} toe.</div>`:""}
      ${gameSummary()}
      <div class="small">${mode==="scramble"?"Je vult één teamscore in op je scorekaart hierboven.":"Vul per hole hun score in bij de hole hierboven. Handicapslagen gaan naar de moeilijkste holes."} Alles blijft op dit toestel.</div>`:`<div class="small">Speel je matchplay, skins of scramble? Kies het hier; de app houdt de stand bij.</div>`}
  </details>`;
}
function gameSummary(){
  const x=gameResult();if(!x)return"";
  if(x.mode==="match")return`<div class="noteline"><b>${esc(x.r.text)}</b></div>`;
  if(x.mode==="skins")return`<div class="breakdown">${x.ps.map((p,i)=>`<span>${esc(p.name)}</span><span><b>${x.r.totals[i]}</b> skin${x.r.totals[i]===1?"":"s"}</span>`).join("")}</div>
    ${x.r.carry?`<div class="small">${x.r.carry} skin${x.r.carry>1?"s":""} schuift door naar de volgende hole.</div>`:""}`;
  const r=x.r;
  return`<div class="noteline">Teamhandicap <b>${r.team}</b> (${r.pct.map(v=>Math.round(v*100)+"%").join(" + ")} van de playing handicaps, laagste eerst)${r.whs?"":" — voor 3 spelers heeft WHS geen regel; dit is een gangbare verdeling"}${r.net!=null?` · bruto ${r.gross}, netto <b>${r.net}</b> na ${r.played} hole${r.played>1?"s":""}`:""}</div>`;
}
// Bij de hole (tabblad Ronde): scores van je flightgenoten en wie de hole won
function gameHoleHtml(i){
  const g=gameOf();if(!g||g.mode==="scramble"||!(g.players||[]).length)return"";
  const x=gameResult();
  const rows=g.players.map((p,k)=>{const v=p.scores&&p.scores[i]!=null?p.scores[i]:null,st=x?x.r.strokes[k+1][i]:0;
    return`<div class="field"><span class="label">${esc(p.name||"Speler "+(k+1))}${st>0?` <span class="small">(+${st})</span>`:""}</span><div class="mini"><button type="button" data-gs="${k}:-1" aria-label="Score min">−</button><output class="num">${v??"–"}</output><button type="button" data-gs="${k}:1" aria-label="Score plus">+</button></div></div>`;}).join("");
  let who="";
  if(x&&x.r.holes[i]!==undefined){const h=x.r.holes[i];
    if(x.mode==="match")who=h==null?"Hole gedeeld":`${esc(x.ps[h].name)} wint deze hole`;
    else who=h.w==null?"Gelijk: de skin schuift door":`${esc(x.ps[h.w].name)} wint ${h.val} skin${h.val>1?"s":""}`;}
  const mine=x?x.r.strokes[0][i]:0;
  return`<div class="label">${GAME_MODES[g.mode]}${mine>0?` · jij krijgt hier ${mine} slag`:""}</div><div class="score-ctl">${rows}</div>${who?`<div class="small"><b>${who}</b> · ${esc(x.mode==="match"?x.r.text:"")}</div>`:""}`;
}
