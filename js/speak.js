/* Mijn Caddy - speak.js
   Advies laten voorlezen (🔊 op Baan), handig met handschoen aan of telefoon in de tas.
   Gebruikt de spraak van de iPhone zelf (Web Speech, speechSynthesis): werkt ook zonder internet.
   Spraak herkennen (praten tegen de app) werkt in Safari niet betrouwbaar; dat zit er daarom niet in. */
"use strict";
function canSpeak(){return typeof window!=="undefined"&&"speechSynthesis" in window&&typeof SpeechSynthesisUtterance!=="undefined";}
// De tekst die voorgelezen wordt: hole, club, afstand en mikpunt. Zonder HTML en met uitgeschreven tekens.
function speakText(h,a,holeNo){
  if(!a||!a.steps.length)return"";
  const plain=s=>String(s||"").replace(/<[^>]+>/g,"").replace(/±/g,"ongeveer ").replace(/\s*·/g,",").replace(/°/g," graden").replace(/\s+/g," ").trim();
  const s0=a.steps[0],parts=[`Hole ${holeNo}, par ${h.par}.`,`${s0.lbl} ${a.where}: ${s0.club}, ${plain(s0.txt)}.`];
  if(a.aim&&a.aim.txt)parts.push(plain(a.aim.txt.head)+".");
  if(a.steps.length>1)parts.push("Daarna: "+a.steps.slice(1).map(s=>`${s.club}, ${plain(s.txt)}`).join("; daarna ")+".");
  const dog=(a.tips||[]).find(t=>/^Dogleg/.test(t));if(dog)parts.push(plain(dog));
  return parts.join(" ");
}
function speakNow(text){
  if(!canSpeak()||!text)return false;
  const ss=window.speechSynthesis;ss.cancel();
  const u=new SpeechSynthesisUtterance(text);u.lang="nl-NL";u.rate=1;
  const v=ss.getVoices().find(x=>/^nl/i.test(x.lang));if(v)u.voice=v;
  ss.speak(u);return true;
}
