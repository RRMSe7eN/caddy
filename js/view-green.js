/* Mijn Caddy - view-green.js
   De green van dichtbij (overlay "Green" op Baan): hellingen (slope.js, ahn.js), kleuren = hoog/laag, pijltjes = waar de bal
   heen rolt, gedraaid zoals jij naar de green kijkt. Plus puttadvies (slope.js). */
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
  // Puttadvies bovenaan; daaronder één zin die zegt wat je volgende tik doet: eerst de vlag, dan de bal, daarna slepen
  const step=greenStep(!!greenBall(h,g),!!pin),anything=!!(pin||live.greenBall);
  const hint={pin:"<b>1</b> Tik waar de vlag staat",ball:"<b>2</b> Tik waar je bal ligt",drag:"Sleep bal of vlag om te verschuiven"}[step];
  return`${puttHtml(h,g,gs)}
    <div class="gtools"><span class="ghint">${hint}</span>
      ${anything?`<button type="button" class="pill ghost" data-act="greenReset">↺ Opnieuw</button>`:""}</div>
    <div class="gwrap">${greenSvg(h,gs,v,pin,greenBall(h,g))}${greenQuickHtml(h,v,pin)}</div>
    <div class="teenow">${gs.pct<0.8?"Vrijwel vlak":`Helt ${steepWord(gs.pct)} naar <b>${side}</b> (${pct(gs.pct)}%)`} · ±${String(Math.round(gs.rise*100))} cm hoogteverschil</div>
    <div class="legend"><span><i style="background:hsl(205 55% 32%)"></i>laag</span><span><i style="background:hsl(55 60% 60%)"></i>hoog</span><span>➝ bal rolt naar</span><span>⚑ vlag</span><span>● bal</span></div>
    <ul class="tips">${greenAdvice(h,g).tips.map(t=>`<li><span>${t}</span></li>`).join("")}</ul>
    <div class="small">Je kijkt vanaf ${g&&!g.far?"jouw plek":"de fairway"} naar de green. Puttadvies is een vuistregel voor een gemiddeld snelle green, uit de hoogtekaart AHN (2020–2022); lees de green ook zelf.</div>`;
}
// De tekening: vakjes van 1 m gekleurd van laag (blauw) naar hoog (geel), pijltjes om de 3 m
function greenSvg(h,gs,v,pin,ball){
  const c=wgsToRd(v.gc),poly=h.green.map(wgsToRd);
  const R=Math.max(8,...poly.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1])))+3;
  const X=x=>(x-c[0]).toFixed(2),Y=y=>(-(y-c[1])).toFixed(2); // noord boven; daarna draaien
  const zs=gs.tiles.map(t=>t[2]).sort((a,b)=>a-b),lo=pctl(zs,0.05),hi=pctl(zs,0.95),span=Math.max(5,hi-lo);
  const col=z=>{const t=Math.max(0,Math.min(1,(z-lo)/span));return`hsl(${r(205-150*t)} ${r(55+5*t)}% ${r(32+28*t)}%)`;};
  const tiles=gs.tiles.map(t=>`<rect x="${X(t[0])}" y="${Y(t[1]+1)}" width="1.02" height="1.02" fill="${col(t[2])}"/>`).join("");
  const arrows=gs.arrows.filter(a=>a.pct>=0.5).map(a=>{const L=Math.min(2.6,0.7+a.pct*0.5),dx=L*Math.sin(a.dir*DEG),dy=L*Math.cos(a.dir*DEG);
    return`<line x1="${X(a.x-dx/2)}" y1="${Y(a.y-dy/2)}" x2="${X(a.x+dx/2)}" y2="${Y(a.y+dy/2)}" marker-end="url(#gah)"/>`;}).join("");
  const outline=poly.map((p,i)=>(i?"L":"M")+X(p[0])+" "+Y(p[1])).join("")+"Z";
  let pinMark="";
  // data-mk: te slepen (greenDrag); de doorzichtige cirkel maakt het vlak om aan te pakken groter dan het tekentje
  const rot=v.playBrg.toFixed(1),hit=`<circle r="3" fill="transparent"/>`;
  if(pin){const q=wgsToRd(pin);pinMark=`<g data-mk="pin" data-rot="${rot}" transform="translate(${X(q[0])} ${Y(q[1])}) rotate(${rot})">${hit}<line x1="0" y1="0" x2="0" y2="-4" stroke="#fff" stroke-width="0.35"/><path d="M0 -4 l2.6 0.8 l-2.6 0.8z" fill="var(--flag)"/><circle r="0.6" fill="#fff"/></g>`;}
  const ballMark=ball?(q=>`<g data-mk="ball" transform="translate(${X(q[0])} ${Y(q[1])})">${hit}<circle r="0.9" fill="#fff" stroke="#111" stroke-width="0.25"/></g>`)(wgsToRd(ball)):"";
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
// Pure (getest): punt in de gedraaide tekening (u,v in meters) terug naar RD-coördinaten. c = midden green (RD), brg = speelrichting
function greenTapRd(c,brg,u,v){
  const b=brg*Math.PI/180,X=u*Math.cos(b)-v*Math.sin(b),Y=u*Math.sin(b)+v*Math.cos(b);
  return[c[0]+X,c[1]-Y];
}
// Scherm-punt → plek op de green (WGS) en → punt in de gedraaide tekening (voor het slepen)
function greenPoint(svg,cx,cy){
  const m=svg.getScreenCTM();if(!m)return null;
  const pt=svg.createSVGPoint();pt.x=cx;pt.y=cy;const q=pt.matrixTransform(m.inverse());
  const c=[+svg.dataset.cx,+svg.dataset.cy],rd=greenTapRd(c,+svg.dataset.brg,q.x,q.y);
  return{w:rdToWgs(rd),X:rd[0]-c[0],Y:-(rd[1]-c[1])};
}
// Tik op de tekening (events.js): eerst de vlag, daarna de bal (greenStep)
function greenTap(e,svg){
  if(live.gDragged){live.gDragged=false;return;} // net gesleept: geen tik
  const p=greenPoint(svg,e.clientX,e.clientY);if(!p)return;const h=curHole();
  if(dist(p.w,greenCenter(h))>30){toast("Tik óp de green");return;}
  const step=greenStep(!!greenBall(h,gpsInfo()),!!pinOf(h));
  if(step==="pin")setPin(ui.hole,p.w);else if(step==="ball")live.greenBall=p.w;else return; // allebei geplaatst: tikken doet niets, slepen wel
  render();
}
// Pure (getest): wat de volgende tik op de green doet. Eerst de vlag (vaak al vanaf de fairway), dan de bal (of je GPS-plek), daarna alleen slepen
const greenStep=(hasBall,hasPin)=>!hasPin?"pin":!hasBall?"ball":"drag";
// Vlag of bal verslepen: het tekentje loopt mee met je vinger; bij loslaten rekent de app opnieuw
let gDrag=null;
document.addEventListener("pointerdown",e=>{
  const mk=e.target.closest&&e.target.closest(".greensvg [data-mk]");if(!mk)return;
  gDrag={mk,svg:mk.closest("svg"),id:e.pointerId,moved:false,x:e.clientX,y:e.clientY,p:null};e.preventDefault();
});
document.addEventListener("pointermove",e=>{
  if(!gDrag||e.pointerId!==gDrag.id)return;
  if(!gDrag.moved&&Math.hypot(e.clientX-gDrag.x,e.clientY-gDrag.y)<4)return;
  const p=greenPoint(gDrag.svg,e.clientX,e.clientY);if(!p)return;gDrag.moved=true;gDrag.p=p;
  gDrag.mk.setAttribute("transform",`translate(${p.X.toFixed(2)} ${p.Y.toFixed(2)})${gDrag.mk.dataset.rot?` rotate(${gDrag.mk.dataset.rot})`:""}`);
  e.preventDefault();
});
const gDragEnd=e=>{
  if(!gDrag||e.pointerId!==gDrag.id)return;const d=gDrag;gDrag=null;if(!d.moved||!d.p)return;
  live.gDragged=true;setTimeout(()=>{live.gDragged=false;},400);
  const h=curHole();if(dist(d.p.w,greenCenter(h))>30){toast("Buiten de green: niet verplaatst");render();return;}
  if(d.mk.dataset.mk==="pin")setPin(ui.hole,d.p.w);else live.greenBall=d.p.w;
  render();
};
document.addEventListener("pointerup",gDragEnd);document.addEventListener("pointercancel",gDragEnd);
// Alles van deze green wissen (bal en vlag), met Herstel
function greenReset(){
  const hi=ui.hole,pin=pinOf(curHole()),ball=live.greenBall;
  setPin(hi,null);live.greenBall=null;live.greenPinMode=false;render();
  toast("Bal en vlag gewist",{undo:()=>{if(pin)setPin(hi,pin);live.greenBall=ball;render();}});
}
// Pure (getest): puttadvies in twee korte regels. main = hoe hard, aim = waar mikken, sub = afstand en helling
function puttShort(p){
  if(!p)return null;
  const m=x=>String(Math.round(x)),cm=Math.max(5,Math.round(p.breakCm/5)*5),pc=Math.abs(p.up).toFixed(1).replace(".",",");
  const flat=Math.abs(p.up)<0.4,same=m(p.plays)===m(p.d);
  const main=flat||same?`Speel als ${m(p.d)} m${flat?"":p.up>0?", iets steviger":", iets zachter"}`:`Speel als ${m(p.plays)} m`;
  const aim=p.aim==="midden"?"Mik op de hole":`Mik ${cm} cm ${p.aim}`;
  return{main,aim,sub:`${m(p.d)} m · ${flat?"vlak":(p.up>0?"bergop ":"bergaf ")+pc+"%"}${cm>=60&&p.aim!=="midden"?" · flinke breuk":""}`};
}
// Puttadvies bovenaan (slope.js): vanaf de bal (zie greenBall) naar de vlag, of het midden als er geen vlag staat
function puttHtml(h,g,gs){
  const gc=greenCenter(h),pin=pinOf(h),ball=greenBall(h,g);
  if(!ball)return`<div class="puttbar empty"><b>Puttadvies</b><span class="small">Verschijnt zodra je bal op de green staat. Sta je op de green, dan rekent de app vanaf jouw plek.</span></div>`;
  const s=puttShort(puttRead(gs,wgsToRd(ball),wgsToRd(pin||gc)));
  if(!s)return"";
  return`<div class="puttbar"><div><b>${s.main}</b><b>${s.aim}</b></div><span class="small">${s.sub}${pin?"":" · naar het midden (zet de vlag met ⚑)"}</span></div>`;
}
// Binnen 80 m van de green: de green-knop komt vanzelf boven de kaart onderin (verder weg: in Meer)
const GREEN_NEAR=80;
function greenNear(h,g){
  if(!g||g.far||g.center>GREEN_NEAR)return"";
  const l=greenLabel(h);if(!l)return"";
  return`<button type="button" class="greennear" data-panel="green">⛳ ${esc(l)} <span aria-hidden="true">›</span></button>`;
}
// iPhone: niet scrollen of het venster wegvegen terwijl je vlag of bal sleept
document.addEventListener("touchstart",e=>{if(e.target.closest&&e.target.closest(".greensvg [data-mk]"))e.preventDefault();},{passive:false});
// Pure (getest): snelle vlagplek op de green langs je speelrichting. poly en c in RD (meters), brg = speelrichting.
// "front" = 5 m achter de voorrand, "back" = 5 m voor de achterrand, "mid" = halverwege; korte green: op een kwart.
function greenPinSpot(poly,c,brg,which){
  const b=brg*Math.PI/180,dx=Math.sin(b),dy=Math.cos(b),ts=[];
  for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],ex=q[0]-p[0],ey=q[1]-p[1],den=dx*ey-dy*ex;
    if(Math.abs(den)<1e-9)continue;const ax=p[0]-c[0],ay=p[1]-c[1],t=(ax*ey-ay*ex)/den,s=(ax*dy-ay*dx)/den;if(s>=0&&s<=1)ts.push(t);}
  if(ts.length<2)return c.slice();
  const f=Math.min(...ts),k=Math.max(...ts),depth=k-f,m=Math.min(5,depth/4);
  const t=which==="front"?f+m:which==="back"?k-m:(f+k)/2;
  return[c[0]+dx*t,c[1]+dy*t];
}
// Snelknoppen Voor / Midden / Achter rechts in de tekening: Achter boven, Voor onder, zoals je naar de green kijkt
function greenQuickHtml(h,v,pin){
  const c=wgsToRd(v.gc),poly=h.green.map(wgsToRd),spot=w=>greenPinSpot(poly,c,v.playBrg,w),q=pin&&wgsToRd(pin);
  const on=w=>{if(!q)return false;const s=spot(w);return Math.hypot(s[0]-q[0],s[1]-q[1])<1;};
  return`<div class="gquick" role="group" aria-label="Vlag snel zetten">${[["back","Achter"],["mid","Midden"],["front","Voor"]].map(([w,l])=>`<button type="button" data-pinq="${w}" aria-pressed="${on(w)}" aria-label="Vlag ${l.toLowerCase()} op de green">${l}</button>`).join("")}</div>`;
}
function greenQuick(which){
  const h=curHole(),v=greenView(h,gpsInfo()),c=wgsToRd(v.gc);
  setPin(ui.hole,rdToWgs(greenPinSpot(h.green.map(wgsToRd),c,v.playBrg,which)));
}
