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
