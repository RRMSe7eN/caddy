/* Mijn Caddy - sg.js
   Strokes Gained (v3, fase 2): per slag en per onderdeel hoeveel slagen je wint (+) of verliest (−) ten opzichte
   van een referentiespeler. Basis: de verwachting = gemiddeld aantal slagen tot in de hole vanaf een plek
   (afstand tot de vlag + ligging). Winst van een slag = verwachting vóór − verwachting na − 1.
   Eigen rekenmodel (een schatting, geen officiële tabel): ankerpunten voor een scratchspeler, opgeschaald met de
   handicap. Referentie: je eigen handicap (anders je doelhandicap, anders scratch).
   Gegevens komen uit je bewaarde rondes (rounds.js): holelengte, slagdetails (ligging, afstand tot de vlag),
   putts en lengte van je eerste putt. Het rekenwerk is puur en getest (tests-games.js). */
"use strict";
// Ankerpunten [meter tot de vlag, verwachte slagen] voor een scratchspeler; daartussen een rechte lijn
const SG_GREEN=[[0,1],[1,1.04],[2,1.28],[3,1.47],[5,1.68],[8,1.84],[12,1.96],[20,2.14],[30,2.3]];
const SG_FIELD=[[0,2.1],[5,2.2],[15,2.38],[30,2.55],[50,2.66],[90,2.8],[130,2.95],[170,3.1],[210,3.3],[250,3.55],[300,3.85],[400,4.3],[500,4.8],[600,5.3]];
// Ligging erbij (slagen): rough en bunker zijn lastiger. "baan" = onbekend (geen fairways op de kaart)
const SG_LIE={tee:0,fairway:0,rough:0.15,deep:0.35,bunker:0.35,baan:0.07};
// Per handicappunt wordt alles boven de laatste slag 1,82% zwaarder: zo kost een gemiddelde hole ±handicap/18 extra
const SG_HCP_F=0.0182,SG_CATS=["tee","app","arg","putt","long"];
function sgInterp(tab,d){
  if(d<=tab[0][0])return tab[0][1];
  for(let i=1;i<tab.length;i++){const[a,ea]=tab[i-1],[b,eb]=tab[i];if(d<=b)return ea+(eb-ea)*(d-a)/(b-a);}
  const[a,ea]=tab[tab.length-2],[b,eb]=tab[tab.length-1];return eb+(eb-ea)*(d-b)/(b-a); // verder dan de tabel: doortrekken
}
// Pure (getest): verwachte slagen tot in de hole vanaf d meter met ligging lie, voor handicap hcp (0 = scratch)
function sgExpect(d,lie,hcp){
  if(d==null||!isFinite(d)||d<0)return null;
  let e=lie==="green"?sgInterp(SG_GREEN,d):sgInterp(SG_FIELD,d)+(lie==="tee"&&d>=200?-0.05:(SG_LIE[lie]??SG_LIE.baan));
  const h=Math.max(-5,Math.min(54,+hcp||0));
  return Math.max(1,1+(e-1)*(1+h*SG_HCP_F));
}
// Onderdeel van een slag, naar waar hij begon: afslag (par 4/5), naar de green (> 30 m), rond de green, putten
const sgCat=(lie,toPin,par,first)=>lie==="green"?"putt":first&&lie==="tee"&&par>=4?"tee":toPin>30?"app":"arg";
// Pure (getest): Strokes Gained van één hole. Geeft {total,tee,app,arg,putt,long} (null = onbekend) of null.
// Uitgesplitst per slag alleen als elke slag tot de green gemeten is en de eerste putt bekend is (geen gaten, geen straf);
// anders: totaal vanaf de tee (holelengte) en, met de eerste putt, putten en "lang spel" (de rest).
function sgHole(h,hcp){
  if(!h||h.score==null)return null;
  const E=(d,l)=>sgExpect(d,l,hcp),o={total:null,tee:null,app:null,arg:null,putt:null,long:null};
  const putts=h.putts,eg=putts===0?0:putts>0&&h.p1!=null?E(h.p1,"green"):null; // verwachting bij aankomst op de green
  if(eg!=null&&putts>0)o.putt=eg-putts;
  const sh=(h.shots||[]).filter(s=>s&&s.toPin!=null&&s.lie),toGreen=putts!=null?h.score-putts:null;
  if(eg!=null&&!h.pen&&sh.length&&sh.length===toGreen&&sh[0].lie==="tee"){
    o.app=0;o.arg=0;if(h.par>=4)o.tee=0; // volledig gemeten: een onderdeel zonder slag telt als 0 (voor eerlijke gemiddelden)
    sh.forEach((s,i)=>{const end=i+1<sh.length?E(sh[i+1].toPin,sh[i+1].lie):eg,c=sgCat(s.lie,s.toPin,h.par,i===0);
      o[c]=(o[c]||0)+E(s.toPin,s.lie)-end-1;});
    o.total=SG_CATS.reduce((a,k)=>a+(o[k]||0),0);
  }else if(h.len>0){
    o.total=E(h.len,"tee")-h.score;
    if(eg!=null)o.long=o.total-(o.putt||0);
  }
  return SG_CATS.some(k=>o[k]!=null)||o.total!=null?o:null;
}
// Pure (getest): opgeteld over een ronde. {total:{v,n},tee:{v,n},…,max} (n = aantal holes) of null zonder gegevens
function sgRound(x,hcp){
  const out={};let any=false;
  (x&&x.holes||[]).forEach(h=>{const s=sgHole(h,hcp);if(!s)return;any=true;
    ["total",...SG_CATS].forEach(k=>{if(s[k]==null)return;const c=out[k]||(out[k]={v:0,n:0});c.v+=s[k];c.n++;});});
  if(!any)return null;
  out.max=Math.max(1,...SG_CATS.filter(k=>out[k]).map(k=>Math.abs(out[k].v)));
  return out;
}
// Pure (getest): je laatste n rondes samen. Per onderdeel het gemiddelde per hole × 18 (afslag × 14: zoveel par 4/5 heeft een
// gewone baan), alleen met genoeg holes. worst = waar de meeste winst te halen is (pas vanaf 2 rondes), band = putlengte.
const SG_MIN_HOLES=6,SG_PER={tee:14,app:18,arg:18,putt:18,long:18};
function sgSummary(hist,hcp,n){
  const c={},pb={};let rounds=0;
  (hist||[]).filter(x=>x&&Array.isArray(x.holes)).slice(0,n||10).forEach(x=>{let any=false;
    x.holes.forEach(h=>{const s=sgHole(h,hcp);if(!s)return;any=true;
      SG_CATS.forEach(k=>{if(s[k]==null)return;const a=c[k]||(c[k]={v:0,n:0});a.v+=s[k];a.n++;});
      if(s.putt!=null){const b=h.p1<=2?"s":h.p1<=5?"m":"l",a=pb[b]||(pb[b]={v:0,n:0});a.v+=s.putt;a.n++;}});
    if(any)rounds++;});
  if(!rounds)return null;
  const cats={};Object.keys(c).forEach(k=>{if(c[k].n>=SG_MIN_HOLES)cats[k]={v:c[k].v/c[k].n*SG_PER[k],n:c[k].n};});
  if(!Object.keys(cats).length)return null;
  const low=ks=>ks.filter(k=>cats[k]&&cats[k].v<=-0.5).sort((a,b)=>cats[a].v-cats[b].v)[0];
  const wk=rounds>=2?low(["tee","app","arg","putt"])||low(["long"]):null; // eerst de uitgesplitste onderdelen
  const band=wk==="putt"?Object.keys(pb).filter(b=>pb[b].n>=4).sort((a,b)=>pb[a].v/pb[a].n-pb[b].v/pb[b].n)[0]||null:null;
  return{rounds,cats,worst:wk?{key:wk,v:cats[wk].v,band}:null,max:Math.max(1,...Object.values(cats).map(x=>Math.abs(x.v)))};
}
// Zin: waar de meeste winst te halen is (Statistieken) of null
function sgWorstText(sm){
  if(!sm||!sm.worst)return null;const w=sm.worst;
  return t("sg.worst",{cat:w.key==="putt"&&w.band?t("sg.band."+w.band):t("sg."+w.key).toLowerCase(),v:sgFmt(w.v)});
}
// Rijen met staafjes (gedeeld door de ronde en Statistieken): items [[sleutel, waarde]], max = langste staaf
const sgRows=(items,max)=>items.map(([k,v])=>`<div class="sgrow"><span>${t("sg."+k)}</span><span class="sgbar" aria-hidden="true"><i class="${v<0?"neg":"pos"}" style="width:${Math.round(Math.min(1,Math.abs(v)/max)*50)}%"></i></span><b>${sgFmt(v)}</b></div>`).join("");
// Blok in Statistieken (view-history.js): je laatste 10 rondes
function sgStatsHtml(){
  const ref=sgRef(),sm=sgSummary(typeof roundHistory!=="undefined"?roundHistory:[],ref,10);if(!sm)return"";
  const w=sgWorstText(sm);
  return`<div class="label">Strokes Gained <span class="small">(${t("sg.statsSub",{n:sm.rounds,ref:sgRefTxt(ref)})})</span></div>
    <div class="sgbox">${sgRows(SG_CATS.filter(k=>sm.cats[k]).map(k=>[k,sm.cats[k].v]),sm.max)}${w?`<div class="noteline">💡 ${esc(w)}</div>`:""}</div>`;
}
// Referentie: je handicap, anders je doelhandicap, anders scratch (0)
function sgRef(){const b=typeof bag!=="undefined"?bag:{};return b.hcp!=null?+b.hcp:b.hcpTarget!=null?+b.hcpTarget:0;}
// "+0,4", "−1,2" of "0" (in de taal van de app)
const sgFmt=v=>{const r1=Math.round(v*10)/10;return(r1>0?"+":r1<0?"−":"")+fmtNum(Math.abs(r1));};
// Blok bij een geopende ronde (Eerdere rondes, view-history.js). Staafjes vanuit het midden: rechts winst, links verlies;
// het getal met + of − staat er altijd naast, dus niet alleen kleur.
function sgHtml(x){
  const ref=sgRef(),s=sgRound(x,ref);if(!s)return"";
  const rows=sgRows(SG_CATS.filter(k=>s[k]).map(k=>[k,s[k].v]),s.max),refTxt=sgRefTxt(ref);
  return`<div class="sgbox"><div class="sghead"><b>Strokes Gained</b><span class="small">${refTxt}</span></div>
    ${s.total?`<div class="small sgtot">${t("sg.total",{v:sgFmt(s.total.v),n:s.total.n})}</div>`:""}${rows}
    <details class="why" data-key="sgwhy"><summary>${t("sg.whatQ")}</summary><p>${t("sg.what")}</p></details></div>`;
}
// "t.o.v. handicap 18 · schatting" (of scratch als er geen handicap is)
const sgRefTxt=ref=>ref===0&&(typeof bag==="undefined"||bag.hcp==null)?t("sg.refScr"):t("sg.ref",{h:fmtNum(ref)});
