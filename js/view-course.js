/* Mijn Caddy - view-course.js
   Baan kiezen: zoeken op naam, banen in de buurt, en welke lus/holes je speelt. */
"use strict";
function courseSwitch(){
  if(ui.confirmCourse)return`<div class="confirm" style="width:100%"><span>Je ronde heeft scores. Ronde stoppen en ${ui.confirmCourse==="loops"?"andere lussen":"een andere baan"} kiezen?</span><button class="btn warn" type="button" data-act="chooserYes">Stoppen en kiezen</button><button class="btn ghost" type="button" data-act="chooserNo">Annuleren</button></div>`;
  return`<div class="row">${course.allHoles&&(course.loops.length>1||course.allHoles.length>1)&&course.picked?`<button class="btn ghost" type="button" data-act="loops" style="min-height:38px;padding:6px 12px">Holes kiezen</button>`:""}<button class="btn ghost" type="button" data-act="chooser" style="min-height:38px;padding:6px 12px">Andere baan</button></div>`;
}
// Volle 9-holes lussen (geen par 3-baan) die je achter elkaar kunt spelen, zoals bij banen met 27 holes
const fullNine=l=>{const hs=course.allHoles.filter(h=>h.loop===l);return hs.length<=9&&hs.reduce((s,h)=>s+h.len,0)/Math.max(1,hs.length)>=200;};
function loopPicker(){
  const multi=course.loops.length>1;
  const prim=multi?(ui.loopSel||[])[0]:course.loops[0];
  const hs=prim!=null?selectedHoles():[],N=hs.length;
  const [a,b]=N?rangeOf(N):[0,0];
  const k=N?b-a+1:0;
  const mode=ui.rangeMode||"all";
  const primN=prim!=null?course.allHoles.filter(h=>h.loop===prim).length:0;
  const lbl=i=>{const h=hs[i];if(!h)return"";if(h.lap)return`Hole ${i+1}`;return h.loop!==prim?holeName(h):"Hole "+h.no;};
  const opts=(cur)=>hs.map((h,i)=>`<option value="${i+1}"${i+1===cur?" selected":""}>${esc(lbl(i))}</option>`).join("");
  // Bij een lus van 9 holes: tweede helft is dezelfde lus nog eens, of een andere volle 9-holes lus
  const seconds=primN&&primN<=9?[prim,...course.loops.filter(l=>l!==prim&&fullNine(prim)&&fullNine(l))]:[];
  const second=(ui.loopSel||[])[1]||prim;
  return`<section class="card"><h2>Wat speel je vandaag?</h2>
    ${multi?`<div class="small">Deze baan heeft meerdere banen of lussen. Kies er één.</div>
    <div class="list" role="radiogroup">${course.loops.map(l=>{const on=l===prim,cnt=course.allHoles.filter(h=>h.loop===l).length;
      return`<button type="button" role="radio" data-loop="${esc(l)}" aria-checked="${on}" aria-pressed="${on}" style="${on?"border-color:var(--green);border-width:2px":""}"><span><b>${esc(l||"Hoofdbaan")}</b></span><span>${cnt} holes${cnt<=9?" · 2× = 18":""}</span></button>`;}).join("")}</div>`:""}
    ${seconds.length>1?`<div class="field"><span class="label">Tweede 9 holes</span>${seg("loop2",seconds.map(l=>[l,l===prim?"Zelfde lus":l]),second)}</div>`:""}
    ${N>1?`<div class="field"><span class="label">Welke holes?</span>
      ${seg("rangeMode",[["all",`Alle ${N}`],["front",`Eerste ${Math.min(9,N)}`],...(N>9?[["back",`Laatste ${N-9}`]]:[]),["custom","Zelf kiezen"]],mode)}</div>
      ${mode==="custom"?`<div class="row"><label class="field"><span class="label">Van</span><select id="rangeFrom">${opts(a)}</select></label><label class="field"><span class="label">Tot en met</span><select id="rangeTo">${opts(b)}</select></label></div>
        <div class="small">Bijvoorbeeld hole 1 t/m 10 of 11 t/m 18 als je baan zo in tweeën is gedeeld. De app onthoudt je keuze.</div>`:""}`:""}
    ${primN&&primN<=9&&second===prim?`<div class="small">Deze lus heeft ${primN} holes. Voor 18 holes loop je hem twee keer: hole 10 t/m 18 zijn de holes 1 t/m 9 opnieuw.</div>`:""}
    ${k?`<div class="small">Je speelt ${k} hole${k>1?"s":""}: ${esc(lbl(a-1))}${k>1?` t/m ${esc(lbl(b-1))}`:""}.</div>`:""}
    ${k?startHcpHtml(hs.slice(a-1,b)):""}
    ${k?bcLine(hs.slice(a-1,b)):""}
    <button class="btn wide" type="button" data-act="startLoops" ${k?"":"disabled"}>Ronde starten${k?` (${k} holes)`:""}</button>
  </section>`;
}
function courseListHtml(){
  const s=live.search;
  if(live.searching&&!(s&&s.length))return`<div class="cistat wait" role="status"><i class="cispin"></i><span><b>${live.lastQ?"Zoeken…":live.nearStep==="pos"?"Je locatie bepalen…":"Banen in de buurt zoeken…"}</b>${!live.lastQ?`<br>Dit duurt meestal een paar seconden.`:""}</span></div>`;
  const more=live.searching&&s&&s.length?`<div class="small"><i class="cispin" style="width:12px;height:12px;vertical-align:-2px"></i> Nog meer banen zoeken…</div>`:"";
  if(s&&s.err)return`<div class="warnnote">${esc(s.err)}</div>`;
  if(s&&!s.length)return`<div class="small">Geen golfbaan gevonden${live.lastQ?` voor “${esc(live.lastQ)}”`:""}. Probeer een ander deel van de naam of de plaats.</div>`;
  if(s)return`<div class="list" role="listbox">${s.map((c,i)=>`<button type="button" role="option" data-course="${i}"><span><b>${esc(c.name)}</b>${myStars(c)}${c.place?`<br><span class="small">${esc(c.place)}</span>`:""}</span><span>${c.km!=null?c.km.toFixed(c.km<10?1:0).replace(".",",")+" km":""}</span></button>`).join("")}</div>${more}`;
  return"";
}
function chooser(){
  return`<section class="card">
    <h2>Kies je baan</h2>
    ${!account&&bag.example?`<div class="flagline soft"><i></i><div>Gebruik je Mijn Caddy al op een ander apparaat? <button type="button" class="linkbtn" data-panel="account">Inloggen</button> om je tas, rondes en gespeelde banen op te halen.</div></div>`:""}
    <label class="field"><span class="label">Zoek op naam of plaats</span>
      <span class="clearwrap"><input id="q" type="search" placeholder="Bijv. Kennemer of Zandvoort" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" value="${esc(ui.courseQ??live.lastQ??"")}"><button type="button" class="clearx" data-clearfor="q" aria-label="Veld leegmaken">✕</button></span></label>
    <button class="btn ghost wide" type="button" data-act="nearby">Of: toon banen bij mij in de buurt</button>
    <div id="courseList">${courseListHtml()}</div>
    ${course?`<button class="btn ghost" type="button" data-act="chooserBack">Terug naar ${esc(course.name)}</button>`:""}
    ${savedCourses().length?`<button type="button" class="linkbtn" data-panel="storage">Opgeslagen banen beheren (${savedCourses().length}) ›</button>`:""}
    <div class="small">Baan- en holegegevens komen van OpenStreetMap. Niet elke baan heeft daar holes ingetekend; dan werkt de app met weer en handmatige afstanden.</div>
  </section>`;
}
// Vóór de start: handicap (als die nog leeg is) en course rating en slope van wat je gaat spelen.
// Worden per baan + lussen onthouden (rounds.js ratingKey), dus de volgende keer staat hier niets meer.
function startHcpHtml(holes){
  const rk=ratingKey(holes,course.name),cd=courseData(course.name,holes[0]&&holes[0].loop);
  const saved=(bag.ratings||{})[rk],rt=saved||defaultRating(cd);
  const tees=teeColorRow(rk);
  if(bag.hcp!=null&&rt.cr&&rt.slope&&!ui.startHcpEdit)return`${tees}<div class="small">Handicap ${esc(hcpText(bag.hcp))} · ${rt.t?esc(rt.t)+" · ":""}CR ${esc(nlNum(rt.cr))} · slope ${rt.slope} <button type="button" class="linkbtn" data-act="startHcpEdit">wijzig</button></div>`;
  const q=encodeURIComponent(course.name+" course rating slope");
  return`${tees}<div class="starthcp"><span class="label">Voor je Stablefordpunten <span class="small">(mag leeg)</span></span>
    ${cd?teePills(rk,cd,rt):""}
    <div class="hcpgrid">
      <label class="field"><span class="label">Handicap</span><input id="hcpIdx" type="text" inputmode="decimal" autocomplete="off" value="${esc(hcpText(bag.hcp))}" placeholder="24,5"></label>
      <label class="field"><span class="label">CR</span><input id="cr" aria-label="Course rating" data-rk="${esc(rk)}" type="text" inputmode="decimal" autocomplete="off" value="${esc(nlNum(rt.cr))}" placeholder="71,2"></label>
      <label class="field"><span class="label">Slope</span><input id="slope" data-rk="${esc(rk)}" type="text" inputmode="numeric" autocomplete="off" value="${esc(rt.slope||"")}" placeholder="128"></label>
    </div>
    <div class="small">${cd?`Uit de ${esc(cd.src)}. Kies je tee, of typ zelf.`:`CR (course rating) en slope staan op je scorekaart of in de GolfNL-app, per tee. <a class="ext" href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener">Opzoeken ›</a>`}</div>
  </div>`;
}
// Baanblad: wat je over een baan wilt weten vóór je kiest. live.cinfo = baan uit de zoeklijst (pick) of de huidige baan.
// Website, telefoon en aantal holes komen uit OpenStreetMap; recensies en reserveren openen in Safari (courseLinks, coursedata.js).
const courseKey=c=>c?String(c.type)+c.id:"";
const myStars=c=>{const r=(bag.reviews||{})[courseKey(c)];return r&&r.s?` <span class="cistar" aria-label="${r.s} sterren">★${r.s}</span>`:"";};
function openCourseInfo(c,pick){
  live.cinfo=Object.assign({},c,{pick:!!pick});
  const k=courseKey(c);live.cinfoTags=live.cinfoTags||{};
  if(!(k in live.cinfoTags)){ // eerder opgehaald? Dan staat de website er meteen (30 dagen bewaard op dit apparaat)
    try{const x=JSON.parse(localStorage.getItem(LS+".cinfo."+k)||"null");if(x&&Date.now()-x.at<30*864e5)live.cinfoTags[k]=x.tags;}catch(e){}}
  if(k in live.cinfoTags){openPanel("cinfo");return;}
  live.cinfoTags[k]=null;openPanel("cinfo"); // bezig met ophalen
  const t=c.type==="way"?"way":c.type==="node"?"node":"rel";
  // De baan zelf, plus clubhuis/golfclub binnen 1,5 km: daar staat de website vaak in plaats van bij de baan
  overpass(`[out:json][timeout:20];${t}(${+c.id})->.c;.c out tags;nwr(around.c:1500)[~"^(contact:)?(website|phone)$"~"."][~"^(leisure|club|sport|golf|building|amenity)$"~"golf|clubhouse"];out tags 6;`,25000)
    .then(j=>{const tg=mergeClubTags(j.elements||[]);live.cinfoTags[k]=tg;storeSet(LS+".cinfo."+k,JSON.stringify({at:Date.now(),tags:tg}),false);},()=>{live.cinfoTags[k]={};})
    .then(()=>{const el=document.getElementById("cinfoLinks");if(el&&ui.panel==="cinfo")el.innerHTML=cinfoLinksHtml();});
}
// Drie keuzeregels: lijst per land (courseOptions, coursedata.js) en een knop die de gekozen site in Safari opent.
// Je laatste keuze per soort en land wordt onthouden (alleen op dit apparaat).
const CI_ROWS=[["book","Starttijd","Reserveer"],["rev","Recensies","Bekijk"],["info","Baangegevens","Open"]];
function ciPrefs(){try{return JSON.parse(localStorage.getItem(LS+".linkpref")||"{}")||{};}catch(e){return{};}}
function cinfoLinksHtml(){
  const c=live.cinfo,tg=(live.cinfoTags||{})[courseKey(c)],cc=courseCountry(c,tg),O=courseOptions(c,tg,cc),pf=ciPrefs();
  const facts=[c.place,c.km!=null?nlNum(Math.round(c.km*10)/10)+" km":"",O.holes?O.holes+" holes":""].filter(Boolean).join(" · ");
  if(tg===null){const w={id:"web",t:"Website wordt gezocht…",u:"https://www.google.com/search?q="+encodeURIComponent(c.name+" golf website")};O.book.unshift(w);O.info.unshift(w);}
  const row=([k,lbl,btn])=>{let list=O[k].slice();const pi=list.findIndex(o=>o.id===pf[k+cc]);
    if(list[0].id==="web"&&pi>1)list.splice(1,0,list.splice(pi,1)[0]); // eerdere keuze op plek 2
    const pick=list[0].id==="web"?list[0]:list.find(o=>o.id===pf[k+cc])||list[0]; // website van de club altijd standaard
    const wait=tg===null&&k!=="rev"; // nog bezig: website hoort hier straks bovenaan
    return`<div class="cirow"><label class="label" for="ciSel-${k}">${lbl}</label><div class="cictl">
      <select id="ciSel-${k}" data-cisel="${k}" data-cc="${esc(cc)}"${wait?" disabled":""}>${list.map(o=>`<option value="${esc(o.u)}" data-id="${o.id}"${o===pick?" selected":""}>${esc(o.t)}</option>`).join("")}</select>
      ${wait?`<span class="btn ciwait" aria-hidden="true"><i class="cispin"></i></span>`:`<a class="btn" id="ciGo-${k}" href="${esc(pick.u)}" target="_blank" rel="noopener">${btn}</a>`}</div></div>`;};
  return`${facts?`<div class="small">${esc(facts)}</div>`:""}${tg===null?`<div class="cistat wait" role="status"><i class="cispin"></i><span><b>Website van de club zoeken…</b><br>Even geduld, dit duurt meestal een paar seconden.</span></div>`:`<div class="cistat" role="status">${O.book[0]&&O.book[0].id==="web"?"✓ Website van de club gevonden":"Geen website van de club op de kaart gevonden"}</div>`}
    ${CI_ROWS.map(row).join("")}
    ${O.phone?`<a class="linkbtn" href="tel:${esc(O.phone)}">Bel de club: ${esc(O.phone)}</a>`:""}
    <div class="small">Opent in Safari. Alleen de naam van de baan gaat mee in de zoekopdracht.</div>`;
}
function courseInfoBody(){
  const c=live.cinfo;if(!c)return"";
  const k=courseKey(c),h=courseHist(history,c.name),rv=(bag.reviews||{})[k]||{s:0,t:""};
  const vs=v=>v===0?"E":(v>0?"+":"−")+Math.abs(v),M="jan feb mrt apr mei jun jul aug sep okt nov dec".split(" ");
  const dt=s=>{const p=String(s).split("-");return p.length===3?`${+p[2]} ${M[+p[1]-1]} ${p[0]}`:s;};
  return`<div class="cinfo">
    ${c.pick?`<button type="button" class="btn" data-act="cinfoPick">Deze baan kiezen</button>`:""}
    <div id="cinfoLinks">${cinfoLinksHtml()}</div>
    <span class="label">Jouw rondes hier</span>
    <div>${h?`${h.n}× gespeeld · laatst ${dt(h.last)}<br>Beste ${vs(h.best)} · gemiddeld ${vs(h.avg)} t.o.v. par`:`<span class="small">Nog niet gespeeld.</span>`}</div>
    <span class="label">Jouw beoordeling</span>
    <div class="cistars" role="group" aria-label="Sterren">${[1,2,3,4,5].map(n=>`<button type="button" data-cstar="${n}" aria-pressed="${n<=rv.s}" aria-label="${n} ster${n>1?"ren":""}">★</button>`).join("")}</div>
    <span class="clearwrap"><textarea id="cinfoNote" rows="2" maxlength="300" placeholder="Bijv. greens snel, hole 7 lastig">${esc(rv.t||"")}</textarea><button type="button" class="clearx" data-clearfor="cinfoNote" aria-label="Veld leegmaken">✕</button></span>
    <div class="small">Alleen voor jou. Gaat mee in je back-up en naar je andere apparaten.</div></div>`;
}
// Sterren of notitie bewaren (s=0 en lege notitie = weg)
function setReview(c,s,t){
  const k=courseKey(c),cur=(bag.reviews||{})[k]||{s:0,t:""},n={s:s!=null?s:cur.s,t:t!=null?String(t).slice(0,300):cur.t,d:new Date().toISOString().slice(0,10)};
  const r=Object.assign({},bag.reviews);if(n.s||n.t.trim())r[k]=n;else delete r[k];bag.reviews=r;persist();
}
