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
function savedCourses(){
  return storeKeys().filter(k=>k.startsWith(LS+".c8.")).map(k=>{
    const raw=storeLS().getItem(k)||"";let d=null;try{d=JSON.parse(raw);}catch(e){}
    const id=k.slice((LS+".c8.").length),slope=(storeLS().getItem(LS+".slope."+id)||"").length;
    return{key:k,id,name:d&&d.name?String(d.name):"Onbekende baan",holes:d&&Array.isArray(d.allHoles)?d.allHoles.length:0,
      kb:Math.round((raw.length+slope)*2/1024),current:!!course&&id===course.type+course.id};
  }).sort((a,b)=>b.current-a.current||a.name.localeCompare(b.name,"nl"));
}
// Baan van dit apparaat verwijderen. Rondes en jouw tee/green-aanpassingen blijven bewaard.
function forgetCourse(id){if(course&&id===course.type+course.id)return false;storeDel(LS+".c8."+id);storeDel(LS+".slope."+id);return true;}
// Ruwe schatting van de gebruikte ruimte (tekens × 2 bytes), voor de uitleg op het scherm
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
