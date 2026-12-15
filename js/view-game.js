/* Mijn Caddy - view-game.js
   Tabblad Ronde: kaart "Spelvorm" (matchplay, skins, scramble) en per hole de scores van je flightgenoten.
   Rekenwerk in games.js; gegevens in round.game = {mode, players:[{name,hi,scores}]}; knoppen in play-actions.js. */
"use strict";
const gameOf=()=>round.game&&round.game.mode?round.game:null;
function gameResult(){
  const g=gameOf();if(!g)return null;
  const rd=hcpRound(),ps=gamePlayers(rd,bag.hcp,g.players);
  if(g.mode==="flight")return ps.length>=2?{mode:"flight",ps,r:flightGame(rd,ps)}:null;
  if(g.mode==="match")return ps.length>=2?{mode:"match",ps,r:matchPlay(rd,ps.slice(0,2))}:null;
  if(g.mode==="skins")return ps.length>=2?{mode:"skins",ps,r:skinsGame(rd,ps)}:null;
  return{mode:"scramble",ps,r:scrambleHcp(rd,ps)};
}
// Overlay Spelvorm: eerst de spelvorm, dan Jij en je flightgenoten, daaronder de knoppen om spelers toe te voegen.
// Er staat geen lege speler klaar: "+ Speler toevoegen" maakt een rij en zet de cursor in het naamveld.
// Korte uitleg per spelvorm: gm.info.<code> in lang-*.js
function gameBody(){
  const g=round.game||{},mode=g.mode||"",others=g.players||[];
  const mb=(v,l)=>`<button type="button" data-gmode="${v}" aria-pressed="${mode===v}">${l}</button>`,pn=(p,i)=>p.name?pName(p.name):t("gm.playerN",{n:i+2});
  const rows=others.map((p,i)=>`<div class="gplayer"><input id="gname${i}" type="text" maxlength="20" value="${esc(p.name?pName(p.name):"")}" placeholder="${t("gm.name")}" autocomplete="off" aria-label="${t("gm.nameAria",{n:i+2})}">
    <input id="ghcp${i}" type="text" inputmode="decimal" value="${p.hi!=null?esc(nlNum(Number(p.hi).toFixed(1))):""}" placeholder="Hcp" autocomplete="off" aria-label="Handicap ${esc(pn(p,i))}">
    <button type="button" class="pill" data-gdel="${i}" aria-label="${esc(t("gm.remove",{who:pn(p,i)}))}">✕</button></div>`).join("");
  const me=`<div class="gplayer gme"><b>${t("gm.you")}</b><span class="small">hcp ${bag.hcp!=null?esc(nlNum(bag.hcp)):"–"} (${t("gm.fromBag")})</span></div>`;
  const [mn,mx]=GAME_COUNT[mode]||[1,GAME_MAX],need=mn-1,max=mx-1,named=others.some(p=>(p.name||"").trim());
  const mates=(bag.mates||[]).map((m,i)=>others.some(p=>(p.name||"").toLowerCase()===m.name.toLowerCase())?"":`<button type="button" class="pill" data-gmate="${i}">+ ${esc(m.name)}${m.hi!=null?` <span class="small">${esc(nlNum(m.hi))}</span>`:""}</button>`).join("");
  const segs=`${mb("",t("gm.none"))}${mb("flight",t("gm.mode.flight"))}${mb("match","Match")}${mb("skins","Skins")}${mb("scramble","Scramble")}`;
  if(!mode)return`<div class="game"><div class="seg gseg" role="group">${segs}</div>
    <div class="small">${t("gm.pick")}</div></div>`;
  return`<div class="game">
    <div class="seg gseg" role="group">${segs}</div>
    <div class="small">${t("gm.info."+mode)}</div>${gameHelp(mode)}
    <div class="label">${t("gm.players")} <span class="small">(${t("gm.count",{n:others.length+1,of:mn===mx?mx:`${mn}–${mx}`})})</span></div>${me}${rows}
    ${others.length>max?`<div class="flagline soft gneed"><i></i><div>${t("gm.matchTwo",{who:esc(pn(others[0],0))})}</div></div>`:""}
    ${others.length<need?`<div class="flagline soft gneed"><i></i><div>${t("gm.need."+mode)}</div></div>`:""}
    ${others.length<max?`<button type="button" class="btn ghost wide" data-gadd="1">+ ${mode==="match"?t("gm.addOpp"):t("gm.addPlayer",{n:others.length+2})}</button>${mates?`<div class="small">${t("gm.mates")}</div><div class="gmates">${mates}</div>`:""}`:""}
    ${named?gameSummary():""}
    ${others.length?`<div class="small">${t(mode==="scramble"?"gm.oneTeam":"gm.perHole")} ${t("gm.local")}</div>`:""}
  </div>`;
}
// Bij het sluiten van de overlay: lege rijen (geen naam, geen score) opruimen, zodat er geen "Speler 2" op je scorekaart staat
function gamePrune(){const g=round.game;if(!g||!g.players)return;const n=g.players.length;
  g.players=g.players.filter(p=>(p.name||"").trim()||(p.scores||[]).some(s=>s!=null));if(g.players.length!==n)persist();}
