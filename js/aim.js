/* Mijn Caddy - aim.js
   Het eindadvies voor de slag die je nu slaat: club, speelt-als en één mikpunt waarin strategie (weg van
   hindernissen bij de green), wind en je eigen neiging met deze club samen zijn verwerkt (wind.js › shotModel).
   Bij de approach komt de strategie uit aimbest.js (Monte Carlo: waar land je met de minste slagen); zonder green
   of kaartgegevens de oude vuistregel (STRAT_M naar de veilige kant).
   Heb je een punt op de kaart getikt of versleept, dan rekent het ook de slag naar dát punt door. */
"use strict";
const STRAT_M=4; // zoveel meter mik je naar de veilige kant van de green als er aan één kant een hindernis ligt
const wxAgeMin=()=>live.wxAt?(Date.now()-live.wxAt)/60000:0;
// ctx (uit holeAdvice): {from,path,pin,gc,elev,lf,onHole,steps,hz,plan}
function adviceAim(ctx){
  const s0=ctx.steps[0];if(!s0)return null;
  const appr=s0.lbl==="Approach";
  // Doel van deze slag: de vlag/green bij de approach, anders het landingspunt uit het slagenplan
  let target=ctx.pin||ctx.gc,doel=ctx.pin?"pin":"mid"; // code voor aimText (aim.to.* in lang-*.js)
  if(!appr&&ctx.plan&&ctx.plan.marks[0]&&!ctx.plan.marks[0].last){target=pointAlong(ctx.path,ctx.plan.marks[0].m);doel="land";}
  const c=playable().find(x=>x.name===s0.club),sp=c?clubSpread(c):null;
  const spread=sp&&sp.n>=SPREAD_USE&&Math.abs(sp.avgOff)>=3?sp.avgOff:0;
  const opts={wx:live.wx,temp:live.wx?live.wx.temp:ui.temp,elev:appr?ctx.elev:0,ageMin:wxAgeMin(),acc:ctx.onHole&&live.pos?live.pos.acc:null,spread};
  let strat=0,mc=null;
  if(appr){
    mc=c?approachBest(ctx,target,c,opts):null;
    if(mc)strat=mc.x;
    else{const gs=ctx.hz.filter(z=>z.green),L=gs.some(z=>z.side==="links"),R=gs.some(z=>z.side==="rechts");strat=L&&!R?STRAT_M:R&&!L?-STRAT_M:0;}
  }else if(ctx.mcT&&doel==="land"&&ctx.mcT.club.name===s0.club)strat=ctx.mcT.x; // afslag/lange slag: mikpunt uit aimbest.js teeBest
  const m=shotModel(ctx.from,target,{...opts,strat});
  return Object.assign(m,{club:s0.club,doel,txt:aimText(m,doel),spreadN:spread?sp.n:0,mc});
}
// Slimste landingsplek bij de approach (aimbest.js); null = geen green of kaartgegevens
function approachBest(ctx,target,c,opts){
  if(typeof aimBestMemo!=="function"||!course||!course.feats||!target)return null;
  const h=typeof curHole==="function"?curHole():null,m0=shotModel(ctx.from,target,opts),sp=shotSpread(c,m0.d);
  const hcp=sgRef(),shcp=bag.hcp!=null?+bag.hcp:18,f5=p=>p[0].toFixed(5)+","+p[1].toFixed(5); // 5 decimalen = ±1 m
  const key=[course.id,course.feats.length,f5(ctx.from),f5(target),c.name,hcp,shcp,Math.round(m0.band),sp.own?sp.n:0,h&&h.green?h.green.length:0].join("|");
  return aimBestMemo({from:ctx.from,pin:target,green:h&&h.green,feats:course.feats,sp,hcp,shcp,band:m0.band},key);
}
// Slag naar het getikte/versleepte punt op de kaart: welke club en waar mik je
function tapShot(ctx){
  if(!live.tap)return null;
  const m=shotModel(ctx.from,live.tap,{wx:live.wx,temp:live.wx?live.wx.temp:ui.temp,ageMin:wxAgeMin(),acc:ctx.onHole&&live.pos?live.pos.acc:null});
  const p=pickClub(m.plays,ctx.onHole&&!ctx.atTee?ctx.lf:1);
  // Daarna: de approach vanaf je punt naar de vlag (of het midden van de green), vanaf de fairway gerekend
  const to=ctx.pin||ctx.gc,m2=to?shotModel(live.tap,to,{wx:live.wx,temp:live.wx?live.wx.temp:ui.temp,ageMin:wxAgeMin()}):null;
  const p2=m2&&m2.plays>=30?pickClub(m2.plays,1):null; // korter dan 30 m: chippen of putten, geen club noemen
  return Object.assign(m,{club:p?p.club.name:null,alt:p&&p.alt?p.alt.name:null,short:p&&p.short,txt:aimText(m,"point"),
    next:p2?p2.club.name:null,nextD:m2?Math.round(m2.d):null,nextPin:!!ctx.pin}); // nextD: vanaf je punt nog zoveel meter (Uitleg)
}
// HTML: het mikpunt als één regel (aimLine) en de uitleg erbij (aimWhy, voor de overlay "Uitleg bij het advies")
function aimLine(m){
  if(!m)return"";
  const band=m.band>=1?` <span class="small">±${Math.round(m.band)} m</span>`:"";
  return`<div class="aimline conf-${m.conf.lvl}"><b>🎯 ${esc(m.txt.head)}</b>${band}</div>`;
}
function aimWhy(m){
  if(!m)return[];
  const lines=[];
  if(m.txt.parts.length)lines.push(t("aimw.how",{parts:m.txt.parts.join("; ")}));
  if(m.spd>=3)lines.push(t("aimw.wind",{kmh:Math.round(m.spd),name:windName({head:m.head,side:m.side,kmh:m.spd}).toLowerCase()})+(Math.abs(m.windM)>=1?" "+t("aimw.len",{m:sgn(m.windM)}):"")+" "+t("aimw.air",{s:Math.round(flightTime(m.d)*10)/10}));
  if(m.conf.lvl!=="geen")lines.push(t("aimw.conf",{lvl:confName(m.conf.lvl)})+(m.band>=1?t("aimw.band",{m:Math.round(m.band)}):"")+"."+(m.conf.why.length&&m.conf.lvl!=="hoog"?" "+t("aimw.less",{why:m.conf.why.join(", ")}):""));
  lines.push(t("aimw.map"));
  return lines;
}
// Met uitklapbare uitleg (gebruikt bij de slag naar je getikte punt)
function aimHtml(m,key){
  if(!m)return"";
  return`${aimLine(m)}<details class="why" data-key="${key||"aimwhy"}"><summary>${t("aimw.summary")}</summary>${aimWhy(m).map(l=>`<p>${l}</p>`).join("")}</details>`;
}
// Pure (getest): de slag naar je getikte punt als blok in Uitleg. m = tapShot() (aim.js)
function tapBlock(m){
  const R=Math.round,sub=[t("shot.toPoint",{m:R(m.d)}),R(m.plays)!==R(m.d)?t("shot.plays",{m:R(m.plays)}):"",m.short?t("shot.short"):"",m.alt?t("more.alt",{club:esc(clubLbl(m.alt))}):""].filter(Boolean).join(" · ");
  const to=t(m.nextPin?"more.toFlag":"more.toGreen"),next=m.nextD==null||m.nextD<2?"":m.next?t("more.next",{m:m.nextD,to,club:esc(clubLbl(m.next))}):t("more.nextChip",{m:m.nextD,to});
  return`<h3>${t("more.toPoint")}</h3><div class="qa-top tapqa"><b>${esc(clubLbl(m.club||"–"))}</b><span class="small">${sub}</span></div>${aimHtml(m,"tapwhy")}${next?`<p class="small tapnext">${next}</p>`:""}`;
}
// Mikaanwijzing kort voor één regel (getest): "Mik ±4 m links van het midden van de green" → "mik 4 m ←" (pijltje: korter, past op één regel)
function shortAim(head){
  if(head&&typeof head==="object"){const s=aimSide(head);return s?t("aim.short",{m:s.m})+" "+(s.dir==="L"?"←":"→"):t("aim.shortStraight");}
  const m=AIM_RE.exec(head||"");
  return m?t("aim.short",{m:m[1]})+" "+(/^(links|left)$/.test(m[2])?"←":"→"):/^(Mik recht|Aim straight)/.test(head||"")?t("aim.shortStraight"):"";
}
// Voor de gele balk (getest): {m:4,dir:"L"} bij mik links/rechts; recht of onbekend = null (dan staat er niets)
// Herkent de kop in beide talen ("Mik ±4 m links …" / "Aim ±4 m left …")
const AIM_RE=/^(?:Mik|Aim) ±(\d+) m (links|rechts|left|right)/;
function aimSide(head){if(head&&typeof head==="object")return head.dir?{m:head.m,dir:head.dir}:null; // aimText-object: elke taal
  const m=AIM_RE.exec(head||"");return m?{m:+m[1],dir:/^(links|left)$/.test(m[2])?"L":"R"}:null;}
