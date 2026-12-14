/* Mijn Caddy - view-green.js
   De green van dichtbij (overlay "Green" op Baan): hellingen (slope.js, ahn.js), kleuren = hoog/laag, pijltjes = waar de bal
   heen rolt, gedraaid zoals jij naar de green kijkt. Plus puttadvies (putt.js). */
"use strict";
// Korte naam voor de knop onder de kaart ("Green: helt naar links"), of null als er geen hellingen zijn
function greenLabel(h){
  const st=greenSlopeState(h);if(st.na)return null;if(!st.gs)return"Green";
  const gs=st.gs,v=greenView(h,gpsInfo());
  return gs.pct<0.8?"Green vlak":`Green ↘ ${sideOf(gs.dir,v.playBrg)}`;
}
// Inhoud van de overlay "Green": tekening, tips en puttadvies
function greenBody(h,g){
  const st=greenSlopeState(h);
  if(st.na)return`<div class="small">${esc(st.na)}</div>`;
  if(st.busy||st.err)return`<div class="small">${st.err?esc(st.err):"Hoogtekaart van de green wordt opgehaald…"}</div>`;
  const gs=st.gs,v=greenView(h,g),pin=pinOf(h),pct=n=>n.toFixed(1).replace(".",",");
  const side=sideOf(gs.dir,v.playBrg);
  return`<div class="teenow">${gs.pct<0.8?"Vrijwel vlak":`Helt ${steepWord(gs.pct)} naar <b>${side}</b> (${pct(gs.pct)}%)`} · ±${String(Math.round(gs.rise*100))} cm hoogteverschil</div>
    <div class="gmode"><span class="small">Tik op de green om te plaatsen:</span>${seg("greenMode",[["pin","⚑ Vlag"],["ball","● Bal"]],greenMode(h))}</div>
    ${greenSvg(h,gs,v,pin,greenBall(h,g))}
    ${puttHtml(h,g,gs)}
    <div class="legend"><span><i style="background:hsl(205 55% 32%)"></i>laag</span><span><i style="background:hsl(55 60% 60%)"></i>hoog</span><span>➝ bal rolt naar</span><span>⚑ vlag</span><span>● bal</span></div>
    <ul class="tips">${greenAdvice(h,g).tips.map(t=>`<li><span>${t}</span></li>`).join("")}</ul>
    <div class="small">Je kijkt vanaf ${g&&!g.far?"jouw plek":"de fairway"} naar de green.${pin?"":" Tik met ⚑ Vlag op de tekening waar de vlag staat."} Bron: hoogtekaart AHN (2020–2022).</div>`;
}
// De tekening: vakjes van 1 m gekleurd van laag (blauw) naar hoog (geel), pijltjes om de 3 m
function greenSvg(h,gs,v,pin,ball){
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
  const ballMark=ball?(q=>`<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="0.9" fill="#fff" stroke="#111" stroke-width="0.25"/>`)(wgsToRd(ball)):"";
  return`<svg class="greensvg tap" data-cx="${c[0].toFixed(2)}" data-cy="${c[1].toFixed(2)}" data-brg="${v.playBrg.toFixed(2)}" viewBox="${-R} ${-R} ${2*R} ${2*R}" role="img" aria-label="Green met hellingen, helt naar ${esc(sideOf(gs.dir,v.playBrg))}">
    <defs><marker id="gah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#fff"/></marker></defs>
    <g transform="rotate(${(-v.playBrg).toFixed(1)})">${tiles}
      <path d="${outline}" fill="none" stroke="#fff" stroke-width="0.3" opacity=".9"/>
      <g stroke="#fff" stroke-width="0.32" stroke-linecap="round">${arrows}</g>${pinMark}${ballMark}</g>
    <text x="0" y="${(R-0.8).toFixed(1)}" font-size="${(R*0.09).toFixed(2)}" text-anchor="middle" fill="var(--ink)" font-family="Inter,system-ui,sans-serif">▲ jij speelt van hier</text>
  </svg>`;
}
// Waar ligt de bal voor het puttadvies? Eerst wat je op de tekening tikte, dan je GPS (op of vlak bij de green), dan je punt op de kaart
function greenBall(h,g){
  const gc=greenCenter(h),near=p=>p&&dist(p,gc)<=30;
  return near(live.greenBall)?live.greenBall:g&&!g.far&&near(me())?me():near(live.tap)?live.tap:null;
}
// Wat een tik op de tekening plaatst: zelf gekozen, anders eerst de vlag (zolang die er niet is), daarna de bal
const greenMode=h=>ui.greenMode==="pin"||ui.greenMode==="ball"?ui.greenMode:pinOf(h)?"ball":"pin";
// Pure (getest): punt in de gedraaide tekening (u,v in meters) terug naar RD-coördinaten. c = midden green (RD), brg = speelrichting
function greenTapRd(c,brg,u,v){
  const b=brg*Math.PI/180,X=u*Math.cos(b)-v*Math.sin(b),Y=u*Math.sin(b)+v*Math.cos(b);
  return[c[0]+X,c[1]-Y];
}
// Tik op de tekening (events.js): vlag of bal neerzetten
function greenTap(e,svg){
  const m=svg.getScreenCTM();if(!m)return;
  const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(m.inverse());
  const h=curHole(),w=rdToWgs(greenTapRd([+svg.dataset.cx,+svg.dataset.cy],+svg.dataset.brg,q.x,q.y));
  if(dist(w,greenCenter(h))>30){toast("Tik óp de green");return;}
  if(greenMode(h)==="pin"){setPin(ui.hole,w);if(ui.greenMode!=="ball")ui.greenMode="ball";toast("Vlag geplaatst",{sub:"Tik nu waar je bal ligt"});}
  else{live.greenBall=w;}
  render();
}
// Puttadvies (putt.js): vanaf de bal (zie greenBall) naar de vlag
function puttHtml(h,g,gs){
  const gc=greenCenter(h),pin=pinOf(h),ball=greenBall(h,g);
  if(!ball)return`<div class="putt small"><b>Puttadvies:</b> kies <b>● Bal</b> en tik op de tekening waar je bal ligt. Sta je op de green, dan rekent de app vanaf jouw plek.</div>`;
  const p=puttRead(gs,wgsToRd(ball),wgsToRd(pin||gc));
  if(!p)return"";
  return`<div class="putt"><b>Puttadvies</b> <span class="small">(${ball===live.greenBall?"vanaf de bal op de tekening":ball===live.tap?"vanaf je getikte punt":"vanaf jouw plek"} naar ${pin?"de vlag":"het midden van de green"})</span>
    <div>${puttText(p)}</div><div class="small">Vuistregel voor een gemiddeld snelle green, uit de hoogtekaart. Lees de green ook zelf.</div></div>`;
}
// Binnen 80 m van de green: de green-knop komt vanzelf boven de kaart onderin (verder weg: in Meer)
const GREEN_NEAR=80;
function greenNear(h,g){
  if(!g||g.far||g.center>GREEN_NEAR)return"";
  const l=greenLabel(h);if(!l)return"";
  return`<button type="button" class="greennear" data-panel="green">⛳ ${esc(l)} <span aria-hidden="true">›</span></button>`;
}
