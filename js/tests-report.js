/* Mijn Caddy - tests-report.js
   Toont de uitslag van alle tests, ingedeeld per onderwerp in uitklapbare groepen. Groepen met een fout staan
   bovenaan en zijn al open. De indeling gaat op de naam van de test (eerste regel die past wint). */
"use strict";
const TEST_GROUPS=[
  ["Handicap en Stableford","🏌",/andicap|Stableford|Strokeindex|WHS|Course rating|Slagen per hole/],
  ["Opslaan, back-up en cloud","💾",/Back-up|Opslag|Samenvoegen|Cloud|ynchron|Inloglink|E-mail|Notitie en tee|Verwijderde ronde|Opgeslagen banen|Rondegeschiedenis/],
  ["Wind en weer","💨",/[Ww]ind|Kou|koude|[Ww]eer|Betrouwbaarheid|°C|speelt als/],
  ["Green en putten","⛳",/Helling|Hoogtekaart|Puttadvies|Green 5 m/],
  ["Ronde en score","📋",/[Rr]onde|Hole |Gemeten slag|Scorekaart|Lus van|Eerste 9|Statistieken|Waar verlies|Trend|Matchplay|Skins:|Scramble/],
  ["Tas en clubs","🎒",/[Tt]as|[Cc]lub|Volgorde|Foute meting|Training/],
  ["Advies, mikpunt en hindernissen","🎯",/[Aa]dvies|[Mm]ik|Vlag|Spreiding|[Hh]indernis|Water dwars|Bunker rechts|Dogleg|Vuistregel|GPS bij de tee|lijn wordt/],
  ["Kaart, GPS en route","🗺",/Afstand|Richting|polygoon|Kaart|hertekenen|Besparingsmodus|Route|GPX|RD-|Waar sta je|komma/],
  ["Scherm en bediening","📱",/./]];
function testGroup(name){return TEST_GROUPS.find(g=>g[2].test(name))[0];}
(function show(){
  const pass=results.filter(r=>r.ok).length,fail=results.length-pass;
  const out=document.getElementById("out"),sum=document.getElementById("sum"),ver=document.getElementById("ver");
  if(ver)ver.textContent="Versie "+APP_VERSION;
  sum.textContent=fail?`${fail} van ${results.length} tests mislukt`:`Alle ${results.length} tests geslaagd`;
  sum.className=fail?"bad":"good";
  const groups=TEST_GROUPS.map(g=>({name:g[0],icon:g[1],list:results.filter(r=>testGroup(r.name)===g[0])})).filter(g=>g.list.length);
  groups.sort((a,b)=>b.list.filter(r=>!r.ok).length-a.list.filter(r=>!r.ok).length);
  const esc2=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  out.innerHTML=`<div class="tbtns"><button type="button" id="openAll">Alles uitklappen</button><button type="button" id="closeAll">Alles inklappen</button></div>`+
    groups.map(g=>{const f=g.list.filter(r=>!r.ok).length;
      return`<details class="tgroup ${f?"bad":"good"}" ${f?"open":""}><summary><span>${g.icon} ${esc2(g.name)}</span><b>${f?`✗ ${f} fout`:`✓ ${g.list.length}`}</b></summary><ul>${
        g.list.map(r=>`<li class="${r.ok?"good":"bad"}">${r.ok?"✓":"✗"} ${esc2(r.name)}${r.ok?"":` <small>— ${esc2(r.msg)}</small>`}</li>`).join("")}</ul></details>`;}).join("");
  document.getElementById("openAll").onclick=()=>out.querySelectorAll("details").forEach(d=>d.open=true);
  document.getElementById("closeAll").onclick=()=>out.querySelectorAll("details").forEach(d=>d.open=false);
  document.title=(fail?"✗ ":"✓ ")+"Mijn Caddy tests";
})();
