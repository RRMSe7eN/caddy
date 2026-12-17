/* Mijn Caddy - advice.js
   Rekenkern van het advies: wind, temperatuur, clubkeuze en het slagenplan per hole.
   Hindernissen en de speellijn staan in hazards.js, spreiding in spread.js, hellingen van de green in slope.js. */
"use strict";
/* ================= Rekenkern ================= */
// Wind zoals ingesteld bij Zelf rekenen (view-slag.js). Op Baan rekent holeAdvice zelf met het live weer.
function windVec(){
  const n=(ui.wdx&&ui.wdy)?Math.SQRT1_2:1,kmh=(ui.wdx||ui.wdy)?WINDS[ui.wind].v:0;
  return{head:-ui.wdy*n*kmh,side:ui.wdx*n*kmh,kmh};
}
function windName(w){
  w=w||windVec();if(w.kmh<3)return t("wn.calm");
  const k=w.kmh*0.38;const h=Math.abs(w.head)>=k?(w.head>0?"head":"tail"):"cross";
  const s=Math.abs(w.side)>=k?(w.side>0?"L":"R"):"";
  return t("wn."+h+s);
}
// Naam van een stap in het slagenplan. lbl blijft een vaste code (Approach, Lay-up, Volgende slag, Afslag): de code vergelijkt erop
const STEP_KEYS={"Approach":"appr","Lay-up":"lay","Volgende slag":"next","Afslag":"tee"};
const stepLbl=l=>STEP_KEYS[l]?t("step."+STEP_KEYS[l]):l;
const getTemp=()=>ui.temp;
const getElev=()=>+ui.elev;
function playsLike(d){
  const w=windVec();
  const windPct=lengthPct(w.head,20);
  const tempPct=(20-getTemp())*WIND.TEMP;const el=getElev();
  return{plays:d*(1+windPct+tempPct)+el,wind:d*windPct,temp:d*tempPct,elev:el,drift:windDrift(w.side,d)};
}
/* Club kiezen (3.22.0):
   1. De kortste club die er komt (minstens tot 2 m voor het doel).
   2. Gaan twee clubs (bijna) even ver: die met de meeste loft (ijzer 7 vóór hout 5; volgorde CATALOG, clubRank in bag.js).
      Sinds 3.23.0 telt "bijna": clubs die er komen en hooguit CLUB_NEAR m verder gaan dan de kortste die er komt.
   3. Voorkeursclub (★ in Tas): komt er precies één ook en gaat die hooguit FAV_OVER m verder, dan die.
      Geen, meerdere of alle clubs ★: gewoon regel 1 en 2. De gewone keuze wordt dan het alternatief.
   Sinds 3.22.2 één gedeelde regel (chooseClub): het tasadvies (bag.js bagAdvice) kiest precies zo. */
const FAV_OVER=8,CLUB_NEAR=5;
const favMark=n=>bag.clubs.some(c=>c.fav&&c.name===n)?" ★":"";
function pickClub(p,lieF){
  const list=playable();if(!list.length)return null;
  const eff=c=>c.carry*lieF,res=chooseClub(list,p,eff);res.eff=eff(res.club);return res;
}
// list: clubs op carry (kort → lang); eff(c) = hoe ver de club hier gaat. Geeft {club, alt?, fav?, short?}
function chooseClub(list,p,eff){
  const idx=list.findIndex(c=>eff(c)>=p-2);
  if(idx<0)return{club:list[list.length-1],short:true};
  const same=list.filter(c=>eff(c)>=p-2&&eff(c)<=eff(list[idx])+CLUB_NEAR);
  let c=same.reduce((a,x)=>clubRank(x)>clubRank(a)?x:a,same[0]),alt=null;
  if(same.length>1)alt=c!==list[idx]?list[idx]:same.find(x=>x!==c);
  else if(idx>0&&eff(c)-p>6&&eff(list[idx-1])>=p-9)alt=list[idx-1];
  const favs=list.filter(x=>x.fav&&eff(x)>=p-2&&eff(x)<=Math.max(eff(c),p)+FAV_OVER),allFav=list.every(x=>x.fav);
  let fav=false;
  if(!allFav&&favs.length===1&&favs[0]!==c){alt=c;c=favs[0];fav=true;}
  const res={club:c};if(alt)res.alt=alt;if(fav)res.fav=true;
  return res;
}

