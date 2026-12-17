/* Mijn Caddy - live.js
   Live: GPS, weer, hoogte en afstanden tot de green. */
"use strict";
/* ================= Live: GPS ================= */
function startGps(){
  if(!Plat.hasGeo()){live.gpsErr="gps.noGeo";render();return;} // gpsErr is een sleutel: in beeld via t()
  if(live.watch!=null)return;
  live.gpsErr=null;
  live.watch=Plat.geoWatch(onPos,err=>{
    live.gpsErr=err.code===1?"gps.denied":"gps.noSignal";
    live.gpsDenied=err.code===1;
    if(live.pos&&!live.gpsLost&&err.code!==1){live.gpsLost=true;toast(t("hdr.gpsLost"),{kind:"warn",sub:t("hdr.gpsLostSub")});}
    if(err.code===1){Plat.geoClear(live.watch);live.watch=null;}
    gpsPill();softRender();
  },gpsOpts());
  gpsPill();
}
// GPS-instellingen: in de besparingsmodus minder vaak en minder precies, behalve tijdens een slag die je meet
const gpsOpts=()=>ui.saver&&!ui.shot?{enableHighAccuracy:false,maximumAge:10000,timeout:30000}:{enableHighAccuracy:true,maximumAge:2000,timeout:25000};
function restartGps(){if(live.watch==null)return;Plat.geoClear(live.watch);live.watch=null;startGps();}
function onPos(p){
  live.pos={lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy,t:Date.now()};
  if(live.gpsErr&&live.gpsLost){live.gpsLost=false;toast(t("hdr.gpsBack"),{kind:"ok"});}
  live.gpsErr=null;gpsPill();
  const before=live.suggest,prompt=live.prompt;
  checkTee();ensureElev();ensureWeather();shotWatch();trailAdd(live.pos); // trail.js: route voor Strava
  // Batterij: het scherm alleen opnieuw tekenen als er voor jou iets verandert (zie needRedraw)
  if(needRedraw(live.pos,live.drawnPos,Date.now(),ui.saver)||live.suggest!==before||live.prompt!==prompt){live.drawnPos={...live.pos};softRender();}
}
// Opnieuw tekenen bij ≥2 m verplaatsing, een duidelijk andere nauwkeurigheid, of na 15 s (zodat "GPS ±x m" klopt)
function needRedraw(p,last,now,saver){
  const m=saver?5:2,s=saver?30000:15000; // besparingsmodus: pas bij 5 m of na 30 s
  if(!last)return true;
  if(dist([p.lat,p.lon],[last.lat,last.lon])>=m)return true;
  if(Math.abs(p.acc-last.acc)>=5)return true;
  return now-last.t>=s;
}
// GPS-knop bovenin: tekst blijft "GPS" (verspringt niet); het bolletje zegt de stand. Grijs = uit, geel knipperend =
// zoeken, groen = gevonden (geel bij meer dan 9 m), rood = fout. Erachter de nauwkeurigheid: ±1 t/m ±9, daarboven 9+, anders –
// (vaste breedte, gpsAccText). Tik = korte melding met de precieze nauwkeurigheid of wat er mis is (gpsInfoToast).
function gpsState(){
  if(live.pos&&Date.now()-live.pos.t<60000)return{k:"ok",t:t("hdr.gpsOk",{m:r(live.pos.acc)})};
  if(live.gpsErr)return{k:"bad",t:t(live.gpsErr)};
  if(live.watch!=null)return{k:"wait",t:t("hdr.gpsWait")};
  return{k:"",t:t("hdr.gpsOff")};
}
// Pure (getest): waarom "Ik sla nu" nog niet kan, als [melding, uitleg] (tekstsleutels); null = het kan.
// Een slag meten kan alleen vanaf je echte plek: GPS moet aan staan en een meting van de laatste minuut hebben.
function goWhy(pos,now,err,watching){
  if(pos&&now-pos.t<60000)return null;
  if(err==="gps.denied")return["gps.denied","go.deniedSub"];
  if(err==="gps.noGeo")return["gps.noGeo","go.noGeoSub"];
  if(pos||err)return["go.stale","go.staleSub"];
  if(watching)return["go.wait","go.waitSub"];
  return["go.off","go.offSub"];
}
// Pure (getest): de korte nauwkeurigheid achter GPS
const gpsAccText=acc=>acc==null||!isFinite(acc)?"–":acc>9.5?"9+":"±"+Math.max(1,Math.round(acc)); // "9+" zonder ±: smaller
function gpsPill(){
  const d=document.getElementById("gpsDot"),b=document.getElementById("gpsBtn"),s=gpsState();
  const acc=s.k==="ok"?live.pos.acc:null;
  d.className="dot"+(s.k==="ok"&&acc>9.5?" wait still":s.k?" "+s.k:"");b.setAttribute("aria-label",s.t);
  const a=document.getElementById("gpsAcc");if(a)a.textContent=gpsAccText(acc);
}
function gpsInfoToast(){const s=gpsState();toast(s.t,{kind:s.k==="bad"?"warn":undefined});}
const me=()=>live.pos?[live.pos.lat,live.pos.lon]:null;

