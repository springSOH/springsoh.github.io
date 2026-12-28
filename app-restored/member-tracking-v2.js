(()=>{'use strict';
 const form=document.getElementById('memberTrackForm');if(!form)return;
 const out=document.getElementById('memberTrackResult'),progress=document.getElementById('memberTrackProgress'),reset=document.getElementById('memberTrackReset'),card=document.getElementById('memberTrackFormCard'),donation=document.getElementById('memberDonationTrack'),help=document.getElementById('memberTrackHelp');
 const tabs=[...document.querySelectorAll('[data-track]')],ref=form.elements.reference,phone=form.elements.phone,btn=form.querySelector('button[type=submit]');
 let type='choir',busy=false;
 const messages={choir:'Enter the reference and phone number used when you applied.',school:'Enter your BRICOSS school application reference and the registered phone number.',booking:'Enter the reference and contact phone number from your booking receipt.'};
 const placeholders={choir:'SOH-JOIN-…',school:'BRICOSS application reference',booking:'SOH-BK-…'};
 const $=id=>document.getElementById(id);
 function clear(){out.replaceChildren();out.dataset.error='false';progress.hidden=true;reset.hidden=true}
 function choose(next){if(busy)return;type=next;tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.track===type)));clear();card.hidden=type==='donation';donation.hidden=type!=='donation';ref.value='';phone.value='';ref.placeholder=placeholders[type]||'';help.textContent=messages[type]||'';btn.textContent=type==='booking'?'Track Booking':'Track Application';}
 const wanted=new URLSearchParams(location.search).get('type');choose(['choir','school','booking','donation'].includes(wanted)?wanted:'choir');
 tabs.forEach(b=>b.onclick=()=>choose(b.dataset.track));reset.onclick=()=>{clear();form.reset();ref.focus()};
 function result(title,reference,status,description,step){clear();const h=document.createElement('h3');h.textContent=title;const p=document.createElement('p');p.textContent='Reference: '+reference;const d=document.createElement('p');d.textContent=description;out.append(h,p,d);if(step>=0){progress.hidden=false;progress.querySelectorAll('li').forEach((li,i)=>{li.classList.toggle('soh-timeline-current',i===step);li.classList.toggle('soh-timeline-complete',i<step);if(i===step)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current')})}reset.hidden=false}
 async function bookingPost(reference,phone){
  return new Promise((resolve,reject)=>{const nonce=crypto.randomUUID(),iframe=document.createElement('iframe'),f=document.createElement('form'),input=document.createElement('input');iframe.hidden=f.hidden=true;iframe.name='booking-track-'+nonce;f.target=iframe.name;f.method='POST';f.action='https://script.google.com/macros/s/AKfycbwdQphPsy7h1YX7buRAciiE0HKWAXLhmCY1c2jkXugO-hW5-ffUwcVy3NFPKY1nnwmD/exec';
  input.type='hidden';input.name='payload';input.value=JSON.stringify({action:'bookingTrack',reference,phone,nonce});f.append(input);
  let timer;const done=()=>{clearTimeout(timer);window.removeEventListener('message',receive);f.remove();iframe.remove()};
  function receive(e){if(!/^https:\/\/(?:script\.google\.com|script\.googleusercontent\.com|[a-z0-9-]+-script\.googleusercontent\.com|[a-z0-9-]+\.script\.googleusercontent\.com)$/i.test(e.origin))return;const r=e.data;if(!r||r.type!=='SOH_BOOKING_RESPONSE'||r.nonce!==nonce||r.action!=='bookingTrack'||typeof r.ok!=='boolean')return;done();r.ok?resolve(r):reject(new Error(r.message||'Booking status could not be confirmed.'))}
  window.addEventListener('message',receive);timer=setTimeout(()=>{done();reject(new Error('The booking service did not respond. Please try again.'));},35000);document.body.append(iframe,f);HTMLFormElement.prototype.submit.call(f);})
 }
 form.onsubmit=async e=>{e.preventDefault();if(busy)return;const reference=ref.value.trim().toUpperCase(),number=phone.value.trim();if(!/^[A-Z0-9-]{5,70}$/.test(reference)||!/^[+\d\s()-]+$/.test(number)||number.replace(/\D/g,'').length<7||number.replace(/\D/g,'').length>15){clear();out.dataset.error='true';out.textContent='Enter the complete reference and the phone number provided when you applied.';return}
  busy=true;tabs.forEach(b=>b.disabled=true);btn.disabled=true;btn.textContent='Checking…';clear();out.textContent='Checking your request securely…';
  try{let r;if(type==='booking'){r=await bookingPost(reference,number)}else{r=await sohPost({action:type==='school'?'choirSchoolStatus':'choirTrack',reference,phone:number})}
   if(r.reference!==reference)throw new Error('The reference could not be confirmed. Check the details and try again.');
   const status=String(r.status||'Status unavailable');if(type==='choir'){const info=sohStatusInfo(status);result(info.label,reference,status,info.message,info.step)}
   else if(type==='school'){const map={'Received':['Application received','Your application is awaiting review. This does not confirm admission.',0],'Under review':['Under review','The school admissions office is reviewing your application.',1],'More information required':['More information required','Contact BRICOSS Admissions for the next steps.',1],'Admission offered':['Admission offered','Contact BRICOSS Admissions for the next steps.',2],'Not approved':['Admission not approved','Contact BRICOSS Admissions for clarification.',2]};const a=map[status]||[status,'Contact BRICOSS Admissions for details.',-1];result(a[0],reference,status,a[1],a[2]);}
   else result(status,reference,status,String(r.response||'Your booking status was returned by the choir booking service.'),-1);
  }catch(e){clear();out.dataset.error='true';out.textContent=e.message||'Could not confirm your request. Please try again.'}
  finally{busy=false;tabs.forEach(b=>b.disabled=false);btn.disabled=false;btn.textContent=type==='booking'?'Track Booking':'Track Application'}
 };
})();
