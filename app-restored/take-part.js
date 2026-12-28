(()=>{'use strict';
const downloadUrl='https://springofhopechoir.site/get-our-app.html';
const shareData={title:'Spring of Hope Choir BRICOSS',text:'Discover Spring of Hope Choir BRICOSS! Enjoy gospel music, videos, events and ministry updates. Get the app:',url:downloadUrl};
const service='https://script.google.com/macros/s/AKfycbwdQphPsy7h1YX7buRAciiE0HKWAXLhmCY1c2jkXugO-hW5-ffUwcVy3NFPKY1nnwmD/exec';
let prayer,share,trigger,busy=false;
function createDialog(id,title,subtitle,icon,body){
 const el=document.createElement('dialog');el.id=id;el.className='soh-take-dialog';el.setAttribute('aria-labelledby',id+'-title');
 el.innerHTML='<header class="soh-take-header"><span class="soh-take-icon" aria-hidden="true">'+icon+'</span><div><h2 id="'+id+'-title">'+title+'</h2><p>'+subtitle+'</p></div><button type="button" class="soh-take-close" aria-label="Close '+title+'">×</button></header><div class="soh-take-body">'+body+'</div>';
 document.body.append(el);
 const dismiss=()=>{if(el===prayer&&busy)return;el.close()};
 el.querySelector('.soh-take-close').addEventListener('click',dismiss);
 el.addEventListener('cancel',e=>{if(el===prayer&&busy)e.preventDefault()});
 el.addEventListener('click',e=>{if(e.target!==el)return;const b=el.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss()});
 el.addEventListener('close',()=>{document.body.classList.remove('soh-take-open');if(trigger?.isConnected){trigger.setAttribute('aria-expanded','false');trigger.focus({preventScroll:true})}});
 return el;
}
function show(el,source){trigger=source;if(el.open)return;source.setAttribute('aria-expanded','true');el.showModal();document.body.classList.add('soh-take-open');el.querySelector('.soh-take-close').focus({preventScroll:true})}
function request(payload){return new Promise((resolve,reject)=>{
 const nonce=crypto.randomUUID(),frame=document.createElement('iframe'),bridge=document.createElement('form');frame.hidden=true;frame.name='soh-app-prayer-'+nonce;frame.title='Private choir community service';bridge.hidden=true;bridge.action=service;bridge.method='POST';bridge.target=frame.name;
 const input=document.createElement('input');input.name='payload';input.value=JSON.stringify({...payload,nonce});bridge.append(input);document.body.append(frame,bridge);
 let done=false,timer;
 function finish(fn,result){if(done)return;done=true;clearTimeout(timer);window.removeEventListener('message',receive);frame.remove();bridge.remove();fn(result)}
 function receive(e){const d=e.data;if(!/^https:\/\/(?:[a-z0-9-]+\.)?(?:googleusercontent\.com|script\.google\.com)$/.test(e.origin)||!d||d.type!=='SOH_COMMUNITY_RESPONSE'||d.nonce!==nonce||d.action!==payload.action)return;finish(d.ok?resolve:reject,d.ok?d:Error(d.message||'Your prayer request was not confirmed.'))}
 window.addEventListener('message',receive);timer=setTimeout(()=>finish(reject,Error('The service did not confirm your request. Your message is still in the form. Please try again later.')),45000);
 try{bridge.submit()}catch(e){finish(reject,Error('Unable to connect to the choir service. Please try again later.'))}
})}
function createPrayer(){
 prayer=createDialog('soh-app-prayer','Prayer Request','Let us pray with you.','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0-4-6-2 3 4 8h4l4-8-2-3-4 6M5 21l4-3m10 3-4-3"/></svg>',`<p class="soh-take-note"><strong>Private prayer request</strong><br>You may remain anonymous. Share only what you feel comfortable sharing.</p>
 <form id="soh-app-prayer-form">
 <label>Your name (optional)<input name="name" autocomplete="name" maxlength="100" placeholder="Your name"></label>
 <label>Email or phone (optional)<input name="contact" maxlength="160" placeholder="For private follow-up only"></label>
 <label>Your prayer request *<textarea name="message" rows="5" maxlength="3000" required placeholder="How can we pray for you?"></textarea></label>
 <input name="website" hidden tabindex="-1" autocomplete="off">
 <label class="soh-take-check"><input type="checkbox" name="followup"><span>I would like the choir to contact me.</span></label>
 <label class="soh-take-check"><input type="checkbox" name="consent" required><span>I agree to send my request privately to authorised choir leadership.</span></label>
 <button type="submit" class="soh-take-primary">Send Prayer Request</button>
 <p class="soh-take-status" role="status" aria-live="polite"></p></form>`);
 const form=prayer.querySelector('form'),submit=form.querySelector('[type=submit]'),status=form.querySelector('[role=status]'),close=prayer.querySelector('.soh-take-close');
 function update(message,kind=''){status.textContent=message;status.dataset.kind=kind}
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy||!form.reportValidity())return;
  const payload=Object.fromEntries(new FormData(form));
  if(!String(payload.message||'').trim()){update('Please write your prayer request.','error');form.elements.message.focus();return}
  if(payload.followup&&!String(payload.contact||'').trim()){update('Please enter an email or phone number so the choir can respond.','error');form.elements.contact.focus();return}
  busy=true;submit.disabled=true;close.disabled=true;submit.textContent='Sending…';update('Sending your private request to the choir service…');
  try{const result=await request({...payload,action:'prayer'});form.reset();update('✓ '+(result.message||'Your prayer request has been received.'),'success')}
  catch(err){update(err.message||'Unable to confirm your request. Please try again.','error')}
  finally{busy=false;submit.disabled=false;close.disabled=false;submit.textContent='Send Prayer Request'}
 });
}
function createShare(){
 share=createDialog('soh-app-share','Share Our App','Invite friends to discover Spring of Hope Choir.','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.5 6.6-4m-6.6 7 6.6 4"/></svg>',`<div class="soh-share-preview"><img src="/assets/logo.webp" alt=""><div><strong>Spring of Hope Choir BRICOSS</strong><small>Music · Events · Ministry</small></div></div><p>Share the official app download link with someone you care about.</p><label>Official app link<input id="soh-share-link" type="url" readonly value="${downloadUrl}"></label><div class="soh-share-actions"><button type="button" class="soh-take-primary" id="soh-copy-app">Copy Link</button><a class="soh-take-secondary" id="soh-share-whatsapp" target="_blank" rel="noopener noreferrer">WhatsApp</a></div><button type="button" class="soh-take-secondary" id="soh-device-share" hidden>More sharing options</button><p class="soh-take-status" role="status" aria-live="polite"></p>`);
 const status=share.querySelector('[role=status]'),link=share.querySelector('#soh-share-link'),device=share.querySelector('#soh-device-share');
 share.querySelector('#soh-share-whatsapp').href='https://wa.me/?text='+encodeURIComponent(shareData.text+' '+downloadUrl);
 share.querySelector('#soh-copy-app').onclick=async()=>{try{await navigator.clipboard.writeText(downloadUrl);status.textContent='App link copied.';status.dataset.kind='success'}catch(_){link.focus();link.select();status.textContent='Select and copy the link above.';status.dataset.kind=''}};
 if(typeof navigator.share==='function'){device.hidden=false;device.onclick=async()=>{try{await navigator.share(shareData)}catch(e){if(e.name!=='AbortError')status.textContent='Use Copy Link or WhatsApp to share.'}}}
}
document.addEventListener('click',e=>{
 const el=e.target.closest?.('[data-soh-prayer],[data-soh-share-app]');if(!el||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(el.hasAttribute('data-soh-prayer')){if(!prayer)createPrayer();show(prayer,el)}
 else{if(!share)createShare();show(share,el)}
},true);
const back=document.querySelector('[data-soh-join-back]');if(back&&new URLSearchParams(location.search).get('from')==='more')back.href='/app-more.html';
const origin=new URLSearchParams(location.search).get('from')==='more'?'more':'home';
for(const a of document.querySelectorAll('[data-soh-join-form]')){const u=new URL(a.href,location.origin);u.searchParams.set('from',origin);a.href=u.pathname+u.search+u.hash}
})();