/* ================= Live: weer & hoogte (Open-Meteo) ================= */
async function ensureWeather(force){
  const at=me()||(course&&course.center);
  if(!at)return"none";
  if(live.wxBusy||(!force&&Date.now()-live.wxAt<10*60000))return"skip";
  const before=live.wx&&live.wx.time,pw=live.wx;let out="new";
  live.wxBusy=true;softRender();
  try{
    const res=await fetchT(`${METEO}forecast?latitude=${at[0].toFixed(4)}&longitude=${at[1].toFixed(4)}&current=temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation,weather_code&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m&forecast_hours=6&wind_speed_unit=kmh&timezone=auto`);
    const j=await res.json();const c=j.current;
    live.wx={temp:c.temperature_2m,spd:c.wind_speed_10m,dir:c.wind_direction_10m,gust:c.wind_gusts_10m,time:c.time,code:c.weather_code,mm:c.precipitation,hours:wxHours(j.hourly,c.time)};
    stormCheck(live.wx);wxNoticeCheck(pw);
    live.wxAt=Date.now();live.wxErr=null;
    // Bewaren: zonder internet toont de app het laatste weer, met hoe oud het is
    storeSet(LS+".wx",JSON.stringify({wx:live.wx,at:live.wxAt}),false);
    if(before&&before===c.time)out="same"; // het weerbureau meet eens per kwartier
  }catch(e){live.wxErr="wx.fail";out="err";}
  live.wxBusy=false;live.wxFlash=Date.now();softRender(); // wxFlash: knopje licht even op (view-baan.js wxChip)
  return out;
}
// Hoogteverschil jij ↔ green. In Nederland uit de hoogtekaart AHN (op centimeters nauwkeurig, ahn.js), anders of als dat
// niet lukt uit Open-Meteo (vakken van ±90 m, grover). Beide hoogtes komen altijd uit dezelfde bron, anders klopt het verschil niet.
async function ensureElev(){
  ensureSlope();
  const h=curHole(),p=me();
  if(!h||!p||live.elevBusy)return;
  const gc=greenCenter(h);
  const useAhn=inNL(p)&&inNL(gc)&&typeof DecompressionStream!=="undefined"&&!(live.ahnDown&&Date.now()-live.ahnDown<300000);
  const src=useAhn?"ahn":"meteo";
  if(live.elevSrc!==src){live.elevGreen={};live.elevMeAt=null;}
  const needG=live.elevGreen[ui.hole]==null;
  const needMe=!live.elevMeAt||dist(live.elevMeAt.pt,p)>20&&Date.now()-live.elevMeAt.t>15000;
  if(!needG&&!needMe)return;
  live.elevBusy=true;
  const hole=ui.hole;
  try{
    if(useAhn){
      const gs=slopeCache()[slopeKey(h)];
      const[em,eg]=await Promise.all([needMe?ahnHeight(p):live.elevMe,needG?(gs&&gs.z!=null?gs.z:ahnHeight(gc)):live.elevGreen[hole]]);
      if(em==null||eg==null)throw new Error("geen meting");
      live.elevMe=em;live.elevMeAt={pt:p,t:Date.now()};live.elevGreen[hole]=eg;live.elevSrc="ahn";
    }else{
      const res=await fetchT(`${METEO}elevation?latitude=${p[0].toFixed(5)},${gc[0].toFixed(5)}&longitude=${p[1].toFixed(5)},${gc[1].toFixed(5)}`);
      const j=await res.json();
      if(Array.isArray(j.elevation)){live.elevMe=j.elevation[0];live.elevMeAt={pt:p,t:Date.now()};live.elevGreen[hole]=j.elevation[1];live.elevSrc="meteo";}
    }
  }catch(e){if(useAhn)live.ahnDown=Date.now();} // hoogtekaart lukt even niet: 5 minuten Open-Meteo gebruiken
  live.elevBusy=false;softRender();
}

