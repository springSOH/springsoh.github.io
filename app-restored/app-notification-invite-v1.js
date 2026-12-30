/* Notification invitation for installed PWA only. Native Android uses its own prompt. */
(()=>{
'use strict';
if(/SOHNative\//i.test(navigator.userAgent)||!(matchMedia('(display-mode: standalone)').matches||navigator.standalone===true)||!('Notification'in window)||!('PushManager'in window))return;
const key='sohPushPrefV2',hiddenKey='sohPushLastBackgroundV1',sessionKey='sohPushPromptedV1';let thisForeground=false,dialog;
function needs(){try{return Notification.permission!=='granted'||JSON.parse(localStorage.getItem(key)||'{}').enabled!==true;}catch{return true}}
function storage(k,v){try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v);}catch{return null}}
function show(){
 if(document.hidden||thisForeground||!needs())return;
 if(document.querySelector('dialog.soh-release-dialog[open]')){setTimeout(show,1000);return;}
 if(document.querySelector('dialog[open]'))return;
 thisForeground=true;storage(sessionKey,'1');
 dialog=document.createElement('dialog');dialog.setAttribute('aria-label','Stay connected with us');dialog.style.cssText='border:1px solid #e6c76d;border-radius:20px;background:#103b2d;color:#f9f5e7;width:min(88vw,390px);padding:24px;text-align:center;box-sizing:border-box;z-index:10000';
 dialog.innerHTML='<img src="/assets/logo.webp" alt="" width="62" height="62" style="object-fit:contain;border-radius:50%"><h2 style="font:700 24px Georgia;color:#f7d77d;margin:12px 0">Stay connected with us!</h2><p style="font:15px/1.5 system-ui">Turn on notifications for music reminders every two hours and separate new release and choir alerts.</p><button type="button" data-enable style="display:block;width:100%;padding:14px;border:0;border-radius:10px;background:#f6cc60;color:#10372b;font-weight:800">Turn on notifications</button><button type="button" data-later style="margin-top:10px;color:#f9f5e7;background:transparent;border:0;padding:10px">Not now</button>';
 dialog.addEventListener('close',()=>{dialog.remove();dialog=null});dialog.querySelector('[data-later]').onclick=()=>dialog.close();
 dialog.querySelector('[data-enable]').onclick=async()=>{let grant=Notification.permission;try{if(grant==='default')grant=await Notification.requestPermission();}catch{}if(grant==='granted')storage('sohPushEnableFromInviteV1','1');location.href='/notifications.html?app=1';};
 document.body.append(dialog);dialog.showModal();
}
let prev=Number(storage(hiddenKey)||0);if(!storage(sessionKey)||(prev&&Date.now()-prev>2500))setTimeout(show,1100);else thisForeground=true;
document.addEventListener('visibilitychange',()=>{if(document.hidden){storage(hiddenKey,String(Date.now()));return;}let t=Number(storage(hiddenKey)||0);if(t&&Date.now()-t>2500){thisForeground=false;setTimeout(show,500)}});
})();
