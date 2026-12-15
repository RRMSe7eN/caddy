/* Mijn Caddy - aimbest.js
   Het slimste mikpunt bij de approach (v3, fase 3a), met "Monte Carlo": voor elk mogelijk mikpunt slaat de app in
   gedachten 300 ballen met jouw spreiding en kijkt waar ze landen (green, fairway, rough, bunker of water).
   Elke plek krijgt een prijs: hoeveel slagen je vanaf daar gemiddeld nog nodig hebt (sg.js sgExpect, op jouw
   handicap); water kost een strafslag extra. Het mikpunt met het laagste gemiddelde wint.
   - Spreiding: uit je eigen gemeten slagen met deze club (spread.js), anders een schatting die past bij je handicap.
     Onzekere wind maakt de spreiding opzij groter.
   - Stabiel: altijd dezelfde denkbeeldige ballen (vaste reeks), dus dezelfde situatie geeft hetzelfde mikpunt.
     Opzij mikken alleen als het minstens AB_GAIN slag scheelt; anders gewoon op de vlag.
   - Wind en je eigen neiging komen er daarna bij (wind.js shotModel); dit bestand bepaalt alleen waar je wilt landen.
   Puur rekenwerk (getest op de testpagina, blok Scherm en bediening); aim.js gebruikt het. Zonder green of kaartgegevens: null (oude vuistregel). */
