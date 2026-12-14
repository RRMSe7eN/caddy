/* Mijn Caddy - games.js
   Spelvormen met je flightgenoten (rekenwerk, geen scherm). Alles op dit apparaat: jij houdt de scores bij.
   - Matchplay (jij tegen één speler): per hole wint de laagste nettoscore; stand als "2 up", einde als "3&2".
     Slagen: het verschil in playing handicap, op de moeilijkste holes (zoals in de NGF-regels voor singles).
   - Skins (2–4 spelers): de laagste nettoscore wint de hole alleen als niemand gelijk speelt; anders schuift de
     skin door naar de volgende hole. Slagen t.o.v. de speler met de laagste handicap.
   - Scramble (team): één teamscore (je eigen scorekaart). Teamhandicap volgens WHS: 2 spelers 35% + 15%,
     4 spelers 25/20/15/10%. Voor 3 spelers bestaat geen WHS-regel; de app gebruikt dan 30/20/10% (vermeld).
   Een ronde: rd = hcpRound() → {holes:[{par,score,si}],cr,slope}. Spelers: [{name,hi,scores:[…]}], speler 0 = jij. */
"use strict";
const GAME_MODES={match:"Matchplay",skins:"Skins",scramble:"Scramble"};
const GAME_MAX=4;
// Playing handicap van een speler voor deze ronde; zonder course rating/slope: de index (bij 9 holes de helft)
function gameHcp(hi,rd){
  if(hi==null)return 0;
  const n=rd.holes.length,par=rd.holes.reduce((a,h)=>a+h.par,0),ph=playingHcp(hi,rd.cr,rd.slope,par,n);
  return ph!=null?ph:Math.round(n<=9?hi/2:hi);
}
// Slagen per hole per speler, t.o.v. de laagste handicap in de groep
function gameStrokes(rd,players){
  const ph=players.map(p=>gameHcp(p.hi,rd)),low=Math.min(...ph),ranks=holeRanks(rd);
  return ph.map(v=>strokesPerHole(v-low,ranks));
}
const netOf=(p,st,i)=>p.scores[i]==null?null:p.scores[i]-st[i];
function matchPlay(rd,players){
  const [a,b]=players,st=gameStrokes(rd,[a,b]),n=rd.holes.length;
  let up=0,played=0,done=null;const res=[];
  for(let i=0;i<n;i++){
    const x=netOf(a,st[0],i),y=netOf(b,st[1],i);
    if(x==null||y==null||done){res.push(undefined);continue;}
    played=i+1;const w=x<y?0:y<x?1:null;res.push(w);if(w===0)up++;else if(w===1)up--;
    if(Math.abs(up)>n-played)done={up:Math.abs(up),left:n-played};
  }
  const left=n-played,me=a.name||"Jij",them=b.name||"Tegenstander";
  let text;
  if(!played)text="Nog geen hole gespeeld.";
  else if(done)text=`${up>0?me:them} wint met ${done.left?`${done.up}&${done.left}`:`${done.up} up`}.`;
  else if(!left)text=up===0?"Gelijkspel (all square).":`${up>0?me:them} wint met ${Math.abs(up)} up.`;
  else text=up===0?`All square na ${played} hole${played>1?"s":""}.`:`${up>0?me:them} staat ${Math.abs(up)} up met ${left} te gaan${Math.abs(up)===left?" (dormie)":""}.`;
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
  return[{name:"Jij",hi:myHi,scores:rd.holes.map(h=>h.score)}].concat((others||[]).map(p=>({name:p.name||"Speler",hi:p.hi,scores:rd.holes.map((_,i)=>p.scores&&p.scores[i]!=null?p.scores[i]:null)})));
}
