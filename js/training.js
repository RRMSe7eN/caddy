/* Mijn Caddy - training.js
   Trainingsadviezen uit je eigen gegevens (rekenwerk, geen scherm). Hooguit 3, belangrijkste eerst:
   1. waar je de meeste slagen verliest (coach.js › strokesLost)
   2. een club die vaak naar één kant gaat (spread.js, gemeten slagen)
   3. een club met grote verschillen in lengte
   4. een gat tussen twee clubs in je tas
   5. gemiste fairways vooral aan één kant
   Elk advies heeft een concrete oefening met aantallen, zodat je weet wat je op de driving range doet. */
"use strict";
const nl1t=v=>nlNum(Math.round(v*10)/10);
function trainingTips(hist,clubs,shots){
  const out=[],lost=strokesLost(hist,10);
  if(lost&&lost.worst){
    const k=lost.worst.key;
    if(k==="putt")out.push({w:lost.worst.v,t:"Putten op lengte",d:`Je verliest ±${nl1t(lost.worst.v)} slag per ronde met putten. Leg 10 ballen op 6, 9 en 12 m en putt naar een cirkel van 1 m rond de hole. Doel: 7 van de 10 binnen de cirkel.`});
    else if(k==="pen")out.push({w:lost.worst.v,t:"Veilig van de tee",d:`Strafslagen kosten je ±${nl1t(lost.worst.v)} slag per ronde. Sla op de range 10 afslagen met je meest betrouwbare club tussen twee vlaggen 30 m uit elkaar. Doel: 8 van de 10 ertussen; gebruik die club op holes met water of out-of-bounds.`});
    else out.push({w:lost.worst.v,t:"Approaches",d:`Op weg naar de green verlies je ±${nl1t(lost.worst.v)} slag per ronde. Sla 3 × 10 ballen naar een doel op 100, 125 en 150 m. Tel hoeveel er binnen 15 m van het doel landen en probeer dat elke week te verbeteren.`});
  }
  const sp=clubs.map(c=>({c,s:clubSpread(c,shots)})).filter(x=>x.s.n>=SPREAD_USE);
  const side=sp.filter(x=>Math.abs(x.s.avgOff)>=6).sort((a,b)=>Math.abs(b.s.avgOff)-Math.abs(a.s.avgOff))[0];
  if(side){const lr=side.s.avgOff>0?"rechts":"links";
    out.push({w:Math.abs(side.s.avgOff)/8,t:`Richting met je ${side.c.name}`,d:`Je ${side.c.name} gaat gemiddeld ${Math.round(Math.abs(side.s.avgOff))} m naar ${lr} (${side.s.n} slagen). Leg een club op de grond langs je tenen, wijzend naar je doel, en controleer je stand en clubblad. Sla 20 ballen en tel hoeveel er meer dan 10 m ${lr} landen.`});}
  const len=sp.map(x=>({...x,w:x.s.dHi-x.s.dLo})).filter(x=>x.w>=30).sort((a,b)=>b.w-a.w)[0];
  if(len)out.push({w:len.w/30,t:`Lengte met je ${len.c.name}`,d:`8 van de 10 slagen met je ${len.c.name} landen tussen ${Math.round(len.s.dLo)} en ${Math.round(len.s.dHi)} m: ${Math.round(len.w)} m verschil. Sla 15 ballen op 80% kracht naar één doel; een rustige zwaai geeft een vaste lengte.`});
  const bagC=clubs.filter(c=>c.inBag!==false&&+c.carry>0&&!/putter/i.test(c.name)).sort((a,b)=>a.carry-b.carry);
  for(let i=1;i<bagC.length;i++){const g=bagC[i].carry-bagC[i-1].carry;
    if(g>=25){out.push({w:g/25,t:"Afstand tussen je clubs",d:`Tussen je ${bagC[i-1].name} (${bagC[i-1].carry} m) en ${bagC[i].name} (${bagC[i].carry} m) zit ${g} m. Oefen een driekwart zwaai met je ${bagC[i].name} voor ±${Math.round((bagC[i].carry+bagC[i-1].carry)/2)} m: 15 ballen, en meet waar ze landen.`});break;}}
  const st=roundStats(hist);
  if(st&&st.fwN>=10){const L=st.fwLeft,R=st.fwRight;
    if(Math.max(L,R)>=4&&Math.max(L,R)>=2*Math.min(L,R))out.push({w:Math.max(L,R)/st.fwN*3,t:"Afslag rechtdoor",d:`Je mist de fairway vooral ${L>R?"links":"rechts"} (${Math.max(L,R)}× tegen ${Math.min(L,R)}×). Mik op de range op de ${L>R?"rechter":"linker"}kant van je doel en sla 20 afslagen; tel hoeveel er binnen een denkbeeldige fairway van 30 m blijven.`});}
  return out.sort((a,b)=>b.w-a.w).slice(0,3);
}
