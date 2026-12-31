/* Legacy app links now lead to dedicated app routes. Normal website pages are not changed. */
(()=>{'use strict';
const q=new URLSearchParams(location.search),path=location.pathname,key='soh-app-form-return';
let active=q.get('appform')==='1',from=q.get('from')==='app'?'app':q.get('from')==='more'?'more':'home';
if(path==='/join-choir.html'&&q.get('audition')==='2027'&&from==='app'){location.replace('/app-join.html?screen=apply&audition=2027&from=app'+location.hash);return;}
try{if(!active&&path==='/join-choir.html'&&location.hash.includes('sohReturn')){
 const saved=JSON.parse(sessionStorage.getItem(key)||'null');if(saved&&saved.expires>Date.now()){active=true;from=saved.from==='app'?'app':saved.from==='more'?'more':'home'}
}}catch{}
if(!active||(q.has('audition')&&from!=='app'))return;
if(path==='/support.html')location.replace('/app-view.html?mode=support&from='+from);
else if(path==='/join-choir.html')location.replace('/app-join.html?screen=apply&from='+from+(from==='app'?'&audition=2027':'')+location.hash);
else if(path==='/application-track.html')location.replace('/app-join.html?screen=track&from='+from);
})();
