// Private contact inbox for the verified choir administrator.
const ENDPOINT='https://script.google.com/macros/s/AKfycbwdQphPsy7h1YX7buRAciiE0HKWAXLhmCY1c2jkXugO-hW5-ffUwcVy3NFPKY1nnwmD/exec';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const add=(n,...children)=>(n.append(...children),n);
const button=(text,fn)=>{const b=el('button',text,'secondary');b.type='button';b.onclick=fn;return b;};
let unread=null,total=null,refreshing=false,scope=0;
async function request(user,action,extra={}){
 if(!user||user.email!=='springofhopechoirbricoss@gmail.com'||!user.emailVerified)throw Error('Only the verified choir administrator can open contact inquiries.');
 const token=await user.getIdToken(),nonce=crypto.randomUUID();
 return new Promise((resolve,reject)=>{
  const frame=document.createElement('iframe'),form=document.createElement('form'),input=document.createElement('input');
  frame.name='soh-contact-admin-'+nonce;frame.hidden=true;frame.setAttribute('aria-hidden','true');
  form.hidden=true;form.method='POST';form.action=ENDPOINT;form.target=frame.name;
  input.type='hidden';input.name='payload';input.value=JSON.stringify({...extra,action,nonce,idToken:token});form.append(input);document.body.append(frame,form);
  let timer;
  function finish(fn,value){clearTimeout(timer);window.removeEventListener('message',receive);form.remove();frame.remove();fn(value);}
  function receive(e){const d=e.data;if(!/^https:\/\/(?:[a-z0-9-]+\.)?(?:googleusercontent\.com|script\.google\.com)$/.test(e.origin)||!d||d.type!=='SOH_CONTACT_ADMIN_RESPONSE'||d.nonce!==nonce||d.action!==action||typeof d.ok!=='boolean')return;finish(d.ok?resolve:reject,d.ok?d:Error(d.message||'Unable to verify administrator access.'));}
  window.addEventListener('message',receive);timer=setTimeout(()=>finish(reject,Error('The contact inbox did not respond. Please try again.')),35000);
  form.submit();
 });
}
function drawIndicator(){
 for(const target of document.querySelectorAll('body[data-role="admin"] .nav button[data-section="notifications"],body[data-role="admin"] .zip-notify')){
  let badge=target.querySelector('.soh-contact-badge');if(!badge){badge=el('span','','soh-contact-badge');target.append(badge);}
  badge.hidden=!(unread>0);badge.textContent=unread>99?'99+':String(unread||0);
  target.setAttribute('aria-label',unread>0?'Notifications, '+unread+' unread contact inquiries':'Notifications');
 }
 for(const t of document.querySelectorAll('[data-soh-contact-summary]')){
  t.textContent=unread===null?'Checking private contact inbox…':unread===0?'No unread contact inquiries.':unread+' new contact '+(unread===1?'inquiry':'inquiries')+' awaiting review.';
 }
}
function accept(data){if(Number.isInteger(data.unread)&&data.unread>=0){unread=data.unread;total=data.total;drawIndicator();}}
export function resetContactIndicator(){scope++;unread=null;total=null;refreshing=false;drawIndicator();}
export function renderContactIndicator(){drawIndicator();}
export async function refreshContactIndicator(user){
 if(refreshing||document.hidden||document.getElementById('portal')?.hidden)return;
 refreshing=true;const ticket=scope;
 try{const data=await request(user,'contactAdminCount');if(ticket===scope)accept(data);}
 catch{if(ticket===scope&&unread===null)for(const t of document.querySelectorAll('[data-soh-contact-summary]'))t.textContent='Contact inbox unavailable. Open Notifications to retry.';}
 finally{if(ticket===scope)refreshing=false;}
}
export function mountContactSummary(container){
 const p=el('p','Checking private contact inbox…');p.dataset.sohContactSummary='1';
 const link=button('Open notifications',()=>{location.hash='notifications'});
 const summary=add(el('section',undefined,'soh-contact-summary'),add(el('div'),el('strong','Contact inquiries'),p),link);container.append(summary);
 p.textContent=unread===null?'Checking private contact inbox…':unread===0?'No unread contact inquiries.':unread+' new contact '+(unread===1?'inquiry':'inquiries')+' awaiting review.';
}
export function mountContactInbox(host,user){
 if(!host)return;
 const rows=el('div',undefined,'soh-inquiry-rows'),stats=el('p','Checking private inbox…','soh-inquiry-stats'),status=el('p','','soh-inquiry-status');status.setAttribute('role','status');
 const refresh=button('Refresh',()=>load(offset)),prev=button('Previous',()=>load(Math.max(0,offset-30))),next=button('Next',()=>load(offset+30));
 const toolbar=add(el('div',undefined,'soh-inquiry-toolbar'),stats,refresh),pager=add(el('div',undefined,'soh-inquiry-pager'),prev,next);
 const section=add(el('section',undefined,'soh-contact-inbox card'),el('h2','Contact inquiries'),el('p','Messages sent from the choir website and app. Only the verified choir administrator can review them.'),toolbar,status,rows,pager);
 host.replaceChildren(section);prev.disabled=true;next.disabled=true;
 let offset=0,pending=false,dataRows=[],count=0;
 function showRows(){
  rows.replaceChildren();
  if(!dataRows.length){rows.append(el('p','No contact inquiries yet.','soh-inquiry-empty'));return;}
  for(const item of dataRows){
   const label=el('span',item.review==='New'?'Unread':item.review,'soh-inquiry-review');label.dataset.review=item.review;
   const header=add(el('div',undefined,'soh-inquiry-head'),add(el('div'),el('h3',item.inquiry||'Contact inquiry'),el('small',item.reference+' · '+item.received)),label);
   const detail=el('dl',undefined,'soh-inquiry-details');
   for(const [key,value] of [['Name',item.name],['Email or phone',item.contact],['Source',item.source],['Email delivery',item.emailStatus]]){
    detail.append(add(el('div'),el('dt',key),el('dd',value||'Not provided')));
   }
   const message=add(el('div',undefined,'soh-inquiry-message'),el('strong','Message'),el('p',item.message||''));
   const controls=el('div',undefined,'soh-inquiry-actions');
   const options=item.review==='New'?[['Mark as read','Read'],['Resolve','Resolved']]:item.review==='Resolved'?[['Reopen','New']]:[['Mark unread','New'],['Resolve','Resolved']];
   for(const [caption,review] of options)controls.append(button(caption,()=>mark(item,review)));
   rows.append(add(el('article',undefined,'soh-inquiry-record'),header,detail,message,controls));
  }
 }
 function setBusy(v){pending=v;refresh.disabled=v;prev.disabled=v||offset<=0;next.disabled=v||offset+30>=count;rows.querySelectorAll('button').forEach(b=>b.disabled=v);}
 async function load(at){
  if(pending)return;setBusy(true);status.textContent='Refreshing contact inquiries…';
  try{const result=await request(user,'contactAdminList',{offset:at});if(!host.isConnected&&document.getElementById('portal')?.hidden)return;
   accept(result);offset=result.offset;count=result.total;dataRows=Array.isArray(result.rows)?result.rows:[];stats.textContent=result.unread+' unread · '+result.total+' total'+(count?' · showing '+(offset+1)+'–'+(offset+dataRows.length):'');showRows();status.textContent='';
  }catch(error){status.textContent=error.message||'Contact inbox unavailable. Please try again.';if(!dataRows.length)stats.textContent='Unable to load private inbox.';}
  finally{setBusy(false);}
 }
 async function mark(item,review){
  if(pending)return;setBusy(true);status.textContent='Saving review status…';
  try{const result=await request(user,'contactAdminMark',{requestId:item.id,review});accept(result);item.review=review;stats.textContent=result.unread+' unread · '+result.total+' total'+(count?' · showing '+(offset+1)+'–'+(offset+dataRows.length):'');showRows();status.textContent=review==='Resolved'?'Inquiry resolved.':review==='New'?'Marked unread.':'Marked as read.';}
  catch(error){status.textContent=error.message||'Unable to save review status.';}
  finally{setBusy(false);}
 }
 load(0);
}
