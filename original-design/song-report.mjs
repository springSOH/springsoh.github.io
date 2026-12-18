import {CATEGORIES, validateReport, submitSongReport, ADMIN_EMAIL} from './song-report-data.mjs?v=1';

const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
const svg=(path)=>{const node=document.createElementNS('http://www.w3.org/2000/svg','svg');node.setAttribute('viewBox','0 0 24 24');node.setAttribute('fill','none');node.setAttribute('stroke','currentColor');node.setAttribute('stroke-width','1.8');node.setAttribute('stroke-linecap','round');node.setAttribute('stroke-linejoin','round');node.setAttribute('aria-hidden','true');const p=document.createElementNS(node.namespaceURI,'path');p.setAttribute('d',path);node.append(p);return node;};
const FLAG='M4 22V3m0 1c5-4 10 4 16 0v12c-6 4-11-4-16 0';
const LOCK='M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4m-4 4v2';
const SEND='m22 2-7 20-4-9-9-4 20-7ZM11 13 22 2';
const CHECK='m5 12 5 5L20 7';
const button=(cls,text)=>{const b=el('button',cls,text);b.type='button';return b;};
export function mountSongReport(root,song,send=submitSongReport){
  const trigger=root.querySelector('[data-report-song]');if(!trigger)return;
  const d=el('dialog','soh-report-dialog');d.setAttribute('aria-labelledby','soh-report-title');
  const header=el('header','soh-report-header'),flag=el('span','soh-report-flag');flag.append(svg(FLAG));
  const title=el('h2','', 'Report a problem');title.id='soh-report-title';
  const close=button('soh-report-close','×');close.setAttribute('aria-label','Close report form');header.append(flag,title,close);
  const summary=el('div','soh-report-song'),cover=el('img');cover.src=song.cover;cover.alt=song.title+' artwork';const songInfo=el('div');songInfo.append(el('strong','',song.title),el('span','',song.album+' · Spring of Hope Choir'));summary.append(cover,songInfo);
  const form=el('form','soh-report-form'),fieldset=el('fieldset','soh-report-categories'),legend=el('legend','','What is the problem?');legend.append(el('span','soh-report-required',' *'));fieldset.append(legend);
  const grid=el('div','soh-report-grid');
  for(const [value,label] of Object.entries(CATEGORIES)){const card=el('label','soh-report-choice'),radio=el('input');radio.type='radio';radio.name='report-category';radio.value=value;radio.required=true;card.append(radio,el('span','',label));grid.append(card);}
  fieldset.append(grid);
  const descLabel=el('label','soh-report-label','Describe the problem');descLabel.htmlFor='soh-report-description';descLabel.append(el('span','soh-report-required',' *'));
  const description=el('textarea');description.id='soh-report-description';description.required=true;description.maxLength=500;description.rows=3;description.placeholder='Tell us what needs to be corrected…';
  const counter=el('small','soh-report-counter','0/500');
  const emailLabel=el('label','soh-report-label','Email address (optional)');emailLabel.htmlFor='soh-report-email';
  const email=el('input');email.type='email';email.id='soh-report-email';email.maxLength=254;email.autocomplete='email';email.placeholder='For follow-up, if needed';
  const privacy=el('p','soh-report-privacy');privacy.append(svg(LOCK),el('span','','Only the choir team can view your submitted report. Avoid sharing sensitive personal details.'));
  const message=el('p','soh-report-message');message.setAttribute('role','status');message.setAttribute('aria-live','polite');message.hidden=true;
  const fallback=el('a','soh-report-email-fallback','Send by email instead');fallback.hidden=true;
  const actions=el('div','soh-report-actions'),cancel=button('soh-report-cancel','Cancel'),submit=button('soh-report-submit');submit.type='submit';submit.append(svg(SEND),el('span','','Send report'));actions.append(cancel,submit);
  form.append(fieldset,descLabel,description,counter,emailLabel,email,privacy,message,fallback,actions);
  const done=el('section','soh-report-success');done.hidden=true;const check=el('span','soh-report-success-icon');check.append(svg(CHECK));const doneButton=button('soh-report-submit','Done');done.append(check,el('h3','','Report received!'),el('p','','Thank you for helping us improve our music platform. The choir team will review your report.'),doneButton);
  d.append(header,summary,form,done);root.append(d);
  let busy=false, sent=false, lastSent=0;
  const setMessage=(text)=>{message.textContent=text;message.hidden=!text;};
  function reset(){form.reset();counter.textContent='0/500';setMessage('');fallback.hidden=true;form.hidden=false;done.hidden=true;sent=false;}
  function shut(){if(!busy)d.close();}
  close.addEventListener('click',shut);cancel.addEventListener('click',shut);doneButton.addEventListener('click',shut);
  d.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
  d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)shut();});
  d.addEventListener('close',()=>{document.documentElement.classList.remove('soh-report-open');trigger.focus();});
  trigger.addEventListener('click',()=>{if(sent)reset();document.documentElement.classList.add('soh-report-open');d.showModal();});
  description.addEventListener('input',()=>{counter.textContent=description.value.length+'/500';});
  form.addEventListener('input',()=>{if(!busy){setMessage('');fallback.hidden=true;}});
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(busy)return;const category=form.querySelector('input[name="report-category"]:checked')?.value||'';
    const data=validateReport(category,description.value,email.value);if(data.error){setMessage(data.error);return;}
    if(Date.now()-lastSent<60000){setMessage('Please wait one minute before sending another report.');return;}
    busy=true;setMessage('');fallback.hidden=true;fieldset.disabled=true;description.disabled=true;email.disabled=true;submit.disabled=true;cancel.disabled=true;close.disabled=true;submit.querySelector('span').textContent='Sending…';
    try{
      await send(song,data);lastSent=Date.now();sent=true;form.hidden=true;done.hidden=false;doneButton.focus();
    }catch{
      setMessage('Your report has not been confirmed. Try again later, or send it by email instead. Your message is still here.');
      const url=new URL('soh-web-song.html?song='+encodeURIComponent(song.title),location.href).href;
      const body=['Song: '+song.title,'Album: '+song.album,'Problem: '+CATEGORIES[data.category],'Page: '+url,'',data.description,data.email?'\nContact: '+data.email:''].join('\n');
      fallback.href='mailto:'+ADMIN_EMAIL+'?subject='+encodeURIComponent('Song problem: '+song.title)+'&body='+encodeURIComponent(body);fallback.hidden=false;
    }finally{busy=false;fieldset.disabled=false;description.disabled=false;email.disabled=false;submit.disabled=false;cancel.disabled=false;close.disabled=false;submit.querySelector('span').textContent='Send report';}
  });
  return d;
}
