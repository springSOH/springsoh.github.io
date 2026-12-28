// Private alias service. The endpoint receives passwords only to verify with Firebase;
// never stores them, and returns an email only after successful credential validation.
const endpoint=''; // configured after the choir-owned deployment is authorized
export const aliasAvailable=Boolean(endpoint);
export async function aliasRequest(action,fields={},timeout=35000){
 if(!endpoint)throw Object.assign(new Error('This sign-in method is not enabled yet. Use your registered email or Google account.'),{safeMessage:'This sign-in method is not enabled yet. Use your registered email or Google account.'});
 return new Promise((resolve,reject)=>{const nonce=crypto.randomUUID(),frame=document.createElement('iframe'),form=document.createElement('form'),input=document.createElement('input');frame.hidden=true;frame.name='member-alias-'+nonce;form.hidden=true;form.method='POST';form.action=endpoint;form.target=frame.name;input.type='hidden';input.name='payload';input.value=JSON.stringify({action,nonce,origin:location.origin,...fields});form.append(input);let timer;
 function clean(){clearTimeout(timer);window.removeEventListener('message',receive);input.value='';form.remove();frame.remove()}
 function receive(e){const r=e.data;if(!/^https:\/\/(?:script\.google\.com|script\.googleusercontent\.com|[a-z0-9-]+-script\.googleusercontent\.com|[a-z0-9-]+\.script\.googleusercontent\.com)$/i.test(e.origin)||!r||r.type!=='SOH_MEMBER_ALIAS'||r.nonce!==nonce||r.action!==action||typeof r.ok!=='boolean')return;clean();r.ok?resolve(r):reject(Object.assign(new Error(r.message),{safeMessage:r.message}))}
 window.addEventListener('message',receive);timer=setTimeout(()=>{clean();reject(Object.assign(new Error('Unable to confirm the account service.'),{safeMessage:'The account service did not respond. Try again, or use your registered email or Google.'}))},timeout);
 document.body.append(frame,form);try{HTMLFormElement.prototype.submit.call(form);input.value='';}catch(e){clean();reject(e)}
 });
}
