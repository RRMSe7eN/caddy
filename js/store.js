/* Mijn Caddy - store.js (onderaan ook het uiterlijk, de skins)
   Veilig bewaren op dit apparaat. Alles gaat via storeSet(): lukt bewaren niet omdat de opslag vol is, dan ruimen we
   eerst tijdelijke gegevens op (hellingen, opgeslagen banen die je nu niet speelt) en proberen het opnieuw.
   Je ronde, eerdere rondes, tas en account worden NOOIT automatisch verwijderd. Lukt het dan nog niet, dan
   verschijnt er een melding (live.storeErr) in plaats van dat gegevens stil verloren gaan. */
"use strict";
// De opslag zelf; de testpagina zet hier een nep-opslag in, zodat tests je echte gegevens nooit raken
let storeLS=()=>Plat.store(); // platform.js: in de app straks echte opslag
// Wat mag de app zelf opruimen als de opslag vol is (van minst naar meest belangrijk)?
const STORE_TEMP=[".slope.",".c8."];
const isTempKey=k=>k.startsWith(LS)&&STORE_TEMP.some(t=>k.slice(LS.length).startsWith(t));
// Sleutel van de baan die nu open is: die ruimen we nooit op
const currentCourseKeys=()=>course?[LS+".c8."+course.type+course.id,LS+".slope."+course.type+course.id]:[];
function storeKeys(){const out=[];try{for(let i=0;i<storeLS().length;i++)out.push(storeLS().key(i));}catch(e){}return out;}
// Ruim tijdelijke gegevens op; hellingen eerst, dan de grootste opgeslagen banen. Geeft aantal verwijderde sleutels.
function storeFree(keep){
  const cur=new Set(currentCourseKeys().concat(keep?[keep]:[]));
  const cand=storeKeys().filter(k=>isTempKey(k)&&!cur.has(k))
    .map(k=>({k,slope:k.includes(".slope."),n:(storeLS().getItem(k)||"").length}))
    .sort((a,b)=>(b.slope-a.slope)||(b.n-a.n));
  cand.forEach(x=>{try{storeLS().removeItem(x.k);}catch(e){}});
  return cand.length;
}
// Bewaar een tekst. important=true: mislukken wordt gemeld. Geeft true als het gelukt is.
function storeSet(key,val,important){
  try{storeLS().setItem(key,val);if(important&&live.storeErr){live.storeErr=null;if(typeof softRender==="function")softRender();}return true;}
  catch(e){
    if(storeFree(key)){try{storeLS().setItem(key,val);if(important)live.storeErr=null;return true;}catch(e2){}}
    if(important){live.storeErr=t("msg.storeFull");
      if(typeof softRender==="function")softRender();}
    return false;
  }
}
function storeGet(key,fallback){try{const v=storeLS().getItem(key);return v==null?fallback:JSON.parse(v);}catch(e){return fallback;}}
function storeDel(key){try{storeLS().removeItem(key);}catch(e){}}

