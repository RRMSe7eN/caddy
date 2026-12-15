/* Mijn Caddy - speak.js
   Advies laten voorlezen (🔊 op Baan), handig met handschoen aan of telefoon in de tas.
   Gebruikt de spraak van de iPhone zelf (Web Speech, speechSynthesis): werkt ook zonder internet.
   Spraak herkennen (praten tegen de app) werkt in Safari niet betrouwbaar; dat zit er daarom niet in. */
"use strict";
function canSpeak(){return typeof Plat!=="undefined"&&Plat.canSpeak();}
// De tekst die voorgelezen wordt: hole, club, afstand en mikpunt. Zonder HTML en met uitgeschreven tekens.
function speakText(h,a,holeNo){
  if(!a||!a.steps.length)return"";

  const tp=live.tap&&a.tap&&a.tap.club?a.tap:null; // punt op de kaart: dat eerst
  if(tp)return[`Hole ${holeNo}.`,t("sp.toPoint",{club:clubLbl(tp.club),m:Math.round(tp.plays)}),tp.txt?plain(tp.txt.head)+".":""].filter(Boolean).join(" ");
  const s0=a.steps[0],parts=[`Hole ${holeNo}, par ${h.par}.`,`${stepLbl(s0.lbl)} ${a.where}: ${clubLbl(s0.club)}, ${plain(s0.txt)}.`];
  if(a.aim&&a.aim.txt)parts.push(plain(a.aim.txt.head)+".");
  if(a.steps.length>1)parts.push(t("sp.then")+": "+a.steps.slice(1).map(s=>`${clubLbl(s.club)}, ${plain(s.txt)}`).join("; "+t("sp.then").toLowerCase()+" ")+".");
  const dog=(a.tips||[]).find(x=>/^Dogleg/.test(x));if(dog)parts.push(plain(dog));
  return parts.join(" ");
}
function speakNow(text){
  if(!canSpeak()||!text)return false;
  Plat.speak(text,langInfo().voice);return true; // platform.js: stem in de taal van de app
}
// Tekst zonder HTML en met uitgeschreven tekens, zodat de stem hem goed uitspreekt
function plain(s){return String(s||"").replace(/<[^>]+>/g,"").replace(/±/g,t("sp.about")+" ").replace(/\s*·/g,",").replace(/°/g," "+t("sp.degrees")).replace(/\s+/g," ").trim();}
// Korte versie voor in je oor (bijv. Ray-Ban Meta via Bluetooth): hole, club met afstand, mikpunt
function speakShortText(h,a,holeNo){
  if(!a||!a.steps.length)return"";
  const s0=a.steps[0],aim=a.aim&&a.aim.txt?" "+plain(a.aim.txt.head)+".":"";
  return`Hole ${holeNo}. ${clubLbl(s0.club)}, ${plain(s0.txt)}.${aim}`;
}
/* Automatisch voorlezen (Instellingen › Voorlezen): bij een andere hole en na elke gemeten slag.
   render() roept dit aan. Alleen als jij net iets aanraakte, want Safari laat spraak pas toe na een tik.
   Bij het rondkijken naar een andere hole (holeplay.js, ui.backHole) blijft de app stil. */
let spokenKey=null;
function speakAuto(byTap){
  if(ui.tab!=="baan"||!course||!course.holes||!course.holes.length||!course.picked)return;
  const k=ui.hole+"|"+holeShots(ui.hole).length;
  if(k===spokenKey)return;
  const first=spokenKey===null;spokenKey=k;
  if(first||!byTap||!ui.speakAuto||ui.backHole!=null||!canSpeak())return;
  const h=curHole(),a=holeAdvice(h,gpsInfo()),no=holeNoOf(ui.hole);
  speakNow(ui.speakShort?speakShortText(h,a,no):speakText(h,a,no));
}
// Inhoud van de overlay "Voorlezen"
function speakBody(){
  const tg=(act,on,l)=>`<button type="button" class="setrow" data-act="${act}" aria-pressed="${!!on}"><span>${l}</span><span class="small">${on?"✓ "+t("c.on").toLowerCase():t("c.off").toLowerCase()}</span></button>`;
  return`${tg("speakAuto",ui.speakAuto,t("spk.auto"))}
    ${tg("speakShort",ui.speakShort,t("spk.short"))}
    <button class="btn ghost wide" type="button" data-act="speak">${t("spk.try")}</button>
    <div class="small">${t("spk.info")}</div>`;
}
