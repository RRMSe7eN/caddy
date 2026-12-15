/* Mijn Caddy - ahn.js
   Hoogtekaart van Nederland (AHN, 0,5 m per pixel, open data van PDOK): een stukje ophalen en uitpakken.
   - wgsToRd / rdToWgs: GPS-coördinaten ↔ Rijksdriehoeksmeting (meters), benadering tot op ±1 m
   - decodeAhnTiff: het GeoTIFF-bestand van PDOK lezen (Deflate-gecomprimeerd, met "floating point predictor")
   Alleen in Nederland; daarbuiten bestaat deze kaart niet. */
"use strict";
const AHN_WCS="https://service.pdok.nl/rws/ahn/wcs/v1_0";
const inNL=p=>p&&p[0]>50.7&&p[0]<53.6&&p[1]>3.2&&p[1]<7.3;

// Formules van Schreutelaar / Strang van Hees (gangbare benadering voor RD)
function wgsToRd(p){
  const a=0.36*(p[0]-52.15517440),b=0.36*(p[1]-5.38720621);
  const x=155000+190094.945*b-11832.228*a*b-114.221*a*a*b-32.391*b**3-0.705*a-2.340*a**3*b-0.608*a*b**3-0.008*b*b+0.148*a*a*b**3;
  const y=463000+309056.544*a+3638.893*b*b+73.077*a*a-157.984*a*b*b+59.788*a**3+0.433*b-6.439*a*a*b*b-0.032*a*b+0.092*b**4-0.054*a*b**4;
  return[x,y];
}
function rdToWgs(q){
  const x=(q[0]-155000)*1e-5,y=(q[1]-463000)*1e-5;
  const lat=52.15517440+(3235.65389*y-32.58297*x*x-0.24750*y*y-0.84978*x*x*y-0.06550*y**3-0.01709*x*x*y*y-0.00738*x+0.00530*x**4-0.00039*x*x*y**3+0.00033*x**4*y-0.00012*x*y)/3600;
  const lon=5.38720621+(5260.52916*x+105.94684*x*y+2.45656*x*y*y-0.81885*x**3+0.05594*x*y**3-0.05607*x**3*y+0.01199*y-0.00256*x**3*y*y+0.00128*x*y**4+0.00022*y*y-0.00022*x*x+0.00026*x**5)/3600;
  return[lat,lon];
}
// Deflate uitpakken met wat de browser zelf kan (Safari 16.4 en nieuwer)
async function inflate(u8){
  const s=new Blob([u8]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
// "Floating point predictor" (TIFF): per rij zijn de bytes als verschillen opgeslagen en per byte-niveau gegroepeerd.
// Terugrekenen en de 4 bytes van elk getal weer bij elkaar zetten (belangrijkste byte eerst).
function unpredictFloatRow(row,w,out,at){
  for(let i=1;i<row.length;i++)row[i]=(row[i]+row[i-1])&255;
  const dv=new DataView(new ArrayBuffer(4));
  for(let j=0;j<w;j++){dv.setUint8(0,row[j]);dv.setUint8(1,row[w+j]);dv.setUint8(2,row[2*w+j]);dv.setUint8(3,row[3*w+j]);out[at+j]=dv.getFloat32(0,false);}
}
// GeoTIFF lezen. Geeft {W,H,data (hoogtes, NaN = geen meting),x0,y0 (RD linksboven),sx,sy (meters per pixel)}
async function decodeAhnTiff(buf){
  const dv=new DataView(buf),le=dv.getUint16(0)===0x4949;
  const u16=o=>dv.getUint16(o,le),u32=o=>dv.getUint32(o,le);
  if(u16(2)!==42)throw new Error("Hoogtekaart kon niet gelezen worden.");
  const ifd=u32(4),n=u16(ifd),tags={},size={1:1,2:1,3:2,4:4,5:8,11:4,12:8};
  for(let i=0;i<n;i++){
    const e=ifd+2+i*12,tag=u16(e),type=u16(e+2),cnt=u32(e+4),bytes=(size[type]||1)*cnt,o=bytes<=4?e+8:u32(e+8);
    const rd=k=>type===3?u16(o+2*k):type===4?u32(o+4*k):type===12?dv.getFloat64(o+8*k,le):type===11?dv.getFloat32(o+4*k,le):dv.getUint8(o+k);
    tags[tag]=type===2?String.fromCharCode(...new Uint8Array(buf,o,Math.max(0,cnt-1))):Array.from({length:Math.min(cnt,4096)},(_,k)=>rd(k));
  }
  const W=tags[256][0],H=tags[257][0],comp=tags[259][0],pred=(tags[317]||[1])[0],rps=(tags[278]||[H])[0];
  if(tags[258][0]!==32)throw new Error("Hoogtekaart kon niet gelezen worden.");
  const nod=parseFloat(tags[42113]),data=new Float32Array(W*H);
  const so=tags[273],sbc=tags[279];
  for(let s=0;s<so.length;s++){
    let b=new Uint8Array(buf,so[s],sbc[s]);
    if(comp===8||comp===32946)b=await inflate(b);else if(comp!==1)throw new Error("Hoogtekaart kon niet gelezen worden.");
    const rows=Math.min(rps,H-s*rps);
    for(let r=0;r<rows;r++){
      const at=(s*rps+r)*W,row=b.slice(r*W*4,(r+1)*W*4);
      if(pred===3)unpredictFloatRow(row,W,data,at);
      else{const rv=new DataView(row.buffer);for(let j=0;j<W;j++)data[at+j]=rv.getFloat32(j*4,le);}
    }
  }
  for(let i=0;i<data.length;i++){const v=data[i];if(!isFinite(v)||v===nod||Math.abs(v)>1000)data[i]=NaN;}
  const tie=tags[33922]||[0,0,0,0,0,0],sc=tags[33550]||[0.5,0.5];
  return{W,H,data,x0:tie[3],y0:tie[4],sx:sc[0],sy:sc[1]};
}
// Een rechthoek uit de hoogtekaart ophalen (RD-meters). dsm = met gebouwen/bomen, dtm = maaiveld (wat we willen).
async function fetchAhn(x0,y0,x1,y1){
  if(typeof DecompressionStream==="undefined")throw new Error("Deze browser kan de hoogtekaart niet uitpakken. Werk iOS bij naar 16.4 of nieuwer.");
  const q=`?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=dtm_05m&FORMAT=image/tiff&SUBSET=x(${x0.toFixed(1)},${x1.toFixed(1)})&SUBSET=y(${y0.toFixed(1)},${y1.toFixed(1)})`;
  const res=await fetchT(AHN_WCS+q,{},20000);
  if(!res.ok)throw new Error("Hoogtekaart is nu niet beschikbaar. Probeer het later opnieuw.");
  return decodeAhnTiff(await res.arrayBuffer());
}
/* ---------- Voor de app: hellingen per green ophalen en bewaren ---------- */
// Per baan bewaard op dit apparaat (een green verandert zelden), zodat elke green maar één keer wordt opgehaald
let slopeStore={},slopeStoreId=null;
const slopeKey=h=>{const g=h.green||[];return[h.loop,h.no,g.length,g[0]?g[0].map(v=>v.toFixed(5)).join(","):"",h.gfix?h.gfix.join(","):""].join("|");};
function slopeCache(){
  const id=course?course.type+course.id:"";
  if(slopeStoreId!==id){slopeStoreId=id;try{slopeStore=storeGet(LS+".slope."+id,{})||{};}catch(e){slopeStore={};}}
  return slopeStore;
}
function saveSlopeCache(){storeSet(LS+".slope."+slopeStoreId,JSON.stringify(slopeStore),false);}
// Wat weten we van de green van deze hole? {gs} = hellingen, {busy}, {err}, {na} = niet mogelijk (met reden)
function greenSlopeState(h){
  if(!h||!h.green||h.green.length<4)return{na:"Deze green staat niet als vlak op de kaart (OpenStreetMap), dus de hellingen zijn niet te berekenen."};
  if(!inNL(greenCenter(h)))return{na:"Hellingen zijn alleen beschikbaar in Nederland (hoogtekaart AHN)."};
  const k=slopeKey(h),gs=slopeCache()[k];
  if(gs)return gs.none?{na:"Op de hoogtekaart staan te weinig metingen voor deze green."}:{gs};
  if(live.slopeErr&&live.slopeErr[k])return{err:live.slopeErr[k]};
  return{busy:true};
}
async function ensureSlope(){
  const h=curHole(),st=greenSlopeState(h);if(!st.busy)return;
  const k=slopeKey(h);if(live.slopeBusy===k)return;
  live.slopeBusy=k;
  try{
    const poly=h.green.map(wgsToRd),xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);
    const x0=Math.min(...xs)-2,x1=Math.max(...xs)+2,y0=Math.min(...ys)-2,y1=Math.max(...ys)+2;
    if(x1-x0>150||y1-y0>150)throw new Error("Deze green is op de kaart te groot getekend om hellingen te berekenen.");
    const gs=greenSlope(await fetchAhn(x0,y0,x1,y1),poly);
    slopeCache()[k]=gs||{none:true};saveSlopeCache();
  }catch(e){live.slopeErr=Object.assign({},live.slopeErr,{[k]:e instanceof TypeError?"Geen verbinding met de hoogtekaart.":e.message||"Hoogtekaart niet beschikbaar."});}
  live.slopeBusy=null;softRender();
}
// Vanaf waar kijk je naar de green? Jouw plek als je op de hole staat, anders het laatste stuk van de holelijn.
function greenView(h,g){
  const gc=greenCenter(h),from=g&&!g.far?me():h.line[Math.max(0,h.line.length-2)];
  return{gc,playBrg:dist(from,gc)>3?brg(from,gc):brg(h.line[0],gc)};
}
// Tips over de green (voor het advies en de greenweergave): helling bij de vlag als die geplaatst is, anders de hele green
function greenAdvice(h,g){
  const st=greenSlopeState(h);if(!st.gs)return null;
  const pin=pinOf(h),v=greenView(h,g);
  const s=pin?slopeAt(st.gs,wgsToRd(pin)):st.gs;
  return{tips:greenTips(s,v.playBrg,!!pin),side:sideOf(s.dir,v.playBrg),pct:s.pct};
}
// Hoogte op één punt (gemiddelde van een vakje van 2 × 2 m), of null
async function ahnHeight(p){
  const[x,y]=wgsToRd(p);const g=await fetchAhn(x-1,y-1,x+1,y+1);
  const v=Array.from(g.data).filter(isFinite);
  return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;
}
