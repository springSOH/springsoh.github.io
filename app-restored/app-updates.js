(() => {
'use strict';
const nativeMatch=navigator.userAgent.match(/SOHNative\/(\d+(?:\.\d+){1,2})/i);
const native=!!nativeMatch, more=location.pathname==='/app-more.html',
standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,
appSurface=/^\/app(?:-.*)?\.html$/.test(location.pathname)||new URLSearchParams(location.search).get('app')==='1';
if(window.top!==window||(!native&&!standalone&&!appSurface))return;
const key='soh_web_release_seen_v1', deferKey='soh_web_release_later_v1', nativeKey='soh_native_release_later_v1';
let checking=false,lastCheck=0,release=null,banner=null,status=null,manualButton=null,retryTimer=0,dismissedRevision='';
const revisionPattern=/^\d{4}-\d{2}-\d{2}\.\d+$/;
// Release publishing: set this marker on all app-capable HTML pages in the same commit as app-release.json.
const marker=document.querySelector('meta[name="soh-web-revision"]')?.content||'';
// A cached pre-marker page can still load the latest checker at its old script URL.
const loader=document.currentScript?.src||'';
const loadedRevision=revisionPattern.test(marker)?marker:/[?&]v=2(?:&|$)/.test(loader)?'2026-12-30.5':/[?&]v=1(?:&|$)/.test(loader)?'2026-12-30.4':'';
function revisionNewer(a,b){if(!revisionPattern.test(a)||!revisionPattern.test(b))return false;const [ad,an]=a.split('.'),[bd,bn]=b.split('.');return ad>bd||(ad===bd&&Number(an)>Number(bn));}
const storage={get(k){try{return localStorage.getItem(k)||''}catch{return ''}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const numbers=v=>String(v).split('.').map(Number);
function newer(a,b){const x=numbers(a),y=numbers(b);for(let i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)>(y[i]||0)}return false}
const elem=(tag,cls,txt)=>{let e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e};
function root(){return document.querySelector('main.sohapp-main')||document.querySelector('main')||document.body}
function setStatus(msg){if(status)status.textContent=msg}
function dismiss(){if(banner){const previous=banner;banner=null;if(previous.open)previous.close();previous.remove();}}
function snoozed(k,version){try{let x=JSON.parse(storage.get(k));return x.version===version&&Date.now()-x.at<24*3600*1000}catch{return false}}
function defer(k,version){storage.set(k,JSON.stringify({version,at:Date.now()}));dismiss()}
function refreshWeb(rev){
  // Do not claim success until a document bearing the target revision actually loads.
  const url=new URL(location.href);url.searchParams.set('soh_refresh',String(rev)+'-'+Date.now());location.replace(url.href);
}
function trustedLegacy(raw){try{const u=new URL(raw);return u.origin==='https://raw.githubusercontent.com'&&/^\/springSOH\/springsoh\.github\.io\/[a-f0-9]{40}\/downloads\/Spring-Of-Hope\.apk$/.test(u.pathname)?u.href:''}catch{return ''}}
function showCard({title,copy,action,label,onLater,manual=false,laterLabel='Remind me later'}){
 if(banner?.open)return;
 if(document.hidden||document.querySelector('dialog[open]')||(!manual&&document.activeElement?.matches('input,textarea,select,[contenteditable=true]'))){clearTimeout(retryTimer);retryTimer=setTimeout(()=>showCard({title,copy,action,label,onLater,manual,laterLabel}),1500);return;}
 clearTimeout(retryTimer);const box=elem('dialog','soh-release-card soh-release-dialog');box.setAttribute('aria-labelledby','soh-release-title');box.setAttribute('aria-describedby','soh-release-copy');
 const heading=elem('h2','',title),p=elem('p','',copy),actions=elem('div','soh-release-actions');heading.id='soh-release-title';p.id='soh-release-copy';const mark=elem('img','soh-release-logo');mark.src='/assets/logo.webp';mark.alt='';
 let primary;if(typeof action==='string'){primary=elem('a','soh-release-primary',label);primary.href=action;primary.rel='noopener';primary.addEventListener('click',()=>setTimeout(onLater,0))}else{primary=elem('button','soh-release-primary',label);primary.type='button';primary.addEventListener('click',action)}
 const later=elem('button','soh-release-later',laterLabel);later.type='button';later.addEventListener('click',onLater);
 actions.append(primary,later);box.append(mark,heading,p,actions);box.addEventListener('cancel',e=>{e.preventDefault();onLater()});box.addEventListener('close',()=>{if(banner===box)banner=null;box.remove()});document.body.append(box);banner=box;try{box.showModal()}catch{box.remove();banner=null;return;}
}
async function worker(){
 if(native||!('serviceWorker'in navigator)||!isSecureContext)return;
 try{let reg=await navigator.serviceWorker.getRegistration('/');
    // Keep any existing registration: its subscription and browser identity belong to that worker.
    if(!reg)reg=await navigator.serviceWorker.register('/firebase-messaging-sw.js',{scope:'/'});
    else await reg.update();
 }catch{/* Website remains usable, even when the browser disallows a service worker. */}
}
async function inspect(manual=false){
 const nativeModern=native&&!newer('3.4.2',nativeMatch[1]);
 if(nativeModern&&manual){location.href='sohnative://updates';return;}
 if(checking||(!manual&&Date.now()-lastCheck<5*60*1000))return;
 checking=true;lastCheck=Date.now();if(manualButton)manualButton.disabled=true;
 if(manual)setStatus('Checking for updates…');
 try{
   const res=await fetch('/app-release.json?check='+Date.now(),{cache:'no-store',headers:{Accept:'application/json'}});
   if(!res.ok)throw Error('Release unavailable');
   release=await res.json();
   const a=release.android,w=release.web;
   if(!a||!w||!/^\d+\.\d+\.\d+$/.test(a.versionName)||typeof w.revision!=='string'||!revisionPattern.test(w.revision))throw Error('Invalid release');
   if(native){
     if(nativeModern){
       // The native Activity's version-code check owns the Android dialog and Play distribution policy.
       // It is global to the app, not tied to the Members page.
       setStatus(newer(a.versionName,nativeMatch[1])?'Android '+a.versionName+' is available.':'Your Android app is up to date.');
       return;
     }
     const url=trustedLegacy(a.legacyDownloadUrl);
     if(!newer(a.versionName,nativeMatch[1])){setStatus('Your Android app is up to date.');return}
     if(!url){setStatus('Open the official website in your browser to download the update.');return}
     if(manual||!snoozed(nativeKey,a.versionName))showCard({title:'A new app update is available!',copy:'Version '+a.versionName+' · '+String(a.notes||'Install the latest version.')+' Keep your existing app installed.',action:url,label:'Update now',onLater:()=>defer(nativeKey,a.versionName)});
     setStatus('Android '+a.versionName+' is available.');
   }else{
     if(!loadedRevision){setStatus('Unable to verify the loaded web version. Refresh the page and try again.');return;}
     if(revisionNewer(w.revision,loadedRevision)){
       const later=()=>{dismissedRevision=w.revision;dismiss()};
       const attempted=new URLSearchParams(location.search).get('soh_refresh')?.startsWith(w.revision+'-');
       const copy=String(w.notes||'New choir website improvements are ready.')+'\n\n'+(attempted?'The last refresh still loaded an older version. Try updating again.':'Update to load the latest online screens. No APK download is needed.');
       if(manual||dismissedRevision!==w.revision)showCard({title:'New app update available!',copy,action:()=>refreshWeb(w.revision),label:'Update now',onLater:later,manual});
       setStatus('Update available: '+loadedRevision+' → '+w.revision+'.');
     }else{
       // The loaded HTML is current; never show an update popup or refresh buttons.
       dismiss();clearTimeout(retryTimer);storage.set(key,loadedRevision);storage.set(deferKey,'');
       const url=new URL(location.href);
       if(url.searchParams.has('soh_refresh')){
         url.searchParams.delete('soh_refresh');
         try{history.replaceState(history.state,'',url.href)}catch{}
       }
       setStatus('Your web app is up to date. (Version '+loadedRevision+')');
     }
     if(manual)await worker();
   }
 }catch{if(manual)setStatus('Unable to check. Connect to the internet and try again.');lastCheck=0}
 finally{checking=false;if(manualButton)manualButton.disabled=false;}
}
function init(){
 if(location.pathname!=='/get-our-app.html')import('/original-design/app-activity-v1.mjs?v=1').then(m=>m.installTracking()).catch(()=>{});
 if(more){
   const box=elem('section','soh-release-card soh-release-settings'),heading=elem('h2','','App updates'),p=elem('p','',native?'Check for a signed Android update. Your data stays on your device.':'Web app updates are delivered online. No APK or Play Store installation is needed.');
   manualButton=elem('button','soh-release-primary','Check for updates');manualButton.type='button';manualButton.addEventListener('click',()=>inspect(true));
   status=elem('p','soh-release-status',native?'Installed Android '+nativeMatch[1]:(loadedRevision?'Loaded web version '+loadedRevision:'Checking web version…'));status.setAttribute('aria-live','polite');
   box.append(heading,p,manualButton,status);
   const anchor=root().querySelector('.more-hero');if(anchor)anchor.after(box);else root().prepend(box);
 }
 if(!native&&(more||location.pathname==='/app.html'||standalone))worker();
 inspect();document.addEventListener('visibilitychange',()=>{if(!document.hidden)inspect()});window.addEventListener('pageshow',e=>{if(e.persisted){dismissedRevision='';lastCheck=0;inspect()}});window.addEventListener('online',()=>{lastCheck=0;inspect()});setInterval(()=>{if(!document.hidden)inspect()},5*60*1000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
/* Public search and help: separate from the native update check. */
(()=>{if(window.top!==window||document.getElementById('soh-help-loader'))return;const s=document.createElement('script');s.id='soh-help-loader';s.src='/app-restored/choir-help-v2.js?v=4';s.defer=true;document.head.append(s)})();