/* ---------- Kort caddy-advies bij de hole ---------- */
let lastPlan=null;
// Waarden van Baan overnemen in "Slag: zelf rekenen": afstand, wind (afgerond op 8 richtingen en 4 sterktes),
// temperatuur, hoogte, ligging en vlag. Zo geeft Slag (bijna) hetzelfde advies als Baan.
function copyFromBaan(){
  const h=curHole();if(!h)return false;
  const g=gpsInfo(),onHole=g&&!g.far,gc=greenCenter(h),from=onHole?me():h.line[0];
  const center=onHole?g.center:dist(from,gc);
  const fixed=pinOf(h);if(fixed)ui.pin="mid"; // vlag geplaatst: in Slag is de afstand dan tot die vlag
  const pin=ui.pin||"mid";
  ui.dist=fixed?r(dist(from,fixed)):r(pin==="front"?(onHole&&g.shape?Math.min(g.center,g.front+5):center-6):pin==="back"?(onHole&&g.shape?Math.max(g.center,g.back-5):center+6):center);
  ui.wdx=0;ui.wdy=0;
  if(live.wx&&live.wx.spd>=3){
    const b=brg(from,gc),rel=((live.wx.dir+180)-b)*DEG,s=live.wx.spd,head=-Math.cos(rel)*s,side=Math.sin(rel)*s,k=s*0.38;
    ui.wdy=head>k?-1:head<-k?1:0;ui.wdx=side>k?1:side<-k?-1:0;
    const n=(ui.wdx&&ui.wdy)?Math.SQRT1_2:1,along=ui.wdy?Math.abs(head):Math.abs(side);
    let best=0;WINDS.forEach((w,i)=>{if(Math.abs(w.v*n-along)<Math.abs(WINDS[best].v*n-along))best=i;});ui.wind=best;
  }
  if(live.wx)ui.temp=r(live.wx.temp);
  ui.elev=onHole&&live.elevMe!=null&&live.elevGreen[ui.hole]!=null?r(live.elevGreen[ui.hole]-live.elevMe):0;
  if(!onHole)ui.lie="tee";
  ui.slagNote=t(onHole?"adv.copiedGps":"adv.copiedTee",{hole:holeName(h)});
  return true;
}
// Advies voor de hole: slagenplan, tips, uitleg en hindernissen. Geeft gegevens terug (geen HTML-opmaak van het
// scherm); view-baan.js maakt er het blok op Baan van. Tips en uitleg mogen <b> bevatten: tekst erin is ontsmet.
function holeAdvice(h,g){
  lastPlan=null;
  const list=playable();if(!list.length)return null;
  // Doel: de vlag als je die op de kaart hebt gezet, anders het midden van de green
  const pin=pinOf(h),onHole=g&&!g.far,gc=pin||greenCenter(h),from=onHole?me():h.line[0];
  const tgt=t(pin?"adv.tgtPin":"adv.tgtMid");
  const d=onHole?(pin?g.pin:g.center):Math.max(20,dist(from,gc)+teeAdj()); // zonder GPS: vanaf jouw tee (holeplay.js)
  const b=brg(from,gc);
  let head=0,side=0,spd=0;
  if(live.wx)({head,side,spd}=windParts(live.wx,b));
  const temp=live.wx?live.wx.temp:ui.temp;
  const elev=onHole&&live.elevMe!=null&&live.elevGreen[ui.hole]!=null?live.elevGreen[ui.hole]-live.elevMe:0;
  const plays=d*(1+lengthPct(head,temp))+elev;
  const tot=c=>+c.total||+c.carry;
  const longest=list[list.length-1];
  // Sta je met GPS nog bij de tee (binnen 25 m), dan is het gewoon de afslag: driver mag, geen ligging,
  // en de speellijn volgt de hole (met de bocht) zoals zonder GPS
  const atTee=onHole&&dist(from,h.line[0])<25;
  const path=playPath(h,from,onHole&&!atTee);if(pin)path[path.length-1]=pin;
  const hz=hazardsAlong(path);
  const viaPath=lineLen(path)*(plays/Math.max(d,1)); // lengte langs de bocht, met dezelfde correcties
  let mcT=null; // fase 3b (aimbest.js teeBestFor): club en mikpunt van de eerste slag uit de Monte Carlo-berekening
  const tips=[],steps=[],hzTips=[],hzPush=s=>{tips.push(s);hzTips.push(s);}; // hzTips: tips die alleen een hindernis opsommen (view-advice.js laat ze weg)
  // Met GPS op de hole rekent alles vanaf jouw plek (ook na je afslag); anders vanaf de tee
  const where=t(onHole&&!atTee?"adv.fromMe":"adv.fromTee");
  // Vanaf de fairway geen driver
  const fw=list.filter(x=>!/driver/i.test(x.name));const fwy=fw.length?fw:list;
  // Ligging telt alleen voor de slag die je nu slaat (op de hole, met GPS); op de tee is de ligging altijd goed
  const lie=onHole&&!atTee?(ui.lie||"fairway"):"tee",lf=LIES[lie]?LIES[lie].f:1;
  const t1=c=>tot(c)*lf;
  if(onHole&&lie==="deep")tips.push(t("tip.deep"));
  else if(onHole&&lie==="bunker")tips.push(t("tip.bunker"));
  else if(onHole&&lie==="rough")tips.push(t("tip.rough"));
  if(wetNow(live.wx))tips.push(t("tip.wet")); // regen nu (live.js)
  // Dogleg (wind.js): buigt de hole om bomen heen, dan niet recht naar de green maar eerst naar de bocht
  const dl=doglegToFollow(path,gc,course&&course.feats);
  if((plays<=longest.carry+5||h.par===3)&&!dl){
    const p=pickClub(plays,lf);
    steps.push({lbl:"Approach",club:p.club.name,plays:r(plays),txt:t("adv.plays",{m:r(plays)})+(pin?" · "+t("adv.tgtPin"):"")});
    if(p.short)tips.push(t("tip.outOfRange"));
  }else{
    // Eerste slag zo ver mogelijk, maar niet in een hindernis die op landingsafstand ligt
    let pool=onHole&&!atTee?fwy:list;
    // Uit zware rough alleen clubs met loft (7-ijzer en korter); uit een fairwaybunker geen houten of hybrides
    if(lie==="deep"){const k7=CATALOG.findIndex(x=>x.name==="7-ijzer");const lofted=pool.filter(c=>!/driver|hout|hybride/i.test(c.name)&&clubRank(c)>=k7);if(lofted.length)pool=lofted;}
    else if(lie==="bunker"){const irons=pool.filter(c=>!/driver|hout|hybride/i.test(c.name));if(irons.length)pool=irons;}
    let c=pool[pool.length-1];
    if(dl){c=cornerClub(pool,dl,t1,plays/Math.max(d,1));
      tips.push(t(dl.trees?"tip.doglegTrees":"tip.dogleg",{side:sideName(dl.side),m:r(dl.cornerM)}));}
    const first=c;
    if(!dl&&typeof teeBestFor==="function")mcT=teeBestFor(h,path,gc,pool,t1,Math.max(plays,viaPath),first);
    // Hindernis op landingsafstand (±10 m): op je lijn, of water binnen 15 m naast je lijn
    const inZone=x=>hz.find(z=>!z.green&&z.lo-10<t1(x)&&z.hi+10>t1(x)&&(z.side==="voor"||(z.t==="water"&&z.close<15)));
    let blocker=null;
    // Heb je met deze club genoeg slagen gemeten, dan rekent de app met je eigen spreiding (lengte én links/rechts):
    // hoeveel van je slagen zouden hier in een hindernis eindigen? Anders de vaste vuistregel (±10 m).
    // Met kaartgegevens kiest de Monte Carlo-berekening de club (die telt spreiding, water, bunkers en rough mee)
    if(mcT){c=mcT.club;if(c!==first){tips.push(mcT.tip);blocker={skip:true};}}else{
    const f=lf/(d>0?plays/d:1),risk=x=>shotRisk(x,hz,f);
    const r0=risk(c);
    if(r0.pct!=null){
      if(r0.pct>RISK_MAX){
        const ok=pool.filter(x=>x!==c&&t1(x)>=0.55*t1(first)&&t1(x)<t1(c)).filter(x=>{const rx=risk(x);return rx.pct!=null?rx.pct<=RISK_MAX:!inZone(x);});
        const nm=r0.worst?t(r0.worst.t==="water"?"risk.water":"risk.bunker")+" "+(r0.worst.side==="voor"?t("hz.onLine"):sideName(r0.worst.side)):t("risk.hazard");
        if(ok.length){const alt=ok[ok.length-1],ra=risk(alt);
          tips.push(t("tip.riskAlt",{club:esc(clubLbl(c.name)),n:outOf10(r0.pct),where:nm,alt:esc(clubLbl(alt.name))})+(ra.pct!=null?t("tip.riskSafe",{n:10-outOf10(ra.pct)}):"")+".");
          c=alt;blocker={skip:true};}
        else tips.push(t("tip.riskNone",{club:esc(clubLbl(c.name)),n:outOf10(r0.pct),where:nm}));
      }else if(inZone(c))tips.push(t("tip.riskOk",{shots:r0.n,club:esc(clubLbl(c.name)),n:10-outOf10(r0.pct)}));
    }else{
      blocker=inZone(c);
      if(blocker){const safe=pool.filter(x=>t1(x)<blocker.lo-10&&t1(x)>=0.55*t1(first));if(safe.length)c=safe[safe.length-1];else blocker=null;}
    }}
    // Vanaf de fairway: blijft er na de langste slag maar een lastig halve-slagje over? Leg dan op naar je favoriete afstand
    let layFirst=false;
    if(onHole&&!atTee&&!blocker){const total=Math.max(plays,viaPath),rest=total-t1(c);
      if(rest>3&&rest<bag.fav-30){const want=total-bag.fav;const cc=pool.reduce((a,x)=>Math.abs(t1(x)-want)<Math.abs(t1(a)-want)?x:a,pool[0]);
        if(t1(cc)<t1(c)){tips.push(t("tip.layup",{club:esc(clubLbl(c.name)),m:r(rest),alt:esc(clubLbl(cc.name)),fav:bag.fav}));c=cc;layFirst=true;}}}
    steps.push({lbl:layFirst?"Lay-up":onHole&&!atTee?"Volgende slag":"Afslag",club:c.name,txt:`±${r(t1(c))} m${lf<1?" ("+t("adv.lie")+")":""}`,dist:t1(c)});
    if(blocker&&!blocker.skip)tips.push(t("tip.blocker",{hz:t(blocker.t==="water"?"hz.water":"hz.bunker"),side:blocker.side==="voor"?t("hz.onLine"):sideName(blocker.side),lo:r(blocker.lo),hi:r(blocker.hi),club:esc(clubLbl(c.name)),first:esc(first.name)}));
    // Vervolgslagen: layup naar je favoriete afstand als de green nog te ver is, daarna de approach
    let left=Math.max(plays,viaPath)-t1(c);
    while(left>3&&steps.length<5){
      const maxC=fwy[fwy.length-1];
      if(left<=maxC.carry+3){const p=pickClub(left,1);steps.push({lbl:"Approach",club:p.club.name,txt:`±${r(left)} m · ${tgt}`,dist:left});left=0;}
      else{
        // Layup: laat je favoriete afstand over. Past dat niet, dan zo ver mogelijk.
        const want=left-bag.fav;let cc=maxC;
        if(want<tot(maxC)){cc=fwy.reduce((a,x)=>Math.abs(tot(x)-want)<Math.abs(tot(a)-want)?x:a,fwy[0]);}
        const dd=Math.min(tot(cc),left);
        steps.push({lbl:"Lay-up",club:cc.name,txt:`±${r(dd)} m · `+t("adv.leaves",{m:r(left-dd)}),dist:dd});left-=dd;}
    }
  }
  // Waarom deze club: hoeveel meter wind, temperatuur en hoogte schelen, en wat dat in clubs betekent
  const why=adviceWhy({steps,head,temp,elev,plays,d,lf,lie,pin,onHole,g,pdep:pin?pinDepth(from,greenCenter(h),pin):0});
  // Approach: waar mik je op de green, gezien de hindernissen eromheen
  const gs=hz.filter(z=>z.green);
  if(gs.length&&steps.some(s=>s.lbl==="Approach")){
    const L=gs.some(z=>z.side==="links"),R=gs.some(z=>z.side==="rechts"),V=gs.some(z=>z.side==="voor"&&z.t==="water");
    tips.push(t(V?"tip.apprWater":L&&!R?"tip.apprL":R&&!L?"tip.apprR":"tip.apprBoth"));
  }
  // Helling van de green (hoogtekaart): waar de bal heen rolt en waar je dus op mikt
  if(steps.some(s=>s.lbl==="Approach")){const ga=greenAdvice(h,g);if(ga&&ga.tips.length>1)tips.push(t("tip.greenSlope",{side:sideName(ga.side)})+" "+ga.tips[1].charAt(0).toLowerCase()+ga.tips[1].slice(1));}
  // Plan bewaren voor de kaart: landingspunten langs de speellijn, de laatste slag eindigt in het midden van de green
  {const L=lineLen(path),scale=Math.max(plays,viaPath)>0?L/Math.max(plays,viaPath):1;let cum=0;
   lastPlan={h,from,path,gc,marks:steps.map((s,i)=>{const last=i===steps.length-1;cum=last?L:Math.min(L-20,cum+(s.dist||0)*scale);return{m:cum,club:s.club,lbl:s.lbl,last,no:i+1};})};}
  hz.filter(z=>z.hi>35&&!z.green&&!tips.some(x=>x.includes(`${r(z.lo)}–${r(z.hi)} m`))).slice(0,3).forEach(z=>{const nm=t(z.t==="water"?"hz.water":"hz.bunker");
    if(z.green)return;
    else if(z.side==="voor"&&z.hi-z.lo<=60){
      // Automatisch: welke club komt er (met wind en temperatuur) veilig overheen, en welke blijft er veilig voor?
      const hc=hazardClubs(z.lo,z.hi,d>0?plays/d:1);
      hzPush(t("tip.hzLine",{hz:nm,lo:r(z.lo),hi:r(z.hi),over:hc.over?t("tip.hzOver",{club:esc(clubLbl(hc.over.name))}):t("tip.hzOverNo"),under:hc.under?t("tip.hzUnder",{club:esc(clubLbl(hc.under.name))}):t("tip.hzUnderNo")}));}
    else if(z.side==="voor")hzPush(t("tip.hzAlong",{hz:nm,lo:r(z.lo),hi:r(z.hi),where}));
    else hzPush(t("tip.hzSide",{hz:nm,side:sideName(z.side),lo:r(z.lo),hi:r(z.hi),where}));});
  // Eindadvies: één mikpunt met strategie, wind en je eigen neiging (aim.js); en de slag naar een getikt punt
  const ctx={from,path,pin,gc,elev,lf,onHole,atTee,steps,hz,plan:lastPlan,mcT};
  const aim=adviceAim(ctx),tap=tapShot(ctx);lastPlan.aim=aim;lastPlan.tapShot=tap;
  // k: hoeveel langer (of korter) de slagen spelen door wind en temperatuur, voor de hindernislijst
  return{steps,tips:tips.slice(0,5),hzTips,why,onHole,atTee,where,lie,d,hz,k:d>0?plays/d:1,pin:!!pin,aim,tap,mcTee:mcT&&steps[0]&&steps[0].club===mcT.club.name?mcT:null};
}
/* Tasoverzicht (3.23.0, view-tas.js): twee clubs die bijna even ver gaan (binnen CLUB_NEAR m) → "je hebt er waarschijnlijk
   maar één nodig, het advies kiest de … (meer loft of ★)". Een club met minder loft die duidelijk korter gaat → "klopt die meting?".
   list = speelbare clubs op carry (foute metingen zijn er al uit, bag.js outliers). Puur, getest in tests-features.js. */
function clubPairNotes(list){
  const out=[],seen=new Set();
  for(let i=1;i<list.length;i++){const a=list[i-1],b=list[i];
    if(b.carry-a.carry<=CLUB_NEAR){const r=chooseClub([a,b],a.carry,c=>+c.carry);out.push({k:"tas.near",a,b,pick:r.club});seen.add(a.id);seen.add(b.id);}}
  list.forEach(a=>{if(seen.has(a.id))return;const b=list.find(x=>clubRank(x)>clubRank(a)&&+x.carry>+a.carry+CLUB_NEAR);if(b)out.push({k:"tas.shorter",a,b});});
  return out;
}