function gameSummary(){
  const x=gameResult();if(!x)return"";
  if(x.mode==="flight")return`<div class="breakdown">${x.r.rows.map(p=>`<span>${esc(p.name)}</span><span>${p.played?`<b>${p.gross}</b> (${p.vs===0?"E":(p.vs>0?"+":"−")+Math.abs(p.vs)}) · ${p.pts} pt`:"–"}</span>`).join("")}</div>`;
  if(x.mode==="match")return`<div class="noteline"><b>${esc(x.r.text)}</b></div>`;
  if(x.mode==="skins")return`<div class="breakdown">${x.ps.map((p,i)=>`<span>${esc(p.name)}</span><span><b>${x.r.totals[i]}</b> skin${x.r.totals[i]===1?"":"s"}</span>`).join("")}</div>
    ${x.r.carry?`<div class="small">${t("gm.carry",{n:x.r.carry})}</div>`:""}`;
  const r=x.r;
  return`<div class="noteline">${t("gm.team",{team:r.team,pct:r.pct.map(v=>Math.round(v*100)+"%").join(" + ")})}${r.whs?"":" — "+t("gm.three")}${r.net!=null?" · "+t("gm.net",{gross:r.gross,net:r.net,n:r.played}):""}</div>`;
}
// Bij de hole (tabblad Ronde): scores van je flightgenoten en wie de hole won
function gameHoleHtml(i){
  const g=gameOf();if(!g||g.mode==="scramble"||!(g.players||[]).length)return"";
  const x=gameResult();
  const dr=ui.sheet&&ui.sheet.from===i&&ui.sheet.gs||{}; // concept van het open formulier
  const rows=g.players.map((p,k)=>{const v=k in dr?dr[k]:p.scores&&p.scores[i]!=null?p.scores[i]:null,st=x?x.r.strokes[k+1][i]:0;
    return`<div class="field"><span class="label">${esc(p.name?pName(p.name):t("gm.playerN",{n:k+2}))}${st>0?` <span class="small">(+${st})</span>`:""}</span><div class="mini"><button type="button" data-gs="${k}:-1" aria-label="${t("gm.scoreMin")}">−</button><output class="num">${v??"–"}</output><button type="button" data-gs="${k}:1" aria-label="${t("gm.scorePlus")}">+</button>${v!=null?`<button type="button" class="gclr" data-gclr="${k}" aria-label="${t("gm.scoreClr")}">${t("gm.clear")}</button>`:""}</div></div>`;}).join("");
  let who="";
  if(x&&x.r.holes&&x.r.holes[i]!==undefined){const h=x.r.holes[i];
    if(x.mode==="match")who=h==null?t("gm.holeHalved"):t("gm.winsHole",{who:esc(x.ps[h].name)});
    else who=h.w==null?t("gm.skinCarry"):t("gm.winsSkin",{who:esc(x.ps[h.w].name),n:h.val});}
  const mine=x?x.r.strokes[0][i]:0;
  return`<div class="label">${GAME_MODES[g.mode]}${mine>0?" · "+t("gm.youGet",{n:mine}):""}</div><div class="score-ctl">${rows}</div>${who?`<div class="small"><b>${who}</b> · ${esc(x.mode==="match"?x.r.text:"")}</div>`:""}`;
}
// Scorekaart (view-ronde.js): per flightgenoot een rij, en bij matchplay/skins een rij met wie de hole won
function gameCardRows(idx){
  const x=gameResult();if(!x||x.mode==="scramble")return"";
  const tg=playerTags(x.ps.map(p=>p.name)),sum=a=>a.reduce((s,v)=>s+v,0),ini=k=>esc(tg[k]||"?"); // korte namen (games.js)
  let out=x.ps.slice(1).map((p,pk)=>{const done=idx.filter(i=>p.scores[i]!=null);
    return`<span class="lb gp" title="${esc(p.name||"")}">${esc(tg[pk+1])}</span>${idx.map(i=>`<button type="button" data-hole="${i}" class="gsc" aria-label="${esc(t("gm.scoreAria",{who:p.name||t("gm.player"),hole:holeLabel(i)}))}">${p.scores[i]??"·"}</button>`).join("")}<span class="tt">${done.length?sum(done.map(i=>p.scores[i])):"–"}</span>`;}).join("");
  if(x.mode==="match"||x.mode==="skins"){
    out+=`<span class="lb gp">${x.mode==="match"?"Match":"Skins"}</span>${idx.map(i=>{const h=x.r.holes[i];
      const w=h===undefined?"":x.mode==="match"?(h==null?"–":ini(h)):(h.w==null?"↷":ini(h.w)+(h.val>1?h.val:""));
      return`<span class="gw">${w}</span>`;}).join("")}<span class="tt"></span>`;}
  return out;
}
// Bij het bewaren van de ronde (rounds.js): spelvorm, flightgenoten en de uitslag in één regel
function gameArchive(){
  const x=gameResult();if(!x)return null;
  return{mode:x.mode,text:gameText(x.mode,x.ps,x.r),players:(round.game.players||[]).map(p=>({name:String(p.name||"").slice(0,20),hi:p.hi??null,scores:(p.scores||[]).slice(0,36)}))};
}
const gameLine=g=>g&&g.text||"";
// Bij Opslaan (events.js saveSheet): het concept van de flightscores op deze hole bewaren. true als er iets was.
function gameDraftApply(s){
  const g=gameOf(),d=s&&s.gs;if(!g||!d)return false;let n=0;
  Object.keys(d).forEach(k=>{const p=(g.players||[])[+k];if(p){p.scores=p.scores||[];p.scores[s.from]=d[k];n++;}});
  return n>0;
}
const hasGameDraft=s=>!!(s&&s.gs&&Object.keys(s.gs).length);
// Uitklapbare speluitleg met het aantal spelers per spelvorm (zonder JavaScript: <details>)
// Uitklapbare uitleg van alleen de gekozen spelvorm, met het aantal spelers (zonder JavaScript: <details>)
// Tekst per spelvorm: gm.help.<code>.n (aantal spelers) en gm.help.<code> (uitleg) in lang-*.js
function gameHelp(mode){
  if(!GAME_COUNT[mode])return"";
  return`<details class="ghelp"><summary>ⓘ ${t("gm.helpTitle",{mode:esc(GAME_MODES[mode])})}</summary>
    <div class="ghrow"><span class="small">${t("gm.help."+mode+".n")}</span><div>${t("gm.help."+mode)}</div></div>
    <div class="small">${t("gm.newPlayers")}</div></details>`;
}
