/* Mijn Caddy - hazard-view.js
   Venster "Hindernissen": water en bunkers op of naast je lijn, in gewone zinnen, met welke club erover gaat
   en welke club ervoor blijft. Afstanden langs de speellijn vanaf jou (of de tee). */
"use strict";
// Pure tekst per hindernis (getest). k = wind/temperatuur (1 = geen), hc = {over,under} uit hazardClubs
function hazardText(z,k,hc){
  const what=z.t==="water"?"Water":"Bunker",r0=Math.round;
  const where=z.green?"bij de green":z.side==="voor"?"op je lijn":`${z.side} van je lijn`;
  const sp=Math.abs(k-1)>=0.02?` (speelt ${r0(z.hi*k)} m)`:"";
  const dist=z.side==="voor"&&!z.green?`Begint op ${r0(z.lo)} m · over na ${r0(z.hi)} m${sp}`
    :`Van ${r0(z.lo)} tot ${r0(z.hi)} m${sp}`;
  const tips=[];
  if(hc&&hc.over)tips.push(`Erover: ${hc.over.name}`);
  if(hc&&hc.under)tips.push(`Ervoor blijven: ${hc.under.name}`);
  return{title:`${z.t==="water"?"💧":"⛱"} ${what} ${where}`,dist,tips:tips.join(" · ")};
}
function hazardBody(a){
  const rows=hazardRows(a);
  if(!rows.length)return`<div class="small">Geen water of bunkers op of naast je lijn.</div>`;
  const items=rows.map(z=>{const t=hazardText(z,a.k||1,hazardClubs(z.lo,z.hi,a.k||1));
    return`<li class="hzitem ${z.t}"><b>${esc(t.title)}</b><span>${esc(t.dist)}</span>${t.tips?`<span class="hztip">${esc(t.tips)}</span>`:""}</li>`;}).join("");
  return`<div class="small">Alles wat in de buurt van je lijn ligt, ${esc(a.where)}, van dichtbij naar ver.</div>
    <ul class="hzlist2">${items}</ul>
    <div class="small">"Erover" = de kortste club die er met 10 m marge overheen vliegt. "Ervoor blijven" = de langste club die er 10 m voor stopt.</div>`;
}
