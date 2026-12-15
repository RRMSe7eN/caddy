/* Mijn Caddy - coursedata.js
   Gegevens van de scorekaart die niet op OpenStreetMap staan: par en moeilijkheid (SI) per hole, en course rating
   en slope per tee. Plus je eigen par-correcties per baan (via "Hole aanpassen", view-extra.js).
   Volgorde: jouw correctie > bekende scorekaart > kaart (OSM) > schatting op lengte (course.js). */
"use strict";
// Bekende scorekaarten. Course rating en slope zijn 18-holeswaarden (handicap.js rekent 9 holes zelf om).
const COURSE_DATA=[
  {name:/welderen/i,loop:/par ?3/i,src:"scorekaart Welderen (2017)",
   par:[3,4,3,3,3,3,4,3,3],si:[9,4,6,7,8,1,2,3,5],
   tees:[{t:"Geel · heren",cr:54,slope:71},{t:"Geel · dames",cr:56.7,slope:86},{t:"Rood · heren",cr:53.5,slope:70},{t:"Rood · dames",cr:56.1,slope:85}]}
];
function courseData(name,loop){return COURSE_DATA.find(d=>d.name.test(name||"")&&d.loop.test(loop||""))||null;}
const parKey=h=>(h.loop||"")+"|"+h.no;
// Par en SI van holes bijwerken. Hole zonder bekende par houdt de schatting (parTagged false = "Par 4?").
// SI (strokeindex, in h.hcp): eerst die van OpenStreetMap (bewaard in h.hcpOsm), dan de scorekaart hieronder, dan jouw eigen invoer (sfx).
function applyParData(holes,name,fixes,sfx){
  (holes||[]).forEach(h=>{
    const d=courseData(name,h.loop),i=parseInt(h.no,10)-1;
    if(h.hcpOsm===undefined)h.hcpOsm=h.hcp||null;
    let si=h.hcpOsm;
    if(d&&d.par[i]){h.par=d.par[i];h.parTagged=true;if(d.si&&d.si[i])si=d.si[i];}
    const f=fixes&&fixes[parKey(h)],s=sfx&&sfx[parKey(h)];
    if(f>=3&&f<=6){h.par=f;h.parTagged=true;}
    h.siFix=s>=1&&s<=18;h.hcp=h.siFix?s:si;
  });
  return holes;
}
/* Opslag van je eigen correcties, per baan (zoals tee/green verplaatsen) */
const parFixKey=()=>LS+".parfix."+course.type+course.id;
function parFixes(){try{return JSON.parse(localStorage.getItem(parFixKey())||"{}")||{};}catch(e){return{};}}
const siFixKey=()=>LS+".sifix."+course.type+course.id;
function siFixes(){try{return JSON.parse(localStorage.getItem(siFixKey())||"{}")||{};}catch(e){return{};}}
// Bij het laden van een baan en na een correctie: kaart, holes van de ronde en de par in je scorekaart gelijk trekken
function parDataInit(){
  if(!course||!course.allHoles)return;
  const fx=parFixes();
  const sx=siFixes();applyParData(course.allHoles,course.name,fx,sx);applyParData(course.holes,course.name,fx,sx);
  if(course.holes&&round.holes.length===course.holes.length&&(!round.course||round.course===course.name))
    course.holes.forEach((h,i)=>{round.holes[i].par=h.par;});
  applyOwnHz(); // eigen bunkers en water (hieronder)
}
// Par van een hole corrigeren (geldt voor deze baan, ook volgende rondes)
function setParFix(h,v){
  const fx=parFixes();fx[parKey(h)]=v;storeSet(parFixKey(),JSON.stringify(fx),true);if(typeof syncSoon==="function")syncSoon("bag"); // ook naar de cloud
  parDataInit();saveCourse();persist();
}
// Strokeindex van een hole zelf invullen (1-18) of wissen (null): geldt voor deze baan, ook in je cloud
function setSiFix(h,v){
  const fx=siFixes();if(v>=1&&v<=18)fx[parKey(h)]=v;else delete fx[parKey(h)];
  storeSet(siFixKey(),JSON.stringify(fx),true);if(typeof syncSoon==="function")syncSoon("bag");
  parDataInit();saveCourse();persist();
}
/* Baangegevens per hole (view-extra.js baancheckBody): wat komt van de kaart, wat heb jij aangepast, wat is geschat.
   Een hole is compleet met een bekende par, een bekende SI en een green. Hindernissen tellen niet mee:
   "niets op de kaart" kan ook betekenen dat er echt niets ligt. */
