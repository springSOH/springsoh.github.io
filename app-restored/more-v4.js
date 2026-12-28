(()=>{'use strict';
const native=/SOHNative\/([\d.]+)/.exec(navigator.userAgent);
const notifications=document.getElementById('soh-native-settings-link');
if(native){notifications.href='sohnative://notifications';document.querySelectorAll('a[target="_blank"]').forEach(a=>a.removeAttribute('target'));}
const dialog=document.getElementById('moreInfoDialog');
document.getElementById('moreAppInfo').addEventListener('click',()=>{document.getElementById('moreVersion').textContent=native?'Android app · Version '+native[1]:'Web app';dialog.showModal()});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
})();