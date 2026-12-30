(() => {
'use strict';
const nativeMatch=navigator.userAgent.match(/SOHNative\/(\d+(?:\.\d+){1,2})/i);
const native=!!nativeMatch, more=location.pathname==='/app-more.html',
standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,
appSurface=/^\/app(?:-.*)?\.html$/.test(location.pathname);
if(window.top!==window||(!native&&!standalone&&!appSurface))return;
const key='soh_web_release_seen_v1', deferKey='soh_web_release_later_v1', nativeKey='soh_native_release_later_v1';
let checking=false,lastCheck=0,release=null,banner=null,status=null,manualButton=null,retryTimer=0;
const announcementKey='soh_member_update_notice_v1';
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
  storage.set(key,rev);storage.set(deferKey,'');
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
   if(!a||!w||!/^\d+\.\d+\.\d+$/.test(a.versionName)||typeof w.revision!=='string'||!w.revision||w.revision.length>60)throw Error('Invalid release');
   if(native){
     if(nativeModern){
       // Existing Android releases already display a native update dialog; do not duplicate it.
       if(!newer(a.versionName,nativeMatch[1])&&a.versionName===nativeMatch[1]&&w.announce===true&&storage.get(announcementKey)!==w.revision&&!snoozed(deferKey,w.revision)){
         const acknowledge=()=>{storage.set(announcementKey,w.revision);dismiss()};
         showCard({title:'What’s new in '+a.versionName,copy:String(w.notes||'New choir member tools are available.'),action:acknowledge,label:'Got it',onLater:()=>defer(deferKey,w.revision),manual,laterLabel:'Remind me later'});
       }
       return;
     }
     const url=trustedLegacy(a.legacyDownloadUrl);
     if(!newer(a.versionName,nativeMatch[1])){setStatus('Your Android app is up to date.');return}
     if(!url){setStatus('Open the official website in your browser to download the update.');return}
     if(manual||!snoozed(nativeKey,a.versionName))showCard({title:'A new app update is available!',copy:'Version '+a.versionName+' · '+String(a.notes||'Install the latest version.')+' Keep your existing app installed.',action:url,label:'Update now',onLater:()=>defer(nativeKey,a.versionName)});
     setStatus('Android '+a.versionName+' is available.');
   }else{
     const seen=storage.get(key);
     if(!seen&&w.announce!==true){storage.set(key,w.revision);setStatus('Your web app is up to date.');}
     else if(seen!==w.revision){if(manual||!snoozed(deferKey,w.revision))showCard({title:'New app update available!',copy:String(w.notes||'New choir website improvements are ready.')+'\n\nRefresh to use the latest version. No APK download is needed for the web app.',action:()=>refreshWeb(w.revision),label:'Refresh now',onLater:()=>defer(deferKey,w.revision),manual});setStatus('Web app update available.');}
     else {setStatus('Your web app is up to date.');if(manual)showCard({title:'You are up to date',copy:'You can refresh the app to reload the latest online screens.',action:()=>refreshWeb(w.revision),label:'Refresh app',onLater:dismiss,manual:true,laterLabel:'Close'});}
     if(manual)await worker();
   }
 }catch{if(manual)setStatus('Unable to check. Connect to the internet and try again.');lastCheck=0}
 finally{checking=false;if(manualButton)manualButton.disabled=false;}
}
function init(){
 if(more){
   const box=elem('section','soh-release-card soh-release-settings'),heading=elem('h2','','App updates'),p=elem('p','',native?'Check for a signed Android update. Your data stays on your device.':'Web app updates are delivered online. No APK or Play Store installation is needed.');
   manualButton=elem('button','soh-release-primary','Check for updates');manualButton.type='button';manualButton.addEventListener('click',()=>inspect(true));
   status=elem('p','soh-release-status',native?'Installed Android '+nativeMatch[1]:'Installed web app');status.setAttribute('aria-live','polite');
   box.append(heading,p,manualButton,status);
   const anchor=root().querySelector('.more-hero');if(anchor)anchor.after(box);else root().prepend(box);
 }
 if(!native&&(more||location.pathname==='/app.html'||standalone))worker();
 inspect();document.addEventListener('visibilitychange',()=>{if(!document.hidden)inspect()});window.addEventListener('online',()=>inspect());setInterval(()=>{if(!document.hidden)inspect()},5*60*1000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();