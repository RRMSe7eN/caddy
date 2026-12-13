/* Mijn Caddy - version-check.js
   Staat er online een nieuwere versie? We lezen het versienummer uit index.html op de website (?v=…).
   - Zelf: Instellingen › Versie › Controleren op nieuwe versie.
   - Vanzelf: bij openen en als je de app weer in beeld haalt, hooguit eens per uur. Alleen een melding als er
     echt iets nieuws is ("Nieuwe versie · Bijwerken"); bijwerken = de pagina opnieuw laden. */
"use strict";
const VC_GAP=3600000;let vcAt=0;
// Pure (getest): is versie a nieuwer dan b? Vorm 2026.12.13-22 (datum, dan volgnummer)
function versionNewer(a,b){
  const p=v=>String(v||"").split(/[.-]/).map(Number);const x=p(a),y=p(b);
  for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0;}
  return false;
}
async function onlineVersion(){
  const res=await fetch("./index.html?vc="+Date.now(),{cache:"no-store"});if(!res.ok)throw new Error("http");
  const m=/config\.js\?v=([0-9.-]+)"/.exec(await res.text());return m?m[1]:null;
}
async function checkVersion(manual){
  if(!manual&&Date.now()-vcAt<VC_GAP)return;
  vcAt=Date.now();
  try{
    const v=await onlineVersion();
    if(v&&versionNewer(v,APP_VERSION))toast("Nieuwe versie",{kind:"info",sub:v,btn:"Bijwerken",undo:()=>location.reload()});
    else if(manual)toast("Je hebt de nieuwste versie",{kind:"ok",sub:APP_VERSION});
  }catch(e){if(manual)toast("Geen verbinding",{kind:"warn",sub:"Probeer het straks opnieuw"});}
}
function versionTools(){
  return`<div class="row" style="flex-wrap:wrap;gap:8px;margin:0 0 12px"><button type="button" class="btn ghost" data-act="checkVersion">Controleren op nieuwe versie</button>
    <a class="pill" href="tests.html" target="_blank" rel="noopener">Testpagina (controle) ›</a></div>`;
}
if(document.getElementById("view")){ // alleen in de app, niet op de testpagina
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")checkVersion(false);});
  setTimeout(()=>checkVersion(false),4000); // even na het openen, als GPS en weer al bezig zijn
}
