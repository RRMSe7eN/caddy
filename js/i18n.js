/* Mijn Caddy - i18n.js
   Meertaligheid zonder framework. De teksten staan per taal in één woordenboek (lang-nl.js, lang-en.js) met
   dezelfde sleutels; in de code staat t('sleutel', {plaatshouders}). Nederlands is de standaard en de terugval.
   Een taal toevoegen: één regel in LANGS (bundled:false) en een woordenboek lang-xx.js (zelfde sleutels); zie LANGS.
   - t('baan.nextTee', {hole:2, m:33}) → "Volgende tee (hole 2) · 33 m" / "Next tee (hole 2) · 33 m"
   - meervoud: in het woordenboek {one:"…", other:"…"}, gekozen met {n} via Intl.PluralRules
   - getallen en datums via Intl in de opmaak van de taal (18,4 / 18.4); opgeslagen waarden blijven getallen
   - ontbreekt een tekst: Nederlands tonen, sleutel één keer melden in de console en in I18N_MISSING */
"use strict";
// Talen. name = de naam in die taal zelf (zo vind je hem altijd in de lijst). bundled = woordenboek staat in index.html
// en is er altijd; anders wordt js/lang-xx.js pas geladen als je die taal kiest (langLoad). Zet zo'n bestand dan ook als
// <link rel="prefetch" href="js/lang-xx.js?v=…"> in index.html, zodat de service worker het bewaart (werkt offline).
const LANGS={
  nl:{name:"Nederlands",locale:"nl-NL",voice:"nl-NL",bundled:true},
  en:{name:"English",locale:"en-GB",voice:"en-GB",bundled:true}
};
const LANG_DEFAULT="nl",LANG_FALLBACK="en"; // ontbreekt een tekst: eerst Engels (voor elke andere taal), dan Nederlands
const I18N={};              // I18N.nl / I18N.en: gevuld door de woordenboeken
const I18N_MISSING=new Set(); // "en:sleutel" van teksten die ontbraken (testpagina toont ze)
let LANG=LANG_DEFAULT;
const langKey=()=>"caddy.v2.lang";
const langInfo=()=>LANGS[LANG]||LANGS[LANG_DEFAULT];

function i18nMissing(lang,key){
  const k=lang+":"+key;if(I18N_MISSING.has(k))return;I18N_MISSING.add(k);
  if(typeof console!=="undefined")console.warn("[i18n] ontbrekende tekst ("+lang+"): "+key);
}
const pluralRules={};
const pluralCat=n=>{const l=langInfo().locale;try{return(pluralRules[l]=pluralRules[l]||new Intl.PluralRules(l)).select(+n);}catch(e){return +n===1?"one":"other";}};
// Een plaatshouder invullen: getallen in de opmaak van de taal, al het andere als tekst (HTML-veilig maken doet de aanroeper)
const i18nVar=v=>typeof v==="number"?fmtNum(v):String(v);

// Pure (getest): tekst opzoeken in een taal, met terugval naar Engels en dan Nederlands. Nooit de sleutel zelf of een lege tekst.
function tIn(lang,key,vars){
  const dict=I18N[lang]||{},base=I18N[LANG_DEFAULT]||{};
  let s=dict[key];
  if(s==null){if(lang!==LANG_DEFAULT)i18nMissing(lang,key);s=lang!==LANG_FALLBACK&&lang!==LANG_DEFAULT&&I18N[LANG_FALLBACK]?I18N[LANG_FALLBACK][key]:null;if(s==null)s=base[key];}
  if(s==null){i18nMissing(LANG_DEFAULT,key);return"…";}
  if(typeof s==="object"){const n=vars&&vars.n!=null?vars.n:0;s=s[pluralCat(n)]!=null?s[pluralCat(n)]:s.other;}
  return String(s).replace(/\{(\w+)\}/g,(m,k)=>vars&&vars[k]!=null?i18nVar(vars[k]):m);
}
const t=(key,vars)=>tIn(LANG,key,vars);
// Clubnaam in beeld: opgeslagen blijft de Nederlandse standaardnaam ("5-ijzer", "3-hout", "Hybride 4"), de weergave
// volgt de taal ("5-iron", "3-wood", "Hybrid 4"). Eigen namen (Driver, PW, "Mijn chipper") blijven zoals ze zijn.
const CLUB_RX=[[/^(\d)-ijzer$/i,"club.iron"],[/^(\d)-hout$/i,"club.wood"],[/^hybride (\d)$/i,"club.hybrid"]];
// Melding die als [sleutel, {plaatshouders}] is bewaard pas bij het tonen vertalen (taal wisselen gaat mee); oude tekst blijft tekst
const msgText=m=>Array.isArray(m)?t(m[0],m[1]):String(m==null?"":m);
const clubLbl=n=>{n=String(n==null?"":n);for(const[rx,k]of CLUB_RX){const m=n.trim().match(rx);if(m)return t(k,{d:m[1]});}return n;};

