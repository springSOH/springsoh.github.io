(()=>{'use strict';
const q=new URLSearchParams(location.search),path=location.pathname,join=path==='/join-choir.html',support=path==='/support.html',tracking=path==='/application-track.html',key='soh-app-form-return';
let active=q.get('appform')==='1',from=q.get('from')==='more'?'more':'home';
try{
 if(active&&join)sessionStorage.setItem(key,JSON.stringify({from,expires:Date.now()+7200000}));
 if(!active&&join&&location.hash.includes('sohReturn')){const saved=JSON.parse(sessionStorage.getItem(key)||'null');if(saved&&saved.expires>Date.now()){active=true;from=saved.from==='more'?'more':'home';const u=new URL(location.href);u.searchParams.set('appform','1');u.searchParams.set('from',from);history.replaceState(null,'',u)}}
}catch(_){}
if(!active||!(join||support||tracking))return;
document.documentElement.classList.add('soh-in-app-form');document.documentElement.style.colorScheme='dark';
const appBack=from==='more'?'/app-more.html':'/app.html';
const joinBack='/app-join.html?from='+from;
function appPath(url){const u=new URL(url,location.href);u.searchParams.set('appform','1');u.searchParams.set('from',from);return u.pathname+u.search+u.hash}
function init(){
 const title=join?'Join the Choir':support?'Support Ministry':'Track Application';
 const bar=document.createElement('header');bar.className='soh-in-app-form-bar';
 bar.innerHTML='<a class="soh-in-app-back" aria-label="Back to app" href="'+(support?appBack:joinBack)+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></a><div><strong>'+title+'</strong><small>SPRING OF HOPE CHOIR BRICOSS</small></div><img src="/assets/logo.webp" alt="Spring of Hope Choir logo">';
 document.body.prepend(bar);
 if(support){
  const intro=document.querySelector('#donate .form-panel .intro');if(intro)intro.textContent='Choose a cause and amount to support our music, transport and ministry. Payments are handled by RukaPay.';
 }
 if(tracking){const back=document.querySelector('main a[href="tracking.html"]');if(back){back.href=joinBack;back.textContent='← Back to Join the Choir'}}
 const main=document.querySelector('main');if(main){const help=document.createElement('p');help.className='soh-in-app-form-help';help.innerHTML='Need help? <a href="https://wa.me/256755875051" target="_blank" rel="noopener noreferrer">Contact the choir office on WhatsApp</a>.';main.after(help)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
// Keep the original application and receipt links in the app presentation.
document.addEventListener('click',e=>{
 const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const u=new URL(a.href,location.href);if(u.origin!==location.origin)return;
 if(['/join-choir.html','/application-track.html','/support.html'].includes(u.pathname)){a.href=appPath(u.href)}
 if(a.classList.contains('soh-report-home'))a.href=appBack;
},true);
})();
