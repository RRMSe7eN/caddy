/* Mijn Caddy - weather-tap.js
   Tik op het weerknopje = verversen. Gelukt: het knopje licht op. Een korte melding (toast.js) alleen bij geen nieuwe
   meting, te snel opnieuw of geen verbinding. Minder dan 2 minuten na de vorige keer
   haalt de app niets op (het weerbureau meet maar eens per kwartier). */
"use strict";
const WX_MIN_GAP=2*60000;
// Pure tekst van de melding (getest): wat er gebeurde, en wat je nu weet
function wxToastText(out,wx,ageMin){
  const t=wx&&wx.time?String(wx.time).slice(11,16):"";
  const sub=wx?`Wind ${Math.round(wx.spd)} km/u${wx.gust>=wx.spd+8?`, stoten ${Math.round(wx.gust)}`:""}`:"";
  if(out==="new")return{msg:"Weer bijgewerkt",sub,kind:"ok"};
  if(out==="same")return{msg:"Geen nieuwe meting",sub:t?`Laatste meting ${t}`:""};
  if(out==="recent")return{msg:"Weer is net bijgewerkt",sub:ageMin<1?"Zojuist":`${Math.round(ageMin)} min geleden`};
  if(out==="err")return{msg:"Geen verbinding",sub:wx?`Weer van ${Math.round(ageMin)} min geleden`:"Nog geen weer",kind:"warn"};
  return{msg:"Nog geen weer",sub:"Volgt zodra je locatie bekend is"};
}
async function wxTap(){
  if(live.wxBusy)return;
  const age=live.wxAt?(Date.now()-live.wxAt)/60000:9e9;
  if(live.wx&&age*60000<WX_MIN_GAP){const m=wxToastText("recent",live.wx,age);toast(m.msg,m);return;}
  live.wxErr=null;const out=await ensureWeather(true);
  // Gelukt: het knopje licht op, dat is genoeg. Een melding alleen als er iets anders is dan je verwacht.
  if(out==="new")return;
  const m=wxToastText(out,live.wx,live.wxAt?(Date.now()-live.wxAt)/60000:0);toast(m.msg,m);
}
