(()=>{'use strict';
const downloadUrl='https://springofhopechoir.site/get-our-app.html?share=app';
const shareTitle='Spring of Hope Choir BRICOSS',defaultMessage='Discover Spring of Hope Choir BRICOSS! Enjoy our gospel music, videos, events and ministry updates. Get the app and share the hope with your friends.';
const service='https://script.google.com/macros/s/AKfycbwdQphPsy7h1YX7buRAciiE0HKWAXLhmCY1c2jkXugO-hW5-ffUwcVy3NFPKY1nnwmD/exec';
let prayer,share,trigger,busy=false;
const metrics=()=>import('/original-design/app-activity-v1.mjs?v=3');
const recordShare=()=>{metrics().then(m=>m.recordAppActivity('appShares')).catch(()=>{});};
if(document.querySelector('[data-soh-app-share-count]'))metrics().then(m=>m.mountAppShareCount()).catch(()=>{});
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
 window.addEventListener('message',receive);timer=setTimeout(()=>finish(reject,Object.assign(Error('We are still waiting for confirmation from the choir service. Your prayer request is still here. If you already sent it, please contact the choir before sending it again.'),{unconfirmed:true})),45000);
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
  catch(err){update(err.message||'Unable to confirm your request. Please try again.',err.unconfirmed?'pending':'error')}
  finally{busy=false;submit.disabled=false;close.disabled=false;submit.textContent='Send Prayer Request'}
 });
}
function createShare(){
 const svg=(paths)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>';
 const targets=[
  ['whatsapp','WhatsApp','#21bd63',svg('<path d="M4 20l1.4-4A8 8 0 1 1 9 20z"/><path d="M9 8l1 2-1 1a7 7 0 0 0 4 3l1-1 2 1c.5 2-2 3-5 1s-5-5-4-7z"/>')],
  ['telegram','Telegram','#269fd5',svg('<path d="m3 10 18-7-5 18-5-6-4 3 1-6 10-6-11 7z"/>')],
  ['sms','Messages','#287beb',svg('<path d="M21 11a8 8 0 0 1-8 8H5l-3 2 1-7a8 8 0 0 1 8-11h2a8 8 0 0 1 8 8z"/><path d="M7 9h10M7 13h7"/>')],
  ['email','Email','#c44f47',svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>')],
  ['facebook','Facebook','#1877f2','<span aria-hidden="true" class="soh-share-letter">f</span>'],
  ['x','X','#1b2425','<span aria-hidden="true" class="soh-share-letter">𝕏</span>'],
  ['linkedin','LinkedIn','#0a66c2','<span aria-hidden="true" class="soh-share-letter soh-share-in">in</span>']
 ];
 share=createDialog('soh-app-share','Share Our App','Invite friends to discover Spring of Hope Choir.',svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.5 6.6-4m-6.6 7 6.6 4"/>'),`<div class="soh-share-preview"><img src="/assets/logo.webp" alt=""><div><strong>Spring of Hope Choir BRICOSS</strong><small>Music · Events · Ministry</small></div></div>
 <label>Your message (editable)<textarea id="soh-share-message" rows="3" maxlength="1000">${defaultMessage}</textarea></label>
 <label>Official app link<input id="soh-share-link" type="url" readonly value="${downloadUrl}"></label>
 <button type="button" class="soh-take-primary" id="soh-device-share" hidden>${svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.5 6.6-4m-6.6 7 6.6 4"/>')} Share with apps</button>
 <section class="soh-share-destinations" aria-label="Sharing destinations"><h3>Share via</h3><div class="soh-share-grid">${targets.map(([id,label,color,icon])=>`<a id="soh-share-${id}" class="soh-share-option" target="_blank" rel="noopener noreferrer"><span class="soh-share-brand" style="--share-color:${color}">${icon}</span><span>${label}</span></a>`).join('')}<button type="button" class="soh-share-option" id="soh-copy-app"><span class="soh-share-brand" style="--share-color:#375744">${svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>')}</span><span>Copy link</span></button></div></section>
 <button type="button" class="soh-take-secondary" id="soh-copy-message">Copy message and link</button>
 <button type="button" class="soh-take-secondary" id="soh-share-app-art" hidden>Share artwork + link</button><a class="soh-take-secondary" href="/assets/share-v2/choir-app.jpg" download>Download app artwork</a><p class="soh-take-status" role="status" aria-live="polite"></p>`);
 const status=share.querySelector('[role=status]'),link=share.querySelector('#soh-share-link'),message=share.querySelector('#soh-share-message'),device=share.querySelector('#soh-device-share');
 const el=id=>share.querySelector('#soh-share-'+id),encode=encodeURIComponent;
 const data=()=>({title:shareTitle,text:message.value.trim(),url:downloadUrl});
 const full=()=>[data().text,downloadUrl].filter(Boolean).join('\n\n');
 function updateLinks(){
  el('whatsapp').href='https://wa.me/?text='+encode(full());
  el('telegram').href='https://t.me/share/url?url='+encode(downloadUrl)+'&text='+encode(data().text);
  el('sms').href='sms:?body='+encode(full());el('sms').removeAttribute('target');
  el('email').href='mailto:?subject='+encode(shareTitle)+'&body='+encode(full());el('email').removeAttribute('target');
  el('facebook').href='https://www.facebook.com/sharer/sharer.php?u='+encode(downloadUrl);
  el('x').href='https://twitter.com/intent/tweet?text='+encode(data().text)+'&url='+encode(downloadUrl);
  el('linkedin').href='https://www.linkedin.com/sharing/share-offsite/?url='+encode(downloadUrl);
 }
 function note(text,kind=''){status.textContent=text;status.dataset.kind=kind}
 async function copy(text,fallback){try{await navigator.clipboard.writeText(text);return true}catch(_){const input=document.createElement('textarea');input.value=text;input.setAttribute('readonly','');input.style.cssText='position:fixed;left:-9999px;top:0';share.append(input);input.select();let done=false;try{done=document.execCommand('copy')}catch{}input.remove();if(!done){fallback.focus();fallback.select()}return done}}
 share.querySelector('#soh-copy-app').onclick=async()=>{const copied=await copy(downloadUrl,link);if(copied)recordShare();note(copied?'App link copied.':'Select and copy the link above.',copied?'success':'')};
 share.querySelector('#soh-copy-message').onclick=async()=>{const copied=await copy(full(),message);if(copied)recordShare();note(copied?'Message and app link copied.':'Copy your message and the app link separately.',copied?'success':'')};
 for(const [name] of targets)el(name).addEventListener('click',e=>{if(!e.defaultPrevented)recordShare()});
 // Facebook and LinkedIn accept a URL; users can paste their own message when composing.
 for(const name of ['facebook','linkedin'])el(name).addEventListener('click',()=>note('This destination shares the link. Use Copy message and link to include your personal message.'));
 message.addEventListener('input',()=>{updateLinks();note('')});updateLinks();
 if(navigator.share&&navigator.canShare){fetch('/assets/share-v2/choir-app.jpg').then(r=>{if(!r.ok)throw Error();return r.blob()}).then(b=>{const file=new File([b],'spring-of-hope-choir-app.jpg',{type:'image/jpeg'});const btn=share.querySelector('#soh-share-app-art');if(!btn||!navigator.canShare({files:[file]}))return;btn.hidden=false;btn.onclick=async()=>{try{await navigator.share({files:[file],title:shareTitle,text:full()});recordShare();note('')}catch(e){if(e.name!=='AbortError')note('Download the artwork and attach it with the copied message.')}}}).catch(()=>{})}
 if(typeof navigator.share==='function'&&(!navigator.canShare||navigator.canShare(data()))){
  device.hidden=false;device.onclick=async()=>{try{await navigator.share(data());recordShare();note('')}catch(e){if(e.name!=='AbortError')note('Choose a destination below, or copy your message and link.')}};
 }
}

document.addEventListener('click',e=>{
 const el=e.target.closest?.('[data-soh-prayer],[data-soh-share-app]');if(!el||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(el.hasAttribute('data-soh-prayer')){if(!prayer)createPrayer();show(prayer,el)}
 else{if(!share)createShare();show(share,el);metrics().then(m=>m.prepareAppShare()).catch(()=>{})}
},true);
const back=document.querySelector('[data-soh-join-back]');if(back&&new URLSearchParams(location.search).get('from')==='more')back.href='/app-more.html';
const origin=new URLSearchParams(location.search).get('from')==='more'?'more':'home';
for(const a of document.querySelectorAll('[data-soh-join-form]')){const u=new URL(a.href,location.origin);u.searchParams.set('from',origin);a.href=u.pathname+u.search+u.hash}
})();