"use strict";
const AB_N=300,AB_STEP=2,AB_MAX=16,AB_GAIN=0.02,Z80=1.2816; // Z80: 8 van de 10 slagen liggen binnen ±1,28 σ
// Vaste reeks normaal verdeelde paren [lengte, opzij] (zaadje = altijd dezelfde ballen)
let abZ=null;
function abNormals(){
  if(abZ)return abZ;
  let s=20261215;const rnd=()=>{s=(s+0x6D2B79F5)|0;let x=Math.imul(s^(s>>>15),1|s);x=(x+Math.imul(x^(x>>>7),61|x))^x;return((x^(x>>>14))>>>0)/4294967296;};
  abZ=[];for(let i=0;i<AB_N;i++){const u=Math.max(1e-9,rnd()),v=rnd(),r=Math.sqrt(-2*Math.log(u));abZ.push([r*Math.cos(2*Math.PI*v),r*Math.sin(2*Math.PI*v)]);}
  return abZ;
}
// Pure: spreiding (σ in meters, lengte en opzij). sp = shotSpread() (spread.js); geschat = opgeschaald met je handicap
// (handicap 18 = de vuistregel van 7% / 8%, scratch ruim de helft, handicap 36 bijna anderhalf keer). band = windonzekerheid.
function abSigma(sp,hcp,band){
  const k=sp.own?1:Math.max(0.55,Math.min(1.6,0.55+0.025*(+hcp||0)));
  const sl=sp.b*k/Z80;
  return{sa:sp.a*k/Z80,sl:Math.sqrt(sl*sl+(band||0)*(band||0)),own:!!sp.own,n:sp.n||0};
}
// Pure: wat ligt er op punt p? Volgorde: water, green (van deze hole), bunker, andere green, fairway, anders rough
// (of "baan" als de baan geen fairways op de kaart heeft, zoals tee-color.js zoneOf)
function abLie(p,green,feats,hasFw){
  const inF=t=>feats.some(f=>f.t===t&&pip(p,f.pts));
  if(inF("water"))return"water";
  if(green&&pip(p,green))return"green";
  if(inF("bunker"))return"bunker";
  if(inF("green"))return"green";
  if(inF("fairway")||inF("tee"))return"fairway";
  return hasFw?"rough":"baan";
}
// Pure: verwachte slagen als je landt op p (vlag op pin). Water: strafslag + droppen ±10 m verder, in de rough.
function abCost(p,lie,pin,hcp){
  const d=dist(p,pin);
  if(lie==="water")return 1+sgExpect(d+10,"rough",hcp);
  return sgExpect(d,lie,hcp);
}
// Pure (getest). o = {from, pin, green (polygoon van deze hole), feats (course.feats), sp (shotSpread), hcp (voor de
// prijs per plek, sg.js sgRef), shcp (voor de geschatte spreiding: je eigen handicap, onbekend = 18), band}
// Geeft {x (meters opzij landen, + = rechts, − = links), rows: per mikpunt {x,e,green,bunker,water}, best, mid, own, n}
// of null als er geen green of geen kaartgegevens zijn.
function aimBest(o){
  if(!o||!o.from||!o.pin||!o.sp)return null;
  const green=o.green&&o.green.length>2?o.green:null,all=(o.feats||[]).filter(f=>f.pts&&f.pts.length>2);
  if(!green&&!all.some(f=>f.t==="green"&&pip(o.pin,f.pts)))return null;
  const sg=abSigma(o.sp,o.shcp!=null?o.shcp:o.hcp,o.band),b=brg(o.from,o.pin),reach=4*Math.max(sg.sa,sg.sl)+AB_MAX+30;
  // Alleen vlakken in de buurt van de green (sneller)
  const near=all.filter(f=>f.pts.some(q=>dist(q,o.pin)<reach)||pip(o.pin,f.pts));
  const hasFw=all.some(f=>f.t==="fairway"),Z=abNormals(),rows=[];
  for(let x=-AB_MAX;x<=AB_MAX;x+=AB_STEP){
    const c=sidePt(o.pin,b,x);let e=0;const n={green:0,bunker:0,water:0};
    for(const[za,zl]of Z){
      const p=destPt(sidePt(c,b,zl*sg.sl),b,za*sg.sa),lie=abLie(p,green,near,hasFw);
      if(n[lie]!=null)n[lie]++;e+=abCost(p,lie,o.pin,o.hcp);
    }
    rows.push({x,e:e/Z.length,green:n.green/Z.length,bunker:n.bunker/Z.length,water:n.water/Z.length});
  }
  const mid=rows.find(r=>r.x===0);let best=rows.reduce((a,r)=>r.e<a.e-1e-9||(Math.abs(r.e-a.e)<1e-9&&Math.abs(r.x)<Math.abs(a.x))?r:a,mid);
  if(mid.e-best.e<AB_GAIN)best=mid; // scheelt het nauwelijks: gewoon op de vlag
  return{x:best.x,rows,best,mid,own:sg.own,n:sg.n};
}
// Pure (getest): drie regels voor de uitleg: links, midden, rechts (met het gekozen mikpunt erin)
function abCompare(r){
  if(!r)return[];
  const L=Math.abs(r.x)||6,pick=x=>r.rows.find(q=>q.x===x)||r.rows.reduce((a,q)=>Math.abs(q.x-x)<Math.abs(a.x-x)?q:a);
  return[pick(-L),r.mid,pick(L)].map(q=>({...q,chosen:q.x===r.x}));
}
// Onthoudt de laatste uitkomsten: alleen opnieuw rekenen als je plek (op 1 m), de vlag, club, handicap of wind verandert
const abMemo=new Map();
function aimBestMemo(o,key,fn){
  if(abMemo.has(key))return abMemo.get(key);
  const r=fn?fn():aimBest(o);if(abMemo.size>20)abMemo.clear();abMemo.set(key,r);return r;
}
// Altijd twee decimalen (kolom lijnt uit), met de komma of punt van je taal
const f2=v=>(Math.round(v*100)/100).toFixed(2).replace(".",fmtNum(1.5)[1]||".");
// Uitklapblok "Waarom hier mikken" in Uitleg bij het advies (view-advice.js). r = aimBest(); getest.
// Kop: wat het oplevert. Daaronder links / midden / rechts vergeleken: kans op green, bunker en water en verwachte slagen.
// Ligt er bij de green niets binnen bereik (geen water of bunker in een van de mikpunten), dan geen blok: niets uit te leggen.
function mcFold(r,open){
  if(!r||(!r.x&&r.rows.every(q=>q.water+q.bunker<0.01)))return"";
  const P=v=>Math.round(v*100)+"%",side=x=>x?t("mc.at",{m:Math.abs(x),side:sideName(x>0?"rechts":"links")}):t("mc.mid");
  const R2=v=>Math.round(v*100)/100,gain=R2(r.mid.e)-R2(r.best.e),hz=["water","bunker"].map(k=>({k,a:r.best[k],b:r.mid[k]})).sort((p,q)=>(q.b-q.a)-(p.b-p.a))[0];
  const sub=!r.x?t("mc.subMid"):t("mc.sub",{gain:f2(Math.max(0.01,gain))})+(hz.b-hz.a>=0.01?" "+t("mc.less",{what:t("mc."+hz.k),a:Math.round(hz.a*100),b:Math.round(hz.b*100)}):"");
  const rows=abCompare(r).map(q=>`<tr${q.chosen?' class="on"':""}><th scope="row">${q.chosen?"✓ ":""}${side(q.x)}</th><td>${P(q.green)}</td><td>${P(q.bunker)}</td><td>${P(q.water)}</td><td>${f2(q.e)}</td></tr>`).join("");
  return`<details class="fold" data-fold="mc"${open||""}><summary><h3>${t("mc.head")}</h3><span class="small">${sub}</span></summary>
    <table class="mctab"><thead><tr><th scope="col">${t("mc.colAim")}</th><th scope="col">Green</th><th scope="col">${t("mc.bunker")}</th><th scope="col">${t("mc.water")}</th><th scope="col">${t("mc.colE")}</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="small">${t("mc.how",{n:AB_N})} ${r.own?t("mc.own",{n:r.n}):t("mc.est")}</p><p class="small">${t("mc.limit")}</p></details>`;
}

