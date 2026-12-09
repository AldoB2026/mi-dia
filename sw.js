const CACHE='mi-dia-v20';
const FILES=['./','index.html','manifest.json','icon-192-v2.png','icon-512-v2.png','icon-maskable-512-v2.png','apple-touch-icon-v2.png','supabase.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const timeout=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('timeout')),ms);p.then(v=>{clearTimeout(t);res(v)},e=>{clearTimeout(t);rej(e)})});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
  const isPage=r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('/index.html');
  if(isPage){
    // la página siempre se pide primero a internet: así abres la versión más nueva; sin conexión usa la copia guardada
    e.respondWith(caches.open(CACHE).then(async c=>{
      try{const res=await timeout(fetch(u.origin+u.pathname,{cache:'no-store',credentials:'same-origin'}),4000);if(res&&res.ok)c.put('index.html',res.clone());return res}
      catch(err){return (await c.match('index.html'))||(await c.match('./'))||Response.error()}
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(r,{ignoreSearch:true});
    const net=fetch(r).then(res=>{if(res&&res.ok)c.put(r,res.clone());return res}).catch(()=>hit);
    return hit||net;
  }));
});
// notificaciones (recordatorios de ideas de negocio)
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(x){d={titulo:'Mi día',cuerpo:e.data?e.data.text():''}}
  e.waitUntil(self.registration.showNotification(d.titulo||'Mi día',{body:d.cuerpo||'',icon:'icon-192-v2.png',badge:'icon-192-v2.png',tag:d.tag||'mi-dia',renotify:true,vibrate:[120,60,120],data:{url:d.url||'./'}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    for(const c of cs){if(c.url.startsWith(self.registration.scope)&&'focus' in c){return c.navigate(url).then(w=>(w||c).focus()).catch(()=>c.focus())}}
    return clients.openWindow(url);
  }));
});
