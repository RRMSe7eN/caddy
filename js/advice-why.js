/* Mijn Caddy - advice-why.js
   "Waarom deze club?" bij het advies: hoeveel meter wind, temperatuur, hoogte en ligging schelen, wat dat in clubs
   betekent en wat je met de vlagpositie doet. Losgehaald uit advice.js; holeAdvice geeft zijn tussenresultaten mee. */
"use strict";
// Pure (getest): hoe ver de vlag achter (+) of voor (−) het midden van de green staat, gezien vanaf je plek
function pinDepth(from,gc,pin){const a=(brg(gc,pin)-brg(from,gc))*DEG;return dist(gc,pin)*Math.cos(a);}
function adviceWhy({steps,head,temp,elev,plays,d,lf,lie,pin,onHole,g,pdep}){
  let why=null;
  {const ai=steps.findIndex(s=>s.lbl==="Approach");
   if(ai>=0){
    const a=steps[ai],windPct=lengthPct(head,20),tempPct=(20-temp)*WIND.TEMP;
    const direct=ai===0,el=direct?elev:0;
    const playsA=direct?plays:(a.dist||0);
    const base=direct?d:Math.max(0,playsA/(1+windPct+tempPct));
    const wM=base*windPct,tM=base*tempPct;
    const lfA=direct?lf:1;
    const pl=playable(),c0=pickClub(base,1).club,pk=pickClub(playsA,lfA),c1=pk.club;
    const diff=pl.indexOf(c1)-pl.indexOf(c0);
    const parts=[];
    if(Math.abs(wM)>=1)parts.push(t(head>0?"why.head":"why.tail",{kmh:r(Math.abs(head)),m:sgn(wM)}));
    if(Math.abs(tM)>=1)parts.push(t(temp<20?"why.cold":"why.warm",{c:r(temp),m:sgn(tM)}));
    if(Math.abs(el)>=1)parts.push(t(el>0?"why.higher":"why.lower",{h:Math.abs(r(el)),m:sgn(el)}));
    if(lfA<1)parts.push(t("why.lie",{lie:LIES[lie].n.toLowerCase(),pct:r((1-lfA)*100)}));
    const lines=[];
    lines.push(t(pin?"why.basePin":"why.baseMid",{m:r(base),from:t(direct?(onHole?"why.fromMe":"why.fromTee"):"why.fromPrev")})+" "+(parts.length?t("why.corr",{parts:parts.join(", "),m:r(playsA)}):t("why.noCorr")));
    const nw=n=>n===1?t("why.oneClub"):(t("why.nums").split(" ")[n-2]||n)+" "+t("why.clubs"); // twee, drie, vier clubs
    if(diff>0)lines.push(t("why.more",{c0:esc(clubLbl(c0.name)),n:nw(diff),c1:esc(clubLbl(c1.name))}));
    else if(diff<0)lines.push(t("why.less",{c0:esc(clubLbl(c0.name)),n:nw(-diff),c1:esc(clubLbl(c1.name))}));
    else if(parts.length)lines.push(t("why.same",{c1:esc(clubLbl(c1.name))}));
    if(pk.fav&&pk.alt)lines.push(t("why.fav",{c1:esc(clubLbl(c1.name)),alt:esc(clubLbl(pk.alt.name))}));
    if(head>=5)lines.push(t("why.headTip"));
    else if(head<=-5)lines.push(t("why.tailTip"));
    if(temp<12)lines.push(t("why.coldTip"));
    else if(temp>25)lines.push(t("why.warmTip"));
    // Vlag voor of achter op de green (gezet in Green): tip om toch op het midden te mikken
    if(direct&&pin&&Math.abs(pdep||0)>=4)lines.push(t(pdep<0?"why.pinFront":"why.pinBack",{m:r(Math.abs(pdep))})+" "+t(pdep<0?"why.midFront":"why.midBack"));
    // Vlagpositie uit Rekenen (Voor/Achter, zonder gezette vlag): laat zien wat het op de vlag zou zijn
    if(direct&&!pin&&ui.pin&&ui.pin!=="mid"){
      const fD=onHole&&g&&g.shape?(ui.pin==="front"?Math.min(g.center,g.front+5):Math.max(g.center,g.back-5)):(ui.pin==="front"?base-6:base+6);
      const cF=pickClub(playsA*(fD/Math.max(base,1)),lfA).club;
      lines.push(t(ui.pin==="front"?"why.setFront":"why.setBack",{m:r(fD),club:cF!==c1?" ("+t("why.aClub",{club:esc(clubLbl(cF.name))})+")":""})+" "+t(ui.pin==="front"?"why.midFront":"why.midBack"));
    }
    const bits=[];if(Math.abs(wM)>=1)bits.push(t(head>0?"why.bHead":"why.bTail",{m:sgn(wM)}));if(Math.abs(tM)>=1)bits.push(t(temp<20?"why.bCold":"why.bWarm",{m:sgn(tM)}));
    if(Math.abs(el)>=1)bits.push(t("why.bElev",{m:sgn(el)}));if(lfA<1)bits.push(t("why.bLie",{pct:r((1-lfA)*100)}));
    why={club:c1.name,diff,lines,short:whySummary(r(base),r(playsA),bits,diff,clubLbl(c0.name))};
   }}
  return why;
}
// Pure (getest): de reden in één regel, bijv. "176 m speelt als 167 m (meewind −12 m, kou +3 m); anders 3-hout"
function whySummary(base,plays,bits,diff,c0){
  if(!bits.length)return t("why.sumNone",{m:base});
  return t("why.sum",{m:base,p:plays,bits:bits.join(", ")})+(diff?"; "+t("why.otherwise",{club:c0}):"");
}
