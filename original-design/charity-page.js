(()=>{
  'use strict';
  const amount=document.getElementById('donationAmount'), buttons=[...document.querySelectorAll('#donationSuggestedAmounts button')], status=document.getElementById('paymentStatus');
  const money=n=>'UGX '+Number(n).toLocaleString('en-UG');
  for(const button of buttons){
    button.setAttribute('aria-pressed','false');
    button.addEventListener('click',()=>{
      for(const b of buttons){b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button))}
      amount.value=button.dataset.amount||'';
      amount.focus();
      status.textContent=amount.value?'Selected '+money(amount.value)+'. Enter this same amount at checkout.':'Enter your preferred amount.';
    });
  }
  amount.addEventListener('input',()=>{
    for(const b of buttons){const active=Boolean(b.dataset.amount)&&Number(b.dataset.amount)===Number(amount.value);b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))}
    status.textContent='';
  });
  document.getElementById('donationForm').addEventListener('submit',event=>{
    event.preventDefault();
    if(!event.currentTarget.reportValidity())return;
    status.replaceChildren(document.createTextNode('Selected '+money(amount.value)+'. Enter this amount on the RukaPay checkout. '));
    const checkout=document.createElement('a');
    checkout.href='https://merchant.rukapay.co.ug/receive_payment/0561';
    checkout.target='_blank';
    checkout.rel='noopener noreferrer';
    checkout.textContent='Open RukaPay checkout ↗';
    checkout.className='soh82-btn gold';
    status.append(checkout);
    checkout.focus();
  });
  const host=document.getElementById('soh83CharityEvent');
  const now=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Kampala'});
  const list=(window.SOH_EVENTS||[]).filter(e=>e.published!==false&&typeof e.date==='string'&&e.date>=now&&/(charity|outreach|community)/i.test([e.title,e.type,e.category,e.description].join(' '))).sort((a,b)=>a.date.localeCompare(b.date));
  if(host&&list.length){
    const event=list[0],img=host.querySelector('img'),title=host.querySelector('h3'),details=host.querySelector('p');
    img.src=event.image||'assets/logo.webp';img.alt=event.title;
    title.textContent=event.title;
    details.textContent=new Date(event.date+'T12:00:00+03:00').toLocaleDateString('en-GB',{timeZone:'Africa/Kampala',day:'numeric',month:'long',year:'numeric'})+' · '+(event.location||event.venue||'')+' · '+(event.description||'');
  }
})();
