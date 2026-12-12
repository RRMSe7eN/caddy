/* Mijn Caddy - course.js
   Banen: zoeken, holes ophalen (OpenStreetMap), richting bepalen, eigen tee/green, lussen en ronde starten. */
"use strict";
/* ================= Live: banen (OpenStreetMap) ================= */
function overpass(q,limitMs){
  // Alle kaartservers tegelijk vragen; het eerste goede antwoord wint, de rest wordt afgebroken
  const ctls=OVERPASS.map(()=>new AbortController());
  const tm=setTimeout(()=>ctls.forEach(c=>c.abort()),limitMs||90000);
  const tries=OVERPASS.map((url,i)=>fetch(url,{method:"POST",body:"data="+encodeURIComponent(q),headers:{"Content-Type":"application/x-www-form-urlencoded"},signal:ctls[i].signal})
    .then(res=>{if(!res.ok)throw new Error("HTTP "+res.status);return res.json();})
    .then(j=>{if(!j||!Array.isArray(j.elements))throw new Error("Leeg antwoord");return{j,i};}));
  return new Promise((ok,no)=>{
    let fails=0;
    tries.forEach(p=>p.then(({j,i})=>{clearTimeout(tm);ctls.forEach((c,k)=>{if(k!==i)c.abort();});ok(j);},
      ()=>{if(++fails===tries.length){clearTimeout(tm);no(new Error("Kaartserver niet bereikbaar"));}}));
  });
}
async function findNearby(){
  live.searching=true;live.search=null;live.lastQ="";render();
  try{
    const p=await new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(ok,no,{enableHighAccuracy:false,timeout:20000,maximumAge:60000}));
    onPos(p);
    const q=`[out:json][timeout:25];nwr["leisure"="golf_course"](around:30000,${p.coords.latitude},${p.coords.longitude});out center tags;`;
    const j=await overpass(q);
    const here=[p.coords.latitude,p.coords.longitude];
    live.search=j.elements.map(e=>{const la=e.lat??e.center?.lat,lo=e.lon??e.center?.lon;
      return{type:e.type,id:e.id,name:e.tags?.name||"Golfbaan zonder naam",center:[la,lo],km:dist(here,[la,lo])/1000};})
      .filter(x=>x.center[0]!=null).sort((a,b)=>a.km-b.km).slice(0,25);
    if(!live.search.length)live.search=[];
  }catch(e){live.search={err:e&&e.code===1?"Locatie geweigerd. Zet locatie aan voor Safari, of zoek op naam.":"Zoeken lukte niet. Controleer je internet en probeer opnieuw."};}
  live.searching=false;render();
}
let searchSeq=0,searchTimer=null;
function showCourseList(){const el=document.getElementById("courseList");if(el)el.innerHTML=courseListHtml();else render();}
async function searchName(qs){
  qs=(qs||"").trim();
  live.lastQ=qs;
  if(qs.length<3){live.search=null;live.searching=false;showCourseList();return;}
  const seq=++searchSeq;
  live.searching=true;showCourseList();
  const here=me();
  let list=null;
  try{
    // Photon (OpenStreetMap) zoekt al op een deel van de naam; dichtbij gelegen banen eerst
    const bias=here||(course&&course.center)||[52.2,5.3];
    const res=await fetch(`https://photon.komoot.io/api/?limit=12&lang=default&osm_tag=leisure:golf_course&lat=${bias[0].toFixed(3)}&lon=${bias[1].toFixed(3)}&q=`+encodeURIComponent(qs));
    const j=await res.json();
    const T={W:"way",R:"relation",N:"node"};
    list=(j.features||[]).map(f=>{const p=f.properties,c=f.geometry.coordinates;
      return{type:T[p.osm_type]||"node",id:+p.osm_id,name:p.name||"Golfbaan",center:[c[1],c[0]],
        place:[p.city||p.county||p.state,p.country].filter(Boolean).join(", "),km:here?dist(here,[c[1],c[0]])/1000:null};});
  }catch(e){}
  if(!list||!list.length){
    try{
      const res=await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=15&q="+encodeURIComponent(qs+" golf"));
      const j=await res.json();
      let l=j.filter(x=>x.type==="golf_course"||x.category==="leisure");if(!l.length)l=j;
      list=l.map(x=>({type:x.osm_type,id:+x.osm_id,name:x.name||x.display_name.split(",")[0],center:[+x.lat,+x.lon],
        place:x.display_name.split(",").slice(1,3).join(",").trim(),km:here?dist(here,[+x.lat,+x.lon])/1000:null}));
    }catch(e){if(!list)list={err:"Zoeken lukte niet. Controleer je internet en probeer opnieuw."};}
  }
  if(seq!==searchSeq)return; // er is intussen verder getypt
  live.search=list;live.searching=false;showCourseList();
}
// Kaartobjecten rond de baan: golf-elementen, water (ook als multipolygoon), bos, bomenrijen en losse bomen
const featQuery=A=>`way["golf"~"^(green|bunker|fairway|tee|water_hazard|lateral_water_hazard)$"](${A});way["natural"~"^(water|wood|scrub|tree_row)$"](${A});way["landuse"="forest"](${A});`+
  `relation["natural"~"^(water|wood)$"](${A});relation["landuse"="forest"](${A});node["natural"="tree"](${A});`;
