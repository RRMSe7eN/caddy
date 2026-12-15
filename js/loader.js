/* Mijn Caddy - loader.js
   Laadscherm voor de app (index.html) en de testpagina (tests.html). Staat als eerste script in <head>, zonder defer;
   alle andere scripts hebben defer, zodat de pagina meteen kan tekenen en ze tegelijk binnenkomen.
   - Voortgang: hoeveel onderdelen (scripts) binnen zijn en uitgevoerd, in procenten, met een schatting van de resttijd.
   - "Toon onderdelen": welke al geladen zijn en welke nog komen.
   - Gaat er iets mis (bestand ontbreekt, fout bij het starten), dan blijft het scherm staan met de fout en Opnieuw laden.
   - Snel geladen (bewaard op het apparaat)? Dan zie je het scherm niet: het verschijnt pas na 0,35 s.
   - Ook laadt dit bestand het lettertype zonder het tekenen op te houden. */
"use strict";
(function(){
  const t0=performance.now(),down=new Set(),ran=new Set(),bad=new Set(),errs=[];let done=false,box=null,tick=0;
  // Dit scherm draait vóór i18n.js: eigen mini-woordenlijst, taal uit dezelfde opslag (caddy.v2.lang, i18n.js)
  const LC=(()=>{try{return localStorage.getItem("caddy.v2.lang")||"";}catch(e){return"";}})(),EN=!!LC&&LC!=="nl",L=(nl,en)=>EN?en:nl; // elke andere taal: Engels
  // Lettertype van Google: niet laten wachten (eerder hield dit de eerste weergave op). Alleen als de pagina het toestaat
  // (de app wel, de testpagina niet: die mag alleen eigen bestanden laden)
  const font=document.createElement("link");font.rel="stylesheet";
  font.href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Inter:wght@400;500;600&display=swap";
  const csp=document.querySelector("meta[http-equiv=Content-Security-Policy]");
  if(csp&&/fonts\.gstatic\.com/.test(csp.content))document.head.appendChild(font);
  const nameOf=src=>{const m=/js\/([^/?#]+)\.js/.exec(src||"");return m?m[1]:null;};
  const mods=()=>[...document.scripts].map(s=>nameOf(s.src)).filter(n=>n&&n!=="loader");
  const css=`#boot{position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;padding:24px;
    background:#0F1A13;color:#fff;font:15px/1.4 system-ui,-apple-system,sans-serif;animation:bootin .25s .35s both}
  #boot.err{animation:none}#boot.out{opacity:0;transition:opacity .2s}
  @keyframes bootin{from{opacity:0}to{opacity:1}}
  #boot .bx{width:min(340px,100%)}#boot h2{margin:0 0 4px;font-size:26px;letter-spacing:.04em;text-transform:uppercase}
  #boot h2 span{color:#7CC48F}#boot .st{color:#B5C4BA;font-size:14px;min-height:20px}
  #boot .bar{height:8px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden;margin:14px 0 8px}
  #boot .bar i{display:block;height:100%;width:0;background:#F0BE2C;border-radius:4px;transition:width .15s}
  #boot .row{display:flex;justify-content:space-between;font-size:14px;font-variant-numeric:tabular-nums}
  #boot details{margin-top:14px;font-size:13px;color:#B5C4BA}#boot summary{cursor:pointer;color:#fff}
  #boot ul{list-style:none;margin:8px 0 0;padding:0;columns:2;max-height:40vh;overflow:auto}
  #boot li.ok{color:#7CC48F}#boot li.dl{color:#fff}#boot li.bad{color:#F08A5D;font-weight:700}
  #boot .msg{margin-top:14px;padding:10px 12px;border-radius:10px;background:rgba(224,102,47,.18);border:1px solid #E0662F;font-size:14px}
  #boot button{margin-top:12px;padding:10px 16px;border:0;border-radius:10px;background:#F0BE2C;color:#1B1A0F;font:inherit;font-weight:700}`;
  function build(){
    if(box)return;const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
    box=document.createElement("div");box.id="boot";box.setAttribute("role","status");box.setAttribute("aria-live","polite");
    box.innerHTML=`<div class="bx"><h2>${L("Mijn","My")} <span>Caddy</span></h2><div class="st">${L("De app wordt geladen…","Loading the app…")}</div>
      <div class="bar"><i></i></div><div class="row"><b class="pc">0%</b><span class="eta"></span></div>
      <div class="row"><span class="cnt"></span><span class="now"></span></div>
      <details><summary>${L("Toon onderdelen","Show parts")}</summary><ul></ul></details><div class="errs"></div></div>`;
    document.documentElement.appendChild(box);
  }
  // Pure rekenwerk (ook los te testen): procent en resttijd. Binnenhalen telt 80%, uitvoeren 20%.
  function bootStats(total,nDown,nRan,ms){
    if(!total)return{pct:0,eta:null};
    const pct=Math.min(100,Math.round((nDown/total)*80+(nRan/total)*20));
    const f=pct/100,eta=f>0.05&&ms>300?Math.max(0,Math.round(ms*(1-f)/f/1000)):null;
    return{pct,eta};
  }
  window.bootStats=bootStats;
  function show(){
    if(!box)return;const list=mods(),n=list.length,ms=performance.now()-t0;
    const nD=list.filter(m=>(down.has(m)||ran.has(m))&&!bad.has(m)).length,nR=list.filter(m=>ran.has(m)).length,s=bootStats(n,nD,nR,ms);
    box.querySelector(".bar i").style.width=s.pct+"%";box.querySelector(".pc").textContent=s.pct+"%";
    box.querySelector(".eta").textContent=done?"":s.eta===null?"":s.eta<1?L("bijna klaar","almost done"):L(`nog ±${s.eta} s`,`±${s.eta} s to go`);
    box.querySelector(".cnt").textContent=L(`${nD} van ${n} onderdelen binnen`,`${nD} of ${n} parts loaded`);
    const next=list.find(m=>!ran.has(m));box.querySelector(".now").textContent=next&&!done?next+".js":"";
    const ul=box.querySelector("ul");if(box.querySelector("details").open||errs.length)
      ul.innerHTML=list.map(m=>bad.has(m)?`<li class="bad">✕ ${m}</li>`:`<li class="${ran.has(m)?"ok":down.has(m)?"dl":""}">${ran.has(m)?"✓":down.has(m)?"↓":"·"} ${m}</li>`).join("");
  }
  function fail(text){
    errs.push(text);build();box.classList.add("err");
    box.querySelector(".st").textContent=L("Het starten is niet gelukt","The app couldn't start");
    box.querySelector(".errs").innerHTML=`<div class="msg"></div><button type="button">${L("Opnieuw laden","Reload")}</button>`;
    box.querySelector(".msg").textContent=errs.slice(0,4).join(" · ")+(errs.length>4?` (+${errs.length-4})`:"")+
      L(". Wordt de app net bijgewerkt? Wacht een paar minuten en laad opnieuw.",". Is the app being updated? Wait a few minutes and reload.");
    box.querySelector(".errs button").onclick=()=>location.reload();show();
  }
  // Binnen: via de lijst met gedownloade bestanden van de browser. Uitgevoerd: het load-event van het script.
  try{new PerformanceObserver(l=>{for(const e of l.getEntries()){const m=nameOf(e.name);if(m)down.add(m);}}).observe({type:"resource",buffered:true});}catch(e){}
  document.addEventListener("load",e=>{const m=e.target&&e.target.tagName==="SCRIPT"&&nameOf(e.target.src);if(m){ran.add(m);if(!tick)tick=requestAnimationFrame(()=>{tick=0;show();});}},true);
  document.addEventListener("error",e=>{const t=e.target;if(t&&t.tagName==="SCRIPT"){const m=nameOf(t.src);if(m){bad.add(m);fail(L(`${m}.js kon niet geladen worden`,`${m}.js couldn't be loaded`));}}},true);
  window.addEventListener("error",e=>{if(done)return;const f=nameOf(e.filename);fail(`${L("Fout","Error")}${f?` in ${f}.js`:""}: ${e.message}`);});
  const iv=setInterval(show,150);
  // Body bestaat nog niet als dit script draait; zodra het kan, het scherm klaarzetten (onzichtbaar tot 0,35 s)
  if(document.body)build();else document.addEventListener("readystatechange",build,{once:true});
  setTimeout(build,0);
  document.addEventListener("DOMContentLoaded",()=>setTimeout(()=>{
    done=true;clearInterval(iv);show();
    if(errs.length||!box)return;box.classList.add("out");setTimeout(()=>box&&box.remove(),220);
  },0));
})();
