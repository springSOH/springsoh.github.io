(()=>{'use strict';
const form=document.getElementById('choirContactForm');if(!form)return;
const service='https://script.google.com/macros/s/AKfycbwdQphPsy7h1YX7buRAciiE0HKWAXLhmCY1c2jkXugO-hW5-ffUwcVy3NFPKY1nnwmD/exec';
const status=document.getElementById('clStatus'),button=form.querySelector('button[type=submit]'),type=form.elements.type,requested=new URLSearchParams(location.search).get('inquiry');
if([...type.options].some(o=>o.value===requested))type.value=requested;
const trap=document.createElement('input');trap.name='website';trap.hidden=true;trap.tabIndex=-1;trap.autocomplete='off';form.prepend(trap);
let busy=false,lastPayload='',requestId='';
function request(payload){
 return new Promise((resolve,reject)=>{
  const nonce=crypto.randomUUID(),frame=document.createElement('iframe'),send=document.createElement('form');
  frame.name='cl-'+nonce;frame.hidden=true;frame.setAttribute('aria-hidden','true');
  send.hidden=true;send.action=service;send.method='POST';send.target=frame.name;
  const input=document.createElement('input');input.type='hidden';input.name='payload';input.value=JSON.stringify({...payload,nonce});
  send.append(input);document.body.append(frame,send);
  let timer;
  function finish(fn,value){clearTimeout(timer);window.removeEventListener('message',receive);frame.remove();send.remove();fn(value)}
  function receive(e){
   const d=e.data;
   if(!/^https:\/\/(?:[a-z0-9-]+\.)?(?:googleusercontent\.com|script\.google\.com)$/.test(e.origin)||!d||d.type!=='SOH_COMMUNITY_RESPONSE'||d.nonce!==nonce||d.action!==payload.action||typeof d.ok!=='boolean')return;
   finish(d.ok?resolve:reject,d.ok?d:Error(d.message||'Delivery not confirmed.'));
  }
  window.addEventListener('message',receive);
  timer=setTimeout(()=>finish(reject,Error('The choir service did not confirm delivery. Please try again. Your details remain in the form.')),45000);
  send.submit();
 });
}
form.addEventListener('submit',async e=>{
 e.preventDefault();if(busy||!form.reportValidity())return;
 const values=Object.fromEntries(new FormData(form)),source=document.documentElement.classList.contains('soh-app-content')?'app':'website';
 let prefix='';
 if(form.dataset.accountDeletion==='true'){
  if(values.deletionScope==='account')prefix='ACCOUNT DELETION REQUEST — Please verify my identity and permanently delete my choir account and associated personal data.\n';
  else if(values.deletionScope==='selected-data'){
   if(!values.message.trim()){status.textContent='Please describe the selected data you want removed. Your account will stay active.';form.elements.message.focus();return;}
   prefix='SELECTED PERSONAL DATA DELETION REQUEST — Keep my account active. Please verify my identity and remove only the data described below.\n';
  }else{status.textContent='Please select which deletion request you want to make.';return;}
 }
 const data={name:values.name.trim(),contact:values.contact.trim(),type:values.type,message:prefix+values.message.trim(),website:values.website,source};
 const phone=/^\+?[0-9() .-]+$/.test(data.contact)&&data.contact.replace(/\D/g,'').length>=7&&data.contact.replace(/\D/g,'').length<=15;
 if(!data.name||!data.message||!(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.contact)||phone)){status.textContent='Please enter your name, a valid email address or phone number, and your message.';return;}
 const signature=JSON.stringify(data);if(signature!==lastPayload){lastPayload=signature;requestId=crypto.randomUUID();}
 busy=true;button.disabled=true;button.textContent='Sending…';status.textContent='Sending your inquiry to the choir office…';
 const controls=[...form.querySelectorAll('input,select,textarea')];controls.forEach(el=>el.disabled=true);
 try{
  const result=await request({...data,action:'contactSubmit',requestId});
  form.reset();lastPayload='';requestId='';status.textContent=result.message||'Thank you. Your inquiry has been sent directly to the choir office.';
 }catch(err){status.textContent=err.message;}
 finally{controls.forEach(el=>el.disabled=false);busy=false;button.disabled=false;button.textContent=form.dataset.accountDeletion==='true'?'Submit deletion request':'Send inquiry';}
});
button.disabled=false;
})();