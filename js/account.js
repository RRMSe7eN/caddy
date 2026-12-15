/* Mijn Caddy - account.js
   Inloggen met een link per e-mail (Firebase Authentication, via de REST-API: geen extra bibliotheek nodig).
   Op dit apparaat bewaren we alleen e-mailadres, gebruikers-id en de sleutels (tokens) van Firebase. Geen wachtwoorden. */
"use strict";
let account=null; // {email, uid, idToken, refreshToken, exp}
function loadAccount(){try{const a=storeGet(LS+".account",null);account=a&&a.uid&&a.refreshToken?a:null;}catch(e){account=null;}}
function saveAccount(){if(account)storeSet(LS+".account",JSON.stringify(account),true);else storeDel(LS+".account");}
function storedLoginEmail(){try{return storeLS().getItem(LS+".loginEmail")||"";}catch(e){return"";}}

// Foutcodes van Firebase in gewone taal
const AUTH_ERR={
  INVALID_OOB_CODE:"Deze link is al gebruikt of klopt niet. Vraag een nieuwe link aan.",
  EXPIRED_OOB_CODE:"Deze link is verlopen. Vraag een nieuwe link aan.",
  INVALID_EMAIL:"Dit e-mailadres klopt niet.",
  MISSING_EMAIL:"Vul je e-mailadres in.",
  TOO_MANY_ATTEMPTS_TRY_LATER:"Te veel pogingen. Probeer het over een paar minuten opnieuw.",
  QUOTA_EXCEEDED:"Er zijn vandaag te veel inlogmails verstuurd. Probeer het morgen opnieuw.",
  USER_DISABLED:"Dit account is uitgeschakeld.",
  TOKEN_EXPIRED:"Je bent uitgelogd. Log opnieuw in.",
  INVALID_REFRESH_TOKEN:"Je bent uitgelogd. Log opnieuw in.",
  USER_NOT_FOUND:"Je bent uitgelogd. Log opnieuw in.",
  UNAUTHORIZED_DOMAIN:"Inloggen is vanaf dit webadres nog niet toegestaan. Open de app via het gewone adres.",
  INVALID_CONTINUE_URI:"Inloggen is vanaf dit webadres nog niet toegestaan. Open de app via het gewone adres.",
  OPERATION_NOT_ALLOWED:"Inloggen met een e-maillink is nu niet mogelijk. Gebruik de app zonder inloggen; je gegevens blijven op dit apparaat.",
  CREDENTIAL_TOO_OLD_LOGIN_AGAIN:"Voor de veiligheid moet je net opnieuw zijn ingelogd. Log uit en weer in, en probeer het dan meteen nog eens."
};
// Melding bij een inlogfout. De technische code komt alleen in het foutlogboek (Meer › Probleem melden), niet in beeld.
function authErr(code){const k=String(code||"").split(/[ :]/)[0];if(typeof logError==="function")logError("Inloggen: "+(k||"onbekende fout"),"account.js");return AUTH_ERR[k]||"Inloggen lukte niet. Probeer het opnieuw.";}
// Zonder internet geeft fetch een TypeError: dan een duidelijke melding
const netMsg=e=>e instanceof TypeError?"Geen internetverbinding. Probeer het opnieuw als je verbinding hebt.":(e&&e.message)||"Dat lukte niet. Controleer je internet en probeer het opnieuw.";

async function authPost(url,body,form){
  const res=await fetchT(url,{method:"POST",headers:{"Content-Type":form?"application/x-www-form-urlencoded":"application/json"},
    body:form?new URLSearchParams(body).toString():JSON.stringify(body)},20000);
  const j=await res.json().catch(()=>({}));
  if(!res.ok){const code=j.error&&j.error.message;const e=new Error(authErr(code));e.code=code;throw e;}
  return j;
}
const validEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e||"").trim());
// Waar de link in de mail naartoe verwijst: deze pagina, zonder ?… en #…
const appUrl=()=>location.origin+location.pathname;

