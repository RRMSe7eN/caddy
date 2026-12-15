/* Mijn Caddy - util.js
   Algemene hulpjes: geo-berekeningen (afstand, richting, polygonen) en tekst/getallen. */
"use strict";
/* ================= Geo-hulpjes ================= */
const DEG=Math.PI/180;
// Meter per graad noord-zuid, dezelfde aarde als dist() hieronder (±111.195 m). Oost-west: M_DEG × cos(breedte).
const M_DEG=6371000*DEG;
function dist(a,b){const R=6371000,dLa=(b[0]-a[0])*DEG,dLo=(b[1]-a[1])*DEG;const s=Math.sin(dLa/2)**2+Math.cos(a[0]*DEG)*Math.cos(b[0]*DEG)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(s)));}
function brg(a,b){const y=Math.sin((b[1]-a[1])*DEG)*Math.cos(b[0]*DEG);const x=Math.cos(a[0]*DEG)*Math.sin(b[0]*DEG)-Math.sin(a[0]*DEG)*Math.cos(b[0]*DEG)*Math.cos((b[1]-a[1])*DEG);return(Math.atan2(y,x)/DEG+360)%360;}
function centroid(p){let n=p.length;if(n>2&&p[0][0]===p[n-1][0]&&p[0][1]===p[n-1][1])n--;let la=0,lo=0;for(let i=0;i<n;i++){la+=p[i][0];lo+=p[i][1];}return[la/n,lo/n];}
function lineLen(l){let s=0;for(let i=1;i<l.length;i++)s+=dist(l[i-1],l[i]);return s;}
const rd6=x=>Math.round(x*1e6)/1e6;

/* ================= Algemene hulpjes ================= */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const r=n=>Math.round(n);
const sgn=n=>(r(n)>0?"+":r(n)<0?"−":"±")+Math.abs(r(n));
const clubNum=v=>{const n=parseFloat(String(v).replace(",","."));return isNaN(n)?0:Math.max(0,Math.min(400,Math.round(n)));}
const clampInt=(v,lo,hi,def)=>{const n=parseInt(String(v).replace(/[−–]/g,"-"),10);return isNaN(n)?def:Math.max(lo,Math.min(hi,n));};

// Kommagetal uit een invoerveld ("24,5", "+2" = plushandicap −2); leeg of ongeldig = null
const decNum=(v,lo,hi)=>{const s=String(v==null?"":v).trim().replace(",",".").replace(/[−–]/g,"-");if(!s)return null;
  const n=parseFloat(s.replace(/^\+/,"-"));return isNaN(n)?null:Math.max(lo,Math.min(hi,Math.round(n*10)/10));};
// Waarde op een bepaald percentage van een gesorteerde lijst (0.1 = 10%), met tussenwaarden
function pctl(sorted,p){
  if(!sorted.length)return null;
  const i=(sorted.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);
  return sorted[lo]+(sorted[hi]-sorted[lo])*(i-lo);
}
const sameName=(a,b)=>String(a).trim().toLowerCase()===String(b).trim().toLowerCase();
const nameKey=s=>String(s).toLowerCase().replace(/[°\s-]/g,""); // "LW 60" = "LW 60°" = "lw-60"
function pip(pt,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];
  if((a[0]>pt[0])!==(b[0]>pt[0])&&pt[1]<(b[1]-a[1])*(pt[0]-a[0])/(b[0]-a[0])+a[1])c=!c;}return c;}
function destPt(p,bearingDeg,m){return[p[0]+m*Math.cos(bearingDeg*DEG)/M_DEG,p[1]+m*Math.sin(bearingDeg*DEG)/(M_DEG*Math.cos(p[0]*DEG))];}
function pointAlong(path,m){
  let cum=0;
  for(let i=1;i<path.length;i++){const d=dist(path[i-1],path[i]);if(cum+d>=m&&d>0){const t=(m-cum)/d;return[path[i-1][0]+t*(path[i][0]-path[i-1][0]),path[i-1][1]+t*(path[i][1]-path[i-1][1])];}cum+=d;}
  return path[path.length-1];
}
function circlePoly(c,rad){const out=[];for(let i=0;i<=16;i++)out.push(destPt(c,i*22.5,rad));return out;}
// fetch met time-out: bij zwak bereik na ms een fout in plaats van eindeloos wachten. Een time-out geeft een TypeError,
// net als geen internet, zodat overal dezelfde melding "Geen verbinding" verschijnt.
function fetchT(url,opts,ms){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||15000);
  return fetch(url,Object.assign({},opts,{signal:c.signal})).catch(e=>{throw c.signal.aborted?new TypeError("Time-out"):e;}).finally(()=>clearTimeout(t));
}
// Knop die er grijs uitziet maar wel reageert: tik = korte melding waarom (events.js). why/sub = tekstsleutels.
// Zo weet je wat je moet doen, in plaats van een knop die niets doet.
const offAttr=(why,sub)=>`aria-disabled="true" data-why="${why}"${sub?` data-whysub="${sub}"`:""}`;
// Een script pas laden als het nodig is (bijv. tour.js). Eén keer per bestand; mislukt = false (dan later opnieuw proberen)
const scriptsLoading={};
function loadScript(src){
  if(typeof document==="undefined")return Promise.resolve(false);
  return scriptsLoading[src]=scriptsLoading[src]||new Promise(ok=>{const s=document.createElement("script");s.src=src;
    s.onload=()=>ok(true);s.onerror=()=>{delete scriptsLoading[src];s.remove();ok(false);};document.head.appendChild(s);});
}
const tourSrc=()=>"js/tour.js?v="+(typeof APP_VERSION!=="undefined"?APP_VERSION:"");
