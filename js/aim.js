/* Mijn Caddy - aim.js
   Het eindadvies voor de slag die je nu slaat: club, speelt-als en één mikpunt waarin strategie (weg van
   hindernissen bij de green), wind en je eigen neiging met deze club samen zijn verwerkt (wind.js › shotModel).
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
  let strat=0;
  if(appr){const gs=ctx.hz.filter(z=>z.green),L=gs.some(z=>z.side==="links"),R=gs.some(z=>z.side==="rechts");strat=L&&!R?STRAT_M:R&&!L?-STRAT_M:0;}
  const c=playable().find(x=>x.name===s0.club),sp=c?clubSpread(c):null;
  const spread=sp&&sp.n>=SPREAD_USE&&Math.abs(sp.avgOff)>=3?sp.avgOff:0;
  const m=shotModel(ctx.from,target,{wx:live.wx,temp:live.wx?live.wx.temp:ui.temp,elev:appr?ctx.elev:0,ageMin:wxAgeMin(),
    acc:ctx.onHole&&live.pos?live.pos.acc:null,strat,spread});
  return Object.assign(m,{club:s0.club,doel,txt:aimText(m,doel),spreadN:spread?sp.n:0});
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
    next:p2?p2.club.name:null});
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
// Mikaanwijzing kort voor één regel (getest): "Mik ±4 m links van het midden van de green" → "mik 4 m ←" (pijltje: korter, past op één regel)
function shortAim(head){
  const m=AIM_RE.exec(head||"");
  return m?t("aim.short",{m:m[1]})+" "+(/^(links|left)$/.test(m[2])?"←":"→"):/^(Mik recht|Aim straight)/.test(head||"")?t("aim.shortStraight"):"";
}
// Voor de gele balk (getest): {m:4,dir:"L"} bij mik links/rechts; recht of onbekend = null (dan staat er niets)
// Herkent de kop in beide talen ("Mik ±4 m links …" / "Aim ±4 m left …")
const AIM_RE=/^(?:Mik|Aim) ±(\d+) m (links|rechts|left|right)/;
function aimSide(head){const m=AIM_RE.exec(head||"");return m?{m:+m[1],dir:/^(links|left)$/.test(m[2])?"L":"R"}:null;}
// Glans op de pijlvorm (getest): alleen als richting/afstand nieuw is. st = {key,at}; geeft hoeveel ms de glans al loopt (null = geen glans)
const AIM_SHINE_MS=900;
function aimShine(st,key,now){
  if(!key){st.key=null;return null;}
  if(st.key!==key){st.key=key;st.at=now;}
  const el=now-st.at;return el<AIM_SHINE_MS?el:null;
}
