/* Mijn Caddy - play-actions.js
   Knoppen en invoer van fase 2–4 (kaartlagen, tee, besparingsmodus, notities, doelhandicap, spelvorm).
   events.js roept playClick/playInput eerst aan; geven die true terug, dan is de actie afgehandeld. */
"use strict";
function playClick(btn){
  const d=btn.dataset;
  if(panelClick(btn))return true;    // overlay.js: panelen openen en sluiten
  if(hzClick(d))return true; // bunker of water tekenen en verwijderen (hieronder)
  if(holePickClick(btn))return true; // holeplay.js: hole kiezen en terug
  if(planClick(btn))return true; // plan.js: ronde plannen, Alleen bekijken, waarschuwing ver van de baan
  if(d.act==="checkVersion"){checkVersion(true);return true;} // toast.js (versie controleren)
  if(d.act==="favClub"){const c=bag.clubs.find(x=>x.id===d.id);if(c){if(c.fav)delete c.fav;else c.fav=true;bag.example=false;persist();render();}return true;} // ★ voorkeursclub (advice.js pickClub)
  if(d.act==="toolsToggle"){ui.toolsOpen=!ui.toolsOpen;render();return true;} // map-tools.js
  if(d.pinq){greenQuick(d.pinq);render();return true;} // view-green.js: vlag voor / midden / achter
  if(d.toolside){toolSide(d.toolside,d.v);render();return true;} // map-tools.js: Knoppen op de kaart
  if(d.toolmove){toolMove(d.toolmove,+d.dir);render();return true;}
  if(d.teecol){teeColPick(d.teecol,d.rk);toast(`Tee ${teeColor(d.teecol).name}`,{kind:"ok"});render();return true;} // tee-color.js
  if(d.teer!=null){teePick(d.rk,+d.teer);render();return true;} // coursedata.js
  if(d.act==="siClear"){const h=curHole();if(h){setSiFix(h,null);render();}return true;}
  if(d.parfix){const h=course&&course.holes[+d.pi];if(h){setParFix(h,+d.parfix);if(ui.sheet)ui.sheet.par=+d.parfix;render();}return true;} // coursedata.js
  if(roundFlowClick(d.act))return true; // round-flow.js
  if(d.act==="gpxShare"){gpxShare();return true;} // trail.js
  if(d.gpx){gpxShareRound(d.gpx);return true;}
  if(d.hz!=null){const z=hazardRows(live.adv)[+d.hz];if(z&&z.pts){live.hzFlash={pts:z.pts,until:Date.now()+3000};closePanel();ui.tab="baan";render();setTimeout(()=>{if(live.hzFlash&&Date.now()>=live.hzFlash.until){live.hzFlash=null;render();}},3100);}return true;} // Hindernissen: tik = oplichten op de kaart (map.js)
  if(d.act==="fullToggle"){live.full=!live.full;render();window.scrollTo(0,0);return true;} // map-tools.js fullBtn
  if(d.act==="lang"){setLang(d.val);return true;} // Meer › Taal / Language (i18n.js)
  // Rondleiding starten (tour.js; eerst laden als dat nog niet gebeurd is)
  if(d.act==="tour"){const go=()=>tourStart(d.val);if(typeof tourStart==="function")go();else loadScript(tourSrc()).then(ok=>ok?go():toast(t("set.langFail"),{kind:"warn"}));return true;}
  if(d.beta){const k=d.beta;ui.beta=Object.assign({},ui.beta,{[k]:!betaOn(k)});if(!ui.beta[k])delete ui.beta[k];persist();render();return true;} // Meer › Bèta (config.js)
  if(d.act==="trailFine"){ui.trailFine=!ui.trailFine;persist();render();return true;} // Meer › Strava-route nauwkeurig (trail.js)
  if(d.act==="bkTrails"){ui.bkTrails=!ui.bkTrails;render();return true;} // Back-up: routes meenemen (backup.js)
  if(d.act==="restore"&&typeof trailFromBackup==="function")trailFromBackup(document.getElementById("backup").value); // routes erbij; de rest doet events.js
  if(d.act==="navStyle"){ui.navStyle=d.val==="labels"?"labels":null;persist();render();return true;} // Meer › Onderbalk
  // Licht of donker (store.js): Automatisch uit = vast op wat je nu ziet; daarna kies je Donker aan of uit
  if(d.act==="themeAuto"){const dark=typeof matchMedia==="function"&&matchMedia("(prefers-color-scheme: dark)").matches;setTheme(loadTheme()==="auto"?(dark?"dark":"light"):"auto");render();return true;}
  if(d.act==="themeDark"){setTheme(loadTheme()==="dark"?"light":"dark");render();return true;}
  if(d.act==="speakAuto"||d.act==="speakShort"){ui[d.act]=!ui[d.act];persist();render();return true;} // speak.js
  if(d.act==="speak"&&!course){speakNow(t("spk.sample"));return true;} // Meer › Voorlezen proberen zonder baan: een voorbeeldzin
  if(d.act==="speak"){const h=curHole();speakNow(speakText(h,holeAdvice(h,gpsInfo()),holeNoOf(ui.hole)));return true;} // speak.js
  if(d.layer){const cur=ui.mapLayers==null?"as":ui.mapLayers;ui.mapLayers=cur.includes(d.layer)?cur.replace(d.layer,""):cur+d.layer;persist();render();return true;}
  // Kaartknoppen (map-tools.js): Mikpunt / Spreiding aan of uit (met één korte uitleg), Kaart = volgende weergave
  if(d.act==="layerA"||d.act==="layerS"){const k=d.act==="layerA"?"a":"s",cur=ui.mapLayers==null?"as":ui.mapLayers,on=!cur.includes(k);
    ui.mapLayers=on?cur+k:cur.replace(k,"");persist();render();toast(t(on?"tool."+(k==="a"?"aim":"spread")+".on":"tool.off",{name:t("tool."+(k==="a"?"aim":"spread"))}));return true;}
  if(d.act==="mapView"){const vs=mapViews(ui.saver),i=vs.indexOf(mapViewNow());ui.mapStyle=vs[(i+1)%vs.length]||"photo";persist();render();return true;}
  if(d.tee!=null){setTeeAdj(+d.tee===0?0:teeAdj()+ +d.tee);render();return true;}
  if(d.saver){ui.saver=!ui.saver;persist();if(typeof restartGps==="function")restartGps();render();return true;}
  if(d.set==="trendM")ui.trendPick=null; // andere maatstaf: gekozen punt vergeten (de rest doet events.js)
  // Spelvorm (view-game.js): kiezen, spelers toevoegen/weghalen, score per hole van een flightgenoot
  if(d.gmode!=null){const g=round.game=round.game||{players:[]};g.mode=d.gmode||null;persist();render();return true;}
  if(d.gmate!=null){const m=(bag.mates||[])[+d.gmate],ps=round.game.players=round.game.players||[],e=ps.findIndex(p=>(!(p.name||"").trim()||isDefaultPlayer(p.name))&&!(p.scores||[]).some(s=>s!=null));
    if(m){const np={name:m.name,hi:m.hi,scores:[]};if(e>=0)ps[e]=np;else ps.push(np);}persist();render();return true;} // lege rij invullen in plaats van erbij
  if(d.gadd){const ps=round.game.players=round.game.players||[];ps.push({name:t("gm.playerN",{n:ps.length+2}),hi:DEFAULT_HI,scores:[]});persist();render();
    const el=document.getElementById("gname"+(ps.length-1));if(el)el.focus();return true;} // cursor meteen in het naamveld
  if(d.gdel!=null){round.game.players.splice(+d.gdel,1);persist();render();return true;}
  // Score van een flightgenoot: eerst een concept op het formulier (ui.sheet.gs); bewaard pas met Opslaan (gameDraftApply, view-game.js)
  if(d.gs&&ui.sheet){const[k,dd]=d.gs.split(":").map(Number),s=ui.sheet,p=round.game.players[k];s.gs=s.gs||{};
    const cur=k in s.gs?s.gs[k]:(p.scores||[])[s.from]??null;s.gs[k]=cur==null?round.holes[s.from].par:Math.max(1,Math.min(15,cur+dd));render();return true;}
  if(d.gclr!=null&&ui.sheet){const s=ui.sheet;s.gs=s.gs||{};s.gs[+d.gclr]=null;render();return true;}
  return false;
}
function playInput(el){
  if(el.id==="holeNote"){setHoleNote(curHole(),el.value);return true;}
  // Flightgenoot: naam en handicap bewaren terwijl je typt, zonder het venster opnieuw te tekenen (anders valt een tik op ✕ of + Speler weg)
  {const m=/^g(name|hcp)(\d+)$/.exec(el.id);if(m&&round.game&&round.game.players[+m[2]]){const p=round.game.players[+m[2]];
    if(m[1]==="name")p.name=el.value.trim().slice(0,20);else p.hi=decNum(el.value,-10,54);persist();return true;}}
  return false;
}
function playChange(el){
  if(el.dataset.sifix){const h=curHole();if(h){setSiFix(h,+el.value||null);render();}return true;} // strokeindex (coursedata.js)
  // Doelhandicap: bij een nieuw doel onthouden waar je toen stond, voor de voortgangsbalk
  if(el.id==="hcpTarget"){const v=decNum(el.value,-10,54);
    if(v!==bag.hcpTarget){const o=hcpOverview(roundHistory,bag.hcp,v,null,null);bag.hcpTarget=v;bag.hcpStart=v==null?null:o.now;}
    persist();render();return true;}
  {const m=/^g(name|hcp)(\d+)$/.exec(el.id);if(m&&round.game&&round.game.players[+m[2]]){const p=round.game.players[+m[2]];
    if(m[1]==="name")p.name=el.value.trim().slice(0,20);else p.hi=decNum(el.value,-10,54);persist();return true;}} // geen render: zie playInput
  return false;
}
// Eigen bunker of water (coursedata.js addOwnHz): starten vanuit "Klopt de hole niet?", tikken op de kaart (map.js), klaar of terug
function hzClick(d){
  if(d.act==="hzDraw"){live.drawHz={t:["water","green"].includes(d.t)?d.t:"bunker",pts:[]};live.placeTee=live.placeGreen=live.placePin=false;live.tap=null;ui.tab="baan";closePanel();return true;}
  if(d.act==="hzUndo"){if(live.drawHz){live.drawHz.pts.pop();render();}return true;}
  if(d.act==="hzCancel"){live.drawHz=null;render();return true;}
  if(d.act==="hzDone"){const z=live.drawHz;if(!z||z.pts.length<3)return true;
    if(z.t==="green"){const h=curHole(),k=h.loop+"|"+h.no,was=grFixes()[k],wasFix=course.gfix&&course.gfix[k];setGreenDraw(h,z.pts);live.drawHz=null;render(); // green: zie coursedata.js
      toast(t("bt.greenDrawn"),{sub:t("place.remember"),undo:()=>{const x=grFixes();if(was)x[k]=was;else delete x[k];storeSet(grFixKey(),JSON.stringify(x),true);if(wasFix)setGreenFix(h,wasFix);else{orientHoles(course.allHoles,course.feats);syncHoles();saveCourse();}render();}});return true;}const id=addOwnHz(z.t,z.pts);live.drawHz=null;render();
    toast(t(z.t==="water"?"hz.addedWater":"hz.addedBunker"),{sub:t("hz.remembered"),undo:()=>{delOwnHz(id);render();}});return true;}
  if(d.hzdel){const id=d.hzdel,was=delOwnHz(id);render();
    if(was)toast(t("bt.hzDeleted"),{undo:()=>{const x=hzFixes();x[id]=was;saveOwnHz(x);render();}});return true;}
  return false;
}
