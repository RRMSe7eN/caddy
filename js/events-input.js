/* Mijn Caddy - events-input.js
   Invoer: typen (input), velden wijzigen (change), inloggen met de maillink, clubkeuze uit de lijst,
   en toetsen. De knoppen (click) staan in events.js. */
"use strict";
// Inloglink aanvragen: Firebase stuurt een mail met een link
async function acctSend(){
  const email=ui.acctEmail!=null?ui.acctEmail:storedLoginEmail();
  ui.acctBusy=true;ui.acctMsg=null;render();
  try{ui.acctEmail=await sendLoginLink(email);ui.acctStep="sent";ui.acctLink="";persist();}
  catch(err){ui.acctMsg={err:true,t:netMsg(err)};}
  ui.acctBusy=false;render();
}
// Inloggen met de geplakte link uit de mail
async function acctLogin(){
  const p=parseOobCode(ui.acctLink||"");
  if(!p){ui.acctMsg={err:true,t:"Dit lijkt geen inloglink. Kopieer de hele link uit de mail en plak hem hier."};render();return;}
  ui.acctBusy=true;ui.acctMsg=null;render();
  try{await signInWithCode(ui.acctEmail!=null?ui.acctEmail:storedLoginEmail(),p.code);const m=afterSignIn();
    ui.acctStep=null;ui.acctLink="";ui.acctMsg={t:m};persist();syncNow();}
  catch(err){ui.acctMsg={err:true,t:netMsg(err)};}
  ui.acctBusy=false;render();
}
function openPicker(id){
  ui.picking=id;ui.pickQ="";ui.armed=null;ui.swapMsg=null;render();
  const q=document.getElementById("pickq");
  if(q){q.focus();q.scrollIntoView({block:"center",behavior:"smooth"});}
}
view.addEventListener("input",e=>{
  const el=e.target;
  if(el.id==="repNote"&&live.report){live.report.note=el.value;const p=document.getElementById("repPrev");if(p)p.textContent=reportNow();return;} // Probleem melden
  if(playInput(el))return;
  if(el.id==="course"){round.course=el.value.slice(0,80);persist();return;}
  if(el.id==="cinfoNote"&&live.cinfo){setReview(live.cinfo,null,el.value);return;} // baanblad (view-course.js)
  if(el.id==="acctEmail"){ui.acctEmail=el.value.slice(0,120);return;}
  if(el.id==="acctLink"){ui.acctLink=el.value.slice(0,2000);return;}
  // Zoekveld: wat je typt meteen onthouden (zodat het nooit terugspringt), zoeken pas als je even stopt met typen
  if(el.id==="q"){ui.courseQ=el.value;clearTimeout(searchTimer);const v=el.value;searchTimer=setTimeout(()=>searchName(v),400);return;}
  if(el.id==="pickq"){ui.pickQ=el.value;const l=document.getElementById("pickList");if(l)l.innerHTML=pickOptions();
    const bc=document.getElementById("brandChips"),cur=bag.clubs.find(c=>c.id===ui.picking);if(bc&&cur)bc.innerHTML=brandChips(cur);return;}
  const row=el.closest(".club");
  if(row){const c=bag.clubs.find(x=>x.id===row.dataset.id);if(!c)return;const f=el.dataset.f;
    c[f]=clubNum(el.value);bag.example=false;persist();
    const ov=document.getElementById("overview");if(ov)ov.innerHTML=overviewHtml();}
});
view.addEventListener("change",e=>{
  if(playChange(e.target))return;
  const el=e.target;
  if(el.dataset.cisel){const k=el.dataset.cisel,o=el.selectedOptions[0],a=document.getElementById("ciGo-"+k);if(a)a.href=el.value; // baanblad: keuze onthouden per soort en land
    const p=ciPrefs();p[k+(el.dataset.cc||"")]=o&&o.dataset.id;storeSet(LS+".linkpref",JSON.stringify(p),false);return;}
  const map={dist:["dist",1,600,140],elev:["elev",-80,80,0],temp:["temp",-10,45,15],planLen:["planLen",50,700,360]};
  if(map[el.id]){const[k,lo,hi,d]=map[el.id];ui[k]=clampInt(el.value,lo,hi,d);persist();render();return;}
  if(el.id==="fav"){bag.fav=clampInt(el.value,30,200,90);persist();render();return;}
  // Handicap (index) en per baan de course rating en slope (Stableford, handicap.js)
  if(el.id==="hcpIdx"){bag.hcp=decNum(el.value,-10,54);persist();render();return;}
  if(el.id==="cr"||el.id==="slope"){const k=el.dataset.rk||ratingKey(),cd=course?courseData(course.name,((course.holes&&course.holes[0])||(course.allHoles&&course.allHoles[0])||{}).loop):null;
    const rt=Object.assign({cr:null,slope:null},(bag.ratings||{})[k]||defaultRating(cd));
    delete rt.t; // zelf getypt: geen tee van de scorekaart meer
    if(el.id==="cr")rt.cr=decNum(el.value,20,90);else{const v=decNum(el.value,55,155);rt.slope=v==null?null:Math.round(v);}
    bag.ratings=Object.assign({},bag.ratings,{[k]:rt});persist();render();return;}
  if(el.id==="shotClub"){ui.shotClub=el.value;persist();render();return;}
  if(el.id==="rangeFrom"||el.id==="rangeTo"){ui[el.id]=+el.value;persist();render();return;}
  if(el.closest(".club")){sortBag();persist();render();}
});

