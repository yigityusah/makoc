const V='makoc-v72-soner',SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('makoc-v')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
/* Paylaş menüsünden gelen karne dosyaları: IndexedDB'ye yaz, uygulamayı aç (uygulama açılınca okur) */
const idbP=()=>new Promise((res,rej)=>{const q=indexedDB.open('makoc',1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('inbox'))q.result.createObjectStore('inbox')};q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
async function inboxPut(v){const db=await idbP();await new Promise((res,rej)=>{const tx=db.transaction('inbox','readwrite');tx.objectStore('inbox').put(v,'karne');tx.oncomplete=res;tx.onerror=tx.onabort=()=>rej(tx.error)});db.close()}
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
  if(u.origin===location.origin&&!u.href.startsWith(self.registration.scope))return;
  if(u.origin===location.origin&&/\/paylas\/?$/.test(u.pathname)){
    if(r.method==='POST'){e.respondWith((async()=>{try{const fd=await r.formData(),files=[];for(const [,v] of fd.entries())if(v&&typeof v==='object'&&v.size)files.push(v);
      if(files.length)await inboxPut({t:Date.now(),files,tries:0,src:'share'})}catch(x){}return Response.redirect(new URL('./?paylas=1',self.registration.scope).href,303)})());return}
    e.respondWith(Response.redirect(new URL('./',self.registration.scope).href,302));return}
  if(r.method!=='GET')return;
  if(r.mode==='navigate'||(u.origin===location.origin&&/\/(index\.html)?$/.test(u.pathname))){
    e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(V).then(x=>x.put('./index.html',c));return res}).catch(()=>caches.match('./index.html')));return}
  if(u.origin===location.origin||/gstatic\.com\/firebasejs|fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com\/ajax\/libs\/(pdf\.js|jszip)/.test(r.url)){
    e.respondWith(caches.match(r).then(m=>{const f=fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res}).catch(()=>m);return m||f}))}});