/* Opgeslagen banen: lijst, grootte en verwijderen (Instellingen › Opgeslagen banen) */
// Naam en holes per baan onthouden zolang de baan niet verandert: een baan is soms honderden kB en JSON.parse bij elke render
// maakte Kies je baan, Meer en Opslag traag (3.18.0).
const savedMeta={};
const savedKeys=()=>storeKeys().filter(k=>k&&k.startsWith(LS+".c8."));
function savedCourses(){
  return savedKeys().map(k=>{
    const raw=storeLS().getItem(k)||"";let m=savedMeta[k];
    if(!m||m.len!==raw.length){let d=null;try{d=JSON.parse(raw);}catch(e){}m=savedMeta[k]={len:raw.length,name:d&&d.name?String(d.name):"Onbekende baan",holes:d&&Array.isArray(d.allHoles)?d.allHoles.length:0};}
    const id=k.slice((LS+".c8.").length),slope=(storeLS().getItem(LS+".slope."+id)||"").length;
    return{key:k,id,name:m.name,holes:m.holes,
      kb:Math.round((raw.length+slope)*2/1024),current:!!course&&id===course.type+course.id};
  }).sort((a,b)=>b.current-a.current||a.name.localeCompare(b.name,"nl"));
}
// Baan van dit apparaat verwijderen. Rondes en jouw tee/green-aanpassingen blijven bewaard.
function forgetCourse(id){if(course&&id===course.type+course.id)return false;kbMemo=null;storeDel(LS+".c8."+id);storeDel(LS+".slope."+id);return true;}
// Ruwe schatting van de gebruikte ruimte (tekens × 2 bytes), voor de uitleg op het scherm
let kbMemo=null; // Meer laat de grootte zien: hooguit elke 20 seconden opnieuw tellen
function storeKbNow(){if(kbMemo&&Date.now()-kbMemo.t<2e4)return kbMemo.v;kbMemo={t:Date.now(),v:storeKb()};return kbMemo.v;}
function storeKb(){let n=0;storeKeys().forEach(k=>{if(k&&k.startsWith(LS))n+=(storeLS().getItem(k)||"").length+k.length;});return Math.round(n*2/1024);}

/* ===== Uiterlijk: licht of donker =====
   Sinds 3.14.0 alleen nog Klassiek (de andere uiterlijken zijn vervallen): een oude keuze opruimen. */
try{storeLS().removeItem(LS+".skin");}catch(e){}
// Licht of donker: automatisch (zoals je iPhone), of vast. Geldt voor Klassiek (css/touch.css).
const THEMES=[["auto","Automatisch"],["light","Licht"],["dark","Donker"]],THEME_KEY=LS+".theme";
THEMES.forEach(x=>Object.defineProperty(x,1,{get:()=>t("theme."+x[0])}));
function loadTheme(){try{const t=storeLS().getItem(THEME_KEY);return THEMES.some(x=>x[0]===t)?t:"auto";}catch(e){return"auto";}}
function applyTheme(t){if(t==="auto")delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t;return t;}
function setTheme(t){t=THEMES.some(x=>x[0]===t)?t:"auto";applyTheme(t);storeSet(THEME_KEY,t,false);return t;}
applyTheme(loadTheme());

/* ===== Opslag en dataverbruik (3.16.0, Meer › Opslag en data) =====
   Opslag: alle sleutels van de app per onderdeel opgeteld (tekens × 2 bytes, een schatting). Rondes, tas en je baanaanpassingen
   zijn hier niet te wissen (dat kan alleen bij Privacy en gegevens); weer en foutlogboek wel. */
const STO_GROUPS=[["courses",/^\.(c8|slope|cinfo)\./],["fixes",/^\.(flips|gfix|tfix|grfix|hzfix|parfix|sifix|mine)\./],["rounds",/^\.(history|deleted|played|course)$/],
  ["trails",/^\.trails?$/],["wx",/^\.wx$/],["errlog",/^\.errlog$/]];
function storeParts(keys,get){const p={};(keys||storeKeys()).forEach(k=>{if(!k||!k.startsWith(LS))return;const r=k.slice(LS.length),g=(STO_GROUPS.find(x=>x[1].test(r))||["bag"])[0];
  p[g]=(p[g]||0)+(((get?get(k):storeLS().getItem(k))||"").length+k.length)*2;});return p;}
