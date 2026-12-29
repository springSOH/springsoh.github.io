import {request,uuid} from '../original-design/app-review-client-v1.mjs?v=1';
const key='soh-app-review-v1',day=86400000;
let state={},persistent=true,dialog=null,busy=false,refreshPublic=()=>{};
try{state=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch(e){persistent=false;}
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch(e){persistent=false;}}
const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const native=/SOHNative\//i.test(navigator.userAgent);
const phone=navigator.userAgentData?.mobile??/Android.*Mobile|iPhone|iPod/i.test(navigator.userAgent);
const platform=native?'Android app':standalone?'Installed PWA':phone?'Mobile website':'Website';
const isAppPage=/^\/app(?:-more|-music|-song|-album|-events|-event-detail)?\.html$/.test(location.pathname);
const el=(tag,text,cls)=>{const a=document.createElement(tag);if(text!==undefined)a.textContent=text;if(cls)a.className=cls;return a;};
function btn(text,fn,cls='soh-review-secondary'){const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;}
const stars=n=>'★'.repeat(Math.max(0,Math.min(5,Number(n)||0)))+'☆'.repeat(5-Math.max(0,Math.min(5,Number(n)||0)));
function showReview(){
 if(dialog?.open)return;
 if(dialog)dialog.remove();
 const d=el('dialog',undefined,'soh-review-dialog');dialog=d;d.setAttribute('aria-labelledby','soh-review-title');
 const head=el('div',undefined,'soh-review-head'),logo=el('img');logo.src='/assets/logo.webp';logo.alt='Spring of Hope Choir';head.append(logo);
 const title=el('h2',state.submitted?'Thank you for your review':'Rate & Review Our App');title.id='soh-review-title';
 const close=btn('×',()=>dismiss(false),'soh-review-close');close.setAttribute('aria-label','Close');
 d.append(close,head,title);
 let rating=0;
 function dismiss(never){if(busy)return;if(!state.submitted){if(never)state.never=true;else state.snooze=Date.now()+14*day;save();}d.close();}
 d.addEventListener('cancel',e=>{e.preventDefault();dismiss(false);});
 if(state.submitted){d.append(el('p','Your feedback has been received. Thank you for helping the choir improve.'),btn('Done',()=>d.close(),'soh-review-primary'));}
 else{
  d.append(el('p','How is your experience with Spring of Hope Choir? Your honest feedback helps us improve.'));
  const form=el('form'),group=el('div',undefined,'soh-review-stars');group.setAttribute('role','group');group.setAttribute('aria-label','Rate from one to five stars');
  const labels=['Very poor','Poor','Okay','Good','Excellent'];const ratingLabel=el('p','Choose your rating','soh-review-rating-label');ratingLabel.setAttribute('aria-live','polite');
  const buttons=labels.map((label,i)=>{const b=btn('☆',()=>{rating=i+1;buttons.forEach((x,j)=>{x.textContent=j<rating?'★':'☆';x.setAttribute('aria-pressed',String(j===i));});ratingLabel.textContent=rating+' / 5 · '+label;},'soh-review-star');b.setAttribute('aria-label',(i+1)+' star'+(i?'s':'')+' — '+label);b.setAttribute('aria-pressed','false');group.append(b);return b;});
  const label=el('label','Your feedback (optional)');label.htmlFor='soh-review-comment';const comment=el('textarea');comment.id='soh-review-comment';comment.rows=4;comment.maxLength=1000;comment.placeholder='What do you enjoy or think we should improve?';
  const consent=el('label',undefined,'soh-review-consent'),check=el('input');check.type='checkbox';consent.append(check,el('span','Allow my comment to be published anonymously after choir approval.'));
  const note=el('p','All ratings contribute to the overall score. Comments stay private unless you opt in and the choir approves them. Please don’t include names, contacts or private information.','soh-review-note');
  const status=el('p','','soh-review-status');status.setAttribute('role','status');
  const submit=el('button','Submit review','soh-review-primary');submit.type='submit';
  const actions=el('div',undefined,'soh-review-actions');actions.append(btn('Maybe later',()=>dismiss(false)),btn("Don't ask again",()=>dismiss(true)));
  form.append(group,ratingLabel,label,comment,consent,note,status,submit,actions);d.append(form);
  form.onsubmit=async e=>{e.preventDefault();if(busy)return;if(!rating){status.textContent='Please select a star rating.';buttons[0].focus();return;}busy=true;submit.disabled=true;close.disabled=true;status.textContent='Sending your review…';state.device=state.device||uuid();state.requestId=state.requestId||uuid();save();
   try{await request('reviewSubmit',{device:state.device,requestId:state.requestId,rating,comment:comment.value.trim(),publish:check.checked,platform,website:''});state.submitted=true;save();title.textContent='Thank you for your review!';form.replaceChildren(el('p','Your review has been received by the choir.'),btn('Done',()=>d.close(),'soh-review-primary'));refreshPublic();}catch(err){status.textContent=err.message||'Could not send your review. Try again.';}finally{busy=false;submit.disabled=false;close.disabled=false;}
  };
 }
 document.body.append(d);d.showModal();
}
for(const b of document.querySelectorAll('[data-soh-review-open]'))b.addEventListener('click',showReview);
if(isAppPage&&(native||standalone||phone||new URLSearchParams(location.search).get('app')==='1')){
 const now=Date.now();if(!state.lastVisit||now-state.lastVisit>=30*60*1000)state.visits=(state.visits||0)+1;state.lastVisit=now;save();
 const safePage=/^\/app(?:-more|-music)?\.html$/.test(location.pathname)&&!/video/i.test(location.search+location.hash);
 function safe(){return document.visibilityState==='visible'&&!document.querySelector('dialog[open],[aria-modal="true"]')&&!document.activeElement?.matches('input,textarea,select,[contenteditable=true]')&&!Array.from(document.querySelectorAll('audio,video')).some(m=>!m.paused&&!m.ended)&&!document.querySelector('iframe[src*="youtube.com/embed"],iframe[src*="youtu.be"]');}
 function eligible(){return persistent&&!state.submitted&&!state.never&&(state.visits||0)>=5&&Date.now()>=(state.snooze||0);}
 if(safePage&&eligible()){let attempts=0;const tryOpen=()=>{if(!eligible())return;if(safe()){showReview();return;}if(++attempts<5)setTimeout(tryOpen,15000);};setTimeout(tryOpen,60000);}
}
const root=document.querySelector('[data-soh-review-public]');
if(root){
 refreshPublic=async()=>{root.replaceChildren(el('p','Loading ratings…'));try{const d=await request('reviewPublic'),total=Number(d.total)||0,avg=Number(d.average)||0,wrap=el('div',undefined,'soh-review-summary'),score=el('div',undefined,'soh-review-score');score.append(el('strong',total?avg.toFixed(1):'—'),el('span',stars(Math.round(avg)),'soh-review-gold'),el('small',total?total+' rating'+(total===1?'':'s'):'No ratings yet'));const dist=el('div',undefined,'soh-review-dist');for(let i=5;i>=1;i--){const count=Number(d.distribution?.[i-1])||0,row=el('div'),bar=el('span',undefined,'soh-review-bar'),fill=el('i');fill.style.width=(total?Math.min(100,count/total*100):0)+'%';bar.append(fill);row.append(el('span',i+' ★'),bar,el('small',String(count)));dist.append(row);}wrap.append(score,dist);root.replaceChildren(wrap,el('p','The overall rating includes all submitted ratings. Only approved comments shared with permission are shown.','soh-review-note'),el('h2','Community reviews'));
 const reviews=Array.isArray(d.reviews)?d.reviews:[];if(!reviews.length)root.append(el('p','No published comments yet.'));else for(const r of reviews){const card=el('article',undefined,'soh-review-card');card.append(el('strong',stars(r.rating),'soh-review-gold'),el('small',r.date||''),el('p',r.comment||''));root.append(card);}
 }catch(err){root.replaceChildren(el('p','Could not load ratings. Please try again.'),btn('Retry',refreshPublic));}};
 refreshPublic();
}
