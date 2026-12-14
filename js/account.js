/* Mijn Caddy - account.js
   Inloggen met een link per e-mail (Firebase Authentication, via de REST-API: geen extra bibliotheek nodig).
   Op dit apparaat bewaren we alleen e-mailadres, gebruikers-id en de sleutels (tokens) van Firebase. Geen wachtwoorden. */
"use strict";
let account=null; // {email, uid, idToken, refreshToken, exp}
function loadAccount(){try{const a=JSON.parse(localStorage.getItem(LS+".account")||"null");account=a&&a.uid&&a.refreshToken?a:null;}catch(e){account=null;}}
function saveAccount(){if(account)storeSet(LS+".account",JSON.stringify(account),true);else storeDel(LS+".account");}
function storedLoginEmail(){try{return localStorage.getItem(LS+".loginEmail")||"";}catch(e){return"";}}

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
  UNAUTHORIZED_DOMAIN:"Dit webadres staat niet bij 'Authorized domains' in Firebase.",
  INVALID_CONTINUE_URI:"Dit webadres staat niet bij 'Authorized domains' in Firebase.",
  OPERATION_NOT_ALLOWED:"Inloggen met een e-maillink staat nog niet aan in Firebase (Authentication › Sign-in method)."
};
function authErr(code){const k=String(code||"").split(/[ :]/)[0];return AUTH_ERR[k]||`Inloggen lukte niet (${k||"onbekende fout"}). Probeer het opnieuw.`;}
// Zonder internet geeft fetch een TypeError: dan een duidelijke melding
const netMsg=e=>e instanceof TypeError?"Geen internetverbinding. Probeer het opnieuw als je verbinding hebt.":(e&&e.message)||"Er ging iets mis.";

async function authPost(url,body,form){
  const res=await fetch(url,{method:"POST",headers:{"Content-Type":form?"application/x-www-form-urlencoded":"application/json"},
    body:form?new URLSearchParams(body).toString():JSON.stringify(body)});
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
  try{localStorage.setItem(LS+".loginEmail",email);}catch(e){}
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
  try{localStorage.removeItem(LS+".loginEmail");}catch(e){}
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
