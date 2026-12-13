/* Mijn Caddy - view-green.js
   De green van dichtbij met hellingen (rekenwerk in slope.js, ophalen in ahn.js): kleuren = hoog/laag,
   pijltjes = waar de bal heen rolt. Plus puttadvies (putt.js). Gedraaid zoals jij naar de green kijkt (jij staat onderaan). */
"use strict";
function greenCard(h,g){
  const st=greenSlopeState(h);
  if(st.na)return"";
  if(st.busy||st.err)return`<details class="why" data-key="green"><summary>Green en hellingen</summary><div class="small">${st.err?esc(st.err):"Hoogtekaart van de green wordt opgehaald…"}</div></details>`;
  const gs=st.gs,v=greenView(h,g),pin=pinOf(h),pct=n=>n.toFixed(1).replace(".",",");
  const side=sideOf(gs.dir,v.playBrg);
  const tips=greenAdvice(h,g).tips;
  return`<details class="why" data-key="green"><summary>Green: ${gs.pct<0.8?"vrijwel vlak":`helt ${steepWord(gs.pct)} naar ${side} (${pct(gs.pct)}%)`}</summary>
    ${greenSvg(h,gs,v,pin)}
    <div class="legend"><span><i style="background:hsl(205 55% 32%)"></i>laag</span><span><i style="background:hsl(55 60% 60%)"></i>hoog</span><span>➝ bal rolt naar</span>${pin?`<span>⚑ vlag</span>`:""}</div>
    <div class="small">Hoogteverschil op de green ±${String(Math.round(gs.rise*100))} cm. ${pin?"":"Plaats de vlag op de kaart voor de helling bij de vlag. "}Je kijkt vanaf ${g&&!g.far?"jouw plek":"de fairway"} naar de green.</div>
    <ul class="tips">${tips.map(t=>`<li><span>${t}</span></li>`).join("")}</ul>
    ${puttHtml(h,g,gs)}
    <div class="small">Bron: hoogtekaart AHN (PDOK), gemeten in 2020–2022. Is de green sindsdien veranderd, dan klopt dit niet meer.</div>
  </details>`;
}
// De tekening: vakjes van 1 m gekleurd van laag (blauw) naar hoog (geel), pijltjes om de 3 m
function greenSvg(h,gs,v,pin){
  const c=wgsToRd(v.gc),poly=h.green.map(wgsToRd);
  const R=Math.max(8,...poly.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1])))+3;
  const X=x=>(x-c[0]).toFixed(2),Y=y=>(-(y-c[1])).toFixed(2); // noord boven; daarna draaien
  const zs=gs.tiles.map(t=>t[2]).sort((a,b)=>a-b),lo=pctl(zs,0.05),hi=pctl(zs,0.95),span=Math.max(5,hi-lo);
  const col=z=>{const t=Math.max(0,Math.min(1,(z-lo)/span));return`hsl(${r(205-150*t)} ${r(55+5*t)}% ${r(32+28*t)}%)`;};
  const tiles=gs.tiles.map(t=>`<rect x="${X(t[0])}" y="${Y(t[1]+1)}" width="1.02" height="1.02" fill="${col(t[2])}"/>`).join("");
  const arrows=gs.arrows.filter(a=>a.pct>=0.5).map(a=>{const L=Math.min(2.6,0.7+a.pct*0.5),dx=L*Math.sin(a.dir*D),dy=L*Math.cos(a.dir*D);
    return`<line x1="${X(a.x-dx/2)}" y1="${Y(a.y-dy/2)}" x2="${X(a.x+dx/2)}" y2="${Y(a.y+dy/2)}" marker-end="url(#gah)"/>`;}).join("");
  const outline=poly.map((p,i)=>(i?"L":"M")+X(p[0])+" "+Y(p[1])).join("")+"Z";
  let pinMark="";
  if(pin){const q=wgsToRd(pin);pinMark=`<g transform="translate(${X(q[0])} ${Y(q[1])}) rotate(${v.playBrg.toFixed(1)})"><line x1="0" y1="0" x2="0" y2="-4" stroke="#fff" stroke-width="0.35"/><path d="M0 -4 l2.6 0.8 l-2.6 0.8z" fill="var(--flag)"/><circle r="0.6" fill="#fff"/></g>`;}
  return`<svg class="greensvg" viewBox="${-R} ${-R} ${2*R} ${2*R}" role="img" aria-label="Green met hellingen, helt naar ${esc(sideOf(gs.dir,v.playBrg))}">
    <defs><marker id="gah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#fff"/></marker></defs>
    <g transform="rotate(${(-v.playBrg).toFixed(1)})">${tiles}
      <path d="${outline}" fill="none" stroke="#fff" stroke-width="0.3" opacity=".9"/>
      <g stroke="#fff" stroke-width="0.32" stroke-linecap="round">${arrows}</g>${pinMark}</g>
    <text x="0" y="${(R-0.8).toFixed(1)}" font-size="${(R*0.09).toFixed(2)}" text-anchor="middle" fill="var(--ink)" font-family="Inter,system-ui,sans-serif">▲ jij speelt van hier</text>
  </svg>`;
}
// Puttadvies (putt.js): vanaf jouw plek (GPS, op of vlak bij de green) of vanaf het punt dat je op de kaart tikte
function puttHtml(h,g,gs){
  const gc=greenCenter(h),pin=pinOf(h),near=p=>p&&dist(p,gc)<=30;
  const ball=g&&!g.far&&near(me())?me():near(live.tap)?live.tap:null;
  if(!ball)return`<div class="putt small"><b>Puttadvies:</b> sta je op de green, dan rekent de app je putt uit. Of tik op de kaart waar je bal op de green ligt.</div>`;
  const p=puttRead(gs,wgsToRd(ball),wgsToRd(pin||gc));
  if(!p)return"";
  return`<div class="putt"><b>Puttadvies</b> <span class="small">(${ball===live.tap?"vanaf je getikte punt":"vanaf jouw plek"} naar ${pin?"de vlag":"het midden van de green"})</span>
    <div>${puttText(p)}</div><div class="small">Vuistregel voor een gemiddeld snelle green, uit de hoogtekaart. Lees de green ook zelf.</div></div>`;
}
