// Shared review transport; the server validates every submission and administrator token.
const ENDPOINT='https://script.google.com/macros/s/AKfycbwdQphPsy7h1YX7buRAciiE0HKWAXLhmCY1c2jkXugO-hW5-ffUwcVy3NFPKY1nnwmD/exec';
export function uuid(){if(crypto.randomUUID)return crypto.randomUUID();const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const h=Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');return h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/,'$1-$2-$3-$4-$5');}
export function request(action,extra={}){
 const nonce=uuid();
 return new Promise((resolve,reject)=>{
  const frame=document.createElement('iframe'),form=document.createElement('form'),input=document.createElement('input');
  frame.name='soh-review-'+nonce;frame.hidden=true;frame.setAttribute('aria-hidden','true');
  form.hidden=true;form.method='POST';form.action=ENDPOINT;form.target=frame.name;
  input.type='hidden';input.name='payload';input.value=JSON.stringify({...extra,action,nonce});form.append(input);document.body.append(frame,form);
  let timer;function finish(fn,value){clearTimeout(timer);window.removeEventListener('message',receive);form.remove();frame.remove();fn(value);}
  function receive(e){const d=e.data;if(!/^https:\/\/(?:[a-z0-9-]+\.)?(?:googleusercontent\.com|script\.google\.com)$/.test(e.origin)||!d||d.type!=='SOH_APP_REVIEW_RESPONSE'||d.nonce!==nonce||d.action!==action||typeof d.ok!=='boolean')return;finish(d.ok?resolve:reject,d.ok?d:Error(d.message||'The review service could not complete the request.'));}
  window.addEventListener('message',receive);timer=setTimeout(()=>finish(reject,Error('The review service did not respond. Please try again.')),35000);form.submit();
 });
}