// Glans op de pijlvorm (getest): alleen als richting/afstand nieuw is. st = {key,at}; geeft hoeveel ms de glans al loopt (null = geen glans)
const AIM_SHINE_MS=900;
// rep: daarna elke 30 s opnieuw (CSS: aimshLr/aimshRr); dan altijd de verstreken tijd, zodat de glans bij verversen doorloopt
function aimShine(st,key,now,rep){
  if(!key){st.key=null;return null;}
  if(st.key!==key){st.key=key;st.at=now;}
  const el=now-st.at;return el<AIM_SHINE_MS||rep?el:null;
}

/* ===== plan-draw.js (samengevoegd) =====
   Het slagenplan op de kaart: lijnen per slag met genummerde clubs (approach geel gestippeld).
   - Punt op de kaart getikt: het plan dun en grijs, zonder clubs (je eigen lijn valt op).
   - Zelf een club gekozen: slag 1 met jouw club, zo ver als jij hem slaat (ook voorbij de green), daarna de
     approach met de club die past bij wat er overblijft.
   - Op de tee: het label van slag 1 in je tee-kleur (tee-color.js). */
const pathLen=p=>{let s=0;for(let i=1;i<p.length;i++)s+=dist(p[i-1],p[i]);return s;};
// Punt m meter langs de lijn; voorbij het eind gaat hij in dezelfde richting door (driver over de green)
function pointBeyond(path,m){
  const L=pathLen(path);if(m<=L||path.length<2)return pointAlong(path,m);
  const a=path[path.length-2],b=path[path.length-1],d=dist(a,b)||1,t=(m-L)/d;
  return[b[0]+t*(b[0]-a[0]),b[1]+t*(b[1]-a[1])];
}
// Pure (getest): de slagen als je zelf een club kiest. len = afstand tot de green langs de lijn.
function ownPlan(len,club){
  const d=+club.total||+club.carry||0;if(!d)return null;
  const left=Math.round(len-d);
  const p2=left>=15?pickClub(left,1):null;
  return{first:{club:club.name,m:d,over:left<-10?-left:0},next:p2?{club:p2.club.name,left}:null};
}
// Label op de kaart, altijd bij het vertrekpunt van een slag (advies én getikt punt dezelfde vorm):
// kind "tee" = tee-kleur (slag 1 op de tee), "appr" = geel (approach), anders donker
const mapTeeCol=()=>live.lastZone==="tee"||!live.lastZone?teeColor(teeColNow()):null;
function mapLabel(at,txt,kind,fs){
  const tee=kind==="tee"?mapTeeCol():null,c=tee?tee:kind==="appr"?{bg:"var(--flag)",ink:"#1B1A0F"}:{bg:"rgba(0,0,0,.72)",ink:"#fff"};
  const lx=at[0]+fs*0.7,ly=at[1]-fs*0.9,tw=fs*(txt.length*0.36+0.6);
  return`<g><rect x="${lx.toFixed(1)}" y="${(ly-fs*0.62).toFixed(1)}" width="${tw.toFixed(1)}" height="${(fs*0.95).toFixed(1)}" rx="${(fs*0.2).toFixed(1)}" fill="${c.bg}" stroke="rgba(0,0,0,.35)" stroke-width="1" vector-effect="non-scaling-stroke"/>
    <text x="${(lx+fs*0.3).toFixed(1)}" y="${(ly+fs*0.1).toFixed(1)}" font-size="${(fs*0.62).toFixed(1)}" font-family="Inter,system-ui,sans-serif" font-weight="600" fill="${c.ink}">${esc(txt)}</text></g>`;
}
function planSvg(plan,P,fs){
  let lines="",marks="",prev=P(plan.from);
  const dim=!!live.tap,own=!dim&&ui.shotClub?bag.clubs.find(c=>c.id===ui.shotClub):null;
  const line=(A,B,appr)=>`<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="${dim?"rgba(255,255,255,.4)":appr?"var(--flag)":"#fff"}" stroke-width="${dim?1.5:appr?3:2.5}" ${appr?'stroke-dasharray="6 4"':""} stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
  const dot=Q=>`<circle cx="${Q[0].toFixed(1)}" cy="${Q[1].toFixed(1)}" r="${(fs*0.32).toFixed(1)}" fill="var(--green)" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  const label=(at,txt,kind)=>mapLabel(at,txt,kind,fs);
  const op=own&&ownPlan(pathLen(plan.path),own);
  if(op){ // eigen club: eigen lijn
    const Q=P(pointBeyond(plan.path,op.first.m));
    lines+=line(prev,Q,false);marks+=dot(Q)+label(prev,`${r(op.first.m)} · ${clubLbl(op.first.club)}${op.first.over?` (${t("shot.tooFar",{m:op.first.over})})`:""}`,"tee");
    if(op.next){const G=P(plan.gc);lines+=line(Q,G,true);marks+=label(Q,`${r(op.next.left)} · ${clubLbl(op.next.club)}`,"appr");}
    return{lines,marks};
  }
  const L=pathLen(plan.path);let pm=0;
  plan.marks.forEach(mk=>{
    const Q=P(mk.last?plan.gc:pointAlong(plan.path,mk.m)),appr=mk.lbl==="Approach"&&!dim;
    lines+=line(prev,Q,appr);
    const seg=r((mk.last?L:mk.m)-pm);pm=mk.m;
    if(dim){prev=Q;return;}
    if(!mk.last)marks+=dot(Q);
    marks+=label(prev,`${seg} · ${clubLbl(mk.club)}`,mk.no===1?"tee":appr?"appr":""); // zelfde vorm als bij een getikt punt: afstand · club
    prev=Q;
  });
  return{lines,marks};
}
// Zelf een club gekozen (en geen punt getikt): balvlucht, mikpunt en spreidingsovaal voor jouw club
function ownAim(plan){
  if(live.tap||!ui.shotClub)return null;
  const c=bag.clubs.find(x=>x.id===ui.shotClub),d=c&&(+c.total||+c.carry);if(!d)return null;
  const m=shotModel(plan.from,pointBeyond(plan.path,d),{wx:live.wx,temp:live.wx?live.wx.temp:ui.temp,ageMin:wxAgeMin()});
  return Object.assign(m,{club:c.name,txt:aimText(m,"land")});
}