// Dataverbruik per maand, per soort. Gemeten met de Resource Timing van de browser. Geeft een site de grootte niet door
// (bij kaarttegels en sommige diensten), dan telt een vaste schatting en staat er ≈ bij. Iets uit de cache telt niet.
const DATA_KEY=LS+".data",DATA_EST={tiles:25e3,course:150e3,weather:4e3,height:30e3,sync:3e3,other:10e3};
const dataYm=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");};
function dataCat(u){let h;try{h=new URL(u,location.href);}catch(e){return null;}if(!/^https?:$/.test(h.protocol))return null;if(h.origin===location.origin)return"app";
  const s=h.hostname+h.pathname;return/luchtfoto|arcgisonline/.test(s)?"tiles":/overpass|photon|nominatim/.test(s)?"course":/open-meteo/.test(s)?(/elevation/.test(s)?"height":"weather")
    :/\/ahn\//.test(s)?"height":/googleapis|firebase/.test(s)?"sync":"other";}
// Pure (getest): telt één download op bij d ({m,c:{soort:[bytes,aantal,geschat]}}); geeft true als er iets bij kwam
function dataCount(d,e){const cat=dataCat(e.name);if(!cat)return false;let b=+e.transferSize||0,est=0;
  if(!b){if(cat==="app"||+e.encodedBodySize>0)return false;b=DATA_EST[cat];est=1;} // 0 met bekende grootte = uit de cache
  const c=d.c[cat]=d.c[cat]||[0,0,0];c[0]+=b;c[1]++;if(est)c[2]=1;return true;}
let dataMem=null,dataT=0;
function dataGet(){if(!dataMem||dataMem.m!==dataYm()){const s=storeGet(DATA_KEY,null);dataMem=s&&s.m===dataYm()&&s.c?s:{m:dataYm(),c:{}};}return dataMem;}
const dataSave=()=>{clearTimeout(dataT);dataT=0;if(dataMem)storeSet(DATA_KEY,JSON.stringify(dataMem),false);};
function dataReset(){dataMem={m:dataYm(),c:{}};dataSave();}
if(!/tests\.html$/.test(location.pathname))try{ // niet op de testpagina: die mag de echte opslag niet raken
  new PerformanceObserver(l=>{const d=dataGet();let n=0;l.getEntries().forEach(e=>{if(dataCount(d,e))n++;});if(n&&!dataT)dataT=setTimeout(dataSave,15000);}).observe({type:"resource",buffered:true});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&dataT)dataSave();});
}catch(e){}
// App-bestanden (service worker) en het totaal volgens Safari: pas meten als je het venster opent
// 3.18.0: pas na het openschuiven meten, de grootte uit de kop lezen in plaats van elk bestand te openen,
// het resultaat per sessie onthouden, en alleen hertekenen als het venster nog open is.
async function stoMeasure(){if(live.stoBusy)return;live.stoBusy=true;const r={};
  try{if(navigator.storage&&navigator.storage.estimate)r.total=(await navigator.storage.estimate()).usage||0;}catch(e){}
  if(live.stoApp!=null)r.app=live.stoApp;
  else try{if(window.caches){let n=0;for(const k of await caches.keys())if(k.startsWith("caddy-app-")){const c=await caches.open(k);
    for(const q of await c.keys()){const res=await c.match(q);if(!res)continue;const h=+res.headers.get("content-length");n+=h>0?h:(await res.blob()).size;}}r.app=live.stoApp=n;}}catch(e){}
  live.sto=r;live.stoBusy=false;if(ui.panel==="storage")render();}

/* ===== Venster Opslag en data (Meer), opnieuw ingedeeld in 3.18.0 =====
   Eén totaal met een balk, vier groepen (banen, jouw gegevens, tijdelijk, app), daaronder de downloads. Uitleg zit achter een uitklapregel. */
