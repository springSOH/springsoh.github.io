// Data-only Firebase Cloud Messaging push, no page caching and no private data.
const DB='soh-push-inbox-v1';
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('notices',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});}
function dest(raw){try{const u=new URL(raw,self.location.origin);return u.origin===self.location.origin&&/^\/(?:app-|soh-web-|album-|events|media|charity|community|auditions|notifications|music)[a-z0-9-]*\.html$/i.test(u.pathname)?u.pathname+u.search+u.hash:''}catch{return ''}}
function image(raw){try{const u=new URL(raw,self.location.origin);return u.origin===self.location.origin&&u.pathname.startsWith('/assets/')?u.href:''}catch{return ''}}
async function storeNotice(n){const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction('notices','readwrite'),s=tx.objectStore('notices'),get=s.get(n.id);get.onsuccess=()=>{if(!get.result)s.put(n)};const all=s.getAll();all.onsuccess=()=>{const old=all.result.sort((a,b)=>b.at-a.at).slice(99);old.forEach(x=>s.delete(x.id))};tx.oncomplete=()=>{d.close();resolve(!get.result)};tx.onerror=()=>{d.close();reject(tx.error)}})}
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{e.waitUntil((async()=>{
 let p;try{const raw=e.data.json();p=raw.data||raw.message?.data||raw}catch{return}
 const route=dest(p.route);if(!route||!p.id||!p.title||!p.body)return;
 const n={id:String(p.id).slice(0,160),title:String(p.title).slice(0,180),body:String(p.body).slice(0,250),route,kind:String(p.kind||''),image:image(p.imageUrl)||'/assets/choir.jpg',at:Date.now(),read:false};
 let fresh=true;try{fresh=await storeNotice(n)}catch{}if(!fresh)return;
 const action=n.kind==='video'?'Watch video':n.kind==='lyrics'?'Read lyrics':n.kind==='album'?'Explore album':['song','music'].includes(n.kind)?'Listen now':['events','event'].includes(n.kind)?'View event':n.kind==='media'?'View content':n.kind==='announcement'?'Read more':'View update';
 const opts={body:n.body,icon:'/assets/logo.webp',badge:'/assets/logo.webp',tag:'soh-'+n.id,timestamp:n.at,data:{route,id:n.id},actions:[{action:'open',title:action}]};if(n.image)opts.image=n.image;
 await self.registration.showNotification(n.title,opts);
 const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});clients.forEach(c=>c.postMessage({type:'SOH_PUSH_RECEIVED'}));
})())});
self.addEventListener('notificationclick',e=>{e.notification.close();const route=dest(e.notification.data?.route);if(!route)return;e.waitUntil((async()=>{try{const d=await db();await new Promise(resolve=>{const tx=d.transaction('notices','readwrite'),s=tx.objectStore('notices'),g=s.get(e.notification.data.id);g.onsuccess=()=>{if(g.result)s.put({...g.result,read:true})};tx.oncomplete=tx.onerror=resolve});d.close()}catch{}await self.clients.openWindow(route)})())});
