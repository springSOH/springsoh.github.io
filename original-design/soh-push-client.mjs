const cfg={apiKey:'AIzaSyDAb2ZMbIxD6Q8SoyqFMEY7s_6BxXVLOgc',authDomain:'spring-of-hope-choir-bri-e6d2d.firebaseapp.com',projectId:'spring-of-hope-choir-bri-e6d2d',storageBucket:'spring-of-hope-choir-bri-e6d2d.firebasestorage.app',messagingSenderId:'795723490944',appId:'1:795723490944:web:2c9375adf09ba363892865'};
const vapid='BGwjFFdYE6fiHYuN3gK7AECMAvyBsg36AhMB5iFeRYrIwB927ix8fVIMzvIDK6jqIoZHbVYMf_f0vwg23pUpXZs';
const endpoint='https://script.google.com/macros/s/AKfycby2NFotHSRTmzpRmFuXdr3qgnzaH53KybFmA9LuG6X5-iYREOBHMefTuayviHP2mno1/exec',key='sohPushPrefV2',idkey='sohPushInstallV2';
const $=s=>document.querySelector(s),native=/SOHNative\//i.test(navigator.userAgent);
const defaults={enabled:false,tier:'fixed',categories:{music:true,events:true,updates:true}};
function read(){try{return {...defaults,...JSON.parse(localStorage.getItem(key)||'{}'),tier:'fixed'}}catch{return defaults}}
function save(p){localStorage.setItem(key,JSON.stringify(p))}
function id(){let value=localStorage.getItem(idkey);if(!value){value=crypto.randomUUID();localStorage.setItem(idkey,value)}return value}
let preferences=read(),busy=false,messaging;
function request(payload){return new Promise((resolve,reject)=>{
 const nonce=crypto.randomUUID(),frame=document.createElement('iframe'),form=document.createElement('form'),input=document.createElement('input');
 frame.name='push-'+nonce;frame.hidden=true;form.hidden=true;form.method='POST';form.action=endpoint;form.target=frame.name;
 input.name='payload';input.value=JSON.stringify({...payload,nonce});form.append(input);document.body.append(frame,form);
 let timer;const finish=(fn,v)=>{clearTimeout(timer);window.removeEventListener('message',receive);frame.remove();form.remove();fn(v)};
 function receive(e){const d=e.data;if(!/^https:\/\/(?:[a-z0-9-]+\.)?(?:googleusercontent\.com|script\.google\.com)$/.test(e.origin)||d?.type!=='SOH_PUSH_RESPONSE'||d.nonce!==nonce||d.action!==payload.action||typeof d.ok!=='boolean')return;finish(d.ok?resolve:reject,d.ok?d:Error(d.message||'Subscription not confirmed.'))}
 window.addEventListener('message',receive);timer=setTimeout(()=>finish(reject,Error('Unable to confirm your subscription. Please try again.')),40000);form.submit();
})}
async function firebaseMessaging(){
 if(messaging)return messaging;
 if(!('Notification'in window)||!('serviceWorker'in navigator)||!('PushManager'in window))throw Error('This browser does not support push. On iPhone, first add the website to your Home Screen.');
 const {initializeApp}=await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js');
 const sdk=await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging.js');
 if(!await sdk.isSupported())throw Error('Push is not supported in this browser.');
 const app=initializeApp(cfg,'soh-public-push');const instance=sdk.getMessaging(app);
 return messaging={sdk,instance};
}
async function token(){
 const {sdk,instance}=await firebaseMessaging();
 const reg=await navigator.serviceWorker.register('/firebase-messaging-sw.js',{scope:'/'});
 await navigator.serviceWorker.ready;
 return sdk.getToken(instance,{vapidKey:vapid,serviceWorkerRegistration:reg});
}
function selection(){const tier='fixed';const categories={music:$('#pushMusic').checked,events:$('#pushEvents').checked,updates:$('#pushUpdates').checked};return {tier,categories}}
function show(message){$('#pushStatus').textContent=message;$('#pushEnable').textContent=preferences.enabled?'Save preferences':'Turn on notifications';$('#pushDisable').hidden=!preferences.enabled}
function setBusy(v){busy=v;$('#pushEnable').disabled=v;$('#pushDisable').disabled=v}
async function enable(){
 if(busy)return;setBusy(true);
 try{
  if(!('Notification'in window))throw Error('Push is not supported in this browser.');
  const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
  if(permission!=='granted')throw Error('Notifications are blocked or not permitted. Check your browser or device settings.');
  show('Connecting to Firebase…');const t=await token();if(!t)throw Error('Firebase did not return a device token.');
  const chosen=selection();
  await request({action:'register',installId:id(),token:t,platform:'web',consent:true,...chosen});
  preferences={...chosen,enabled:true,syncedAt:Date.now()};save(preferences);show('Notifications are on. A reminder is scheduled every two hours.');
 }catch(e){show(e.message||'Unable to enable notifications.')}finally{setBusy(false)}
}
async function disable(){
 if(busy)return;setBusy(true);
 try{await request({action:'remove',installId:id()});preferences={...preferences,enabled:false};save(preferences);
  try{const {sdk,instance}=await firebaseMessaging();await sdk.deleteToken(instance)}catch{}show('Choir notifications are off.');
 }catch(e){show('Could not confirm deactivation. Please reconnect and retry. You can also block notifications in browser settings.')}finally{setBusy(false)}
}
function actionLabel(kind){return ({video:'Watch video',lyrics:'Read lyrics',album:'Explore album',song:'Listen now',music:'Listen now',event:'View event',events:'View event',media:'View content',announcement:'Read more'})[kind]||'View update'}
function artworkUrl(raw){try{const u=new URL(raw,location.origin);if(u.origin===location.origin&&u.pathname.startsWith('/assets/'))return u.href}catch{}return '/assets/logo.webp'}
async function inbox(){const host=$('#pushInbox');try{
 const d=await new Promise((resolve,reject)=>{const r=indexedDB.open('soh-push-inbox-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('notices',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 const items=await new Promise((resolve,reject)=>{const r=d.transaction('notices').objectStore('notices').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});d.close();host.replaceChildren();
 if(!items.length){host.textContent='You have no received notifications on this device yet.';return}
 for(const n of items.sort((a,b)=>b.at-a.at)){const a=document.createElement('a');try{const u=new URL(n.route,location.origin);if(u.origin!==location.origin)continue;a.href=u.pathname+u.search+u.hash}catch{continue}
 a.className='notice';const copy=document.createElement('div'),title=document.createElement('strong'),body=document.createElement('span'),time=document.createElement('small'),action=document.createElement('span'),art=document.createElement('img');
 copy.className='notice-copy';title.textContent=n.title;body.className='notice-body';body.textContent=n.body;time.textContent=new Date(n.at).toLocaleString('en-UG',{timeZone:'Africa/Kampala'});action.className='notice-action';action.textContent=actionLabel(n.kind);art.src=artworkUrl(n.image);art.alt='';art.loading='lazy';art.referrerPolicy='no-referrer';art.addEventListener('error',()=>{if(!art.src.endsWith('/assets/logo.webp'))art.src='/assets/logo.webp'},{once:true});
 copy.append(time,title,body,action);a.append(copy,art);host.append(a)}
 }catch{host.textContent='Notification history is not available in this browser.'}}
if(native){$('#webSettings').hidden=true;$('#nativeSettings').hidden=false;$('#history').hidden=true;}else{
 $('#pushMusic').checked=preferences.categories.music!==false;
 $('#pushEvents').checked=preferences.categories.events!==false;$('#pushUpdates').checked=preferences.categories.updates!==false;
 $('#pushEnable').addEventListener('click',enable);$('#pushDisable').addEventListener('click',disable);
 show(preferences.enabled?'Notifications are on. A reminder is scheduled every two hours.':'Notifications are off. Turn them on to receive reminders every two hours.');
 // Renew an already-consented registration without requesting permission again.
 if(preferences.enabled&&'Notification'in window&&Notification.permission==='granted'&&Date.now()-(preferences.syncedAt||0)>86400000){
  (async()=>{if(busy)return;setBusy(true);try{const t=await token();if(!t)throw Error('No notification token.');await request({action:'register',installId:id(),token:t,platform:'web',consent:true,tier:'fixed',categories:preferences.categories});preferences={...preferences,tier:'fixed',syncedAt:Date.now()};save(preferences);show('Notifications are on. A reminder is scheduled every two hours.');}catch(e){show('Could not refresh the notification connection. Tap Save preferences to retry.');}finally{setBusy(false)}})();}
 try{if(sessionStorage.getItem('sohPushEnableFromInviteV1')==='1'){sessionStorage.removeItem('sohPushEnableFromInviteV1');if(Notification.permission==='granted'&&!preferences.enabled)enable();}}catch{}
 inbox();navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='SOH_PUSH_RECEIVED')inbox()});
}
