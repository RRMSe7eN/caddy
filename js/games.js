/* Mijn Caddy - games.js
   Spelvormen met je flightgenoten (rekenwerk, geen scherm). Alles op dit apparaat: jij houdt de scores bij.
   - Matchplay (jij tegen één speler): per hole wint de laagste nettoscore; stand als "2 up", einde als "3&2".
     Slagen: het verschil in playing handicap, op de moeilijkste holes (zoals in de NGF-regels voor singles).
   - Skins (2–4 spelers): de laagste nettoscore wint de hole alleen als niemand gelijk speelt; anders schuift de
     skin door naar de volgende hole. Slagen t.o.v. de speler met de laagste handicap.
   - Scramble (team): één teamscore (je eigen scorekaart). Teamhandicap volgens WHS: 2 spelers 35% + 15%,
     4 spelers 25/20/15/10%. Voor 3 spelers bestaat geen WHS-regel; de app gebruikt dan 30/20/10% (vermeld).
   - Alleen scores (flight, 2–4 spelers): ieder telt voor zich met zijn volle playing handicap; slagen, t.o.v. par en Stableford.
   Een ronde: rd = hcpRound() → {holes:[{par,score,si}],cr,slope}. Spelers: [{name,hi,scores:[…]}], speler 0 = jij. */