// Getallen: zonder duizendtalpunt (zoals de app altijd deed), hooguit d decimalen
const numFmts={};
function fmtNum(v,d){
  if(v==null||v==="")return"";const n=+v;if(!isFinite(n))return String(v);
  const l=langInfo().locale,k=l+"|"+(d==null?6:d);
  try{return(numFmts[k]=numFmts[k]||new Intl.NumberFormat(l,{maximumFractionDigits:d==null?6:d,useGrouping:false})).format(n);}
  catch(e){return String(n);}
}
// Vast aantal decimalen (zoals toFixed), met komma of punt volgens de taal: fmtFix(2,1) → "2,0" / "2.0"
const fmtFix=(v,d)=>{const n=+v;if(!isFinite(n))return"";const s=n.toFixed(d);return langInfo().locale.startsWith("nl")?s.replace(".",","):s;};
// Datum en tijd in de taal van de app (opts zoals bij toLocaleString)
const fmtDate=(at,opts)=>{try{return new Date(at).toLocaleString(langInfo().locale,opts);}catch(e){return"";}};
const fmtDayTime=at=>fmtDate(at,{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
// Opgeslagen datum "2026-12-15" in beeld: nl 15-12(-2026), en 15/12(/2026). Middag, zodat de tijdzone de dag niet verschuift
const fmtYmd=(d,year)=>{const p=String(d).split("-");if(p.length!==3)return String(d);
  return fmtDate(new Date(+p[0],+p[1]-1,+p[2],12),year?{day:"2-digit",month:"2-digit",year:"numeric"}:{day:"2-digit",month:"2-digit"});};

// Vaste teksten in index.html: data-i18n (tekst), data-i18n-aria (aria-label), data-i18n-title (title)
function applyStaticText(root){
  if(typeof document==="undefined")return;
  document.documentElement.lang=LANG;document.title=t("app.name");
  (root||document).querySelectorAll("[data-i18n]").forEach(e=>{e.textContent=t(e.dataset.i18n);});
  (root||document).querySelectorAll("[data-i18n-aria]").forEach(e=>{e.setAttribute("aria-label",t(e.dataset.i18nAria));});
  (root||document).querySelectorAll("[data-i18n-title]").forEach(e=>{e.setAttribute("title",t(e.dataset.i18nTitle));});
}
// Pure (getest): taal van het apparaat die de app kent (navigator.languages, bijv. ["de-DE","en"]), anders null
function langFromDevice(list){for(const x of list||[]){const c=String(x||"").slice(0,2).toLowerCase();if(LANGS[c])return c;}return null;}
// Woordenboek van een taal die niet in index.html staat ophalen (bewaard door de service worker, dus ook offline)
function langLoad(l){
  if(I18N[l])return Promise.resolve(true);
  if(typeof document==="undefined"||!LANGS[l])return Promise.resolve(false);
  return new Promise(ok=>{const s=document.createElement("script");s.src=`js/lang-${l}.js?v=${typeof APP_VERSION!=="undefined"?APP_VERSION:""}`;
    s.onload=()=>ok(!!I18N[l]);s.onerror=()=>ok(false);document.head.appendChild(s);});
}
// Bij het starten (main.js): de bewaarde keuze. Eerste keer (nog niets bewaard): de taal van je iPhone, anders Nederlands.
function loadLang(){
  let l=null,fresh=false;
  try{const st=storeLS();l=st.getItem(langKey());fresh=!l&&![...Array(st.length)].some((_,i)=>/^caddy\./.test(st.key(i)||""));}catch(e){}
  if(!l&&fresh&&typeof navigator!=="undefined"){l=langFromDevice(navigator.languages||[navigator.language]);if(l)storeSet(langKey(),l,false);} // bewaren, zodat de volgende start dezelfde taal heeft; bestaande gebruikers houden Nederlands
  LANG=LANGS[l]&&I18N[l]?l:LANG_DEFAULT;applyStaticText();
  if(LANGS[l]&&!I18N[l])langLoad(l).then(okk=>{if(okk){LANG=l;applyStaticText();if(typeof render==="function")render();}}); // niet ingebouwd: even Nederlands, dan je taal
}
// Taal wisselen: bewaren, vaste teksten en het hele scherm opnieuw. Ronde, hole, club, kaart en GPS blijven staan.
// Een taal die nog niet geladen is: eerst ophalen (lukt dat niet, bijv. zonder internet, dan een melding)
function setLang(l){
  if(!LANGS[l]||l===LANG)return false;
  if(!I18N[l]){langLoad(l).then(okk=>{if(okk)setLang(l);else if(typeof toast==="function")toast(t("set.langFail"),{kind:"warn"});});return false;}
  LANG=l;storeSet(langKey(),l,false);applyStaticText();
  if(typeof gpsPill==="function")gpsPill();
  if(typeof wakeShow==="function"&&typeof wb!=="undefined"&&wb)wakeShow(wb.getAttribute("aria-pressed")==="true");
  if(typeof render==="function")render();
  if(typeof toast==="function")toast(t("set.langSet"),{kind:"ok"});
  return true;
}

// Hulpmiddel bij het vertalen (alleen voor de ontwikkelaar, via de console): zichtbare tekst met Nederlandse woorden
const NL_WORDS=/\b(de|het|een|je|jij|jouw|van|niet|naar|voor|met|deze|zijn|wordt|nog|geen|ook|als|bij|op de|tik|kies|baan|ronde|tas|slagen|holes van|afstand)\b/i;
function i18nScan(){
  const out=new Set(),w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let n=w.nextNode();n;n=w.nextNode()){
    const s=n.nodeValue.trim(),el=n.parentElement;
    if(!s||!el||el.closest("script,style,.no-i18n")||!el.offsetParent)continue;
    if(NL_WORDS.test(s))out.add(s.slice(0,80));
  }
  document.querySelectorAll("[aria-label],[title],[placeholder]").forEach(e=>{if(!e.offsetParent)return;
    ["aria-label","title","placeholder"].forEach(a=>{const v=e.getAttribute(a);if(v&&NL_WORDS.test(v))out.add("["+a+"] "+v.slice(0,70));});});
  return[...out];
}
