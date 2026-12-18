(function(){
  'use strict';
  const form=document.getElementById('musicInquiryForm');
  if(!form)return;
  const topic=document.getElementById('musicInquiryType'),song=document.getElementById('musicInquirySong'),songField=document.getElementById('musicInquirySongField'),message=document.getElementById('musicInquiryMessage'),counter=document.getElementById('musicInquiryCount'),status=document.getElementById('musicInquiryStatus'),button=form.querySelector('button[type=submit]');
  const placeholders={'missing-song':'Tell us about the missing song or your inquiry...','lyrics-request':'Which song lyrics would you like us to add?','song-correction':'Tell us what information should be corrected...','music-other':'Tell us how we can help...'};
  let busy=false,lastSent=0;
  function tell(text,state=''){status.hidden=!text;status.textContent=text;status.dataset.state=state;}
  function sync(){const other=topic.value==='music-other';songField.hidden=other;song.disabled=other;message.placeholder=placeholders[topic.value]||placeholders['music-other'];counter.textContent=message.value.length+' / 500';}
  form.addEventListener('input',()=>{if(!busy){sync();tell('');}});
  form.addEventListener('change',()=>{if(!busy){sync();tell('');}});
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(busy)return;
    if(!message.value.trim()){tell('Please describe your inquiry.','error');message.focus();return;}
    if(Date.now()-lastSent<60000){tell('Please wait one minute before sending another inquiry.','error');return;}
    const data=Object.fromEntries(new FormData(form));
    busy=true;button.disabled=true;button.textContent='Submitting…';tell('Submitting your inquiry securely…');
    const controls=[...form.querySelectorAll('input,select,textarea')];controls.forEach(el=>{el.disabled=true;});
    try{
      const {validateMusicInquiry,submitMusicInquiry}=await import('./song-report-data.mjs?v=2');
      const validated=validateMusicInquiry(data);
      if(validated.error){tell(validated.error,'error');return;}
      await submitMusicInquiry(validated);
      lastSent=Date.now();form.reset();
      tell('Inquiry received. Thank you! The choir team will review your message.','success');
    }catch{
      tell('Your inquiry has not been sent. Please try again in a moment. Your message is still here.','error');
    }finally{
      busy=false;controls.forEach(el=>{el.disabled=false;});button.disabled=false;button.textContent='Submit inquiry';sync();
    }
  });
  sync();button.disabled=false;
})();
