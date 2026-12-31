(()=>{'use strict';
const q=new URLSearchParams(location.search),audition=q.get('audition')==='2027'||(q.get('from')==='app'&&location.hash.includes('sohReturn')),from=audition?'app':['more','members','app'].includes(q.get('from'))?q.get('from'):'home',home=from==='app'?'/app-auditions.html':from==='more'?'/app-more.html':from==='members'?'/app-members.html':'/app.html';
const initial=q.get('screen'),screen=location.hash.includes('sohReturn')?'apply':['apply','track'].includes(initial)?initial:'intro';
function route(view){if(audition&&view==='intro')return home;const params=new URLSearchParams({from});if(view!=='intro')params.set('screen',view);if(audition&&view==='apply')params.set('audition','2027');return '/app-join.html?'+params}
const views={intro:'joinIntro',apply:'joinApplication',track:'joinTrack'};
for(const [name,id] of Object.entries(views)){const el=document.getElementById(id);if(name===screen)el.hidden=false;else el.remove()}
const back=document.getElementById('nativeBack');back.href=screen==='intro'?home:route('intro');
for(const a of document.querySelectorAll('[data-join-target]'))a.href=route(a.dataset.joinTarget);
const nav=document.querySelector('.native-bottom-nav');for(const a of nav.querySelectorAll('a')){const active=a.dataset.nav===(from==='app'?'events':from);a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
if(screen==='apply'){try{sessionStorage.setItem('soh-app-form-return',JSON.stringify({from,expires:Date.now()+7200000}))}catch{}}
window.SOH_NATIVE_JOIN={
 route,home,screen,
 receipt(host,reference,info){
  const title=document.getElementById('applyTitle'),steps=document.getElementById('joinStepper');if(title)title.textContent='Application Status';if(steps)steps.hidden=true;back.href=route('intro');
  host.classList.add('native-receipt-card');
  const heading=host.querySelector('.soh-report-body h2');if(heading)heading.textContent='Application received';
  const track=host.querySelector('.soh-report-action'),returnHome=host.querySelector('.soh-report-home');if(track){track.href=from==='members'?'/app-members.html?screen=track':route('track');track.textContent='Track Application →'}if(returnHome){returnHome.href=home;returnHome.textContent=from==='app'?'Back to Auditions':from==='members'?'Back to Members':'Back to Home'}
  const progress=document.createElement('section');progress.className='native-receipt-progress';progress.innerHTML='<h3>Application progress</h3><ol class="rec-timeline"><li><strong>Submitted</strong><p>Your application has been received.</p></li><li><strong>Under review</strong><p>The choir leadership reviews your application.</p></li><li><strong>Decision</strong><p>You will be notified of the outcome.</p></li></ol>';
  const pos=host.querySelector('.soh-report-action');if(pos)pos.before(progress);
  progress.querySelectorAll('li').forEach((li,i)=>{const n=Number(info.step);li.classList.toggle('soh-timeline-complete',i<n);li.classList.toggle('soh-timeline-current',i===n);if(i===n)li.setAttribute('aria-current','step')});
 },
 schoolHandoff(url,msg){
  const u=new URL(url);if(u.origin!=='https://brightcompss.github.io'||u.pathname!=='/admissions.html')throw new Error('The school admission address could not be verified.');
  msg.className='soh87-note';msg.replaceChildren();const p=document.createElement('p');p.textContent='Your school application link is ready. Complete admission with BRICOSS, then return here and verify your school reference. Your choir application will stay here.';
  const a=document.createElement('a');a.className='native-btn outline';a.textContent='Open Secure School Admission ↗';a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';msg.append(p,a);
 },
 returnToJoin(host){const a=host.querySelector('a[href="join.html"]');if(a)a.href=route('intro')}
};
if(screen==='apply'){
 const host=document.getElementById('joinFlow');
 const observer=new MutationObserver(()=>{const no=host.querySelector('a[href="join.html"]');if(no)no.href=route('intro')});observer.observe(host,{childList:true,subtree:true});
}
})();