/* ================= Hole & GPS-afstanden ================= */
const curHole=()=>course&&course.holes.length?course.holes[Math.min(ui.hole,course.holes.length-1)]:null;
const greenCenter=h=>h.gfix?h.gfix:h.green?centroid(h.green):h.line[h.line.length-1];
// Vlag van vandaag: per hole van deze ronde (round.pins[holenummer in de ronde]). Vlaggen staan elke dag ergens anders,
// daarom hoort de plek bij de ronde en niet bij de baan. Een nieuwe ronde begint zonder vlaggen.
const PIN_MAX=60; // verder dan dit van het midden van de green kan de vlag niet staan
const pinAt=i=>round.pins&&round.pins[i]||null;
const pinOf=h=>{const i=course&&course.holes?course.holes.indexOf(h):-1;return i>=0?pinAt(i):null;};
function setPin(i,pt){
  round.pins=round.pins||{};
  if(pt)round.pins[i]=[rd6(pt[0]),rd6(pt[1])];else delete round.pins[i];
  persist();
}
function setHole(i){
  const n=course&&course.holes.length?course.holes.length:round.holes.length;
  ui.hole=Math.max(0,Math.min(n-1,i));live.tap=null;live.greenBall=null;live.greenPinMode=false;live.suggest=null;live.placeGreen=false;live.placeTee=false;live.placePin=false;live.pinMsg=null;
  ui.lie="fairway";ui.shotLie=null;ui.pin="mid";ui.shotClub=null; // nieuwe hole: ligging, vlag en club weer volgens het advies
  const h=curHole();if(h){ui.planLen=r(h.len);ui.planPar=Math.min(5,Math.max(3,h.par));}
  persist();ensureElev();
}
function gpsInfo(){
  const h=curHole(),p=me();if(!h||!p)return null;
  const c=greenCenter(h),dc=dist(p,c),bc=brg(p,c);
  let front=dc,back=dc;
  if(h.green){front=Infinity;back=-Infinity;h.green.forEach(v=>{const a=dist(p,v)*Math.cos((brg(p,v)-bc)*DEG);if(a<front)front=a;if(a>back)back=a;});}
  const pin=pinOf(h);
  // shape: er is een green-vlak. Zonder vlak zijn voor en achter niet bekend (dan gelijk aan midden, niet tonen)
  return{center:dc,front:Math.max(0,front),back,shape:!!(h.green&&h.green.length>2),bearing:bc,far:dc>650,pin:pin?dist(p,pin):null};
}
function checkTee(){
  if(!course)return;const p=me();if(!p)return;
  const cur=curHole();
  if(cur&&dist(p,greenCenter(cur))<40){live.suggest=null;return;}
  // Bij twee keer rond: voorkeur voor de eerstvolgende hole met deze tee
  const cand=course.holes.map((h,i)=>i).filter(i=>i!==ui.hole&&dist(p,course.holes[i].line[0])<30);
  let s=cand.find(i=>i>ui.hole);if(s==null)s=cand.length?cand[0]:null;
  live.suggest=s;
}

