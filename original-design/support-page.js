(()=>{
  'use strict';
  const ENDPOINT='https://script.google.com/macros/s/AKfycbxZuOWV2wokWlPpCDa-ZBYJFneuabtfKv1f8NRNqEQarqRQb96wgCn98iRkVnU0529moA/exec';
  const CHECKOUT='https://merchant.rukapay.co.ug/receive_payment/0561';
  const KEY='soh-support-donation-receipt-v1',REF=/^SOH-DON-\d{8}-[A-F0-9]{20}$/,TOKEN=/^[a-f0-9]{64}$/;
  const $=id=>document.getElementById(id);
  const form=$('donationForm'),amount=$('donationAmount'),buttons=[...document.querySelectorAll('#donationSuggestedAmounts button')],status=$('paymentStatus'),submit=$('donateNow'),receiptBox=$('soh-donation-receipt'),dialog=$('soh-donation-feedback');
  const money=n=>'UGX '+Math.max(0,Number(n)||0).toLocaleString('en-UG');
  const purpose=form.elements.purpose, causes=[...document.querySelectorAll('#soh-support-page [data-purpose]')];
  const validPurposes=causes.map(b=>b.dataset.purpose);
  function updateSummary(){
    const p=receipt?.purpose||purpose.value;
    $('soh-concept-total').textContent=money(receipt?(receipt.state==='Confirmed'?receipt.verifiedAmount:receipt.intended):amount.value);
    $('soh-concept-selected').textContent=p;
    for(const b of causes){const on=b.dataset.purpose===p;b.setAttribute('aria-pressed',String(on));b.querySelector('.selectword').textContent=on?'Selected ✓':'Support this cause →';b.disabled=!!receipt||busy;}
  }
  function scrollDonation(){document.getElementById('donate').scrollIntoView({behavior:'smooth',block:'start'})}
  document.querySelectorAll('[data-go-donate]').forEach(b=>b.addEventListener('click',scrollDonation));
  document.querySelector('[data-go-causes]').addEventListener('click',()=>document.getElementById('support-causes').scrollIntoView({behavior:'smooth',block:'start'}));
  for(const b of causes)b.addEventListener('click',()=>{if(busy||receipt)return;purpose.value=b.dataset.purpose;updateSummary()});
  purpose.addEventListener('change',updateSummary);
  const nonce=()=>crypto.randomUUID?.()||[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
  let requestId=nonce(),receipt=null,busy=false,checking=false,returnArmed=false,returnShown=false,attempted=false,lastPayload='';
  function post(data,timeout=45000){
    return new Promise((resolve,reject)=>{
      const id=nonce(),frame=document.createElement('iframe'),postForm=document.createElement('form'),field=document.createElement('input');
      frame.hidden=true;frame.name='soh-donation-'+id;frame.title='Private donation notification service';
      postForm.hidden=true;postForm.method='POST';postForm.action=ENDPOINT;postForm.target=frame.name;
      field.type='hidden';field.name='payload';field.value=JSON.stringify({...data,protocol:2,responseNonce:id});postForm.append(field);
      let timer;const clean=()=>{clearTimeout(timer);window.removeEventListener('message',receive);frame.remove();postForm.remove();};
      function receive(e){
        if(!/^https:\/\/(?:script\.google\.com|script\.googleusercontent\.com|[a-z0-9-]+-script\.googleusercontent\.com|[a-z0-9-]+\.script\.googleusercontent\.com)$/i.test(e.origin))return;
        const r=e.data;if(!r||r.type!=='BRICOSS_ADMISSIONS_RESPONSE'||r.protocol!==2||r.nonce!==id||r.action!==data.action||typeof r.ok!=='boolean')return;
        clean();r.ok?resolve(r):reject(new Error(r.message||'The donation request could not be confirmed.'));
      }
      window.addEventListener('message',receive);timer=setTimeout(()=>{clean();reject(new Error('The donation service did not respond. Your details are still here. No payment has been initiated by this website.'));},timeout);
      document.body.append(frame,postForm);try{HTMLFormElement.prototype.submit.call(postForm);}catch(e){clean();reject(e);}
    });
  }
  function choose(value){for(const b of buttons){const active=value===b.dataset.amount||(value==='custom'&&!b.dataset.amount);b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));}}
  for(const b of buttons)b.addEventListener('click',()=>{if(busy)return;choose(b.dataset.amount||'custom');amount.value=b.dataset.amount||'';amount.focus();status.replaceChildren();updateSummary();});
  amount.addEventListener('input',()=>{choose(buttons.some(b=>b.dataset.amount===amount.value)?amount.value:'custom');status.replaceChildren();updateSummary();});
  form.elements.phone.addEventListener('input',()=>form.elements.phone.setCustomValidity(''));
  function save(){try{sessionStorage.setItem(KEY,JSON.stringify(receipt))}catch(_){}}
  function restore(){try{const r=JSON.parse(sessionStorage.getItem(KEY)||'null');if(r&&REF.test(r.reference)&&TOKEN.test(r.token)&&Number.isSafeInteger(r.intended)&&r.intended>=500&&r.intended<=100000000&&r.expires>Date.now()&&validPurposes.includes(r.purpose))receipt=r;else sessionStorage.removeItem(KEY);}catch(_){}}
  const labels={'Confirmed':'Payment confirmed','Failed':'Payment unsuccessful','Cancelled':'Payment cancelled','Awaiting verification':'Payment not yet verified'};
  function setPill(el,state){el.textContent=labels[state]||labels['Awaiting verification'];el.className='soh-donation-pill'+(state==='Confirmed'?' confirmed':state==='Failed'||state==='Cancelled'?' failed':'');}
  function renderReceipt(){
    if(!receipt)return;
    form.hidden=true;$('donationSuggestedAmounts').hidden=true;receiptBox.hidden=false;
    $('soh-donation-reference').textContent=receipt.reference;$('soh-donation-amount').textContent=money(receipt.intended);
    setPill($('soh-donation-inline-status'),receipt.state);
    $('soh-checkout-again').hidden=receipt.state==='Confirmed';updateSummary();
  }
  function renderFeedback(){
    if(!receipt)return;
    const state=receipt.state,confirmed=state==='Confirmed',failed=state==='Failed'||state==='Cancelled';
    $('soh-feedback-symbol').textContent=confirmed?'✓':failed?'!':'♡';
    $('soh-feedback-heading').textContent=confirmed?'Thank You for Your Generosity!':failed?'Payment not completed':'Thank You for Your Support!';
    $('soh-feedback-message').textContent=confirmed?'Your donation has been received successfully. Thank you for supporting our mission of spreading hope, love and compassion.':failed?'The recorded payment status indicates that the payment was not completed. If you were charged, contact the choir office before trying again.':'Thank you for supporting our mission of spreading hope, love and compassion. Your donation details have been received.';
    $('soh-feedback-amount-label').textContent=confirmed?'DONATION RECEIVED':'INTENDED DONATION AMOUNT';
    $('soh-feedback-amount').textContent=money(confirmed?receipt.verifiedAmount:receipt.intended);
    setPill($('soh-feedback-status'),state);
    $('soh-feedback-reference').textContent=receipt.reference;
    $('soh-feedback-transaction').hidden=!confirmed;
    $('soh-feedback-transaction').textContent=confirmed?'RukaPay transaction: '+receipt.paymentReference:'';
    $('soh-feedback-note').textContent=confirmed?'The choir office has verified your donation against the payment record.':failed?'You can return to the donation section for assistance.':'If you completed payment, the choir will match your donation with the RukaPay transaction record. This message is not proof of payment. If you were charged, do not pay again.';
  }
  function openFeedback(){
    renderFeedback();
    if(!dialog.open)dialog.showModal();
  }
  function closeFeedback(){if(dialog.open)dialog.close();receiptBox.scrollIntoView({block:'nearest',behavior:'smooth'});}
  $('soh-feedback-close').onclick=closeFeedback;$('soh-feedback-return').onclick=closeFeedback;
  async function checkStatus(show=true){
    if(!receipt||checking)return;
    checking=true;$('soh-donation-check').disabled=true;$('soh-feedback-check').disabled=true;$('soh-feedback-error').textContent='Checking payment status…';
    if(show)openFeedback();
    try{
      const r=await post({action:'donationStatus',reference:receipt.reference,token:receipt.token},35000);
      if(r.reference!==receipt.reference||!Object.hasOwn(labels,r.status))throw new Error('The payment status could not be verified.');
      if(r.status==='Confirmed'&&(!/^\d+$/.test(r.amount||'')||!r.paymentReference))throw new Error('The payment confirmation is incomplete.');
      receipt.state=r.status;if(r.status==='Confirmed'){receipt.verifiedAmount=Number(r.amount);receipt.paymentReference=r.paymentReference;}
      save();renderReceipt();renderFeedback();$('soh-feedback-error').textContent='';
    }catch(e){$('soh-feedback-error').textContent=e.message+' Please check again later.';}
    finally{checking=false;$('soh-donation-check').disabled=false;$('soh-feedback-check').disabled=false;}
  }
  $('soh-donation-check').onclick=()=>checkStatus(true);
  $('soh-feedback-check').onclick=()=>checkStatus(true);
  $('soh-donation-copy').onclick=async()=>{try{await navigator.clipboard.writeText(receipt.reference);$('soh-donation-copy').textContent='Copied';}catch(_){const r=document.createRange();r.selectNodeContents($('soh-donation-reference'));const sel=window.getSelection();sel.removeAllRanges();sel.addRange(r);}};
  $('soh-donation-new').onclick=()=>{if(dialog.open)dialog.close();receipt=null;returnArmed=false;returnShown=false;requestId=nonce();attempted=false;lastPayload='';try{sessionStorage.removeItem(KEY)}catch(_){}form.reset();choose('10000');form.hidden=false;$('donationSuggestedAmounts').hidden=false;receiptBox.hidden=true;status.replaceChildren();$('soh-donation-copy').textContent='Copy reference';form.elements.donor.focus();updateSummary();};
  function onReturn(){
    if(!receipt||!returnArmed||returnShown||document.visibilityState!=='visible')return;
    returnShown=true;openFeedback();checkStatus(false);
  }
  window.addEventListener('focus',onReturn);
  document.addEventListener('visibilitychange',onReturn);
  window.addEventListener('pageshow',e=>{if(e.persisted)onReturn();});
  $('soh-checkout-again').addEventListener('click',e=>{
    if(receipt.state==='Confirmed'){e.preventDefault();return}
    receipt.checkoutStarted=true;save();returnArmed=true;returnShown=false;
  });
  function errorMessage(message,manualCheckout=true){
    status.className='error';status.replaceChildren(document.createTextNode(message));
    if(manualCheckout){
      const a=document.createElement('a');a.href=CHECKOUT;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Donate directly on RukaPay (without a confirmed website report) ↗';status.append(a);
    }
  }
  function prepareWindow(){
    try{
      const w=window.open('about:blank','_blank');if(!w)return null;
      w.opener=null;const d=w.document;d.title='Preparing RukaPay checkout';
      d.body.style.cssText='font:16px Arial,sans-serif;background:#f5f7f1;color:#104b3c;padding:40px;line-height:1.6';
      const h=d.createElement('h1');h.textContent='Preparing your donation…';const p=d.createElement('p');p.textContent='Your donation request is being sent to the choir office. You will be redirected to RukaPay when the request is recorded.';d.body.append(h,p);return w;
    }catch(_){return null}
  }
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(busy||receipt||!form.reportValidity())return;
    const phone=form.elements.phone,number=phone.value.trim(),digits=number.replace(/\D/g,'');
    if(!/^[+\d\s()-]+$/.test(number)||digits.length<7||digits.length>15){phone.setCustomValidity('Please enter a valid phone number.');phone.reportValidity();return;}
    const fields=Object.fromEntries(new FormData(form));fields.consent=form.elements.consent.checked;fields.amount=String(Number(amount.value));
    const payloadKey=JSON.stringify(fields);
    if(attempted&&payloadKey!==lastPayload){errorMessage('A previous request could not be confirmed. Restore the original details and retry, or contact the choir office before starting a new request.');return;}
    lastPayload=payloadKey;attempted=true;
    busy=true;submit.disabled=true;updateSummary();submit.textContent='Preparing payment…';status.className='';status.textContent='Sending donation details to the choir office…';
    // Open a separate tab synchronously to avoid popup blockers. Do not open the
    // actual checkout until the notification service confirms the request.
    const checkout=prepareWindow();
    try{
      const r=await post({action:'donationSubmit',...fields,source:'support',requestId},90000);
      if(!REF.test(r.reference||'')||!TOKEN.test(r.token||'')||r.amount!==fields.amount)throw new Error('The donation reference could not be confirmed. Please contact the choir office.');
      receipt={reference:r.reference,token:r.token,intended:Number(r.amount),purpose:fields.purpose,state:'Awaiting verification',expires:Date.now()+86400000,checkoutStarted:true};
      save();renderReceipt();returnArmed=true;returnShown=false;
      if(checkout&&!checkout.closed){checkout.location.replace(CHECKOUT);}
      else{window.location.assign(CHECKOUT);}
    }catch(e){
      if(checkout&&!checkout.closed){try{checkout.close()}catch(_){}}
      errorMessage(e.message);
    }finally{busy=false;submit.disabled=false;submit.textContent='Proceed to Payment →';updateSummary();}
  });
  restore();updateSummary();
  if(receipt){renderReceipt();if(receipt.checkoutStarted){returnArmed=true;onReturn();}}

})();
