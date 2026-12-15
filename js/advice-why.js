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
    const pl=playable(),c0=pickClub(base,1).club,c1=pickClub(playsA,lfA).club;
    const diff=pl.indexOf(c1)-pl.indexOf(c0);
    const parts=[];
    if(Math.abs(wM)>=1)parts.push(`${head>0?"tegenwind":"meewind"} ${r(Math.abs(head))} km/u ${sgn(wM)} m`);
    if(Math.abs(tM)>=1)parts.push(`${temp<20?"koude":"warme"} lucht (${r(temp)} °C) ${sgn(tM)} m`);
    if(Math.abs(el)>=1)parts.push(`green ${Math.abs(r(el))} m ${el>0?"hoger":"lager"} ${sgn(el)} m`);
    if(lfA<1)parts.push(`ligging (${LIES[lie].n.toLowerCase()}) ${r((1-lfA)*100)}% minder ver`);
    const lines=[];
    lines.push(`${pin?"De vlag staat":"Het midden van de green ligt"} op <b>${r(base)} m</b>${direct?(onHole?" van jou":" van de tee"):" na je vorige slag"}.${parts.length?` Correcties: ${parts.join(", ")}. Daardoor speelt deze slag als <b>${r(playsA)} m</b>.`:" Er zijn geen correcties van betekenis."}`);
    const nw=n=>n===1?"één club":(["","","twee","drie","vier"][n]||n)+" clubs";
    if(diff>0)lines.push(`Zonder deze omstandigheden zou je een <b>${esc(c0.name)}</b> slaan. Nu neem je <b>${nw(diff)} meer</b>: een ${esc(c1.name)}.`);
    else if(diff<0)lines.push(`Zonder deze omstandigheden zou je een <b>${esc(c0.name)}</b> slaan. Nu neem je <b>${nw(-diff)} minder</b>: een ${esc(c1.name)}.`);
    else if(parts.length)lines.push(`Dat verandert je club niet: de <b>${esc(c1.name)}</b> blijft goed.`);
    if(head>=5)lines.push("Tegenwind remt de bal en laat hem hoger klimmen, zodat hij korter landt. Vuistregel: per ±15 km/u tegenwind één club meer. Zwaai rustig en houd de bal laag: hard slaan geeft meer spin en dan klimt de bal nog meer.");
    else if(head<=-5)lines.push("Meewind draagt de bal verder, maar hij spint minder en rolt na de landing verder door. Vuistregel: per ±20 km/u meewind één club minder, en mik iets korter op de green.");
    if(temp<12)lines.push("Koude lucht is dichter en een koude bal veert minder: hij komt minder ver dan in de zomer.");
    else if(temp>25)lines.push("In warme lucht vliegt de bal iets verder.");
    // Vlag voor of achter op de green (gezet in Green): tip om toch op het midden te mikken
    if(direct&&pin&&Math.abs(pdep||0)>=4)lines.push(`Vlag ${pdep<0?"voor":"achter"} op de green (±${r(Math.abs(pdep))} m ${pdep<0?"voor":"achter"} het midden). Mik toch op het midden: ${pdep<0?"te kort is bij een vlag voor meestal de grootste straf":"achter de green is het vaak lastig terugchippen"}.`);
    // Vlagpositie uit Rekenen (Voor/Achter, zonder gezette vlag): laat zien wat het op de vlag zou zijn
    if(direct&&!pin&&ui.pin&&ui.pin!=="mid"){
      const fD=onHole&&g&&g.shape?(ui.pin==="front"?Math.min(g.center,g.front+5):Math.max(g.center,g.back-5)):(ui.pin==="front"?base-6:base+6);
      const cF=pickClub(playsA*(fD/Math.max(base,1)),lfA).club;
      lines.push(`Vlag ${ui.pin==="front"?"voor":"achter"} op de green: tot de vlag is het ±${r(fD)} m${cF!==c1?` (een ${esc(cF.name)})`:""}. Mik toch op het midden: ${ui.pin==="front"?"te kort is bij een vlag voor meestal de grootste straf":"achter de green is het vaak lastig terugchippen"}.`);
    }
    const bits=[];if(Math.abs(wM)>=1)bits.push(`${head>0?"tegenwind":"meewind"} ${sgn(wM)} m`);if(Math.abs(tM)>=1)bits.push(`${temp<20?"kou":"warmte"} ${sgn(tM)} m`);
    if(Math.abs(el)>=1)bits.push(`hoogte ${sgn(el)} m`);if(lfA<1)bits.push(`ligging −${r((1-lfA)*100)}%`);
    why={club:c1.name,diff,lines,short:whySummary(r(base),r(playsA),bits,diff,c0.name)};
   }}
  return why;
}
// Pure (getest): de reden in één regel, bijv. "176 m speelt als 167 m (meewind −12 m, kou +3 m); anders 3-hout"
function whySummary(base,plays,bits,diff,c0){
  if(!bits.length)return`${base} m, geen correcties van betekenis`;
  return`${base} m speelt als ${plays} m (${bits.join(", ")})${diff?`; anders ${c0}`:""}`;
}