// Bij het openen: het laatst bewaarde weer (hooguit 12 uur oud) tonen tot er nieuw weer is
(function loadSavedWx(){const s=storeGet(LS+".wx",null);if(s&&s.wx&&Date.now()-s.at<12*3600000&&!live.wx){live.wx=s.wx;live.wxAt=s.at;}})();

/* ===== Voorheen weather-tap.js (samengevoegd zodat de upload onder 100 bestanden blijft) ===== */
/* Mijn Caddy - weather-tap.js
   Tik op het weerknopje = verversen. Gelukt: het knopje licht op. Een korte melding (toast.js) alleen bij geen nieuwe
   meting, te snel opnieuw of geen verbinding. Minder dan 2 minuten na de vorige keer
   haalt de app niets op (het weerbureau meet maar eens per kwartier). */
const WX_MIN_GAP=2*60000;
// Pure tekst van de melding (getest): wat er gebeurde, en wat je nu weet
function wxToastText(out,wx,ageMin){
  const tm=wx&&wx.time?String(wx.time).slice(11,16):"",ago=Math.round(ageMin);
  const sub=wx?t("wx.wind",{kmh:Math.round(wx.spd)})+(wx.gust>=wx.spd+8?t("wx.gusts",{g:Math.round(wx.gust)}):""):"";
  if(out==="new")return{msg:t("wx.updated"),sub,kind:"ok"};
  if(out==="same")return{msg:t("wx.same"),sub:tm?t("wx.lastAt",{t:tm}):""};
  if(out==="recent")return{msg:t("wx.recent"),sub:ageMin<1?t("wx.justNow"):t("wx.minAgo",{n:ago})};
  if(out==="err")return{msg:t("wx.noConn"),sub:wx?t("wx.fromAgo",{n:ago}):t("wx.none"),kind:"warn"};
  return{msg:t("wx.none"),sub:t("wx.whenLoc")};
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

/* ================= Regen en de komende 4 uur (zelfde aanvraag bij Open-Meteo) ================= */
// Pure (getest): WMO-weercode → soort (icoon): zon, wolk, mist, regen, sneeuw of onweer
function wxKind(code){
  if(code==null)return"cloud";if(code<=1)return"sun";if(code<=3)return"cloud";if(code<=48)return"fog";
  if(code>=95)return"storm";if((code>=71&&code<=77)||code===85||code===86)return"snow";return"rain";
}
// Pure (getest): de 4 hele uren na nu uit het uurrooster van Open-Meteo
function wxHours(hr,now){
  if(!hr||!Array.isArray(hr.time))return[];
  const out=[];hr.time.forEach((t,i)=>{if(t>now&&out.length<4)out.push({t:t.slice(11,16),temp:hr.temperature_2m[i],pp:hr.precipitation_probability[i]??0,mm:hr.precipitation[i]??0,code:hr.weather_code[i],spd:hr.wind_speed_10m[i],gust:hr.wind_gusts_10m[i],dir:hr.wind_direction_10m[i]});});
  return out;
}
const wetHour=h=>h.pp>=50||h.mm>=0.3||wxKind(h.code)==="storm";
const wetNow=w=>!!w&&((w.mm||0)>=0.1||["rain","snow","storm"].includes(wxKind(w.code)));
// Pure (getest): één zin over droog of nat, voor bovenaan het weervenster
function wxSummary(w){
  const hs=(w&&w.hours)||[];if(!hs.length)return t(wetNow(w)?"wx.rainNow":"wx.dryNow");
  const st=hs.find(h=>wxKind(h.code)==="storm");if(st)return t("wx.stormAt",{t:st.t});
  if(wetNow(w)){const d=hs.find(h=>h.pp<30&&h.mm<0.1);return d?t("wx.rainDryAt",{t:d.t}):t("wx.rain4h");}
  const wet=hs.find(wetHour);if(wet)return t("wx.dryRainAt",{t:wet.t,p:r(wet.pp)});
  const mx=Math.max(...hs.map(h=>h.pp));return mx>=30?t("wx.dryShower",{p:r(mx)}):t("wx.dry4h");
}
// Druppeltje op het weerknopje: het regent nu of het komende uur waarschijnlijk wel
const rainSoon=w=>!!w&&(wetNow(w)||!!(w.hours&&w.hours[0]&&wetHour(w.hours[0])));
// Pure (getest): bolletje bij de weerknop. null = droog (geen bolletje), "light" = 1 druppel, "heavy" = 3 druppels
// (harde regen: WMO-code 65/67/82 of vanaf 2 mm in het komende uur), "storm" = bliksem (onweer nu of binnen een uur)
const HEAVY_CODES=[65,67,82];
function rainKind(w){
  if(!rainSoon(w))return null;
  const h=(w.hours&&w.hours[0])||{};
  if(wxKind(w.code)==="storm"||(h.code!=null&&wxKind(h.code)==="storm"))return"storm";
  return HEAVY_CODES.includes(w.code)||HEAVY_CODES.includes(h.code)||Math.max(w.mm||0,h.mm||0)>=2?"heavy":"light";
}
/* Weermelding tijdens een ronde (3.23.0): regen in het komende uur (één keer per bui) of flink andere wind
   (10 km/u sterker/zwakker, of 45° gedraaid bij 10+ km/u) t.o.v. de laatste melding. Hooguit één per 30 min;
   onweer (stormCheck) gaat altijd voor. Geen extra weersverzoeken: alleen bij de gewone update. wxNotice is puur (getest). */
function wxNotice(prev,w,base){
  if(!w)return null;const h=(w.hours||[])[0];
  if(!wetNow(w)&&h&&wetHour(h)&&!(prev&&rainSoon(prev)))return{k:"rain",t:h.t};
  if(base&&w.spd!=null){const turn=Math.abs(((w.dir-base.dir)%360+540)%360-180),up=w.spd-base.spd;
    if(Math.abs(up)>=10||(turn>=45&&Math.max(w.spd,base.spd)>=10))return{k:"wind",spd:Math.round(w.spd),was:Math.round(base.spd),turn:turn>=45};}
  return null;
}
function wxNoticeCheck(prev){
  const w=live.wx;if(!w||typeof roundRunning!=="function"||!roundRunning()){live.wxBase=null;return;}
  if(!live.wxBase){live.wxBase={spd:w.spd,dir:w.dir};}
  const n=wxNotice(prev,w,live.wxBase);if(!n)return;
  if(n.k==="wind")live.wxBase={spd:w.spd,dir:w.dir};
  if(Date.now()-(live.wxSaidAt||0)<30*60000)return;live.wxSaidAt=Date.now();
  toast(n.k==="rain"?t("wx.rainSoon",{t:n.t}):t(n.turn?"wx.windTurn":"wx.windUp",{spd:n.spd,was:n.was}),{kind:"warn",sub:t(n.k==="rain"?"wx.rainSub":"wx.windSub")});
}
// Onweer in de komende 4 uur: één keer per verwachting een duidelijke melding
function stormCheck(w){
  const st=(w.hours||[]).find(h=>wxKind(h.code)==="storm")||(wxKind(w.code)==="storm"?{t:"nu"}:null);
  if(!st||live.stormSaid===st.t)return;live.stormSaid=st.t;
  toast(st.t==="nu"?t("wx.stormHere"):t("wx.stormAt",{t:st.t}),{kind:"warn",sub:t("wx.stormSub")});
}
