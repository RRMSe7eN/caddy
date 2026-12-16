/* Mijn Caddy - plan.js
   Ronde plannen (3.15.0): baan, datum en tee-tijd. Op Baan staat dan de kaart "Je volgende ronde" met de weersverwachting
   vanaf je tee-tijd (Open-Meteo), wat je aantrekt en welke clubs je meeneemt bij die wind (bagAdvice(wx) in bag.js).
   Hoe ver vooruit: meer dan 7 dagen = nog niets (te onzeker), 3–7 dagen = grof per dag, minder dan 3 dagen = per uur, 4 uur lang.
   Ook "Alleen bekijken": de baan bekijken zonder ronde. Geen route, geen scores, geen "Is je bal hier?", niets bij Eerdere rondes. Plus de opschoonknoppen van Opslag en data. */
"use strict";
const PLAN={MAX_DAYS:14,HOURLY_DAYS:3,DAILY_DAYS:7,FAR_M:2000,HEAD_KMH:8};
const pad2=n=>String(n).padStart(2,"0");
const localDay=ms=>{const d=new Date(ms);return`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;};
const hhmm=ms=>{const d=new Date(ms);return`${pad2(d.getHours())}:${pad2(d.getMinutes())}`;};
const dayLbl=ms=>new Date(ms).toLocaleDateString(LANG==="nl"?"nl-NL":LANG,{weekday:"short",day:"numeric",month:"short"});
const planSame=(a,b)=>!!a&&!!b&&a.type===b.type&&String(a.id)===String(b.id);
// Pure (getest): welke verwachting past bij hoe ver weg de tee-tijd is? past = 3 uur na de tee-tijd voorbij
function planMode(at,now){
  const d=(at-now)/864e5;
  return at<now-3*36e5?"past":d<=PLAN.HOURLY_DAYS?"hourly":d<=PLAN.DAILY_DAYS?"daily":"far";
}
// Pure (getest): de uren van de tee-tijd tot 4 uur later uit Open-Meteo hourly (tijden in de tijdzone van de baan)
function planHours(hr,at){
  if(!hr||!Array.isArray(hr.time))return[];
  const i=hr.time.indexOf(`${localDay(at)}T${pad2(new Date(at).getHours())}:00`);if(i<0)return[];
  const out=[];for(let k=i;k<Math.min(hr.time.length,i+5);k++)out.push({t:hr.time[k].slice(11,16),temp:hr.temperature_2m[k],pp:hr.precipitation_probability[k]??0,
    mm:hr.precipitation[k]??0,code:hr.weather_code[k],spd:hr.wind_speed_10m[k],gust:hr.wind_gusts_10m[k],dir:hr.wind_direction_10m[k]});
  return out;
}
// Pure (getest): samenvatting voor kleding en clubs. Per uur: kouder/warmer/natter van die 4 uur. Per dag: de dagwaarden.
function planSum(hours,day){
  if(hours&&hours.length){const v=k=>hours.map(h=>+h[k]||0),avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
    return{tmin:Math.min(...v("temp")),tmax:Math.max(...v("temp")),temp:avg(v("temp")),pp:Math.max(...v("pp")),spd:avg(v("spd")),gust:Math.max(...v("gust")),dir:hours[0].dir,
      storm:hours.some(h=>wxKind(h.code)==="storm"),sun:hours.every(h=>wxKind(h.code)==="sun")};}
  if(!day||!Array.isArray(day.time)||!day.time.length)return null;
  const g=k=>day[k]?day[k][0]:null;
  return{tmin:g("temperature_2m_min"),tmax:g("temperature_2m_max"),temp:(g("temperature_2m_min")+g("temperature_2m_max"))/2,pp:g("precipitation_probability_max")||0,
    spd:g("wind_speed_10m_max")||0,gust:g("wind_gusts_10m_max")||0,dir:g("wind_direction_10m_dominant")||0,storm:wxKind(g("weather_code"))==="storm",sun:wxKind(g("weather_code"))==="sun"};
}
// Pure (getest): kledingadvies als tekstsleutels (pw.*), eenvoudige vaste regels
function planWear(s){
  if(!s)return[];const out=[];
  if(s.storm)out.push("pw.storm");
  if(s.tmin<8)out.push("pw.cold");else if(s.tmin<15)out.push("pw.cool");
  if(s.tmax>=24||(s.sun&&s.tmax>=20))out.push("pw.sun");
  if(s.pp>=40)out.push("pw.rain");
  if(s.spd>=30||s.gust>=45)out.push("pw.wind");
  return out.length?out:["pw.fine"];
}
// Pure (getest): op hoeveel holes heb je tegenwind, en welke hole speelt het langst? (bag.js holeWindPct)
function planWindInfo(holes,wx){
  if(!wx||!holes||!holes.length)return{n:0,worst:null};
  let n=0,worst=null;holes.forEach((h,i)=>{if(!h.line||h.line.length<2||!h.len)return;
    if(windParts(wx,brg(h.line[0],h.line[h.line.length-1])).head>=PLAN.HEAD_KMH)n++;
    const eff=Math.round(h.len*(1+holeWindPct(h,wx)));if(!worst||eff>worst.m)worst={no:h.lap===2?(course&&course.startPos||1)+i:h.no,m:eff};});
  return{n,worst};
}
const planKey=p=>p?`${p.c.type}${p.c.id}@${localDay(p.at)}`:"";
// De samenvatting van de geplande ronde, als het weer er al is (ook gebruikt door het tasadvies in view-tas.js)
function planSumNow(){
  const p=ui.plan,w=live.planWx;if(!p||!w||w.key!==planKey(p)||w.err)return null;
  const mode=planMode(p.at,Date.now());if(mode!=="hourly"&&mode!=="daily")return null;
  return planSum(mode==="hourly"?planHours(w.hourly,p.at):null,w.daily);
}
const planWxOf=s=>s?{spd:s.spd,dir:s.dir,temp:s.temp}:null;
// Weer ophalen: kort voor de ronde elk uur opnieuw, verder weg hooguit elke 3 uur. Alleen als je ernaar kijkt.
async function planWx(force){
  const p=ui.plan;if(!p||!p.c||!p.c.center)return;
  const mode=planMode(p.at,Date.now());if(mode!=="hourly"&&mode!=="daily")return;
  const w=live.planWx,fresh=w&&w.key===planKey(p)&&Date.now()-w.got<(w.err?5*6e4:mode==="hourly"?36e5:3*36e5); // mislukt: na 5 minuten pas opnieuw
  if(live.planBusy||(fresh&&!force))return;
  live.planBusy=true;const day=localDay(p.at),c=p.c.center;
  try{const res=await fetchT(`${METEO}forecast?latitude=${(+c[0]).toFixed(4)}&longitude=${(+c[1]).toFixed(4)}&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m&daily=temperature_2m_min,temperature_2m_max,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,weather_code&start_date=${day}&end_date=${day}&wind_speed_unit=kmh&timezone=auto`);
    const j=await res.json();if(!j.hourly)throw new Error("geen weer");
    live.planWx={key:planKey(p),got:Date.now(),hourly:j.hourly,daily:j.daily};}
  catch(e){live.planWx={key:planKey(p),got:Date.now(),err:true};}
  live.planBusy=false;render();
}
// Kaart "Je volgende ronde" op Baan (boven Kies je baan, of boven de start van een ronde)
function planCard(){
  const p=ui.plan;if(!p||!p.c)return"";
  const now=Date.now(),mode=planMode(p.at,now);if(mode==="past"){ui.plan=null;persist();return"";}
  setTimeout(()=>planWx(),0);
  const w=live.planWx&&live.planWx.key===planKey(p)?live.planWx:null,here=course&&planSame(course,p.c);
  let wx="";
  if(mode==="far")wx=`<div class="small">${t("rp.far",{date:esc(dayLbl(p.at-PLAN.DAILY_DAYS*864e5))})}</div>`;
  else if(!w||live.planBusy&&!w.hourly)wx=`<div class="small">${t(w&&w.err?"rp.fail":"rp.loading")}</div>`;
  else if(w.err)wx=`<div class="small">${t("rp.fail")}</div>`;
  else{const hs=mode==="hourly"?planHours(w.hourly,p.at):[],s=planSum(hs,w.daily);
    wx=hs.length?`<div class="label">${t("rp.hourly")}</div><table class="wxtab"><thead><tr><th></th><th></th><th>${t("wx.colRain")}</th><th>${t("wx.colWind")}</th><th>${t("wx.colTemp")}</th></tr></thead><tbody>${hs.map((h,i)=>wxRow(h.t,h,i===0)).join("")}</tbody></table>`
      :s?`<div class="label">${t("rp.daily")}</div><div>${t("rp.dayLine",{min:Math.round(s.tmin),max:Math.round(s.tmax),pp:Math.round(s.pp),spd:Math.round(s.spd)})}</div>`:"";
    if(s){wx+=`<div class="label">${t("rp.wear")}</div><ul class="tips">${planWear(s).map(k=>`<li><span>${t(k)}</span></li>`).join("")}</ul>`;
      if(here)wx+=planBagHtml(s);}
    wx+=`<div class="small">${t("rp.updated",{at:hhmm(w.got)})}</div>`;}
  const btn=here?(course.picked===false?`<button class="btn ghost" type="button" data-act="viewStart">${t("rp.view")}</button>`:"")
    :`<button class="btn ghost" type="button" data-act="planGo">${t("rp.goCourse")}</button>`;
  return`<section class="card plancard"><span class="label">${t("rp.title")}</span>
    <div><b>${esc(p.c.name)}</b></div><div class="small">${esc(dayLbl(p.at))} · ${hhmm(p.at)}</div>
    ${wx}<div class="row">${btn}${here?`<button class="btn ghost" type="button" data-panel="plan">${t("rp.edit")}</button>`:""}<button class="btn ghost" type="button" data-act="planDel">${t("rp.del")}</button></div></section>`;
}
// Clubs bij deze wind: wat komt erbij of kan thuisblijven ten opzichte van het gewone tasadvies
function planBagHtml(s){
  const wx=planWxOf(s),a0=bagAdvice(),a1=bagAdvice(wx);if(!a0||!a1)return"";
  const wi=planWindInfo(course.holes&&course.holes.length?course.holes:selectedHoles(),wx);
  const extra=a1.take.filter(x=>!a0.keepIds.has(x.c.id)),less=a0.take.filter(x=>!a1.keepIds.has(x.c.id));
  const L=[wi.n?t("rp.windHead",{n:wi.n,spd:Math.round(s.spd),dir:COMPASS[Math.round(s.dir/45)%8]}):extra.length||less.length?t("rp.tempHead",{temp:Math.round(s.temp)}):t("rp.windNone")];
  if(wi.n&&wi.worst)L.push(t("rp.longest",{no:esc(wi.worst.no),m:wi.worst.m}));
  extra.forEach(x=>L.push(t("rp.extra",{club:clubLbl(x.c.name),why:x.why})));
  less.forEach(x=>L.push(t("rp.less",{club:clubLbl(x.c.name)})));
  return`<div class="label">${t("rp.bag")}</div><ul class="tips">${L.map(l=>`<li><span>${esc(l)}</span></li>`).join("")}</ul>`;
}
// Venster Ronde plannen: datum (vandaag t/m 14 dagen) en tee-tijd, voor de baan die nu open is
function planBody(){
  if(!course)return`<div class="small">${t("rp.noCourse")}</div>`;
  const p=ui.plan&&planSame(ui.plan.c,course)?ui.plan:null,now=new Date();
  const sel=p?localDay(p.at):localDay(Date.now()+864e5);
  const opts=Array.from({length:PLAN.MAX_DAYS+1},(_,i)=>{const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i),v=localDay(d.getTime());
    return`<option value="${v}"${v===sel?" selected":""}>${i===0?t("rp.today"):i===1?t("rp.tomorrow"):esc(dayLbl(d.getTime()))}</option>`;}).join("");
  return`<div class="small">${t("rp.intro",{course:esc(course.name)})}</div>
    <div class="row"><label class="field"><span class="label">${t("rp.date")}</span><select id="planDate">${opts}</select></label>
    <label class="field"><span class="label">${t("rp.time")}</span><input id="planTime" type="time" step="300" value="${p?hhmm(p.at):"10:00"}"></label></div>
    <button class="btn wide" type="button" data-act="planSave">${t("rp.save")}</button>
    <p class="small">${t("rp.privacy")}</p>`;
}
// Bovenin het kaartscherm bij Alleen bekijken: één tik = echte ronde starten
const viewPill=()=>ui.viewOnly&&course&&course.picked?`<button type="button" class="backpill viewpill" data-act="viewGo" aria-label="${t("vo.pillAria")}">👁 ${t("vo.pill")}</button>`:"";
// Ver van de baan (meer dan 2 km, met GPS)? Dan eerst vragen bij Ronde starten
function farFromCourse(){
  const p=typeof me==="function"?me():null;if(!p||!course||!course.center||!live.pos||Date.now()-live.pos.t>5*60000)return 0;
  const d=dist(p,course.center);return d>PLAN.FAR_M?d:0;
}
function startView(){
  ui.viewOnly=true;ui.confirmFar=false;ui.backHole=null;ui.panel=null;ui.shot=null;
  if(!course.picked){const hs=selectedHoles(),[a,b]=rangeOf(hs.length);course.holes=hs.slice(a-1,b);course.startPos=a;course.picked=true;}
  ui.hole=0;setHole(0);saveCourse();persist();ui.tab="baan";render();window.scrollTo(0,0);
}
// Klikken: true = afgehandeld (play-actions.js)
function planClick(btn){
  const a=btn.dataset.act;
  if(a==="planSave"){const d=document.getElementById("planDate"),tm=document.getElementById("planTime");if(!d||!course)return true;
    const at=new Date(`${d.value}T${tm&&tm.value||"10:00"}`).getTime();
    if(!(at>Date.now()-36e5)){toast(t("rp.pastTime"),{kind:"warn"});return true;}
    ui.plan={c:{type:course.type,id:course.id,name:course.name,center:course.center},at};live.planWx=null;persist();closePanel();planWx(true);
    toast(t("rp.saved",{when:dayLbl(at)+" "+hhmm(at)}),{kind:"ok"});return true;}
  if(a==="planDel"){ui.plan=null;live.planWx=null;persist();render();return true;}
  if(a==="planGo"){if(ui.plan)loadCourse(ui.plan.c);return true;}
  if(a==="viewStart"){if(course&&selectedHoles().length)startView();return true;}
  if(a==="viewGo"){ui.viewOnly=false;startRound();persist();render();window.scrollTo(0,0);return true;} // course.js: nu een echte ronde
  if(a==="viewStop"){ui.viewOnly=false;leaveRound();persist();closePanel();return true;}
  if(a==="farNo"){ui.confirmFar=false;render();return true;}
  // Meer › Opslag en data (view-settings.js, store.js): weer, foutlogboek en de datateller opschonen
  if(a==="stoWx"||a==="stoErr"){storeDel(LS+(a==="stoWx"?".wx":".errlog"));live.sto=null;toast(t("sto.cleaned"),{kind:"ok"});render();return true;}
  if(a==="stoData"){dataReset();toast(t("sto.cleaned"),{kind:"ok"});render();return true;}
  if(a==="startLoops"){if(ui.viewOnly)ui.viewOnly=false;if(!ui.confirmFar&&farFromCourse()){ui.confirmFar=true;render();return true;}ui.confirmFar=false;return false;} // events.js start de ronde
  if(ui.viewOnly&&a==="shotStart"){toast(t("vo.shot"),{kind:"info"});return true;}
  if(ui.viewOnly&&a==="finishRound"){openPanel("holes");return true;}
  return false;
}