"use strict";
// Weergavenaam per spelvorm (gm.mode.<code> in lang-*.js); de codes zelf blijven gelijk
const GAME_MODES={};["flight","match","skins","scramble"].forEach(k=>Object.defineProperty(GAME_MODES,k,{get:()=>t("gm.mode."+k),enumerable:true}));
const GAME_MAX=4;
// Playing handicap van een speler voor deze ronde; zonder course rating/slope: de index naar verhouding van het aantal holes (9 holes = de helft)
function gameHcp(hi,rd){
  if(hi==null)return 0;
  const n=rd.holes.length,par=rd.holes.reduce((a,h)=>a+h.par,0),ph=playingHcp(hi,rd.cr,rd.slope,par,n);
  return ph!=null?ph:Math.round(hi*n/18);
}
// Slagen per hole per speler, t.o.v. de laagste handicap in de groep
function gameStrokes(rd,players){
  const ph=players.map(p=>gameHcp(p.hi,rd)),low=Math.min(...ph),ranks=holeRanks(rd);
  return ph.map(v=>strokesPerHole(v-low,ranks));
}
const netOf=(p,st,i)=>p.scores[i]==null?null:p.scores[i]-st[i];
function matchPlay(rd,players){
  const [a,b]=players,st=gameStrokes(rd,[a,b]),n=rd.holes.length;
  // played = aantal holes met een uitslag (een lege hole halverwege telt nog als "te gaan")
  let up=0,played=0,done=null;const res=[];
  for(let i=0;i<n;i++){
    const x=netOf(a,st[0],i),y=netOf(b,st[1],i);
    if(x==null||y==null||done){res.push(undefined);continue;}
    played++;const w=x<y?0:y<x?1:null;res.push(w);if(w===0)up++;else if(w===1)up--;
    if(Math.abs(up)>n-played)done={up:Math.abs(up),left:n-played};
  }
  const left=n-played,me=a.name||t("gm.you"),them=b.name||t("gm.opp"),who=up>0?me:them,M=who===t("gm.you")?"Me":""; // "You are" i.p.v. "You is"
  let text;
  if(!played)text=t("gm.noHole");
  else if(done)text=t("gm.wins"+M,{who,res:done.left?`${done.up}&${done.left}`:`${done.up} up`});
  else if(!left)text=up===0?t("gm.halved"):t("gm.wins"+M,{who,res:`${Math.abs(up)} up`});
  else text=up===0?t("gm.allSq",{n:played}):t("gm.up"+M,{who,up:Math.abs(up),left})+(Math.abs(up)===left?" (dormie)":"")+".";
  return{holes:res,up,played,left,done:!!done||(!left&&played>0),text,strokes:st};
}
function skinsGame(rd,players){
  const st=gameStrokes(rd,players),n=rd.holes.length,tot=players.map(()=>0),res=[];let carry=1;
  for(let i=0;i<n;i++){
    const nets=players.map((p,k)=>netOf(p,st[k],i));
    if(nets.some(v=>v==null)){res.push(undefined);continue;}
    const low=Math.min(...nets),win=nets.map((v,k)=>v===low?k:-1).filter(k=>k>=0);
    if(win.length===1){tot[win[0]]+=carry;res.push({w:win[0],val:carry});carry=1;}else{res.push({w:null,val:0});carry++;}
  }
  return{holes:res,totals:tot,carry:carry-1,strokes:st};
}
const SCRAMBLE_PCT={1:[1],2:[0.35,0.15],3:[0.3,0.2,0.1],4:[0.25,0.2,0.15,0.1]};
function scrambleHcp(rd,players){
  const ph=players.map(p=>gameHcp(p.hi,rd)).sort((a,b)=>a-b),pct=SCRAMBLE_PCT[ph.length]||SCRAMBLE_PCT[4];
  const team=Math.round(ph.reduce((a,v,i)=>a+v*(pct[i]||0),0));
  const t=roundTotals(rd.holes);
  return{team,pct,whs:ph.length!==3,gross:t.played?t.strokes:null,net:t.played?t.strokes-Math.round(team*t.played/rd.holes.length):null,played:t.played};
}
// Spelers van deze ronde: jij (scores van je scorekaart) + je flightgenoten
function gamePlayers(rd,myHi,others){
  return[{name:t("gm.you"),hi:myHi,scores:rd.holes.map(h=>h.score)}].concat((others||[]).map((p,k)=>({name:p.name?pName(p.name):t("gm.playerN",{n:k+2}),hi:p.hi,scores:rd.holes.map((_,i)=>p.scores&&p.scores[i]!=null?p.scores[i]:null)})));
}
// Alleen scores (flight): ieder voor zich, met de volle playing handicap. Per speler: bruto, t.o.v. par, holes, Stableford (ook per hole).
function flightGame(rd,players){
  const ranks=holeRanks(rd),st=players.map(p=>strokesPerHole(gameHcp(p.hi,rd),ranks));
  const rows=players.map((p,k)=>{let gross=0,par=0,played=0,pts=0;
    const hp=rd.holes.map((h,i)=>{const s=p.scores[i];if(s==null)return null;gross+=s;par+=h.par;played++;const v=Math.max(0,h.par+st[k][i]-s+2);pts+=v;return v;});
    return{name:p.name,gross,vs:gross-par,played,pts,hp};});
  return{rows,strokes:st};
}
// Eén regel uitslag om bij de bewaarde ronde te zetten (Eerdere rondes, samenvatting)
function gameText(mode,ps,r){
  const nm=p=>p.name||t("gm.player");
  if(mode==="match")return t("gm.txtMatch",{who:nm(ps[1])})+": "+r.text;
  if(mode==="skins")return"Skins: "+ps.map((p,i)=>`${nm(p)} ${r.totals[i]}`).join(", ");
  if(mode==="scramble")return t("gm.txtScr",{team:r.team})+(r.net!=null?t("gm.txtNet",{net:r.net}):"");
  return"Flight: "+r.rows.filter(x=>x.played).map(x=>`${nm(x)} ${x.gross} (${x.pts} pt)`).join(", ");
}
// Vaste flightgenoten: nieuwste eerst, geen dubbele namen, hooguit 8 (bag.mates, gaat mee in back-up en cloud)
// Vooraf ingevulde naam ("Speler 2" t/m "Speler 4"): niet onthouden en mag door een eerdere speler vervangen worden
const isDefaultPlayer=n=>/^(?:Speler|Player) [2-9]$/.test(String(n||"").trim());
// Een vooraf ingevulde naam ("Speler 2") tonen in de gekozen taal; eigen namen blijven zoals ze zijn
const pName=n=>isDefaultPlayer(n)?t("gm.playerN",{n:String(n).trim().slice(-1)}):n;
const DEFAULT_HI=54;
// Aantal spelers per spelvorm, jijzelf meegeteld
const GAME_COUNT={flight:[2,4],match:[2,2],skins:[2,4],scramble:[2,4]};
function matesNext(list,players){
  const seen=new Set(),add=[];
  (players||[]).forEach(p=>{const n=String(p&&p.name||"").trim().slice(0,20);if(n&&!isDefaultPlayer(n)&&!seen.has(n.toLowerCase())){seen.add(n.toLowerCase());add.push({name:n,hi:p.hi??null});}});
  return add.concat((list||[]).filter(p=>p&&p.name&&!seen.has(String(p.name).toLowerCase()))).slice(0,8);
}
// Korte naam voor de scorekaart (pure logica, getest): "Speler 2" → S2, "Jan Jansen" → JJ, "Jan van der Berg" → JB,
// "Piet" → P. Twee dezelfde? Dan de eerste twee letters (Pi, Pe), en anders een cijfer erachter.
const TUSSEN=new Set(["van","de","der","den","het","ten","ter","te","von","du","la","le","di","da","'t"]);
function shortTag(name,k){
  const w=String(name||"").trim().split(/\s+/).filter(Boolean);if(!w.length)return"S"+(k+2);
  const last=w[w.length-1];if(w.length>1&&/^\d+$/.test(last))return w[0][0].toUpperCase()+last;
  const core=w.filter((x,i)=>i===0||!TUSSEN.has(x.toLowerCase()));
  return(core[0][0]+(core.length>1?core[core.length-1][0]:"")).toUpperCase();
}
function playerTags(names){
  const t=names.map((n,k)=>shortTag(n,k-1));
  t.forEach((v,i)=>{if(t.indexOf(v)===i&&t.lastIndexOf(v)===i)return;
    names.forEach((n,j)=>{if(t[j]===v){const w=String(n||"").trim();t[j]=w.length>1&&!/\d$/.test(v)?(w[0].toUpperCase()+w[1].toLowerCase()):v;}});});
  return t.map((v,i)=>t.indexOf(v)!==i?v+(t.slice(0,i).filter(x=>x===v).length+1):v);
}
