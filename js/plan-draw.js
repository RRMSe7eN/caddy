/* Mijn Caddy - plan-draw.js
   Het slagenplan op de kaart: lijnen per slag met genummerde clubs (approach geel gestippeld).
   - Punt op de kaart getikt: het plan dun en grijs, zonder clubs (je eigen lijn valt op).
   - Zelf een club gekozen: slag 1 met jouw club, zo ver als jij hem slaat (ook voorbij de green), daarna de
     approach met de club die past bij wat er overblijft.
   - Op de tee: het label van slag 1 in je tee-kleur (tee-color.js). */
"use strict";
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
