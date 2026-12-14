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
  let target=ctx.pin||ctx.gc,doel=ctx.pin?"de vlag":"het midden van de green";
  if(!appr&&ctx.plan&&ctx.plan.marks[0]&&!ctx.plan.marks[0].last){target=pointAlong(ctx.path,ctx.plan.marks[0].m);doel="je landingsplek";}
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
  return Object.assign(m,{club:p?p.club.name:null,alt:p&&p.alt?p.alt.name:null,short:p&&p.short,txt:aimText(m,"je punt"),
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
  if(m.txt.parts.length)lines.push(`Zo is het mikpunt bepaald: ${m.txt.parts.join("; ")}.`);
  if(m.spd>=3)lines.push(`Wind ${Math.round(m.spd)} km/u, ${windName({head:m.head,side:m.side,kmh:m.spd}).toLowerCase()}. ${Math.abs(m.windM)>=1?`Lengte: ${sgn(m.windM)} m door de wind.`:""} De bal is bij deze afstand ±${nlNum(Math.round(flightTime(m.d)*10)/10)} s in de lucht; hoe langer, hoe meer hij wegwaait.`);
  if(m.conf.lvl!=="geen")lines.push(`Betrouwbaarheid: <b>${CONF_NL[m.conf.lvl]}</b>${m.band>=1?`, marge ±${Math.round(m.band)} m`:""}.${m.conf.why.length&&m.conf.lvl!=="hoog"?` Minder zeker door: ${m.conf.why.join(", ")}.`:""}`);
  lines.push("Op de kaart: witte lijn = recht naar het doel, oranje = verwachte balvlucht, groen gestippeld = waar je op mikt.");
  return lines;
}
// Met uitklapbare uitleg (gebruikt bij de slag naar je getikte punt)
function aimHtml(m,key){
  if(!m)return"";
  return`${aimLine(m)}<details class="why" data-key="${key||"aimwhy"}"><summary>Hoe is dit mikpunt bepaald?</summary>${aimWhy(m).map(l=>`<p>${l}</p>`).join("")}</details>`;
}
function tapHtml(t){
  if(!t)return"";
  return`<div class="qa tapshot"><div class="qa-top"><span class="label">Naar je punt op de kaart</span><b>${t.club?esc(t.club):"–"}</b>
    <span class="small">${Math.round(t.d)} m · speelt als ${Math.round(t.plays)} m${t.alt?` · of ${esc(t.alt)}`:""}${t.short?" · buiten bereik":""}</span></div>
    ${aimHtml(t,"tapwhy")}<div class="small">Sleep de oranje stip om je punt te verplaatsen; tik erop om hem weg te halen.</div></div>`;
}
// Mikaanwijzing kort voor één regel (getest): "Mik ±4 m links van het midden van de green" → "mik 4 m ←" (pijltje: korter, past op één regel)
function shortAim(head){
  const m=/^Mik ±(\d+) m (links|rechts)/.exec(head||"");
  return m?`mik ${m[1]} m ${m[2]==="links"?"←":"→"}`:/^Mik recht/.test(head||"")?"mik recht":"";
}
// Voor de gele balk (getest): {m:4,dir:"L"} bij mik links/rechts; recht of onbekend = null (dan staat er niets)
function aimSide(head){const m=/^Mik ±(\d+) m (links|rechts)/.exec(head||"");return m?{m:+m[1],dir:m[2]==="links"?"L":"R"}:null;}
// Glans op de pijlvorm (getest): alleen als richting/afstand nieuw is. st = {key,at}; geeft hoeveel ms de glans al loopt (null = geen glans)
const AIM_SHINE_MS=900;
function aimShine(st,key,now){
  if(!key){st.key=null;return null;}
  if(st.key!==key){st.key=key;st.at=now;}
  const el=now-st.at;return el<AIM_SHINE_MS?el:null;
}
