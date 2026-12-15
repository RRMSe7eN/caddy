/* Mijn Caddy - map.js
   Holekaart (luchtfoto of kaart), meten op de kaart en eigen tee/green plaatsen. */
"use strict";
let mapAttr="";
function mapSvg(h,g){
  const gc=greenCenter(h),tee=h.line[0];
  const th=brg(tee,gc)*DEG,c=Math.cos(th),s=Math.sin(th);
  const o=[(tee[0]+gc[0])/2,(tee[1]+gc[1])/2],kx=M_DEG*Math.cos(o[0]*DEG),ky=M_DEG;
  const P=pt=>{const x=(pt[1]-o[1])*kx,y=(pt[0]-o[0])*ky;return[x*c-y*s,-(x*s+y*c)];};
  const p=me();const showMe=g&&!g.far;
  // Knop Volgende tee (mapzoom.js peekPts): alleen green, jij en de volgende tee, met extra rand voor de knoppen opzij
  const pk=peekPts(),mg=pk.length?70:30,pts=(pk.length?[...(h.green||[gc]),...(showMe?[p]:[]),...pk]:[...h.line,...(h.green||[]),...(showMe?[p]:[])]).map(P);
  let x0=Math.min(...pts.map(q=>q[0]))-mg,x1=Math.max(...pts.map(q=>q[0]))+mg,y0=Math.min(...pts.map(q=>q[1]))-30,y1=Math.max(...pts.map(q=>q[1]))+30;
  // Randen (swipe.js): bovenin hole en afstand, onderin het paneel. De hole past in het stuk daartussen.
  const box=document.getElementById("map"),pv=!!(perspOn()&&box&&box.clientHeight),H0=box?box.clientHeight:0;
  let it=box?+box.dataset.it||0:0,ib=box?+box.dataset.ib||0:0,bh=H0;
  if(!box)live.playKey=null; // nog geen kaartvak (je kwam van een ander tabblad): fitPlay tekent zo opnieuw met de echte maten
  if(pv){const q=perspIns(H0,it,ib);it=q.it;ib=q.ib;bh=q.hv;} // perspectief: rekenen in de hogere, gekantelde kaart (mapzoom.js)
  const vis=box?Math.max(120,bh-it-ib):0,ar=box&&vis?box.clientWidth/vis:0.65;
  let w=x1-x0,hh=y1-y0;
  if(w/hh<ar){const nw=hh*ar;x0-=(nw-w)/2;w=nw;}else{const nh=w/ar;y0-=(nh-hh)/2;hh=nh;}
  if(box&&vis&&(it||ib)){const k=hh/vis;y0-=it*k;hh+=(it+ib)*k;}
  const near=f=>f.pts.some(q=>{const v=P(q);return v[0]>x0-80&&v[0]<x0+w+80&&v[1]>y0-80&&v[1]<y0+hh+80;});
  const path=a=>a.map(P).map((v,i)=>(i?"L":"M")+v[0].toFixed(1)+" "+v[1].toFixed(1)).join("");
  const fill={fairway:"var(--map-fair)",green:"var(--map-green)",bunker:"var(--map-sand)",water:"var(--map-water)",tee:"var(--map-tee)",wood:"var(--map-wood)"};
  // Ingezoomd? Dan een kleiner venster (mapzoom.js); letters en stippen schalen mee met wat je ziet
  const vb=mapViewBox(x0,y0,w,hh),fs=vb.w/20;
  const photo=mapViewNow()==="photo"&&!photoDown(Plat.online(),live.tileFail,Date.now()); // alleen bij Satelliet; POV ligt op de kaart. Geen bereik (photoDown hieronder) of besparingsmodus: geen satellietfoto (scheelt data en batterij)
  let out=`<svg id="mapsvg"${pv?` data-persp="1" style="height:${(perspK()*100).toFixed(1)}%;transform:perspective(${Math.round(PERSP.p*H0)}px) rotateX(${PERSP.a}deg)"`:""} viewBox="${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${t(photo?"msg.mapPhoto":"msg.mapPlain",{hole:esc(holeName(h))})}">
    <rect x="${x0}" y="${y0}" width="${w}" height="${hh}" fill="var(--map-rough)"/>`;
  if(photo){
    // Luchtfoto-tegels (Web Mercator) onder de gedraaide kaart leggen
    const inv=(sx,sy)=>{const xp=sx,yp=-sy;const x=xp*c+yp*s,y=-xp*s+yp*c;return[o[0]+y/ky,o[1]+x/kx];};
    const cs=[inv(x0,y0),inv(x0+w,y0),inv(x0,y0+hh),inv(x0+w,y0+hh)];
    const la0=Math.min(...cs.map(q=>q[0])),la1=Math.max(...cs.map(q=>q[0])),lo0=Math.min(...cs.map(q=>q[1])),lo1=Math.max(...cs.map(q=>q[1]));
    const nl=la0>50.7&&la1<53.6&&lo0>3.2&&lo1<7.3;
    const tx=(lon,z)=>Math.floor((lon+180)/360*2**z),ty=(lat,z)=>Math.floor((1-Math.log(Math.tan(lat*DEG)+1/Math.cos(lat*DEG))/Math.PI)/2*2**z);
    let z=nl?19:18;
    while(z>14&&(tx(lo1,z)-tx(lo0,z)+1)*(ty(la0,z)-ty(la1,z)+1)>36)z--;
    const lonOf=(x,z)=>x/2**z*360-180,latOf=(y,z)=>Math.atan(Math.sinh(Math.PI*(1-2*y/2**z)))/DEG;
    let imgs="";
    for(let X=tx(lo0,z);X<=tx(lo1,z);X++)for(let Y=ty(la1,z);Y<=ty(la0,z);Y++){
      const W=lonOf(X,z),E=lonOf(X+1,z),N=latOf(Y,z),S=latOf(Y+1,z);
      const url=nl?`https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/${z}/${X}/${Y}.jpeg`:`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${Y}/${X}`;
      imgs+=`<image href="${url}" x="${((W-o[1])*kx-0.3).toFixed(2)}" y="${(-(N-o[0])*ky-0.3).toFixed(2)}" width="${((E-W)*kx+0.6).toFixed(2)}" height="${((N-S)*ky+0.6).toFixed(2)}" preserveAspectRatio="none"/>`;
    }
    out+=`<g transform="rotate(${(-th/DEG).toFixed(3)})">${imgs}</g>`;
    mapAttr=nl?"© PDOK Luchtfoto":"© Esri World Imagery";
    // Alleen wat bij deze hole hoort: de green, en water en bunkers binnen 40 m van de holelijn (hazards.js featNearHole)
    if(h&&h.green&&!h.gfix)out+=`<path d="${path(h.green)}Z" fill="rgba(191,229,154,.18)" stroke="#E8FFD0" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
    if(h&&h.line)course.feats.filter(f=>(f.t==="water"||f.t==="bunker")&&featNearHole(f.pts,h.line,40)).forEach(f=>{const wt=f.t==="water";
      out+=`<path d="${path(f.pts)}Z" fill="${wt?"rgba(80,170,255,.14)":"rgba(243,226,179,.16)"}" stroke="${wt?"#7CC8FF":"#F3E2B3"}" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;});
  }else{
    mapAttr="© OpenStreetMap";
    ["wood","fairway","tee","water","bunker","green"].forEach(t=>course.feats.filter(f=>f.t===t&&near(f)).forEach(f=>{out+=`<path d="${path(f.pts)}Z" fill="${fill[t]}" stroke="rgba(0,0,0,.15)" stroke-width="1" vector-effect="non-scaling-stroke"/>`;}));
    course.feats.filter(f=>f.t==="treerow"&&near(f)).forEach(f=>{out+=`<path d="${path(f.pts)}" fill="none" stroke="var(--map-wood)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;});
    course.feats.filter(f=>f.t==="tree"&&near(f)).forEach(f=>{const v=P(f.pts[0]);out+=`<circle cx="${v[0].toFixed(1)}" cy="${v[1].toFixed(1)}" r="4" fill="var(--map-wood)"/>`;});
  }
  const plan=lastPlan&&lastPlan.h===h?lastPlan:null;
  out+=`<path d="${path(h.line)}" fill="none" stroke="var(--map-line)" stroke-width="1.5" stroke-dasharray="5 5" vector-effect="non-scaling-stroke" opacity="${plan?".45":".9"}"/>`;
  // Slagenplan (aim.js): lijnen per slag met de clubs; met je eigen club een eigen lijn
  let planMarks="";
  if(plan){const ps=planSvg(plan,P,fs);out+=ps.lines;planMarks=ps.marks;}
  // Vlag: op de geplaatste vlag van vandaag, anders in het midden van de green
  const pin=pinOf(h),G=P(pin||gc),T=P(tee);
  if(pin){const C=P(gc);out+=`<circle cx="${C[0].toFixed(1)}" cy="${C[1].toFixed(1)}" r="${(fs*0.18).toFixed(1)}" fill="none" stroke="#fff" stroke-width="1.5" vector-effect="non-scaling-stroke" opacity=".8"/>`;}
  // Teebox: vierkant in je tee-kleur (tee-color.js), zonder nummer: dat staat al bovenaan en je GPS-stip viel erover
  const tb=fs*1.5,tc=teeColor(teeColNow());
  out+=`<rect x="${(T[0]-tb/2).toFixed(1)}" y="${(T[1]-tb/2).toFixed(1)}" width="${tb.toFixed(1)}" height="${tb.toFixed(1)}" rx="${(tb*0.08).toFixed(1)}" fill="${tc.bg}" fill-opacity=".4" stroke="${tc.id==="wit"?"#1B1A0F":"#fff"}" stroke-width="1" stroke-opacity=".5" vector-effect="non-scaling-stroke"/>`;
  if(h.gfix)out+=`<path d="${path(h.green)}Z" fill="rgba(240,190,44,.18)" stroke="var(--flag)" stroke-width="2" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>`;
  out+=`<line x1="${G[0]}" y1="${G[1]}" x2="${G[0]}" y2="${G[1]-fs*1.6}" stroke="var(--ink)" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="M${G[0]} ${G[1]-fs*1.6}l${fs*1.1} ${fs*0.35}l-${fs*1.1} ${fs*0.35}z" fill="var(--flag)"/>`;
  out+=planMarks;
  // Windlijnen en mikpunt (map-wind.js): voor je getikte punt als dat er is, anders voor de slag uit het advies
  out+=hazardMarks(P,fs,live.adv,h); // afstand bij water en bunkers (map-wind.js)
  if(live.hzFlash&&Date.now()<live.hzFlash.until){const ago=Math.max(0,3000-(live.hzFlash.until-Date.now())); // al zo lang bezig: verversen start de animatie niet opnieuw
    live.hzFlash.pts.forEach(p=>{out+=`<path class="hzflash" d="${path(p)}Z" style="animation-delay:-${ago}ms" vector-effect="non-scaling-stroke"/>`;});} // aangetikt: één keer oplichten en uitfaden
  out+=nextTeeLayer(P,fs,vb,box,it,ib,showMe?p:null,gc); // volgende tee (map-wind.js)
  if(live.drawHz)out+=drawHzLayer(P,fs); // je bunker of water in wording (map-wind.js)
  if(plan){const m=plan.tapShot||ownAim(plan)||plan.aim;out+=cloudLayer(P,fs,m,h)+spreadLayer(P,fs,m)+shiftLayer(P,fs,m)+windLayers(P,fs,m);} // eigen club: wolk, balvlucht en ovaal gaan mee
  const from=showMe?p:tee;
  if(live.tap){
    const A=P(from),B=P(live.tap);
    const d1=dist(from,live.tap),d2=dist(live.tap,pin||gc);
    out+=`<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/><line x1="${B[0]}" y1="${B[1]}" x2="${G[0]}" y2="${G[1]}" stroke="var(--flag)" stroke-width="2" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
      <circle data-drag="tap" cx="${B[0]}" cy="${B[1]}" r="${fs*1.3}" fill="transparent"/><circle data-drag="tap" cx="${B[0]}" cy="${B[1]}" r="${fs*0.45}" fill="var(--flag)" stroke="#000" stroke-width="1" vector-effect="non-scaling-stroke"/>${(()=>{const tc=tapClubs(),txt=(d,c)=>c?`${d} · ${clubLbl(c)}`:String(d);return mapLabel(A,txt(r(d1),tc.first),showMe?"":"tee",fs)+mapLabel(B,txt(r(d2),tc.next),"appr",fs);})()}`; // aim.js (slagenplan): zelfde labels als het advies
  }
  if(showMe){const M=P(p);out+=`<circle cx="${M[0]}" cy="${M[1]}" r="${Math.min(live.pos.acc,60)}" fill="var(--map-me)" opacity=".15"/><circle cx="${M[0]}" cy="${M[1]}" r="${fs*0.45}" fill="var(--map-me)" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/>`;}
  out+="</svg>";
  mapProj={c,s,o,kx,ky};
  return out;
}
// Geen bereik? Dan de getekende kaart in plaats van een lege of halve luchtfoto.
// live.tileFail={n,at}: mislukte fototegels kort na elkaar (photoDown in mapzoom.js).
document.addEventListener("error",e=>{const el=e.target;if(!el||el.tagName!=="image"||!el.closest||!el.closest("#mapsvg"))return;
  const now=Date.now(),f=live.tileFail&&now-live.tileFail.at<10000?live.tileFail:{n:0};live.tileFail={n:f.n+1,at:now};
  if(live.tileFail.n===2){if(!live.tileToast){live.tileToast=true;toast(t("map.noSignal"),{kind:"info",sub:t("map.noSignalSub")});}render();}},true);
document.addEventListener("load",e=>{const t=e.target;if(t&&t.tagName==="image"&&live.tileFail){live.tileFail=null;live.tileToast=false;}},true);
window.addEventListener("online",()=>{if(live.tileFail){live.tileFail=null;render();}});
let mapProj=null;
function mapTap(ev){
  const svg=document.getElementById("mapsvg");if(!svg||!mapProj||mapJustMoved())return; // na slepen/knijpen geen meting
  const pt2=mapLatLon(svg,ev.clientX,ev.clientY);
  if(live.drawHz){if(live.drawHz.pts.length<60)live.drawHz.pts.push(pt2);render();return;} // bunker of water tekenen (play-actions.js)
  if(live.placePin){
    const h=curHole();
    if(h&&dist(pt2,greenCenter(h))>PIN_MAX){live.pinMsg=t("msg.pinFar",{m:r(dist(pt2,greenCenter(h)))});render();return;}
    setPin(ui.hole,pt2);live.placePin=false;live.pinMsg=null;render();return;
  }
  if(live.placeGreen||live.placeTee){const h=curHole(),k=h.loop+"|"+h.no,tee=live.placeTee,fx=tee?course.tfix:course.gfix,was=fx&&fx[k]?fx[k].slice():null,set=tee?setTeeFix:setGreenFix;
    set(h,pt2);live.placeGreen=live.placeTee=false;render();
    toast(t(tee?"msg.teeMoved":"msg.greenMoved"),{sub:t("hz.remembered"),undo:()=>{set(h,was);render();}});return;}
  {const hz=hazardAt(hazardRows(live.adv),pt2,6);if(hz>=0){openHazard(hz);return;}} // tik op bunker of water: Hindernissen (hazards.js)
  live.tap=pt2;ui.shotClub=null;render(); // nieuw punt: de club volgt weer het advies (naar dit punt)
}
// Green zelf neerzetten: onthouden per baan en hole
function setTeeFix(h,pt){
  if(!h||!course.allHoles)return;
  course.tfix=course.tfix||{};const k=h.loop+"|"+h.no;
  if(pt)course.tfix[k]=[rd6(pt[0]),rd6(pt[1])];else delete course.tfix[k];
  saveFixes();orientHoles(course.allHoles,course.feats);syncHoles();
  live.elevGreen={};live.tap=null;saveCourse();ensureElev();
}
function saveFixes(){const id=course.type+course.id;storeSet(LS+".tfix."+id,JSON.stringify(course.tfix||{}),true);storeSet(LS+".gfix."+id,JSON.stringify(course.gfix||{}),true);storeSet(LS+".flips."+id,JSON.stringify(course.flips||{}),true);if(typeof syncSoon==="function")syncSoon("bag");} // ook naar de cloud (sync.js)
function setGreenFix(h,pt){
  if(!h||!course.allHoles)return;
  course.gfix=course.gfix||{};const k=h.loop+"|"+h.no;
  if(pt)course.gfix[k]=[rd6(pt[0]),rd6(pt[1])];else delete course.gfix[k];
  const gd=grFixes();if(gd[k]){delete gd[k];storeSet(grFixKey(),JSON.stringify(gd),true);} // verplaatsen of terugzetten: getekende green weg
  saveFixes();orientHoles(course.allHoles,course.feats);syncHoles();
  live.elevGreen={};live.tap=null;saveCourse();ensureElev();
}

