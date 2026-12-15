/* Mijn Caddy - platform.js
   Eén plek voor alles wat per apparaat verschilt: GPS, voorlezen, delen, kopiëren, scherm aan houden, opslag,
   internet en herladen. De rest van de app praat alleen met Plat, nooit rechtstreeks met de browser.
   Nu: de functies van Safari (web). Straks in de echte app (Capacitor): Plat.use({...}) vervangt alleen de onderdelen
   waarvoor de iPhone iets beters heeft (GPS met het scherm uit, offline spraak, echte opslag); de rest blijft gelijk.
   Posities hebben altijd de vorm van de browser: {coords:{latitude,longitude,accuracy}}, fouten {code} (1 = geen toestemming). */
"use strict";
const Plat={
  // Draaien we in de echte app (Capacitor) of in Safari?
  isApp:()=>!!(window.Capacitor&&typeof Capacitor.isNativePlatform==="function"&&Capacitor.isNativePlatform()),
  // Vanaf het beginscherm geopend (webapp) of als echte app
  standalone:()=>Plat.isApp()||!!(window.matchMedia&&matchMedia("(display-mode: standalone)").matches),
  // GPS
  hasGeo:()=>"geolocation" in navigator,
  geoWatch:(ok,no,opts)=>navigator.geolocation.watchPosition(ok,no,opts),
  geoClear:id=>{if(id!=null)navigator.geolocation.clearWatch(id);},
  geoOnce:opts=>new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(ok,no,opts)),
  // Voorlezen (spraak van de iPhone zelf, werkt zonder internet)
  canSpeak:()=>"speechSynthesis" in window&&typeof SpeechSynthesisUtterance!=="undefined",
  speak:(text,voice)=>{
    const ss=window.speechSynthesis;ss.cancel();
    const u=new SpeechSynthesisUtterance(text);u.lang=voice;u.rate=1;
    const lc=voice.slice(0,2).toLowerCase(),v=ss.getVoices().find(x=>String(x.lang).toLowerCase().startsWith(lc));if(v)u.voice=v; // stem in de taal van de app
    ss.speak(u);
  },
  // Delen via het deelmenu; bestanden alleen als het apparaat dat kan
  canShare:()=>!!navigator.share,
  canShareFile:f=>!!(f&&navigator.canShare&&navigator.canShare({files:[f]})),
  share:data=>navigator.share(data),
  // Kopiëren naar het klembord (Promise; mislukt = catch)
  copy:text=>navigator.clipboard.writeText(text),
  // Scherm aan houden: geeft een slot terug met release()
  canWake:()=>"wakeLock" in navigator,
  wakeOn:()=>navigator.wakeLock.request("screen"),
  // Opslag op dit apparaat (zelfde vorm als localStorage: getItem, setItem, removeItem, key, length)
  store:()=>localStorage,
  online:()=>navigator.onLine!==false,
  reload:()=>location.reload(),
  // Straks in de app: alleen de genoemde onderdelen vervangen, bijv. Plat.use({geoWatch:…, geoClear:…})
  use:parts=>Object.assign(Plat,parts)
};

/* ===== Fase 4: de echte app (Capacitor) =====
   platNative(Capacitor) geeft de onderdelen terug die de app beter kan, alleen voor plug-ins die echt aanwezig zijn
   (zie README › Van website naar app). In Safari is er geen Capacitor en verandert er niets. Pure functie: getest met
   nep-plug-ins in tests-features.js. */
