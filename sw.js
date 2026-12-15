/* Mijn Caddy - sw.js (service worker)
   Zorgt dat de app ook zonder internet opent: alle eigen bestanden (pagina, opmaak, scripts, pictogrammen)
   worden bij installeren op de telefoon bewaard. Welke bestanden dat zijn, lezen we uit index.html zelf,
   zodat deze lijst nooit verouderd raakt.
   - De pagina (index.html): eerst internet (nieuwste versie), zonder internet de bewaarde versie.
   - Scripts en opmaak: hebben ?v=versie in hun adres, dus bewaard = altijd juist.
   - Externe diensten (weer, kaarten, hoogte, cloud) gaan gewoon via internet; daar bemoeit dit bestand zich niet mee.
   VERSION gelijk houden met APP_VERSION in js/config.js: een nieuwe versie maakt een nieuwe opslag en ruimt de oude op. */
"use strict";
const VERSION="2.13.2";
const CACHE="caddy-app-"+VERSION;
self.addEventListener("install",e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(CACHE);
    const res=await fetch("./",{cache:"no-store"});const html=await res.clone().text();
    await c.put("./",res);
    // Alle eigen bestanden uit de pagina halen (src="…" en href="…", niet van andere websites)
    const own=[...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m=>m[1]).filter(u=>!u.startsWith("//"));
    await c.addAll([...new Set(own)]);
    self.skipWaiting();
  })());
});
self.addEventListener("activate",e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys())if(k.startsWith("caddy-app-")&&k!==CACHE)await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch",e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=="GET"||url.origin!==location.origin)return; // externe diensten: niet aanraken
  if(req.mode==="navigate"){
    // De pagina: nieuwste versie als er internet is, anders de bewaarde
    // Alleen de app zelf bewaren als "./" (niet tests.html, anders opent de app zonder internet de testpagina)
    const app=/\/(index\.html)?$/.test(url.pathname);
    e.respondWith((async()=>{try{const r=await fetch(req);if(app&&r.ok){const c=await caches.open(CACHE);c.put("./",r.clone());}return r;}
      catch(err){return(await caches.match(app?"./":req))||(await caches.match("./"))||Response.error();}})());
    return;
  }
  e.respondWith((async()=>(await caches.match(req))||fetch(req))());
});
