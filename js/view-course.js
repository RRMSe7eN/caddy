/* Mijn Caddy - view-course.js
   Baan kiezen: zoeken op naam, banen in de buurt, en welke lus/holes je speelt. */
"use strict";
function courseSwitch(){
  if(ui.confirmCourse)return`<div class="confirm" style="width:100%"><span>${t(ui.confirmCourse==="loops"?"cs.confirmLoops":"cs.confirmCourse")}</span><button class="btn warn" type="button" data-act="chooserYes">${t("cs.stopPick")}</button><button class="btn ghost" type="button" data-act="chooserNo">${t("c.cancel")}</button></div>`;
  return`<div class="row">${course.allHoles&&(course.loops.length>1||course.allHoles.length>1)&&course.picked?`<button class="btn ghost" type="button" data-act="loops" style="min-height:38px;padding:6px 12px">${t("cs.pickHoles")}</button>`:""}<button class="btn ghost" type="button" data-act="chooser" style="min-height:38px;padding:6px 12px">${t("cs.otherCourse")}</button></div>`;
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
  const lbl=i=>{const h=hs[i];if(!h)return"";if(h.lap)return t("c.holeN",{no:i+1});return h.loop!==prim?holeName(h):t("c.holeN",{no:String(h.no)});};
  const opts=(cur)=>hs.map((h,i)=>`<option value="${i+1}"${i+1===cur?" selected":""}>${esc(lbl(i))}</option>`).join("");
  // Bij een lus van 9 holes: tweede helft is dezelfde lus nog eens, of een andere volle 9-holes lus
  const seconds=primN&&primN<=9?[prim,...course.loops.filter(l=>l!==prim&&fullNine(prim)&&fullNine(l))]:[];
  const second=(ui.loopSel||[])[1]||prim;
  const vw=!!ui.startView,md=(act,on,ic,k)=>`<button type="button" data-act="${act}" aria-pressed="${on}">${ico(ic)} ${t(k)}</button>`; // 3.19.0: één instelscherm voor Spelen en Bekijken
  return`<section class="card"><button type="button" class="linkbtn lpback" data-act="modeBack">‹ ${t("sc.back")}</button>
    <div class="seg lpmode" role="group" aria-label="${t("sc.title")}">${md("modePlay",!vw,"flag","sc.play")}${md("modeView",vw,"eye","sc.view")}</div><h2>${t(vw?"lp.viewTitle":"lp.title")}</h2>
    ${multi?`<div class="small">${t("lp.multi")}</div>
    <div class="list" role="radiogroup">${course.loops.map(l=>{const on=l===prim,cnt=course.allHoles.filter(h=>h.loop===l).length;
      return`<button type="button" role="radio" data-loop="${esc(l)}" aria-checked="${on}" aria-pressed="${on}" style="${on?"border-color:var(--green);border-width:2px":""}"><span><b>${esc(l||t("lp.main"))}</b></span><span>${t("hp.nHoles",{n:cnt})}${cnt<=9&&!vw?" · 2× = 18":""}</span></button>`;}).join("")}</div>`:""}
    ${seconds.length>1&&!vw?`<div class="field"><span class="label">${t("lp.second9")}</span>${seg("loop2",seconds.map(l=>[l,l===prim?t("lp.sameLoop"):l]),second)}</div>`:""}
    ${N>1?`<div class="field"><span class="label">${t("lp.which")}</span>
      ${seg("rangeMode",[["all",t("lp.all",{n:N})],...(N>9?[["front",t("lp.first",{n:9})]]:[]),...(N>9?[["back",t("lp.last",{n:N-9})]]:[]),["custom",t("lp.custom")]],mode)}</div>
      ${mode==="custom"?`<div class="row"><label class="field"><span class="label">${t("lp.from")}</span><select id="rangeFrom">${opts(a)}</select></label><label class="field"><span class="label">${t("lp.to")}</span><select id="rangeTo">${opts(b)}</select></label></div>
        <div class="small">${t("lp.customHelp")}</div>`:""}`:""}
    ${!vw&&primN&&primN<=9&&second===prim?`<div class="small">${t("lp.twice",{n:primN})}</div>`:""}
    ${k?`<div class="small">${k>1?t(vw?"lp.viewRange":"lp.playRange",{n:k,a:esc(lbl(a-1)),b:esc(lbl(b-1))}):t(vw?"lp.viewOne":"lp.playOne",{a:esc(lbl(a-1))})}</div>`:""}
    ${k?(vw?teeColorRow(ratingKey(hs.slice(a-1,b),course.name)):startHcpHtml(hs.slice(a-1,b))):""}
    ${k?bcLine(hs.slice(a-1,b)):""}
    ${vw?`<button class="btn wide" type="button" data-act="viewStart" ${k?"":offAttr("lp.whyOff")}>${t("lp.viewGo")}${k?` (${t("hp.nHoles",{n:k})})`:""}</button>`
    :ui.confirmFar&&k?`<div class="confirm" style="width:100%"><span>${t("far.q",{km:fmtFix(farFromCourse()/1000,1)})}</span><button class="btn" type="button" data-act="viewStart">${t("vo.btn")}</button><button class="btn ghost" type="button" data-act="startLoops">${t("far.go")}</button><button class="btn ghost" type="button" data-act="farNo">${t("far.no")}</button></div>`
    :`<button class="btn wide" type="button" data-act="startLoops" ${k?"":offAttr("lp.whyOff")}>${t("lp.start")}${k?` (${t("hp.nHoles",{n:k})})`:""}</button>
    `}
  </section>`;
}
function courseListHtml(){
  const s=live.search;
  if(live.searching&&!(s&&s.length))return`<div class="cistat wait" role="status"><i class="cispin"></i><span><b>${t(live.lastQ?"cs.searching":live.nearStep==="pos"?"cs.locating":"cs.nearby")}</b>${!live.lastQ?`<br>${t("cs.fewSec")}`:""}</span></div>`;
  const more=live.searching&&s&&s.length?`<div class="small"><i class="cispin" style="width:12px;height:12px;vertical-align:-2px"></i> ${t("cs.more")}</div>`:"";
  if(s&&s.err)return`<div class="warnnote">${esc(s.err)}</div>`;
  if(s&&!s.length)return`<div class="small">${live.lastQ?t("cs.noneFor",{q:esc(live.lastQ)}):t("cs.none")}</div>`;
  if(s)return`<div class="list" role="listbox">${s.map((c,i)=>`<button type="button" role="option" data-course="${i}"><span><b>${esc(c.name)}</b>${myStars(c)}${c.place?`<br><span class="small">${esc(c.place)}</span>`:""}</span><span>${c.km!=null?fmtFix(c.km,c.km<10?1:0)+" km":""}</span></button>`).join("")}</div>${more}`;
  return"";
}
function chooser(){
  return`<section class="card">
    <h2>${t("cs.title")}</h2>
    ${!account&&bag.example&&!showWelcome()?`<div class="flagline soft"><i></i><div>${t("cs.otherDevice",{btn:`<button type="button" class="linkbtn" data-panel="account">${t("pn.login")}</button>`})}</div></div>`:""}
    <label class="field"><span class="label">${t("cs.searchLbl")}</span>
      <span class="clearwrap"><input id="q" type="search" placeholder="${t("cs.searchPh")}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" value="${esc(ui.courseQ??live.lastQ??"")}"><button type="button" class="clearx" data-clearfor="q" aria-label="${t("c.clearField")}">✕</button></span></label>
    <button class="btn ghost wide" type="button" data-act="nearby">${t("cs.nearbyBtn")}</button>
    <div id="courseList">${courseListHtml()}</div>
    ${course?`<button class="btn ghost" type="button" data-act="chooserBack">${t("cs.backTo",{name:esc(course.name)})}</button>`:""}
    ${savedKeys().length?`<button type="button" class="linkbtn" data-panel="courses">${t("cs.manage",{n:savedKeys().length})} ›</button>`:""}
    <div class="small">${t("cs.osm")}</div>
  </section>`;
}
// Vóór de start: handicap (als die nog leeg is) en course rating en slope van wat je gaat spelen.
// Worden per baan + lussen onthouden (rounds.js ratingKey), dus de volgende keer staat hier niets meer.
function startHcpHtml(holes){
  const rk=ratingKey(holes,course.name),cd=courseData(course.name,holes[0]&&holes[0].loop);
  const saved=(bag.ratings||{})[rk],rt=saved||defaultRating(cd);
  const tees=teeColorRow(rk);
  if(bag.hcp!=null&&rt.cr&&rt.slope&&!ui.startHcpEdit)return`${tees}<div class="small">Handicap ${esc(hcpText(bag.hcp))} · ${rt.t?esc(rt.t)+" · ":""}CR ${esc(nlNum(rt.cr))} · Slope ${rt.slope} </div><button type="button" class="btn ghost wide" data-act="startHcpEdit">${t("sh.edit")}</button>`;
  const q=encodeURIComponent(course.name+" course rating slope");
  return`${tees}<div class="starthcp"><span class="label">${t("sh.title")} <span class="small">(${t("sh.optional")})</span></span>
    ${cd?teePills(rk,cd,rt):""}
    <div class="hcpgrid">
      <label class="field"><span class="label">Handicap</span><input id="hcpIdx" type="text" inputmode="decimal" autocomplete="off" value="${esc(hcpText(bag.hcp))}" placeholder="24,5"></label>
      <label class="field"><span class="label">CR</span><input id="cr" aria-label="Course Rating" data-rk="${esc(rk)}" type="text" inputmode="decimal" autocomplete="off" value="${esc(nlNum(rt.cr))}" placeholder="71,2"></label>
      <label class="field"><span class="label">Slope</span><input id="slope" data-rk="${esc(rk)}" type="text" inputmode="numeric" autocomplete="off" value="${esc(rt.slope||"")}" placeholder="128"></label>
    </div>
    <div class="small">${cd?t("sh.from",{src:esc(cd.src)}):`${t("sh.where")} <a class="ext" href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener">${t("sh.lookup")} ›</a>`}</div>
  </div>`;
}
// Baanblad: wat je over een baan wilt weten vóór je kiest. live.cinfo = baan uit de zoeklijst (pick) of de huidige baan.
// Website, telefoon en aantal holes komen uit OpenStreetMap; recensies en reserveren openen in Safari (courseLinks, coursedata.js).
const courseKey=c=>c?String(c.type)+c.id:"";
const myStars=c=>{const r=(bag.reviews||{})[courseKey(c)];return r&&r.s?` <span class="cistar" aria-label="${t("ci.stars",{n:r.s})}">★${r.s}</span>`:"";};
function openCourseInfo(c,pick){
  live.cinfo=Object.assign({},c,{pick:!!pick});
  const k=courseKey(c);live.cinfoTags=live.cinfoTags||{};
  if(!(k in live.cinfoTags)){ // eerder opgehaald? Dan staat de website er meteen (30 dagen bewaard op dit apparaat)
    try{const x=storeGet(LS+".cinfo."+k,null);if(x&&Date.now()-x.at<30*864e5)live.cinfoTags[k]=x.tags;}catch(e){}}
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
const CI_ROWS=[["book","ci.book","ci.bookBtn"],["rev","ci.rev","ci.revBtn"],["info","ci.info","ci.infoBtn"]]; // sleutels in lang-*.js
function ciPrefs(){try{return storeGet(LS+".linkpref",{})||{};}catch(e){return{};}}
function cinfoLinksHtml(){
  const c=live.cinfo,tg=(live.cinfoTags||{})[courseKey(c)],cc=courseCountry(c,tg),O=courseOptions(c,tg,cc),pf=ciPrefs();
  const facts=[c.place,c.km!=null?nlNum(Math.round(c.km*10)/10)+" km":"",O.holes?t("hp.nHoles",{n:+O.holes}):""].filter(Boolean).join(" · ");
  if(tg===null){const w={id:"web",t:t("ci.webSearch"),u:"https://www.google.com/search?q="+encodeURIComponent(c.name+" golf website")};O.book.unshift(w);O.info.unshift(w);}
  const row=([k,lbl,btn])=>{let list=O[k].slice();const pi=list.findIndex(o=>o.id===pf[k+cc]);
    if(list[0].id==="web"&&pi>1)list.splice(1,0,list.splice(pi,1)[0]); // eerdere keuze op plek 2
    const pick=list[0].id==="web"?list[0]:list.find(o=>o.id===pf[k+cc])||list[0]; // website van de club altijd standaard
    const wait=tg===null&&k!=="rev"; // nog bezig: website hoort hier straks bovenaan
    return`<div class="cirow"><label class="label" for="ciSel-${k}">${t(lbl)}</label><div class="cictl">
      <select id="ciSel-${k}" data-cisel="${k}" data-cc="${esc(cc)}"${wait?" disabled":""}>${list.map(o=>`<option value="${esc(o.u)}" data-id="${o.id}"${o===pick?" selected":""}>${esc(o.t)}</option>`).join("")}</select>
      ${wait?`<span class="btn ciwait" aria-hidden="true"><i class="cispin"></i></span>`:`<a class="btn" id="ciGo-${k}" href="${esc(pick.u)}" target="_blank" rel="noopener">${t(btn)}</a>`}</div></div>`;};
  return`${facts?`<div class="small">${esc(facts)}</div>`:""}${tg===null?`<div class="cistat wait" role="status"><i class="cispin"></i><span><b>${t("ci.webFind")}</b><br>${t("ci.webWait")}</span></div>`:`<div class="cistat" role="status">${O.book[0]&&O.book[0].id==="web"?"✓ "+t("ci.webFound"):t("ci.webNone")}</div>`}
    ${CI_ROWS.map(row).join("")}
    ${O.phone?`<a class="linkbtn" href="tel:${esc(O.phone)}">${t("ci.call",{phone:esc(O.phone)})}</a>`:""}
    <div class="small">${t("ci.safari")}</div>`;
}
function courseInfoBody(){
  const c=live.cinfo;if(!c)return"";
  const k=courseKey(c),h=courseHist(roundHistory,c.name),rv=(bag.reviews||{})[k]||{s:0,t:""};
  const vs=v=>v===0?"E":(v>0?"+":"−")+Math.abs(v),M=t("c.months").split(" ");
  const dt=s=>{const p=String(s).split("-");return p.length===3?`${+p[2]} ${M[+p[1]-1]} ${p[0]}`:s;};
  return`<div class="cinfo">
    ${c.pick?`<button type="button" class="btn" data-act="cinfoPick">${t("ci.pick")}</button>`:""}
    <div id="cinfoLinks">${cinfoLinksHtml()}</div>
    <span class="label">${t("ci.myRounds")}</span>
    <div>${h?t("ci.hist",{n:h.n,last:dt(h.last),best:vs(h.best),avg:vs(h.avg)}):`<span class="small">${t("ci.notPlayed")}</span>`}</div>
    <span class="label">${t("ci.myRating")}</span>
    <div class="cistars" role="group" aria-label="${t("ci.starsAria")}">${[1,2,3,4,5].map(n=>`<button type="button" data-cstar="${n}" aria-pressed="${n<=rv.s}" aria-label="${t("ci.stars",{n})}">★</button>`).join("")}</div>
    <span class="clearwrap"><textarea id="cinfoNote" rows="2" maxlength="300" placeholder="${t("ci.notePh")}">${esc(rv.t||"")}</textarea><button type="button" class="clearx" data-clearfor="cinfoNote" aria-label="${t("c.clearField")}">✕</button></span>
    <div class="small">${t("ci.private")}</div></div>`;
}
// Sterren of notitie bewaren (s=0 en lege notitie = weg)
function setReview(c,s,t){
  const k=courseKey(c),cur=(bag.reviews||{})[k]||{s:0,t:""},n={s:s!=null?s:cur.s,t:t!=null?String(t).slice(0,300):cur.t,d:new Date().toISOString().slice(0,10)};
  const r=Object.assign({},bag.reviews);if(n.s||n.t.trim())r[k]=n;else delete r[k];bag.reviews=r;persist();
}