function applyPick(name,custom){
  const opt=custom?{name:String(name).trim().slice(0,24),carry:0,total:0}:CATALOG.find(x=>x.name===name);
  if(!opt||!opt.name)return;
  const est=custom?{carry:0,total:0}:estimate(opt);
  let id;
  if(String(ui.picking).startsWith("new")){id="c"+Date.now().toString(36);const out=ui.picking==="new-out";
    bag.clubs.push({id,name:opt.name,carry:est.carry,total:est.total,brand:"",inBag:!out});
    ui.swapMsg=`${opt.name} toegevoegd${out?" bij 'niet in mijn tas'":""}${est.carry?` met een geschatte carry van ${est.carry} m`:""}. Vul je eigen afstand in als die anders is.`;}
  else{const c=bag.clubs.find(x=>x.id===ui.picking);if(!c)return;id=c.id;const old=c.name,oldCarry=+c.carry;
    c.name=opt.name;if(!custom){c.carry=est.carry;c.total=est.total;}
    const diff=est.carry-oldCarry;
    ui.swapMsg=`${old} vervangen door ${opt.name}${est.carry?`: geschat ${est.carry} m carry (${diff>0?diff+" m langer":diff<0?(-diff)+" m korter":"even ver"})`:""}. De lijst is bijgewerkt; pas de afstand aan als die anders is.`;}
  bag.example=false;sortBag();ui.flash=id;ui.picking=null;ui.pickQ="";persist();render();
  if(String(ui.swapMsg).includes("toegevoegd"))toast(`${opt.name} toegevoegd`,{kind:"ok",sub:ui.swapMsg.includes("niet in mijn tas")?"Niet in je tas":"In je tas"}); // toast.js
  ui.flash=null;
}
view.addEventListener("keydown",e=>{
  if(e.target.id==="pickq"&&e.key==="Escape"){ui.picking=null;ui.pickQ="";render();return;}
  if(e.key!=="Enter"||e.target.tagName!=="INPUT")return;
  if(e.target.id==="q"){e.preventDefault();clearTimeout(searchTimer);searchName(e.target.value);e.target.blur();return;}
  if(e.target.id==="pickq"){e.preventDefault();const first=document.querySelector("#pickList button");if(first)first.click();return;}
  e.target.blur();
});
// ✕ in een veld (clearwrap): leegmaken alsof je het zelf wist, en het toetsenbord open houden
document.addEventListener("pointerdown",e=>{if(e.target.closest("[data-clearfor]"))e.preventDefault();},true); // veld niet laten blurren
document.addEventListener("click",e=>{const b=e.target.closest("[data-clearfor]");if(!b)return;e.preventDefault();e.stopPropagation();
  const id=b.dataset.clearfor,el=document.getElementById(id);if(!el)return;el.value="";el.dispatchEvent(new Event("input",{bubbles:true}));
  const now=document.getElementById(id);if(now)now.focus();},true);
// Korte getallen en namen: bij tikken alles selecteren, zodat je er meteen overheen typt
document.addEventListener("focusin",e=>{const el=e.target;
  if(el.tagName==="INPUT"&&(/^(numeric|decimal)$/.test(el.inputMode)||/^gname\d/.test(el.id)))setTimeout(()=>{try{el.select();}catch(_){}} ,0);});