/* ===== Fase 3b: afslag en lange slagen =====
   Welke club en welk mikpunt geven de minste verwachte slagen? Per club (die ver genoeg komt) en per mikpunt
   (20 m links tot 20 m rechts van de speellijn) dezelfde 300 denkbeeldige ballen. Prijs van een landingsplek =
   verwachte slagen vanaf daar naar de green (sg.js), water = strafslag erbij. Driver en hybride worden zo eerlijk
   vergeleken: verder slaan scheelt slagen, maar een grotere spreiding kost ze weer bij water, bunkers en rough. */
// Ver naast de lijn (> AT_FAR m) in rough of onbekend terrein: daar staan vaak bomen of is het out-of-bounds, wat niet
// op de kaart staat. Dat kost per meter extra (tot AT_FARMAX slag). Zonder fairway op de kaart hooguit AT_NOFW m opzij mikken.
const AT_MAX=20,AT_STEP=4,AT_FAR=20,AT_FARMAX=0.35,AT_NOFW=8;
// Pure (getest). o = {path, to (vlag of midden green), green, feats, clubs: [{name, d (meters langs de lijn), sp}], hcp, shcp}
// Geeft {pick (naam), x, rows: per club de beste regel {name,d,x,e,fairway,rough,bunker,water,green}, first, best, hasFw} of null
function teeBest(o){
  if(!o||!o.path||o.path.length<2||!o.to||!o.clubs||!o.clubs.length)return null;
  const all=(o.feats||[]).filter(f=>f.pts&&f.pts.length>2),hasFw=all.some(f=>f.t==="fairway"),Z=abNormals(),L=lineLen(o.path);
  const green=o.green&&o.green.length>2?o.green:null,rows=[];
  for(const c of o.clubs){
    const sg=abSigma(c.sp,o.shcp!=null?o.shcp:o.hcp,0),s0=Math.min(c.d,L),c0=pointAlong(o.path,s0);
    const bb=brg(pointAlong(o.path,Math.max(0,s0-10)),pointAlong(o.path,Math.min(L,s0+10))),reach=4*Math.max(sg.sa,sg.sl)+AT_MAX+20;
    const near=all.filter(f=>f.pts.some(q=>dist(q,c0)<reach)||pip(c0,f.pts));let bestRow=null,zero=null;
    const xm=hasFw?AT_MAX:AT_NOFW;
    for(let x=-xm;x<=xm;x+=xm===AT_MAX?AT_STEP:AT_NOFW/2){
      let e=0;const n={fairway:0,rough:0,bunker:0,water:0,green:0};
      for(const[za,zl]of Z){
        const lat=x+zl*sg.sl,p=destPt(sidePt(c0,bb,lat),bb,za*sg.sa),lie=abLie(p,green,near,hasFw);
        if(n[lie]!=null)n[lie]++;e+=abCost(p,lie,o.to,o.hcp)+((lie==="rough"||lie==="baan")&&Math.abs(lat)>AT_FAR?Math.min(AT_FARMAX,0.02*(Math.abs(lat)-AT_FAR)):0);
      }
      const row={name:c.name,d:c.d,x,e:e/Z.length};Object.keys(n).forEach(k=>row[k]=n[k]/Z.length);
      if(!x)zero=row;if(!bestRow||row.e<bestRow.e-1e-9)bestRow=row;
    }
    rows.push(zero.e-bestRow.e<AB_GAIN?zero:bestRow); // opzij mikken alleen als het echt iets scheelt
  }
  const first=rows[0];let best=rows.reduce((a,r)=>r.e<a.e-1e-9?r:a,first);
  if(first.e-best.e<AB_GAIN)best=first; // de langste club blijft, tenzij een andere echt beter is
  return{pick:best.name,x:best.x,rows,first,best,hasFw};
}
// Koppeling met het advies (advice.js): clubs uit je tas die ver genoeg komen, en een tip als het een andere club wordt.
// pool = clubs die je hier mag slaan, len = speelafstand per club (t1), total = speelafstand tot de green, first = langste
function teeBestFor(h,path,to,pool,len,total,first){
  if(!course||!course.feats||!course.feats.length||!to||!first)return null;
  const L=lineLen(path),k=total>0?L/total:1,cand=pool.filter(c=>len(c)>=0.55*len(first)&&len(c)<=len(first)&&len(c)*k<L-15).sort((a,b)=>len(b)-len(a)).slice(0,6);
  if(!cand.length||cand[0]!==first)return null; // komt de langste al bij de green: dat is een approach, niet dit
  const hcp=sgRef(),shcp=bag.hcp!=null?+bag.hcp:18,f5=p=>p[0].toFixed(5)+","+p[1].toFixed(5);
  const clubs=cand.map(c=>({name:c.name,d:len(c)*k,sp:shotSpread(c,len(c))}));
  const f4=p=>p[0].toFixed(4)+","+p[1].toFixed(4),key=["tee",course.id,course.feats.length,f4(path[0]),f5(to),hcp,shcp].concat(clubs.map(c=>c.name+Math.round(c.d)+(c.sp.own?c.sp.n:0))).join("|");
  const r=aimBestMemo({tee:1},key,()=>teeBest({path,to,green:h&&h.green,feats:course.feats,clubs,hcp,shcp}));if(!r)return null;
  const pick=cand.find(c=>c.name===r.pick)||first;let tip="";
  if(pick!==first){const R2=v=>Math.round(v*100)/100,hz=["water","bunker","rough"].map(z=>({z,a:r.best[z],b:r.first[z]})).sort((p,q)=>(q.b-q.a)-(p.b-p.a))[0];
    tip=t("tip.mcClub",{club:esc(clubLbl(pick.name)),first:esc(clubLbl(first.name)),gain:f2(Math.max(0.01,R2(r.first.e)-R2(r.best.e)))})+(hz.b-hz.a>=0.01?" "+t("mc.less",{what:t("mct."+hz.z),a:Math.round(hz.a*100),b:Math.round(hz.b*100)}):"");}
  return Object.assign(r,{club:pick,tip});
}
// Uitklapblok "Waarom deze club en dit mikpunt" (afslag en lange slagen). r = teeBestFor(); getest.
function teeFold(r,open){
  if(!r)return"";
  const hz=q=>q.water+q.bunker;
  if(r.pick===r.first.name&&!r.x&&r.rows.every(q=>hz(q)<0.01))return""; // niets te kiezen: geen blok
  const P=v=>Math.round(v*100)+"%",R2=v=>Math.round(v*100)/100,aim=x=>x?" · "+t("mc.at",{m:Math.abs(x),side:sideName(x>0?"rechts":"links")}):"";
  const gain=R2(r.first.e)-R2(r.best.e);
  const sub=r.pick!==r.first.name?t("mct.subClub",{club:esc(clubLbl(r.pick)),first:esc(clubLbl(r.first.name)),gain:f2(Math.max(0.01,gain))})
    :r.x?t("mct.subAim",{aim:t("mc.at",{m:Math.abs(r.x),side:sideName(r.x>0?"rechts":"links")})}):t("mct.subStd",{club:esc(clubLbl(r.pick))});
  const cols=r.hasFw?["fairway","bunker","water"]:["bunker","water"];
  const rows=r.rows.slice(0,4).map(q=>{const on=q.name===r.pick;return`<tr${on?' class="on"':""}><th scope="row">${on?"✓ ":""}${esc(clubLbl(q.name))}<small>${Math.round(q.d)} m${aim(q.x)}</small></th>${cols.map(k=>`<td>${P(q[k])}</td>`).join("")}<td>${f2(q.e)}</td></tr>`;}).join("");
  return`<details class="fold" data-fold="mct"${open||""}><summary><h3>${t("mct.head")}</h3><span class="small">${sub}</span></summary>
    <table class="mctab"><thead><tr><th scope="col">Club</th>${cols.map(k=>`<th scope="col">${t("mct."+k)}</th>`).join("")}<th scope="col">${t("mc.colE")}</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="small">${t("mct.how",{n:AB_N})} ${t("mct.note")}</p><p class="small">${t("mc.limit")}</p></details>`;
}
/* ===== Kaartwolk (stap 3c): de denkbeeldige ballen van de geplande slag op de kaart (tekenen: map-wind.js cloudLayer) ===== */
const abBB=new WeakMap(); // omhullend vak per vlak (niet in course.feats zelf, dat wordt bewaard)
// Pure: vlakken waarvan het omhullende vak binnen r meter van punt c ligt
function abNear(feats,c,r){
  const dLa=r/111320,dLo=r/(111320*Math.cos(c[0]*Math.PI/180));
  return feats.filter(f=>{let b=abBB.get(f);
    if(!b){b=[1e9,1e9,-1e9,-1e9];f.pts.forEach(q=>{b[0]=Math.min(b[0],q[0]);b[1]=Math.min(b[1],q[1]);b[2]=Math.max(b[2],q[0]);b[3]=Math.max(b[3],q[1]);});abBB.set(f,b);}
    return b[2]>c[0]-dLa&&b[0]<c[0]+dLa&&b[3]>c[1]-dLo&&b[1]<c[1]+dLo;});
}
// Pure (getest): de 300 landingsplekken rond land (richting b) met hun ligging, precies zoals aimBest en teeBest rekenen
function abCloud(land,b,sg,green,feats){
  const all=(feats||[]).filter(f=>f.pts&&f.pts.length>2),near=abNear(all,land,4*Math.max(sg.sa,sg.sl)+10),hasFw=all.some(f=>f.t==="fairway");
  const g=green&&green.length>2?green:null;
  return abNormals().map(([za,zl])=>{const p=destPt(sidePt(land,b,zl*sg.sl),b,za*sg.sa);return{p,lie:abLie(p,g,near,hasFw)};});
}