function parseFeats(elements){
  const g=geo=>geo.map(p=>[rd6(p.lat),rd6(p.lon)]);
  const kind=t=>t.golf==="hole"?null:(t.natural==="water"||/water/.test(t.golf||""))?"water":t.natural==="tree_row"?"treerow":t.natural==="tree"?"tree":
    (t.natural==="wood"||t.natural==="scrub"||t.landuse==="forest")?"wood":t.golf||null;
  const out=[];
  elements.forEach(e=>{
    if(!e.tags)return;const k=kind(e.tags);if(!k)return;
    if(e.type==="node"){if(e.lat!=null)out.push({t:k,pts:[[rd6(e.lat),rd6(e.lon)]]});return;}
    if(e.type==="relation"){(e.members||[]).forEach(m=>{if(m.role!=="inner"&&Array.isArray(m.geometry)&&m.geometry.length>2)out.push({t:k,pts:g(m.geometry)});});return;}
    if(Array.isArray(e.geometry)&&e.geometry.length>1)out.push({t:k,pts:g(e.geometry)});
  });
  return out;
}
// Oudere opgeslagen baan: alleen de kaartobjecten (bomen, water) opnieuw ophalen, holes en ronde blijven
async function refreshFeats(){
  if(!course||course.v>=3||!course.allHoles)return;
  const pts=course.allHoles.flatMap(h=>h.line);if(!pts.length)return;
  const pad=0.002,la=pts.map(p=>p[0]),lo=pts.map(p=>p[1]);
  const A=`${(Math.min(...la)-pad).toFixed(5)},${(Math.min(...lo)-pad).toFixed(5)},${(Math.max(...la)+pad).toFixed(5)},${(Math.max(...lo)+pad).toFixed(5)}`;
  try{const j=await overpass(`[out:json][timeout:60];(${featQuery(A)});out geom;`,90000);
    const f=parseFeats(j.elements);if(f.length&&course){course.feats=f;orientHoles(course.allHoles,f);syncHoles();course.v=8;saveCourse();softRender();}}catch(e){}
}
async function loadCourse(c){
  const cacheKey=LS+".c8."+c.type+c.id;
  try{const cached=JSON.parse(localStorage.getItem(cacheKey)||"null");if(cached&&Array.isArray(cached.allHoles)){applyCourse(cached);return;}}catch(e){}
  live.loadMsg="Holes van "+c.name+" ophalen. Dit kan tot een minuut duren; daarna staat de baan op je telefoon.";render();
  try{
    let bb=null,poly=null;
    if(c.type==="way"||c.type==="relation"){
      try{const o=await overpass(`[out:json][timeout:25];${c.type==="way"?"way":"rel"}(${c.id});out geom;`,30000);
        const e=o.elements[0];if(e){if(e.bounds)bb=e.bounds;if(c.type==="way"&&Array.isArray(e.geometry))poly=e.geometry.map(p=>[p.lat,p.lon]);}}catch(e){}
    }
    const pad=0.0015;
    const A=bb?`${(bb.minlat-pad).toFixed(5)},${(bb.minlon-pad).toFixed(5)},${(bb.maxlat+pad).toFixed(5)},${(bb.maxlon+pad).toFixed(5)}`:`around:1600,${c.center[0]},${c.center[1]}`;
    const j=await overpass(`[out:json][timeout:60];(way["golf"="hole"](${A});${featQuery(A)});out geom;`,90000);
    const els=j.elements.filter(e=>Array.isArray(e.geometry)&&e.geometry.length>1&&e.tags);
    const g=e=>e.geometry.map(p=>[rd6(p.lat),rd6(p.lon)]);
    const greens=els.filter(e=>e.tags.golf==="green").map(g);
    const inside=l=>poly?(pip(l[0],poly)||pip(l[l.length-1],poly)):bb?l.some(p=>p[0]>=bb.minlat-.0005&&p[0]<=bb.maxlat+.0005&&p[1]>=bb.minlon-.0005&&p[1]<=bb.maxlon+.0005):true;
    let holes=els.filter(e=>e.tags.golf==="hole").map(e=>{
      const line=g(e);const end=line[line.length-1];
      let best=null,bd=90;greens.forEach(gr=>{const d=dist(end,centroid(gr));if(d<bd){bd=d;best=gr;}});
      const len=lineLen(line);
      const name=(e.tags.name||"").trim(),ref=(e.tags.ref||"").trim();
      const no=(ref.match(/\d+/)||name.match(/\d+/)||["?"])[0];
      // Lus/baan bepalen: "VAN HENGEL 3" → VAN HENGEL, "COLT 12" → COLT, "A4" → A, "(3)" → korte baan, "7" → hoofdbaan
      let loop=name?name.replace(/[\s(]*\d+[)\s]*$/,"").trim():"";
      if(!loop)loop=/^\(\s*\d+\s*\)$/.test(ref)?"Korte baan":ref.replace(/[\d()\[\]\s.#-]+/g," ").trim();
      return{no,loop,parTagged:!!parseInt(e.tags.par,10),par:parseInt(e.tags.par,10)||(len<230?3:len<430?4:5),line,green:best,len,hcp:parseInt(e.tags.handicap,10)||null};
    });
    const mine=holes.filter(h=>inside(h.line));
    if(mine.length)holes=mine;
    const numbered=holes.filter(h=>h.no!=="?");
    if(numbered.length)holes=numbered; // holes zonder nummer (oefenholes, losse lijnen) weglaten
    // Namen van de lussen leesbaar maken
    const keys=[...new Set(holes.map(h=>h.loop))];
    if(keys.length>1){
      const label={};
      keys.forEach(k=>{const hs=holes.filter(h=>h.loop===k);const avg=hs.reduce((s,h)=>s+h.len,0)/hs.length;
        label[k]=avg<200&&(k===""||k==="Korte baan")?"Par 3-baan":k===""?"Hoofdbaan":k;});
      holes.forEach(h=>{h.loop=label[h.loop];});
    }
    const size={};holes.forEach(h=>{size[h.loop]=(size[h.loop]||0)+1;});
    holes.sort((a,b)=>size[b.loop]-size[a.loop]||a.loop.localeCompare(b.loop,"nl")||(parseInt(a.no,10)||99)-(parseInt(b.no,10)||99));
    const feats=parseFeats(j.elements);
    orientHoles(holes,feats);
    const loops=[...new Set(holes.map(h=>h.loop))];
    const quick=!holes.length; // altijd laten kiezen (ook 9 holes: 1× of 2×), behalve als er geen holes zijn
    const data={v:8,bbox:A,type:c.type,id:c.id,name:c.name,center:c.center,allHoles:holes,loops,feats,holes:quick?holes:[],picked:quick};
    try{localStorage.setItem(cacheKey,JSON.stringify(data));}catch(e){}
    applyCourse(data);
  }catch(e){live.loadMsg=null;live.search={err:"Holes ophalen lukte niet (kaartserver druk of geen internet). Probeer het zo nog eens."};render();}
}
// Holelijnen zijn in OpenStreetMap soms van green naar tee getekend. Bepaal per hole welk uiteinde bij een green
// en welk bij een tee ligt, draai de lijn zo nodig om en koppel daarna de juiste green.
// Per lus kiezen we de richting van alle holes samen: elk uiteinde moet passen bij een green of tee, én
// de green van hole N ligt meestal vlak bij de tee van hole N+1. Zo klopt ook een hole zonder ingetekende green.
function orientHoles(holes,feats){
  const greens=feats.filter(f=>f.t==="green").map(f=>f.pts),tees=feats.filter(f=>f.t==="tee").map(f=>f.pts);
  const near=(p,polys)=>{let m=150;polys.forEach(pg=>{const d=pg.length>2&&pip(p,pg)?0:dist(p,centroid(pg));if(d<m)m=d;});return m;};
  // Altijd vanaf de originele kaartlijn rekenen (eigen tee/green-plekken worden daarna toegepast)
  holes.forEach(h=>{if(!h.line)return;if(!h.osm)h.osm=h.flipped?h.line.slice().reverse():h.line.slice();h.line=h.osm.slice();h.flipped=false;h.len=lineLen(h.line);});
  const groups={};holes.forEach(h=>{if(h.line&&h.line.length>1)(groups[h.loop]=groups[h.loop]||[]).push(h);});
  Object.values(groups).forEach(hs=>{
    hs.sort((a,b)=>(parseInt(a.no,10)||99)-(parseInt(b.no,10)||99));
    const ends=h=>[h.line[0],h.line[h.line.length-1]];
    // orientatie 0 = zoals getekend, 1 = omgekeerd
    // Een green aan het eind is sterk bewijs; een tee aan het begin zwak, want de tee van de volgende hole ligt vaak naast de green
    const ev=hs.map(h=>{const[s,e]=ends(h);return[near(e,greens)+0.3*near(s,tees),near(s,greens)+0.3*near(e,tees)];});
    const st=(h,o)=>ends(h)[o?1:0],en=(h,o)=>ends(h)[o?0:1];
    const best=[[ev[0][0],ev[0][1]]],from=[[0,0]];
    for(let i=1;i<hs.length;i++){
      best.push([0,0]);from.push([0,0]);
      for(let o=0;o<2;o++){
        let m=Infinity,arg=0;
        // Volgorde (green N vlak bij tee N+1) telt alleen licht mee: beslist pas als green/tee-bewijs twijfelachtig is
        for(let p=0;p<2;p++){const v=best[i-1][p]+Math.min(dist(en(hs[i-1],p),st(hs[i],o)),400)*0.1;if(v<m){m=v;arg=p;}}
        best[i][o]=m+ev[i][o];from[i][o]=arg;
      }
    }
    let o=best[hs.length-1][0]<=best[hs.length-1][1]?0:1;
    for(let i=hs.length-1;i>=0;i--){
      if(o===1){hs[i].line=hs[i].line.slice().reverse();hs[i].flipped=!hs[i].flipped;}
      const prev=i>0?from[i][o]:0;o=prev;
    }
  });
  holes.forEach(h=>matchGreen(h,greens));
  return holes;
}
function matchGreen(h,greens){
  if(!h.line||h.line.length<2)return;
  const end=h.line[h.line.length-1];let best=null,bd=90;
  greens.forEach(gr=>{const d=gr.length>2&&pip(end,gr)?0:dist(end,centroid(gr));if(d<bd){bd=d;best=gr;}});
  h.green=best;
}
// Holes die je zelf hebt omgedraaid (onthouden per baan)
function applyFlips(){
  if(!course)return;
  const greens=course.feats.filter(f=>f.t==="green").map(f=>f.pts);
  const flips=course.flips||{},fix=course.gfix||{},tfix=course.tfix||{};
  // Oude opslag (true = "omdraaien") is niet betrouwbaar meer nu de automatische richting beter is: weglaten
  Object.keys(flips).forEach(k=>{if(!Array.isArray(flips[k]))delete flips[k];});
  course.allHoles.forEach(h=>{
    const k=h.loop+"|"+h.no;
    // Zelf gekozen tee-kant (een punt)
    const f=flips[k];
    if(Array.isArray(f)){const s=h.line[0],e=h.line[h.line.length-1];if(dist(e,f)<dist(s,f)){h.line=h.line.slice().reverse();h.flipped=!h.flipped;matchGreen(h,greens);}}
    // Zelf geplaatste tee: begin van de holelijn
    if(tfix[k]){h.tfix=tfix[k];h.line=[tfix[k],...h.line.slice(1)];}else delete h.tfix;
    // Zelf geplaatste green: een green-vlak van ±25 m doorsnee rond het gekozen punt, en de holelijn eindigt daar
    if(fix[k]){h.gfix=fix[k];h.green=circlePoly(fix[k],12);h.line=[...h.line.slice(0,-1),fix[k]];}else delete h.gfix;
    if(h.line.length<2)h.line=[h.line[0],h.line[0]];
    h.len=lineLen(h.line);
  });
}
// Gespeelde holes (course.holes) gelijkzetten met de gecorrigeerde holes van de baan
function syncHoles(){
  if(!course||!course.allHoles)return;
  applyFlips();
  course.holes.forEach(h=>{const m=course.allHoles.find(x=>x.loop===h.loop&&x.no===h.no);if(m&&m!==h){h.line=m.line;h.green=m.green;h.flipped=m.flipped;h.len=m.len;h.osm=m.osm;
    if(m.gfix)h.gfix=m.gfix;else delete h.gfix;if(m.tfix)h.tfix=m.tfix;else delete h.tfix;}});
}
function applyCourse(data){
  course=JSON.parse(JSON.stringify(data));
  live.elevGreen={};live.tap=null;live.suggest=null;live.search=null;live.wx=null;live.wxAt=0;live.loadMsg=null;
  ui.loopSel=course.loops&&course.loops.length===1?[course.loops[0]]:[];
  try{course.flips=JSON.parse(localStorage.getItem(LS+".flips."+course.type+course.id)||"null")||{};}catch(e){course.flips={};}
  try{course.gfix=JSON.parse(localStorage.getItem(LS+".gfix."+course.type+course.id)||"null")||{};}catch(e){course.gfix={};}
  try{course.tfix=JSON.parse(localStorage.getItem(LS+".tfix."+course.type+course.id)||"null")||{};}catch(e){course.tfix={};}
  if(Object.keys(course.flips).length||Object.keys(course.gfix).length||Object.keys(course.tfix).length)syncHoles();
  if(course.picked)startRound();
  saveCourse();persist();startGps();ensureWeather(true);render();
}
const byLoopNo=sel=>(a,b)=>sel.indexOf(a.loop)-sel.indexOf(b.loop)||(parseInt(a.no,10)||99)-(parseInt(b.no,10)||99);
// Eén lus; een lus van 9 holes telt als 18: tweede helft is dezelfde lus opnieuw (of een gekozen andere 9)
function selectedHoles(){
  const prim=course.loops.length>1?(ui.loopSel||[])[0]:course.loops[0];
  if(prim==null)return[];
  const of=l=>course.allHoles.filter(h=>h.loop===l).sort(byLoopNo([l]));
  const first=of(prim);
  if(first.length>9||!first.length)return first;
  const sec=(ui.loopSel||[])[1];
  if(sec&&sec!==prim&&course.loops.includes(sec))return first.concat(of(sec));
  return first.concat(first.map(h=>Object.assign({},h,{lap:2})));
}
function rangeOf(N){
  const m=ui.rangeMode||"all";
  if(m==="front")return[1,Math.min(9,N)];
  if(m==="back"&&N>9)return[10,N];
  if(m==="custom"){let a=clampInt(ui.rangeFrom,1,N,1),b=clampInt(ui.rangeTo,1,N,N);if(a>b)[a,b]=[b,a];return[a,b];}
  return[1,N];
}
function startRound(){
  // Een ronde met scores gaat nooit verloren: eerst bewaren bij Eerdere rondes
  if(typeof archiveRound==="function"&&round.holes.some(h=>h.score!=null))archiveRound();
  if(!course.picked){const hs=selectedHoles(),[a,b]=rangeOf(hs.length);course.holes=hs.slice(a-1,b);course.startPos=a;course.picked=true;}
  const n=course.holes.length;
  round=n?newRound(n,course.name,course.holes.map(h=>h.par)):newRound(18,course.name);
  live.elevGreen={};ui.hole=0;setHole(0);saveCourse();persist();
}
const holeName=h=>(h.loop?h.loop+" ":"")+h.no+(h.lap===2?" (2e keer)":"");