function holeCheck(h,feats){
  const hz=(feats||[]).filter(f=>(f.t==="water"||f.t==="bunker")&&h.line&&featNearHole(f.pts,h.line,40));
  const c={par:h.parTagged===false?"est":(parFixes()[parKey(h)]?"me":"map"),si:h.siFix?"me":h.hcp?"map":"none",
    green:h.gfix?"me":h.green&&h.green.length>2?"map":"none",tee:h.tfix?"me":"map",
    water:hz.filter(f=>f.t==="water").length,bunker:hz.filter(f=>f.t==="bunker").length};
  c.ok=c.par!=="est"&&c.si!=="none"&&c.green!=="none";
  return c;
}
function courseCheck(holes,feats){
  const list=(holes||[]).map(h=>holeCheck(h,feats)),n=k=>list.filter(c=>c[k]==="none"||c[k]==="est").length;
  return{list,ok:list.filter(c=>c.ok).length,par:n("par"),si:n("si"),green:n("green")};
}
// Course rating en slope: eerste tee van de scorekaart als standaard (Geel · heren), tot je zelf iets anders kiest
const defaultRating=cd=>{if(!cd||!cd.tees)return{};const col=typeof teeColNow==="function"&&course?teeColNow():"",x=cd.tees.find(t=>t.t.toLowerCase().startsWith(col))||(col&&(bag.teeCols||{})[teeKey()]?null:cd.tees[0]);return x?{t:x.t,cr:x.cr,slope:x.slope}:{};};
function ratingDefaultFill(){
  if(!course||!course.holes||!course.holes.length)return;
  const cd=courseData(course.name,course.holes[0].loop),k=ratingKey();
  if(cd&&!(bag.ratings||{})[k])bag.ratings=Object.assign({},bag.ratings,{[k]:defaultRating(cd)});
}
// Knoppen per tee (alleen als de scorekaart bekend is); rk = ratingKey van wat je speelt
function teePills(rk,cd,rt){
  const col=teeColNow(),list=cd.tees.map((x,i)=>[x,i]).filter(([x])=>x.t.toLowerCase().startsWith(col));if(list.length<2)return""; // één rij: die is al gekozen
  return`<div class="teepills">${list.map(([x,i])=>`<button type="button" class="pill" data-teer="${i}" data-rk="${esc(rk)}" aria-pressed="${rt.t===x.t}">${esc(x.t)} <span class="small">${nlNum(x.cr)} / ${x.slope}</span></button>`).join("")}</div>`;
}
function teePick(rk,i){
  const cd=courseData(course.name,(course.holes[0]||course.allHoles[0]||{}).loop),x=cd&&cd.tees[i];if(!x)return;
  bag.ratings=Object.assign({},bag.ratings,{[rk]:{t:x.t,cr:x.cr,slope:x.slope}});persist();
}
// Baanblad (view-course.js): links bij een baan uit de OpenStreetMap-gegevens (tags) plus zoeklinks.
// Pure logica (getest). Alleen de naam en plaats van de baan gaan mee in de zoeklinks, niets van jou.
function courseLinks(name,place,tags){
  const t=tags||{},q=encodeURIComponent([name,place].filter(Boolean).join(" ")),g=s=>"https://www.google.com/search?q="+encodeURIComponent(s);
  const web=[t.website,t["contact:website"],t.url].find(u=>/^https?:\/\/[^\s"<>]+$/i.test(u||""))||null;
  const ph=String(t.phone||t["contact:phone"]||"").split(";")[0].replace(/[^\d+]/g,"");
  return{web,phone:ph.length>=6?ph:null,holes:parseInt(t.holes,10)||null,
    book:web||g(name+" starttijd reserveren"),bookOwn:!!web,
    maps:"https://www.google.com/maps/search/?api=1&query="+q,
    leading:g(name+" site:leadingcourses.com"),golfnl:g(name+" site:golf.nl"),nexx:"https://www.nexxchange.com/"};
}
// Land van een baan (ISO, "NL"): uit de zoekresultaten, anders uit de OpenStreetMap-gegevens, anders grof uit de ligging.
// Grenzen zijn ruw (rechthoeken); dicht bij een grens kan het mis zijn, dan staat de algemene lijst er toch onder.
const CC_BOX=[["BE",49.5,51.3,2.5,6.4],["NL",50.75,53.6,3.3,7.25],["LU",49.4,50.2,5.7,6.55],["DE",47.2,55.1,5.85,15.1],["GB",49.9,60.9,-8.2,1.8],
  ["IE",51.4,55.4,-10.6,-6],["PT",36.9,42.2,-9.6,-6.2],["ES",35.9,43.8,-9.4,4.4],["FR",42.3,51.1,-4.8,8.3],["US",24.5,49.4,-125,-66.9]];
function courseCountry(c,tags){
  const t=String(c&&c.cc||tags&&tags["addr:country"]||"").toUpperCase();if(/^[A-Z]{2}$/.test(t))return t;
  const p=c&&c.center;if(!p)return"";const b=CC_BOX.find(([,a,z,w,e])=>p[0]>=a&&p[0]<=z&&p[1]>=w&&p[1]<=e);return b?b[0]:"";
}
// Keuzelijsten van het baanblad, per land. Eerste = standaard (website van de club als die bekend is).
// Platforms zonder vaste pagina per club: zoeken op de baannaam binnen die site (geen gegokte adressen).
function courseOptions(c,tags,cc){
  const L=courseLinks(c.name,c.place,tags),g=s=>"https://www.google.com/search?q="+encodeURIComponent(s),site=(d)=>g(c.name+" site:"+d);
  const web=L.web?[{id:"web",t:"Website van de club",u:L.web}]:[],lc={id:"lc",t:"Leading Courses",u:site("leadingcourses.com")};
  const book=[...web,
    ...(cc==="NL"?[{id:"nexx",t:"Nexxchange",u:L.nexx}]:[]),
    ...(cc==="DE"||cc==="AT"||cc==="CH"?[{id:"pcc",t:"PC CADDIE",u:"https://www.pccaddie.de/"}]:[]),
    ...(cc==="GB"||cc==="IE"?[{id:"gnuk",t:"GolfNow",u:site("golfnow.co.uk")}]:cc==="US"?[{id:"gnus",t:"GolfNow",u:site("golfnow.com")}]:[]),
    lc,{id:"gs",t:"Golfscape",u:site("golfscape.com")},{id:"gq",t:"Zoeken via Google",u:g(c.name+" starttijd reserveren")}];
  const rev=[{id:"maps",t:"Google Maps",u:L.maps},lc,{id:"ta",t:"Tripadvisor",u:"https://www.tripadvisor.com/Search?q="+encodeURIComponent(c.name)}];
  const osm=c.type&&c.id?[{id:"osm",t:"OpenStreetMap",u:`https://www.openstreetmap.org/${c.type==="rel"?"relation":c.type}/${+c.id}`}]:[];
  const nat=cc==="NL"?[{id:"gnl",t:"golf.nl",u:L.golfnl}]:cc==="DE"?[{id:"gde",t:"golf.de",u:site("golf.de")}]:[];
  const info=L.web?[...web,...nat,lc,...osm]:[...nat,lc,...osm,{id:"gq",t:"Zoeken via Google",u:g(c.name+" golf")}];
  return{book,rev,info,phone:L.phone,holes:L.holes};
}
// Gegevens van de club samenvoegen (pure logica, getest): eerst de baan zelf; ontbreken website of telefoon,
// dan die van een clubhuis of golfclub vlakbij. Alleen de velden die het baanblad nodig heeft (ook om te bewaren).
const CLUB_KEYS=["website","contact:website","url","phone","contact:phone","holes","addr:country"];
function mergeClubTags(els){
  const [self,...near]=(els||[]).map(e=>e&&e.tags||{}),out={};
  CLUB_KEYS.forEach(k=>{if(self&&self[k])out[k]=String(self[k]).slice(0,200);});
  const has=k=>out[k]||out["contact:"+k]||(k==="website"&&out.url);
  ["website","phone"].forEach(k=>{if(has(k))return;const n=near.find(t=>t[k]||t["contact:"+k]);if(n)out[k]=String(n[k]||n["contact:"+k]).slice(0,200);});
  return out;
}
// Banen in de buurt uit twee bronnen samenvoegen (pure logica, getest): dubbele eruit (zelfde OSM-object,
// of zelfde naam binnen 1 km), afstand erbij, dichtstbijzijnde eerst, hooguit 25 en binnen 30 km.
function mergeNearby(a,b,here){
  const out=Array.isArray(a)?a.slice():[];
  (b||[]).forEach(c=>{if(!c||c.center[0]==null||c.center[1]==null)return;
    c.km=dist(here,c.center)/1000;if(c.km>30)return;
    const i=out.findIndex(x=>(x.type===c.type&&+x.id===+c.id)||(x.name.toLowerCase()===c.name.toLowerCase()&&Math.abs(x.km-c.km)<1));
    if(i<0)out.push(c);else out[i]=Object.assign({},c,out[i],{place:out[i].place||c.place,cc:out[i].cc||c.cc});});
  return out.sort((x,y)=>x.km-y.km).slice(0,25);
}
/* Eigen hindernissen: een bunker of water die niet op de kaart staat, zelf getekend (map.js, play-actions.js).
   Per baan {id:{t:"water"|"bunker",p:[[lat,lon],…]}}. Ze komen als gewone hindernis in course.feats (own = id),
   dus de kaart, de gevarenlijst en het advies gebruiken ze vanzelf. Gaan mee naar je cloud (sync-courses.js). */
const hzFixKey=()=>LS+".hzfix."+course.type+course.id;
function hzFixes(){return storeGet(hzFixKey(),{})||{};}
function applyOwnHz(){if(!course||!Array.isArray(course.feats))return;const x=hzFixes();
  course.feats=course.feats.filter(f=>!f.own).concat(Object.keys(x).filter(id=>x[id]&&Array.isArray(x[id].p)&&x[id].p.length>2).map(id=>({t:x[id].t==="water"?"water":"bunker",pts:x[id].p,own:id})));}
function saveOwnHz(x){storeSet(hzFixKey(),JSON.stringify(x),true);if(typeof syncSoon==="function")syncSoon("bag");applyOwnHz();saveCourse();}
function addOwnHz(t,pts){const x=hzFixes(),id="h"+Date.now().toString(36);x[id]={t:t==="water"?"water":"bunker",p:pts.slice(0,60).map(q=>[rd6(q[0]),rd6(q[1])])};saveOwnHz(x);return id;}
function delOwnHz(id){const x=hzFixes(),was=x[id];delete x[id];saveOwnHz(x);return was;}
/* Zelf getekende green (play-actions.js hzClick, t:"green"): per hole {"L|6":[[lat,lon],…]}. Wint van een verplaatste green;
   holes.js maakt er het green-vlak van en het midden wordt het eind van de holelijn. Gaat mee naar je cloud. */
const grFixKey=()=>LS+".grfix."+course.type+course.id;
function grFixes(){return course?storeGet(grFixKey(),{})||{}:{};}
function setGreenDraw(h,pts){if(!h||!course.allHoles)return;const k=h.loop+"|"+h.no,x=grFixes();
  x[k]=pts.slice(0,60).map(q=>[rd6(q[0]),rd6(q[1])]);storeSet(grFixKey(),JSON.stringify(x),true);
  if(course.gfix&&course.gfix[k]){delete course.gfix[k];saveFixes();}else if(typeof syncSoon==="function")syncSoon("bag");
  orientHoles(course.allHoles,course.feats);syncHoles();live.elevGreen={};live.tap=null;saveCourse();if(typeof ensureElev==="function")ensureElev();}
