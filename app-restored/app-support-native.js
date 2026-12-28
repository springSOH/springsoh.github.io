(()=>{'use strict';
if(!window.SOH_NATIVE_SUPPORT)return;
const ENDPOINT='https://script.google.com/macros/s/AKfycbxZuOWV2wokWlPpCDa-ZBYJFneuabtfKv1f8NRNqEQarqRQb96wgCn98iRkVnU0529moA/exec',
KEY='soh-support-donation-receipt-v1',PENDING='soh-app-donation-pending-v1',REF=/^SOH-DON-\d{8}-[A-F0-9]{20}$/,TOKEN=/^[a-f0-9]{64}$/;
const $=id=>document.getElementById(id),form=$('nativeDonationForm'),amount=$('nativeAmount'),choice=$('supportChoose'),details=$('supportDetails'),receiptView=$('supportReceipt'),msg=$('nativeDonationMessage'),status=$('nativeReceiptMessage'),submit=$('nativeDonationSubmit'),
causes=[...document.querySelectorAll('[data-purpose]')],presets=[...document.querySelectorAll('[data-amount]')],validPurposes=causes.map(b=>b.dataset.purpose),
from=window.SOH_NATIVE_SUPPORT.from,home=from==='more'?'/app-more.html':from==='members'?'/app-members.html?screen=track&type=donation':'/app.html',back=$('nativeBack'),nonce=()=>crypto.randomUUID?.()||[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join(''),
money=n=>'UGX '+Math.max(0,Number(n)||0).toLocaleString('en-UG'),
labels={'Confirmed':'Payment confirmed','Failed':'Payment unsuccessful','Cancelled':'Payment cancelled','Awaiting verification':'Awaiting payment verification'};
let stage='choose',receipt=null,busy=false,checking=false,returnArmed=false,returnShown=false,attempted=false,requestId=nonce(),payloadKey='';
for(const a of document.querySelectorAll('.native-bottom-nav a')){const active=a.dataset.nav===from;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
function view(next,scroll=true){
 stage=next;choice.hidden=next!=='choose';details.hidden=next!=='details';form.hidden=next==='receipt';receiptView.hidden=next!=='receipt';
 $('supportHeaderTitle').textContent=next==='choose'?'Support Ministry':next==='details'?'Donation Details':'Donation Status';
 back.href=home;back.setAttribute('aria-label',next==='details'?'Back to donation amount':'Back to app');
 if(scroll)window.scrollTo({top:0,behavior:'instant'});
}
function update(){
 const purpose=form.elements.purpose.value;
 for(const b of causes){const on=b.dataset.purpose===purpose;b.setAttribute('aria-pressed',String(on));b.classList.toggle('active',on)}
 for(const b of presets){const on=b.dataset.amount===amount.value;b.setAttribute('aria-pressed',String(on));b.classList.toggle('active',on)}
 $('nativeChooseTotal').textContent=money(amount.value);$('nativeDetailTotal').textContent=money(amount.value);$('nativeDetailPurpose').textContent=purpose;
}
function setMessage(el,text,kind=''){el.textContent=text;el.dataset.kind=kind}
function advance(){if(busy||receipt)return;if(!amount.reportValidity())return;update();view('details')}
causes.forEach(b=>b.addEventListener('click',()=>{if(!busy&&!receipt){form.elements.purpose.value=b.dataset.purpose;update()}}));
presets.forEach(b=>b.addEventListener('click',()=>{if(!busy&&!receipt){amount.value=b.dataset.amount;update()}}));amount.addEventListener('input',update);
$('nativeDonationNext').onclick=advance;$('nativeDonationPrevious').onclick=()=>{if(!busy)view('choose')};
back.addEventListener('click',e=>{if(busy){e.preventDefault();return}if(stage==='details'){e.preventDefault();view('choose')}});
form.elements.phone.addEventListener('input',()=>form.elements.phone.setCustomValidity(''));
function post(data,timeout=45000){return new Promise((resolve,reject)=>{
 const id=nonce(),frame=document.createElement('iframe'),bridge=document.createElement('form'),field=document.createElement('input');
 frame.hidden=true;frame.name='soh-app-donation-'+id;frame.title='Private donation service';
 bridge.hidden=true;bridge.method='POST';bridge.action=ENDPOINT;bridge.target=frame.name;
 field.type='hidden';field.name='payload';field.value=JSON.stringify({...data,protocol:2,responseNonce:id});bridge.append(field);
 let timer,done=false;function finish(fn,value){if(done)return;done=true;clearTimeout(timer);window.removeEventListener('message',receive);frame.remove();bridge.remove();fn(value)}
 function receive(e){if(!/^https:\/\/(?:script\.google\.com|script\.googleusercontent\.com|[a-z0-9-]+-script\.googleusercontent\.com|[a-z0-9-]+\.script\.googleusercontent\.com)$/i.test(e.origin))return;
  const r=e.data;if(!r||r.type!=='BRICOSS_ADMISSIONS_RESPONSE'||r.protocol!==2||r.nonce!==id||r.action!==data.action||typeof r.ok!=='boolean')return;finish(r.ok?resolve:reject,r.ok?r:Error(r.message||'The donation request could not be confirmed.'))}
 window.addEventListener('message',receive);timer=setTimeout(()=>finish(reject,Object.assign(Error('We are still waiting for the donation reference. Your details remain here. Please retry with the same details. Do not pay until you receive a reference.'),{unconfirmed:true})),timeout);
 document.body.append(frame,bridge);try{HTMLFormElement.prototype.submit.call(bridge)}catch(e){finish(reject,Error('Unable to connect to the donation service. Please try again.'))}
})}
function save(){try{sessionStorage.setItem(KEY,JSON.stringify(receipt))}catch{}}
function restore(){try{const r=JSON.parse(sessionStorage.getItem(KEY)||'null');if(r&&REF.test(r.reference)&&TOKEN.test(r.token)&&Number.isSafeInteger(r.intended)&&r.intended>=500&&r.intended<=100000000&&r.expires>Date.now()&&validPurposes.includes(r.purpose)&&Object.hasOwn(labels,r.state)&&(r.state!=='Confirmed'||(Number.isSafeInteger(r.verifiedAmount)&&r.verifiedAmount>0&&typeof r.paymentReference==='string'&&r.paymentReference))){receipt=r;return true}else sessionStorage.removeItem(KEY)}catch{}return false}
function renderReceipt(scroll=true){
 if(!receipt)return;const confirmed=receipt.state==='Confirmed',failed=receipt.state==='Failed'||receipt.state==='Cancelled';
 $('nativeReceiptIcon').textContent=confirmed?'✓':failed?'!':'♡';$('nativeReceiptIcon').dataset.kind=confirmed?'success':failed?'error':'pending';
 $('receiptHeading').textContent=confirmed?'Thank you for your donation!':failed?'Payment not completed':'Donation request recorded';
 $('nativePaymentPill').textContent=labels[receipt.state]||labels['Awaiting verification'];$('nativePaymentPill').dataset.kind=confirmed?'success':failed?'error':'pending';
 $('nativeReceiptDescription').textContent=confirmed?'The choir office has verified your donation against the payment record.':failed?'The recorded payment was not completed. If you were charged, please contact the choir office before trying again.':'Your donation request has been received. Payment is not yet verified.';
 $('nativeReceiptAmount').textContent=money(confirmed?receipt.verifiedAmount:receipt.intended);$('nativeReceiptReference').textContent=receipt.reference;$('nativeReceiptPurpose').textContent=receipt.purpose;
 $('nativeTransactionRow').hidden=!confirmed;$('nativeTransactionRef').textContent=confirmed?receipt.paymentReference:'';
 $('nativeCheckoutPanel').hidden=confirmed||failed;$('nativeNewDonation').hidden=!confirmed&&!failed;
 view('receipt',scroll);
}
async function checkStatus(scroll=false){
 if(!receipt||checking)return;checking=true;$('nativeCheckPayment').disabled=true;setMessage(status,'Checking payment status…');
 try{
 const r=await post({action:'donationStatus',reference:receipt.reference,token:receipt.token},35000);
 if(r.reference!==receipt.reference||!Object.hasOwn(labels,r.status))throw Error('The payment status could not be verified.');
 if(r.status==='Confirmed'&&(!/^\d+$/.test(String(r.amount))||!Number.isSafeInteger(Number(r.amount))||Number(r.amount)<=0||!r.paymentReference))throw Error('The payment confirmation is incomplete.');
 receipt.state=r.status;if(r.status==='Confirmed'){receipt.verifiedAmount=Number(r.amount);receipt.paymentReference=String(r.paymentReference)}
 save();renderReceipt(scroll);setMessage(status,'Payment status updated.','success');
 }catch(e){setMessage(status,e.message+' Please check again later.',e.unconfirmed?'pending':'error')}
 finally{checking=false;$('nativeCheckPayment').disabled=false}
}
$('nativeCheckPayment').onclick=()=>checkStatus();
$('nativeOpenCheckout').addEventListener('click',e=>{if(!receipt||receipt.state!=='Awaiting verification'){e.preventDefault();return}receipt.checkoutStarted=true;save();returnArmed=true;returnShown=false;setMessage(status,'Return to this app after completing checkout to check your payment.')});
function onReturn(){if(!receipt||!returnArmed||returnShown||document.visibilityState!=='visible')return;returnShown=true;checkStatus(false)}
window.addEventListener('focus',onReturn);document.addEventListener('visibilitychange',onReturn);window.addEventListener('pageshow',e=>{if(e.persisted)onReturn()});
$('nativeCopyReference').onclick=async()=>{if(!receipt)return;try{await navigator.clipboard.writeText(receipt.reference);setMessage(status,'Reference copied.','success')}catch{const range=document.createRange();range.selectNodeContents($('nativeReceiptReference'));const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);setMessage(status,'Select and copy the reference.')}};
$('nativeNewDonation').onclick=()=>{if(!receipt||receipt.state==='Awaiting verification'||checking)return;receipt=null;requestId=nonce();payloadKey='';attempted=false;returnArmed=false;returnShown=false;try{sessionStorage.removeItem(KEY);sessionStorage.removeItem(PENDING)}catch{}form.reset();setMessage(msg,'');setMessage(status,'');update();view('choose')};
function freeze(yes){busy=yes;submit.disabled=yes;$('nativeDonationPrevious').disabled=yes;for(const b of form.querySelectorAll('input,textarea,button[data-purpose],button[data-amount]')){if(!b.hidden)b.disabled=yes}submit.disabled=yes}
async function fingerprint(fields){const buff=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(fields)));return [...new Uint8Array(buff)].map(x=>x.toString(16).padStart(2,'0')).join('')}
form.addEventListener('submit',async e=>{
 e.preventDefault();if(stage==='choose'){advance();return}if(stage!=='details'||busy||receipt||!form.reportValidity())return;
 const phone=form.elements.phone,number=phone.value.trim(),digits=number.replace(/\D/g,'');if(!/^[+\d\s()-]+$/.test(number)||digits.length<7||digits.length>15){phone.setCustomValidity('Please enter a valid phone number.');phone.reportValidity();return}
 const fields=Object.fromEntries(new FormData(form));fields.consent=form.elements.consent.checked;fields.amount=String(Number(amount.value));
 if(!validPurposes.includes(fields.purpose)||!Number.isSafeInteger(Number(fields.amount))||Number(fields.amount)<500||Number(fields.amount)>100000000){setMessage(msg,'Please choose a valid cause and donation amount.','error');view('choose');return}
 // Preserve the original request identifier across a timeout or app reload, without retaining donor details.
 freeze(true);submit.textContent='Recording donation…';setMessage(msg,'Sending donation details to the choir office…');
 try{
  const digest=await fingerprint(fields);let saved=null;try{saved=JSON.parse(sessionStorage.getItem(PENDING)||'null')}catch{}
  if(saved&&saved.expires>Date.now()&&typeof saved.id==='string'){if(saved.digest!==digest)throw Error('A previous donation request has not been confirmed. Restore the same details and retry, or contact the choir office before starting a new request.');requestId=saved.id}
  if(attempted&&payloadKey!==digest)throw Error('A previous request has not been confirmed. Retry with the original details.');
  attempted=true;payloadKey=digest;try{sessionStorage.setItem(PENDING,JSON.stringify({id:requestId,digest,expires:Date.now()+86400000}))}catch{}
  const r=await post({action:'donationSubmit',...fields,source:'support',requestId},90000);
  if(!REF.test(r.reference||'')||!TOKEN.test(r.token||'')||String(r.amount)!==fields.amount)throw Error('The donation reference could not be confirmed. Please contact the choir office before paying.');
  receipt={reference:r.reference,token:r.token,intended:Number(r.amount),purpose:fields.purpose,state:'Awaiting verification',expires:Date.now()+86400000,checkoutStarted:false};
  save();try{sessionStorage.removeItem(PENDING)}catch{}setMessage(msg,'');renderReceipt();
 }catch(e){setMessage(msg,e.message||'Unable to confirm the request. Please try again.',e.unconfirmed?'pending':'error')}
 finally{freeze(false);submit.textContent='Proceed to Payment →'}
});
document.querySelector('.native-bottom-nav').addEventListener('click',e=>{if(busy)e.preventDefault()});
window.addEventListener('beforeunload',e=>{if(busy){e.preventDefault();e.returnValue=''}});
update();if(restore()){renderReceipt(false);if(receipt.checkoutStarted&&receipt.state==='Awaiting verification'){returnArmed=true;onReturn()}}else view('choose',false);
})();
