/* Legacy app links now lead to dedicated app routes. Normal website pages are not changed. */
(()=>{'use strict';
const q=new URLSearchParams(location.search),path=location.pathname,key='soh-app-form-return';
let active=q.get('appform')==='1',from=q.get('from')==='more'?'more':'home';
try{if(!active&&path==='/join-choir.html'&&location.hash.includes('sohReturn')){
 const saved=JSON.parse(sessionStorage.getItem(key)||'null');if(saved&&saved.expires>Date.now()){active=true;from=saved.from==='more'?'more':'home'}
}}catch{}
if(!active||q.has('audition'))return;
if(path==='/support.html')location.replace('/app-view.html?mode=support&from='+from);
else if(path==='/join-choir.html')location.replace('/app-join.html?screen=apply&from='+from+location.hash);
else if(path==='/application-track.html')location.replace('/app-join.html?screen=track&from='+from);
})();
