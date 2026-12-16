/* Mijn Caddy - bag.js
   Tas: speelbare clubs, foute metingen, sorteren, schattingen, merken, gemeten slagen en tasadvies. */
"use strict";
const allWithCarry=()=>bag.clubs.filter(c=>+c.carry>0&&c.inBag!==false).slice().sort((a,b)=>a.carry-b.carry);
// Een club die duidelijk korter gaat dan een club die normaal veel korter is (bijv. 3-hout korter dan je PW) is waarschijnlijk een foute meting
function outliers(){
  const out={};
  const typ=c=>{const k=CATALOG.find(x=>sameName(x.name,c.name));return k?k.carry:null;};
  const ib=bag.clubs.filter(c=>c.inBag!==false);
  ib.forEach(a=>{const ta=typ(a);if(!ta||!(+a.carry>0))return;
    const beat=ib.filter(b=>{const tb=typ(b);return b!==a&&tb&&tb<=ta-20&&+b.carry>+a.carry+5;}).sort((x,y)=>typ(x)-typ(y));
    if(beat.length)out[a.id]=beat[0];});
  return out;
}
const playable=()=>{const o=outliers();return allWithCarry().filter(c=>!o[c.id]);};
// Volgorde zoals in een tas: driver, houten, hybrides, ijzers, wedges, putter. Eigen clubs komen op de plek die bij hun afstand past.
function clubRank(c){
  const i=CATALOG.findIndex(x=>sameName(x.name,c.name));
  if(i>=0)return i;
  const j=CATALOG.findIndex(x=>x.carry>0&&x.carry<(+c.carry||0));
  return j>=0?j-0.5:CATALOG.length-1.5;
}
function sortByClub(){bag.clubs.sort((x,y)=>clubRank(x)-clubRank(y));}
function sortByCarry(){bag.clubs.sort((x,y)=>(+y.carry||-1)-(+x.carry||-1));}
function sortBag(){if(!bag.manual)sortByClub();else if(bag.manual==="dist")sortByCarry();} // "dist": blijft op afstand, ook na een nieuwe club of afstand
function estimate(opt){
  // Schat de afstand van een nieuwe club op basis van hoe ver jij met je huidige clubs slaat t.o.v. een gemiddelde speler
  const ratios=bag.example?[]:bag.clubs.map(c=>{const k=CATALOG.find(x=>sameName(x.name,c.name));return k&&k.carry>0&&+c.carry>0?c.carry/k.carry:null;}).filter(Boolean).sort((a,b)=>a-b);
  const f=ratios.length?ratios[Math.floor(ratios.length/2)]:1;
  return{carry:r(opt.carry*f),total:r(opt.total*f)};
}
const brandAbbr=b=>{const k=Object.keys(BRAND_ABBR).find(x=>sameName(x,b));return k?BRAND_ABBR[k]:String(b).replace(/[^A-Za-z0-9]/g,"").slice(0,3).toUpperCase();};
/* ---------- Slagen bijhouden met GPS ---------- */
// ui.shot = lopende slag {start,clubId,name,hole,t}; bag.shots = vastgelegde slagen
const shotClubs=()=>bag.clubs.filter(c=>c.inBag!==false&&+c.carry>0&&!/putter/i.test(c.name));
function shotWatch(){
  const s=ui.shot;if(!s||!live.pos||live.prompt||ui.viewOnly)return; // Alleen bekijken: geen "Is je bal hier?"
  const p=me(),now=Date.now();
  live.track=(live.track||[]).concat([{p,t:now}]).filter(x=>now-x.t<30000);
  if(live.askedAt&&dist(live.askedAt,p)<15)return; // hier al gevraagd
  if(dist(s.start,p)<20||live.pos.acc>25)return;
  // Stilstaan: de laatste ±10 seconden binnen 6 m van elkaar
  const recent=live.track.filter(x=>now-x.t<15000);
  if(recent.length>=3&&now-recent[0].t>=9000&&recent.every(x=>dist(x.p,p)<6)){live.prompt=true;live.askedAt=p;}
}
function clubStats(c){
  const all=(bag.shots||[]).filter(s=>s.club===c.id&&sameName(s.name,c.name));
  const last=all.filter(s=>s.q==="good").slice(-10),t=trimOutliers(last.map(s=>s.d));
  const avg=t.keep.length?t.keep.reduce((a,d)=>a+d,0)/t.keep.length:null;
  return{n:all.length,good:t.keep.length,out:t.out.length,bad:all.filter(s=>s.q==="bad").length,avg};
}
// Uitschieters (vaak een GPS-fout of een vergeten meting) tellen niet mee: vanaf 5 slagen alles dat meer dan
// 20% (minstens 15 m) van de middelste waarde (mediaan) afwijkt
function trimOutliers(ds){
  if(ds.length<5)return{keep:ds.slice(),out:[]};
  const s=ds.slice().sort((a,b)=>a-b),med=s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2,tol=Math.max(15,med*0.2);
  return{keep:ds.filter(d=>Math.abs(d-med)<=tol),out:ds.filter(d=>Math.abs(d-med)>tol)};
}
function startShot(){
  if(!live.pos||live.pos.acc>30){toast(t("shot.gpsWeak"),{kind:"warn",sub:t("shot.gpsWait")});return;}
  // De club die in de keuzelijst staat: je eigen keuze, anders het advies (live.shotSel, gezet door playCard in view-shot.js)
  const c=bag.clubs.find(x=>x.id===(ui.shotClub||live.shotSel))||shotClubs()[0];if(!c)return;
  ui.shotClub=null; // na deze slag volgt de lijst weer het advies
  // Waar mik je op? Het punt op de speellijn op de afstand van deze club (of de vlag/green als die dichterbij is).
  // Daarmee meten we straks hoeveel meter links of rechts je bal lag (spreiding, spread.js).
  const start=me(),h=curHole();let aim=null;
  if(h){const path=playPath(h,start,true),pin=pinOf(h);if(pin)path[path.length-1]=pin;
    const tgt=pointAlong(path,Math.max(30,+c.total||+c.carry));if(dist(start,tgt)>20)aim=brg(start,tgt);}
  // v3: ligging (van de kaart, anders je eigen keuze) en afstand tot de vlag op het moment van slaan (voor Strokes Gained)
  // Zelf gekozen (bij "Is je bal hier?" of in Uitleg: ui.shotLie) wint van de kaart
  const zone=h?zoneOf(start,h,course.feats):null,lie=SHOT_LIES.includes(ui.shotLie)?ui.shotLie:SHOT_LIES.includes(zone)?zone:SHOT_LIES.includes(ui.lie)?ui.lie:null;
  ui.shotLie=null;
  const pin=h?pinOf(h)||greenCenter(h):null,toPin=pin?r(dist(start,pin)):null;
  ui.shot={start,clubId:c.id,name:c.name,hole:ui.hole,t:Date.now(),aim,lie,toPin};
  if(ui.saver&&typeof restartGps==="function")restartGps(); // besparingsmodus: tijdens de slag weer nauwkeurige GPS
  live.prompt=false;live.askedAt=null;live.track=[];ui.shotMsg=null;ui.lastShot=null;persist();render();
}
function recordShot(q){
  const s=ui.shot;if(!s)return;
  const end=live.askedAt||me();if(!end)return;
  const bl=ui.ballLie||null;ui.ballLie=null; // ligging van je bal nu = begin van je volgende slag (null: de kaart beslist)
  const d=r(dist(s.start,end));
  const shot={club:s.clubId,name:s.name,d,q,hole:s.hole,date:new Date().toISOString().slice(0,10)};
  if(s.aim!=null&&d>=20)shot.off=r(lateralOff(s.start,end,s.aim));
  bag.shots=(bag.shots||[]).concat([shot]).slice(-500);
  // Ook in de ronde, bij deze hole: telt mee voor je score (corrigeren kan bij Hole afronden)
  addRoundShot(s.hole,{t:s.t,club:s.clubId,name:s.name,d,q,from:s.start,lie:s.lie,toPin:s.toPin});
  const side=shot.off==null||Math.abs(shot.off)<3?"":t(shot.off>0?"shot.offR":"shot.offL",{m:Math.abs(shot.off)});
  let learn=""; // kort, voor de melding
  // Leren: na 3 goede slagen wordt de totale afstand het gemiddelde van je laatste 10 goede slagen
  const c=bag.clubs.find(x=>x.id===s.clubId);
  if(q==="good"&&c&&bag.autoLearn!==false){
    const st=clubStats(c);
    if(st.good>=3&&st.avg){const old=+c.total||+c.carry,ratio=+c.total>0&&+c.carry>0?c.carry/c.total:0.93;
      c.total=r(st.avg);c.carry=r(st.avg*ratio);
      if(c.total!==old)learn=t("shot.learn",{m:c.total,old});}
  }
  ui.lie=bl&&LIES[bl]?bl:"fairway";ui.shotLie=bl; // nieuwe plek: jouw keuze, anders fairway tot de kaart iets anders zegt
  ui.lastShot=null;ui.shot=null;live.prompt=false;live.askedAt=null;live.track=[];live.lastZone=null;persist();render();
  toast(t("shot.saved",{club:clubLbl(s.name),m:d}),{kind:q==="good"?"ok":"info",sub:learn||[side,q==="good"?"":t("sh.bad")].filter(Boolean).join(" · ")}); // toast.js
  if(ui.saver&&typeof restartGps==="function")restartGps();
}
/* ---------- Tasadvies: welke clubs neem je mee voor deze ronde ---------- */
// Pure (getest): hoeveel langer (+) of korter (−) een hole speelt bij wind en temperatuur wx {spd,dir,temp} (wind.js). Zonder wx: 0
function holeWindPct(h,wx){
  if(!wx||!h||!h.line||h.line.length<2)return 0;
  return lengthPct(windParts(wx,brg(h.line[0],h.line[h.line.length-1])).head,wx.temp==null?20:wx.temp);
}
// wx (optioneel): de verwachte wind en temperatuur van je geplande ronde (plan.js). Dan rekent het advies met hoe lang elke hole echt speelt.
function bagAdvice(wx){
  // Nog geen ronde gestart (startscherm, geplande ronde)? Dan de holes die je daar gekozen hebt
  const holes=course&&course.holes&&course.holes.length?course.holes:course&&course.allHoles&&typeof selectedHoles==="function"?selectedHoles():[];
  if(!holes.length)return null;
  const tot=c=>+c.total||+c.carry;
  // Alle clubs die je hebt (ook "niet in mijn tas"), zonder putter en zonder duidelijk foute metingen
  const all=bag.clubs.filter(c=>+c.carry>0&&!/putter/i.test(c.name));
  const typ=c=>{const k=CATALOG.find(x=>sameName(x.name,c.name));return k?k.carry:null;};
  const odd=new Set(all.filter(a=>{const ta=typ(a);return ta&&all.some(b=>{const tb=typ(b);return b!==a&&tb&&tb<=ta-20&&+b.carry>+a.carry+5;});}).map(c=>c.id));
  const cand=all.filter(c=>!odd.has(c.id)).sort((a,b)=>a.carry-b.carry);
  if(!cand.length)return null;
  const pick=d=>cand.find(c=>c.carry>=d-2)||cand[cand.length-1];
  const longest=cand[cand.length-1];
  const fwy=cand.filter(c=>!/driver/i.test(c.name));const fw=fwy.length?fwy:cand;
  // Per club onthouden op wélke holes je hem gebruikt (holenummer zoals op de scorekaart, ook bij 2× een lus van 9)
  // m: bij een approach de afstand naar de green, bij een lay-up wat je daarna overhoudt (voor "waarom meenemen", 3.16.0)
  const use={};let hn="";const add=(c,role,m)=>{const u=use[c.id]=use[c.id]||{tee:[],layup:[],appr:[],m:[],left:[],n:0};u.n++;if(!u[role].includes(hn))u[role].push(hn);
    if(m!=null)(role==="appr"?u.m:u.left).push(m);};
  holes.forEach((h,i)=>{hn=String(h.lap===2?(course.startPos||1)+i:h.no);
    const L=Math.round((h.len||0)*(1+holeWindPct(h,wx)));if(!L)return;
    // Dogleg (wind.js): net als het advies per hole eerst naar de bocht, niet recht over de bomen
    const dl=h.line&&h.line.length>2?doglegToFollow(h.line,greenCenter(h),course.feats):null;
    if(!dl&&(h.par===3||L<=longest.carry+5)){add(pick(L),"appr",L);return;}
    const first=dl?cornerClub(cand,dl,tot):longest;
    add(first,"tee");let left=L-tot(first),n=0;
    while(left>3&&n<4){n++;
      const maxC=fw[fw.length-1];
      if(left<=maxC.carry+3){add(pick(left),"appr",left);left=0;}
      else{const want=left-bag.fav;let c=maxC;if(want<tot(maxC))c=fw.reduce((a,x)=>Math.abs(tot(x)-want)<Math.abs(tot(a)-want)?x:a,fw[0]);add(c,"layup",Math.max(0,left-tot(c)));left-=Math.min(tot(c),left);}
    }
  });
  const keep=new Set(Object.keys(use));
  // Korte spel: altijd je wedge met de meeste loft (bunker, chippen) en je putter
  if(cand.length)keep.add(cand[0].id);
  bag.clubs.filter(c=>/putter/i.test(c.name)).forEach(c=>keep.add(c.id));
  // Gaten opvullen: tussen twee clubs die je nodig hebt meer dan 20 m? Neem een club mee die daartussen valt, voor slagen tussen de afstanden in
  const kept=()=>cand.filter(c=>keep.has(c.id));
  let k=kept();
  for(let i=1;i<k.length;i++){const gap=k[i].carry-k[i-1].carry;if(gap>20){const mid=cand.find(c=>!keep.has(c.id)&&c.carry>k[i-1].carry+6&&c.carry<k[i].carry-6);if(mid){keep.add(mid.id);k=kept();i=0;}}}
  // Maximaal 14 clubs: minst gebruikte vallen af
  let list=bag.clubs.filter(c=>keep.has(c.id));
  if(list.length>14){const score=c=>{const u=use[c.id];return u?u.tee.length+u.layup.length+u.appr.length:0;};list=list.sort((a,b)=>score(b)-score(a)).slice(0,14);}
  const keepIds=new Set(list.map(c=>c.id));
  // Waarom meenemen: welke slag, op welke holes en welke afstand (afgerond op 5 m: "±120" of "135–150")
  const r5=x=>Math.round(x/5)*5,rng=a=>{const lo=r5(Math.min(...a)),hi=r5(Math.max(...a));return lo===hi?"±"+lo:lo+"–"+hi;};
  const most=Math.max(0,...list.filter(c=>!/putter/i.test(c.name)).map(c=>use[c.id]?use[c.id].n:0));
  const why=c=>{const u=use[c.id];if(/putter/i.test(c.name))return t("ba.putt");if(!u)return t(c.id===cand[0].id?"ba.short":"ba.gap");
    const hs=a=>t("ba.holes",{n:a.length,h:a.join(", ")});
    const p=[];if(u.tee.length)p.push(u.tee.length>4?t("ba.teeN",{n:u.tee.length}):t("ba.tee",{h:hs(u.tee)}));
    if(u.layup.length)p.push(t("ba.lay",{h:hs(u.layup),m:rng(u.left)}));if(u.appr.length)p.push(t("ba.appr",{h:hs(u.appr),m:rng(u.m)}));
    if(u.n>=3&&u.n===most)p.push(t("ba.most",{n:u.n}));return p.join(" · ");};
  // Waarom thuislaten: concreet per club (getest in tests-games.js)
  const gone=cand.filter(c=>keep.has(c.id)&&!keepIds.has(c.id)),took=cand.filter(c=>keepIds.has(c.id));
  const leaveWhy=c=>{
    if(odd.has(c.id))return t("ba.odd");if(!(+c.carry>0))return t(/putter/i.test(c.name)?"ba.notNeeded":"ba.noDist");
    if(gone.includes(c)){const u=use[c.id],hs=u?[...u.tee,...u.layup,...u.appr]:[];return t(hs.length?"ba.cap":"ba.capNone",{h:hs.join(", ")});}
    const top=took[took.length-1];if(top&&+c.carry>+top.carry)return t("ba.long",{club:clubLbl(top.name),m:Math.round(tot(top))});
    const near=took.reduce((a,k)=>!a||Math.abs(k.carry-c.carry)<Math.abs(a.carry-c.carry)?k:a,null);
    if(near&&Math.abs(near.carry-c.carry)<=6)return t("ba.same",{club:clubLbl(near.name),a:Math.round(+c.carry),b:Math.round(+near.carry)});
    const lo=[...took].reverse().find(k=>+k.carry<+c.carry),hi=took.find(k=>+k.carry>+c.carry);
    return lo&&hi?t("ba.between",{lo:clubLbl(lo.name),a:Math.round(+lo.carry),hi:clubLbl(hi.name),b:Math.round(+hi.carry)}):t("ba.notNeeded");};
  const leave=bag.clubs.filter(c=>!keepIds.has(c.id)).map(c=>({c,reason:leaveWhy(c)}));
  // Ruimte over (minder dan 14 clubs)? Stel nuttige extra's voor: een club die een gat van meer dan 15 m vult, en bij harde wind
  // een club langer dan je langste approach (laag slaan, of een club meer). Niet automatisch: jij kiest.
  const extra=[],room=14-list.length,kc=cand.filter(c=>keepIds.has(c.id)),free=cand.filter(c=>!keepIds.has(c.id)&&!odd.has(c.id));
  if(room>0){let best=null;
    for(let i=1;i<kc.length;i++){const lo=kc[i-1],hi=kc[i],g=hi.carry-lo.carry,m=g>15&&free.find(c=>+c.carry>+lo.carry+5&&+c.carry<+hi.carry-5);if(m&&(!best||g>best.g))best={g,c:m,lo,hi};}
    if(best)extra.push({c:best.c,why:t("ba.xGap",{lo:clubLbl(best.lo.name),a:Math.round(+best.lo.carry),hi:clubLbl(best.hi.name),b:Math.round(+best.hi.carry)})});
    const ap=kc.filter(c=>use[c.id]&&use[c.id].appr.length).pop(),w=wx&&wx.spd>=25&&ap&&extra.length<room&&free.find(c=>+c.carry>+ap.carry+5&&!extra.some(x=>x.c===c));
    if(w)extra.push({c:w,why:t("ba.xWind",{club:clubLbl(ap.name),spd:Math.round(wx.spd)})});}
  return{holes:holes.length,take:bag.clubs.filter(c=>keepIds.has(c.id)).map(c=>({c,why:why(c)})),leave,keepIds,extra,room};
}
// Na "Zet je tas zo klaar": advies volgen, en een voorgestelde extra die al in je tas zit mag blijven
const bagAdvKeep=(adv,c)=>adv.keepIds.has(c.id)||(c.inBag!==false&&adv.extra.some(x=>x.c.id===c.id));
// Ingedeeld voor het scherm (view-shots.js): erbij pakken, eruit halen, wat blijft, en extra's die nog thuis liggen
function bagAdvGroups(adv){
  const inB=c=>c.inBag!==false,ex=new Set(adv.extra.map(x=>x.c.id));
  return{add:adv.take.filter(x=>!inB(x.c)),
    stay:adv.take.filter(x=>inB(x.c)).concat(adv.extra.filter(x=>inB(x.c)).map(x=>({c:x.c,why:t("ba.may",{why:x.why})}))),
    out:adv.leave.filter(x=>inB(x.c)&&!ex.has(x.c.id)),home:adv.leave.filter(x=>!inB(x.c)&&!ex.has(x.c.id)),room:adv.extra.filter(x=>!inB(x.c))};
}
// Tas (3.18.0): Sorteren op Club · Afstand, Aangepast na slepen (uitleg slepen: rondleiding). bag.manual: false = op club, "dist" = op afstand, true = eigen volgorde.
function tasSortRow(){
  const m=bag.manual,b=(act,on,k)=>`<button type="button" class="sortopt" data-act="${act}" aria-pressed="${on}"><span>${t(k)}</span></button>`;
  return`<div class="tassort" role="group" aria-labelledby="tasSortL"><span class="small" id="tasSortL">${t("tas.sort")}</span>${b("sortClub",!m,"tas.byClub")}${b("sortCarry",m==="dist","tas.byDist")}${m===true?`<span class="sortopt on" role="status"><span>${t("tas.ownOrder")}</span></span>`:""}</div>`;
}
