(()=>{'use strict';
const toggle=document.getElementById('sohAppSubscribeToggle'),dialog=document.getElementById('sohAppSubscribeDialog'),form=document.getElementById('sohAppSubscribeForm'),status=document.getElementById('sohAppSubscribeStatus');
if(!toggle||!dialog||!form||!status)return;
const submit=form.querySelector('button[type=submit]'),close=document.getElementById('sohAppSubscribeClose');
const service='https://script.google.com/macros/s/AKfycbwdQphPsy7h1YX7buRAciiE0HKWAXLhmCY1c2jkXugO-hW5-ffUwcVy3NFPKY1nnwmD/exec';
let busy=false;
function showStatus(message,kind=''){status.textContent=message;status.dataset.kind=kind}
function open(){if(dialog.open)return;dialog.showModal();toggle.setAttribute('aria-expanded','true');document.body.classList.add('soh-app-subscribe-open')}
function dismiss(){dialog.close()}
toggle.addEventListener('click',open);close.addEventListener('click',dismiss);
dialog.addEventListener('close',()=>{toggle.setAttribute('aria-expanded','false');document.body.classList.remove('soh-app-subscribe-open');toggle.focus({preventScroll:true})});
dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()});
function send(payload){
 return new Promise((resolve,reject)=>{
  const nonce=crypto.randomUUID(),frame=document.createElement('iframe'),bridge=document.createElement('form');
  frame.name='soh-app-sub-'+nonce;frame.hidden=true;frame.title='Choir updates service';
  bridge.hidden=true;bridge.action=service;bridge.method='POST';bridge.target=frame.name;
  const input=document.createElement('input');input.name='payload';input.value=JSON.stringify({...payload,nonce});bridge.append(input);
  document.body.append(frame,bridge);let timer,done=false;
  function finish(fn,result){if(done)return;done=true;clearTimeout(timer);window.removeEventListener('message',receive);frame.remove();bridge.remove();fn(result)}
  function receive(e){const d=e.data;if(!/^https:\/\/(?:[a-z0-9-]+\.)?(?:googleusercontent\.com|script\.google\.com)$/.test(e.origin)||!d||d.type!=='SOH_COMMUNITY_RESPONSE'||d.nonce!==nonce||d.action!==payload.action)return;finish(d.ok?resolve:reject,d.ok?d:Error(d.message||'The choir service could not confirm your subscription.'))}
  window.addEventListener('message',receive);
  timer=setTimeout(()=>finish(reject,Error('The service did not confirm your subscription. Your information remains in this form. Please try again later.')),45000);
  try{bridge.submit()}catch(e){finish(reject,Error('Unable to connect to the choir service. Please try again later.'))}
 });
}
form.addEventListener('submit',async e=>{
 e.preventDefault();if(busy||!form.reportValidity())return;
 const payload=Object.fromEntries(new FormData(form));busy=true;submit.disabled=true;submit.textContent='Subscribing…';showStatus('Sending your subscription to the choir service…');
 try{const response=await send({...payload,action:'subscribe'});form.reset();showStatus('✓ '+(response.message||'Your subscription has been confirmed.'),'success')}
 catch(err){showStatus(err.message||'Unable to confirm your subscription. Please try again.','error')}
 finally{busy=false;submit.disabled=false;submit.textContent='Subscribe for Updates'}
});
})();
