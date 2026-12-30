// Bench Tracker offline cache. The version changes whenever the app files change.
const CACHE='bench-tracker-66cacf0b31';
const ASSETS=["./", "index.html", "manifest.webmanifest", "jspdf.umd.min.js", "jspdf.plugin.autotable.min.js", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "favicon-32.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bench-tracker-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET')return;
  const url=new URL(req.url); if(url.origin!==location.origin)return;
  if(url.pathname.endsWith('/live.html'))return;  // live page always comes from the network
  if(req.mode==='navigate'){  // the app page: get the newest copy when online, fall back to the saved copy offline
    e.respondWith(caches.open(CACHE).then(async c=>{
      const net=fetch(req.url.split('#')[0],{cache:'no-store'}).then(r=>{if(r&&r.ok)c.put('index.html',r.clone());return r;});
      const slow=new Promise(res=>setTimeout(()=>res(null),3500));
      try{ const r=await Promise.race([net,slow]); if(r&&r.ok)return r; }catch(err){}
      const hit=await c.match('index.html'); if(hit){e.waitUntil(net.catch(()=>{}));return hit;}
      return net;
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(req,{ignoreSearch:true});
    const net=fetch(req).then(r=>{if(r&&r.ok)c.put(req,r.clone());return r;}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit;}
    const r=await net; return r||c.match('index.html');
  }));
});