// Pure (getest): onderdelen van storeParts samengevoegd tot de vier groepen van het venster
const stoGroups=(p,app)=>({courses:p.courses||0,mine:(p.rounds||0)+(p.bag||0)+(p.fixes||0)+(p.trails||0),temp:(p.wx||0)+(p.errlog||0),app:app||0});
function storageCard(){
  if(!live.sto&&!live.stoBusy)setTimeout(stoMeasure,450); // na het openschuiven
  const s=live.sto||{},g=stoGroups(storeParts(),s.app),tot=g.courses+g.mine+g.temp+g.app,n=savedKeys().length,sz=fmtSize;
  const bar=["courses","mine","temp","app"].filter(k=>g[k]>0).map(k=>`<i class="sb-${k}" style="flex:${Math.max(g[k],tot/60)}"></i>`).join("");
  const key=["courses","mine","temp","app"].map(k=>`<span><i class="sb-${k}"></i>${t("sto.g."+k)}</span>`).join("");
  const row=(k,sub,end)=>`<div class="storow"><span><b>${t(k.includes(".")?"sto."+k:"sto.g."+k)}</b><span class="small">${sub}</span></span>${end||""}</div>`;
  const go=(p,k,sub)=>`<button type="button" class="storow" data-panel="${p}"><span><b>${t("sto.g."+k)}</b><span class="small">${sub}</span></span><i aria-hidden="true">›</i></button>`;
  const d=dataGet(),cats=Object.keys(d.c).sort((a,b)=>d.c[b][0]-d.c[a][0]),dsum=cats.reduce((a,k)=>a+d.c[k][0],0),est=cats.some(k=>d.c[k][2]);
  return`<section class="card"><span class="label">${t("sto.here")}</span><div class="stobig">± ${sz(tot)}</div>
    ${tot?`<div class="stobar" aria-hidden="true">${bar}</div><div class="stokey">${key}</div>`:""}
    <div class="stolist">${go("courses","courses",`${t("set.nCourses",{n})} · ${sz(g.courses)}`)}
      ${go("privacy","mine",`${t("sto.mineSub")} · ${sz(g.mine)}`)}
      ${row("temp",`${t("sto.tempSub")} · ${sz(g.temp)}`,g.temp?`<button type="button" class="pill" data-act="stoTemp">${t("sto.clean")}</button>`:"")}
      ${row("app",`${t("sto.appNote")} · ${s.app==null?"…":s.app?sz(s.app):t("sto.appNone")}`)}</div>
    <details class="fold"><summary>${t("sto.more")}</summary><p class="small">${t("sto.intro")}${s.total?" "+t("sto.safari",{mb:sz(s.total)}):""}</p><p class="small">${t("sto.tiles")}</p></details></section>
  <section class="card"><span class="label">${t("sto.data",{m:new Date().toLocaleDateString(LANG==="en"?"en-GB":"nl-NL",{month:"long"})})}</span>
    <div class="stobig">${cats.length?(est?"≈ ":"± ")+sz(dsum):"0 kB"}</div>
    <div class="stolist">${cats.length?cats.map(k=>row("d."+k,`${d.c[k][2]?"≈ ":""}${sz(d.c[k][0])} · ${t("sto.nTimes",{n:d.c[k][1]})}`)).join(""):`<p class="small">${t("sto.noData")}</p>`}</div>
    <details class="fold"><summary>${t("sto.how")}</summary><p class="small">${t("sto.dataNote")}</p>${cats.length?`<button class="btn ghost" type="button" data-act="stoData">${t("sto.dataReset")}</button>`:""}</details></section>`;
}
// Venster Opgeslagen banen: alleen de banen (vanaf Kies je baan, of via Opslag en data)
function coursesCard(){
  const list=savedCourses(),tot=list.reduce((a,c)=>a+c.kb,0);
  return`<section class="card"><ul class="courses">${list.length?list.map(c=>`<li><div><b>${esc(c.name)}</b><span class="small">${c.holes} holes · ±${c.kb} kB${c.current?t("sto.inUse"):""}</span></div>
      ${c.current?"":`<button type="button" class="pill" data-forget="${esc(c.id)}">${t("sto.del")}</button>`}</li>`).join(""):`<li><span class="small">${t("sto.none")}</span></li>`}</ul>
    ${list.length?`<div class="small">${t("sto.total",{kb:fmtSize(tot*1024)})}</div>`:""}<p class="small">${t("sto.info")}</p></section>`;
}
// 512 kB → "512 kB", 3,4 MB → "3,4 MB"
const fmtSize=b=>!b?"0 kB":b<1048576?Math.max(1,Math.round(b/1024))+" kB":fmtFix(b/1048576,1)+" MB";