const WEB_URL="https://rrmse7en.github.io/caddy/"; // de website; de inloglink in de mail moet hierheen (Firebase kent capacitor://localhost niet)
function platNative(cap){
  const P=(cap&&cap.Plugins)||{},parts={};
  // GPS ook met het scherm uit (@capacitor-community/background-geolocation). Zelfde vorm als de browser.
  const BG=P.BackgroundGeolocation;
  if(BG&&BG.addWatcher){
    parts.geoWatch=(ok,no,opts)=>{const h={id:null,dead:false};
      Promise.resolve(BG.addWatcher({backgroundTitle:"Mijn Caddy",backgroundMessage:"Afstanden en je route tijdens de ronde.",requestPermissions:true,stale:false,
        distanceFilter:opts&&opts.enableHighAccuracy===false?5:2},(loc,err)=>{
          if(err){no({code:err.code==="NOT_AUTHORIZED"?1:2,message:String(err.message||"")});return;}
          if(loc)ok({coords:{latitude:loc.latitude,longitude:loc.longitude,accuracy:loc.accuracy,altitude:loc.altitude??null},timestamp:loc.time||Date.now()});
        })).then(id=>{h.id=id;if(h.dead)BG.removeWatcher({id});}).catch(e=>no({code:2,message:String(e&&e.message||e)}));
      return h;};
    parts.geoClear=h=>{if(!h)return;h.dead=true;if(h.id!=null)BG.removeWatcher({id:h.id});};
  }
  // Voorlezen met de stemmen van de iPhone, ook op slot (@capacitor-community/text-to-speech)
  const TTS=P.TextToSpeech;
  if(TTS&&TTS.speak){parts.canSpeak=()=>true;parts.speak=(text,voice)=>{Promise.resolve(TTS.stop&&TTS.stop()).catch(()=>{}).then(()=>TTS.speak({text,lang:voice,rate:1})).catch(()=>{});};}
  // Delen via het deelmenu (@capacitor/share); een bestand (GPX) eerst in de cache zetten (@capacitor/filesystem)
  const SH=P.Share,FS=P.Filesystem;
  if(SH&&SH.share){
    parts.canShare=()=>true;parts.canShareFile=f=>!!(f&&FS&&FS.writeFile);
    parts.share=async d=>{
      if(d.files&&d.files[0]){const f=d.files[0],w=await FS.writeFile({path:f.name,data:await f.text(),directory:"CACHE",encoding:"utf8"});return SH.share({title:d.title,files:[w.uri]});}
      return SH.share({title:d.title,text:d.text,url:d.url});
    };
  }
  // Klembord (@capacitor/clipboard) en scherm aan houden (@capacitor-community/keep-awake)
  if(P.Clipboard&&P.Clipboard.write)parts.copy=text=>P.Clipboard.write({string:text});
  const KA=P.KeepAwake;
  if(KA&&KA.keepAwake){parts.canWake=()=>true;parts.wakeOn=()=>Promise.resolve(KA.keepAwake()).then(()=>({release:()=>KA.allowSleep()}));}
  // Opslag: localStorage blijft (snel en direct), maar alles gaat ook naar Preferences (@capacitor/preferences),
  // dat iOS nooit opruimt. Bij het opstarten zet platRestore het terug als localStorage leeg is.
  const PR=P.Preferences;
  if(PR&&PR.set){
    const ls=localStorage;
    parts.store=()=>({getItem:k=>ls.getItem(k),key:i=>ls.key(i),get length(){return ls.length;},
      setItem:(k,v)=>{ls.setItem(k,v);PR.set({key:k,value:String(v)}).catch(()=>{});},
      removeItem:k=>{ls.removeItem(k);PR.remove({key:k}).catch(()=>{});}});
  }
  return parts;
}
// Pure (getest): moet de app de reservekopie terugzetten? Alleen als hier niets van de app staat en daar wel.
const platNeedsRestore=(lsKeys,prefKeys,prefix)=>!lsKeys.some(k=>k.startsWith(prefix))&&prefKeys.some(k=>k.startsWith(prefix));
async function platRestore(PR){
  try{const {keys}=await PR.keys(),lk=[];for(let i=0;i<localStorage.length;i++)lk.push(localStorage.key(i));
    if(!platNeedsRestore(lk,keys,"caddy."))return;
    for(const k of keys){const {value}=await PR.get({key:k});if(value!=null)localStorage.setItem(k,value);}
    location.reload(); // één keer opnieuw starten met de teruggezette gegevens
  }catch(e){}
}
if(Plat.isApp()){Plat.use(platNative(window.Capacitor));const PR=window.Capacitor.Plugins&&window.Capacitor.Plugins.Preferences;if(PR&&PR.keys)platRestore(PR);}
