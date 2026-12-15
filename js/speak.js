/* Mijn Caddy - speak.js
   Advies laten voorlezen (🔊 op Baan), handig met handschoen aan of telefoon in de tas.
   Gebruikt de spraak van de iPhone zelf (Web Speech, speechSynthesis): werkt ook zonder internet.
   Spraak herkennen (praten tegen de app) werkt in Safari niet betrouwbaar; dat zit er daarom niet in. */
"use strict";
function canSpeak(){return typeof window!=="undefined"&&"speechSynthesis" in window&&typeof SpeechSynthesisUtterance!=="undefined";}
// De tekst die voorgelezen wordt: hole, club, afstand en mikpunt. Zonder HTML en met uitgeschreven tekens.
function speakText(h,a,holeNo){
  if(!a||!a.steps.length)return"";

  const s0=a.steps[0],parts=[`Hole ${holeNo}, par ${h.par}.`,`${stepLbl(s0.lbl)} ${a.where}: ${s0.club}, ${plain(s0.txt)}.`];
  if(a.aim&&a.aim.txt)parts.push(plain(a.aim.txt.head)+".");
  if(a.steps.length>1)parts.push(t("sp.then")+": "+a.steps.slice(1).map(s=>`${s.club}, ${plain(s.txt)}`).join("; "+t("sp.then").toLowerCase()+" ")+".");
  const dog=(a.tips||[]).find(x=>/^Dogleg/.test(x));if(dog)parts.push(plain(dog));
  return parts.join(" ");
}
function speakNow(text){
  if(!canSpeak()||!text)return false;
  const ss=window.speechSynthesis;ss.cancel();
  const u=new SpeechSynthesisUtterance(text);u.lang=langInfo().voice;u.rate=1;
  const lc=langInfo().voice.slice(0,2).toLowerCase(),v=ss.getVoices().find(x=>String(x.lang).toLowerCase().startsWith(lc));if(v)u.voice=v; // stem in de taal van de app
  ss.speak(u);return true;
}
// Tekst zonder HTML en met uitgeschreven tekens, zodat de stem hem goed uitspreekt
function plain(s){return String(s||"").replace(/<[^>]+>/g,"").replace(/±/g,t("sp.about")+" ").replace(/\s*·/g,",").replace(/°/g," "+t("sp.degrees")).replace(/\s+/g," ").trim();}
// Korte versie voor in je oor (bijv. Ray-Ban Meta via Bluetooth): hole, club met afstand, mikpunt
function speakShortText(h,a,holeNo){
  if(!a||!a.steps.length)return"";
  const s0=a.steps[0],aim=a.aim&&a.aim.txt?" "+plain(a.aim.txt.head)+".":"";
  return`Hole ${holeNo}. ${s0.club}, ${plain(s0.txt)}.${aim}`;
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
  const tg=(act,on,t)=>`<button type="button" class="setrow" data-act="${act}" aria-pressed="${!!on}"><span>${t}</span><span class="small">${on?"✓ aan":"uit"}</span></button>`;
  return`${tg("speakAuto",ui.speakAuto,"Automatisch bij elke hole en slag")}
    ${tg("speakShort",ui.speakShort,"Kort: club, afstand en mikpunt")}
    <button class="btn ghost wide" type="button" data-act="speak">🔊 Probeer</button>
    <div class="small">Met een <b>Ray-Ban Meta</b> of oortjes: koppel ze via Bluetooth aan je iPhone, dan hoor je het advies in je oor en hoef je niet op je telefoon te kijken. Je iPhone mag niet op stil staan.</div>`;
}