async function sendLoginLink(email){
  email=String(email||"").trim().toLowerCase();
  if(!validEmail(email))throw new Error(AUTH_ERR.INVALID_EMAIL);
  await authPost(FB_AUTH+"sendOobCode?key="+FIREBASE.apiKey,{requestType:"EMAIL_SIGNIN",email,continueUrl:appUrl(),canHandleCodeInApp:true});
  storeSet(LS+".loginEmail",email,false);
  return email;
}
// Haalt de inlogcode (oobCode) uit een geplakte link. De link in de mail verwijst soms door via een andere link
// (continueUrl/link), daarom zoeken we ook daarin. Geeft {code, mode} of null.
function parseOobCode(text,depth){
  depth=depth||0;if(depth>3)return null;
  const m=String(text||"").match(/https?:\/\/[^\s"'<>]+/);if(!m)return null;
  let u;try{u=new URL(m[0].replace(/&amp;/g,"&"));}catch(e){return null;}
  const code=u.searchParams.get("oobCode");
  if(code&&/^[\w-]{10,}$/.test(code))return{code,mode:u.searchParams.get("mode")};
  for(const k of["continueUrl","link","deep_link_id"]){const v=u.searchParams.get(k);if(v){const res=parseOobCode(v,depth+1);if(res)return res;}}
  return null;
}
async function signInWithCode(email,code){
  email=String(email||"").trim().toLowerCase();
  if(!validEmail(email))throw new Error("Vul eerst het e-mailadres in waarnaar de link is gestuurd.");
  const j=await authPost(FB_AUTH+"signInWithEmailLink?key="+FIREBASE.apiKey,{email,oobCode:code});
  account={email:j.email||email,uid:j.localId,idToken:j.idToken,refreshToken:j.refreshToken,exp:Date.now()+(+j.expiresIn||3600)*1000};
  saveAccount();
  try{storeLS().removeItem(LS+".loginEmail");}catch(e){}
  return account;
}
// Geldige sleutel voor de database. Een sleutel is een uur geldig; daarna halen we met de refresh-token een nieuwe.
async function idToken(force){
  if(!account)throw new Error("Niet ingelogd.");
  if(!force&&account.idToken&&account.exp>Date.now()+60000)return account.idToken;
  try{
    const j=await authPost(FB_TOKEN+"?key="+FIREBASE.apiKey,{grant_type:"refresh_token",refresh_token:account.refreshToken},true);
    account.idToken=j.id_token;account.refreshToken=j.refresh_token||account.refreshToken;account.exp=Date.now()+(+j.expires_in||3600)*1000;
    saveAccount();return account.idToken;
  }catch(e){
    // Sleutel ingetrokken of account verwijderd: uitloggen. Zonder internet blijf je gewoon ingelogd.
    if(e.code&&/TOKEN|USER/.test(e.code)){account=null;saveAccount();}
    throw e;
  }
}
function signOut(){account=null;saveAccount();}

/* Wisselen van account op één toestel. We onthouden wie hier het laatst was ingelogd (lastAcct). Logt daarna iemand
   anders in, dan eerst vragen: de gegevens van dit toestel wissen of samenvoegen? Zo komen rondes en notities van de
   vorige gebruiker niet ongemerkt in de cloud van de nieuwe. Nooit eerder ingelogd: dat zijn je eigen gegevens. */
const KEEP_KEYS=[".account",".loginEmail",".skin",".theme",".lang",".linkpref",".lastAcct"];
const lastAcct=()=>storeGet(LS+".lastAcct",null);
function rememberAcct(){if(account)storeSet(LS+".lastAcct",JSON.stringify({uid:account.uid,email:account.email}),true);}
const otherAcct=(prev,uid)=>!!(prev&&prev.uid&&uid&&prev.uid!==uid);
const maskMail=e=>{const[n,d]=String(e||"").split("@");return n&&d?n[0]+"…@"+d:"een ander account";};
// Alle persoonlijke gegevens van dit toestel weg: tas, rondes, banen, correcties, route. Account, skin en thema blijven.
function wipeLocal(){
  storeKeys().filter(k=>(k===LS||k.startsWith(LS+"."))&&!KEEP_KEYS.some(s=>k===LS+s)).forEach(k=>{try{storeLS().removeItem(k);}catch(e){}});
}
// Na inloggen (alle inlogroutes). Geeft de melding voor het Account-blok.
function afterSignIn(){
  forgetCloud();
  const prev=lastAcct();
  if(otherAcct(prev,account.uid)){syncMeta.switchFrom=maskMail(prev.email);saveSyncMeta();
    return"Je bent ingelogd. Kies eerst wat er met de gegevens op dit apparaat gebeurt.";}
  rememberAcct();return"Je bent ingelogd. Je gegevens worden nu gesynchroniseerd.";
}
// Keuze: "wipe" = dit apparaat leeg en alles uit je cloud halen; "merge" = samenvoegen met je account
function switchChoose(v){
  syncMeta.switchFrom=null;rememberAcct();
  if(v==="wipe"){wipeLocal();syncMeta={bagAt:0,histHash:"",last:0,dirty:false,fresh:true,choice:"cloud"};saveSyncMeta();location.reload();return;}
  saveSyncMeta();syncNow("full");
}
// Uitloggen en ook alles van dit apparaat wissen (bijvoorbeeld op een geleend of gedeeld toestel)
function signOutWipe(){signOut();wipeLocal();try{storeLS().removeItem(LS+".lastAcct");}catch(e){}location.reload();}

/* Privacy (venster Privacy en gegevens, view-settings.js): alles op dit apparaat wissen, of je account en alles in
   de cloud definitief verwijderen. Firebase verwijdert een account alleen als je kort geleden bent ingelogd. */
const RECENT_MS=4*60000; // Firebase eist ±5 minuten; wij nemen wat marge
// Wanneer ben je ingelogd? Staat in de sleutel zelf (auth_time, in seconden)
function loginAge(tok,now){
  try{const p=JSON.parse(atob(String(tok).split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));return now-p.auth_time*1000;}catch(e){return Infinity;}
}
// Eerst de gegevens (daarvoor is het account nog nodig), dan het account. Gespeelde banen staan als losse documenten
// onder users/<id>/courses; die gaan niet vanzelf mee, dus die eerst één voor één.
async function deleteCloud(){
  for(let round=0;round<20;round++){
    const j=await dbFetch("GET",null,"?pageSize=300&mask.fieldPaths=at",false,"/courses");
    const docs=(j&&j.documents)||[];if(!docs.length)break;
    for(const d of docs)await dbFetch("DELETE",null,null,false,"/courses/"+encodeURIComponent(d.name.split("/").pop()));
  }
  await dbFetch("DELETE");
}
async function deleteAccount(){
  const tok=await idToken();
  if(loginAge(tok,Date.now())>RECENT_MS)return{relogin:true};
  live.deleting=true; // geen synchronisatie meer die alles terugzet
  try{
    await deleteCloud();
    try{await authPost(FB_AUTH+"delete?key="+FIREBASE.apiKey,{idToken:await idToken()});}
    catch(e){return{err:"Je gegevens in de cloud zijn verwijderd en je bent uitgelogd, maar het account zelf niet: "+netMsg(e)};}
    return{ok:true};
  }finally{signOut();forgetCloud();try{storeLS().removeItem(LS+".lastAcct");}catch(e){}live.deleting=false;}
}
// Alles van dit apparaat af, ook je account en het bewaarde e-mailadres. Skin en thema blijven.
function wipeAll(){signOut();wipeLocal();[".lastAcct",".loginEmail",".account"].forEach(k=>{try{storeLS().removeItem(LS+k);}catch(e){}});location.reload();}
// Knoppen in het privacyvenster (events.js)
async function privClick(a){
  if(a==="privWipe"||a==="privDel"){live.privAsk=a;live.privMsg=null;}
  else if(a==="privNo")live.privAsk=null;
  else if(a==="privWipeYes"){wipeAll();return;}
  else if(a==="privRelogin"){const e=account&&account.email;signOut();forgetCloud();ui.acctEmail=e;live.privMsg=null;live.privAsk=null;openPanel("account");return;}
  else if(a==="privDelYes"){
    live.privBusy=true;render();
    let r;try{r=await deleteAccount();}catch(e){r={err:netMsg(e)};}
    live.privBusy=false;live.privAsk=null;
    live.privMsg=r.ok?{t:"Je account en alles in de cloud zijn verwijderd. Op dit apparaat staan je gegevens nog; die kun je hieronder wissen."}
      :r.relogin?{relogin:true,t:"Voor de veiligheid moet je net opnieuw zijn ingelogd. Log uit en weer in met een nieuwe link, en kies daarna binnen een paar minuten opnieuw Account verwijderen."}
      :{err:true,t:r.err};
  }
  render();
}
