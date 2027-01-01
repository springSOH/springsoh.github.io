import {doc,collection,getDocFromServer,getDocsFromServer,setDoc,addDoc,updateDoc,query,orderBy,limit,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const ENDPOINT='https://script.google.com/macros/s/AKfycbwdQphPsy7h1YX7buRAciiE0HKWAXLhmCY1c2jkXugO-hW5-ffUwcVy3NFPKY1nnwmD/exec';
async function reminderRequest(user,action,extra={}){
 if(!user||user.email!=='springofhopechoirbricoss@gmail.com'||!user.emailVerified)throw Error('Only the verified choir administrator can manage reminders.');
 const token=await user.getIdToken(),nonce=crypto.randomUUID();
 return new Promise((resolve,reject)=>{
  const frame=document.createElement('iframe'),form=document.createElement('form'),input=document.createElement('input');
  frame.name='soh-wa-reminders-'+nonce;frame.hidden=true;frame.setAttribute('aria-hidden','true');
  form.hidden=true;form.method='POST';form.action=ENDPOINT;form.target=frame.name;
  input.type='hidden';input.name='payload';input.value=JSON.stringify({...extra,action,nonce,idToken:token});form.append(input);document.body.append(frame,form);
  let timer;
  function finish(fn,value){clearTimeout(timer);window.removeEventListener('message',receive);form.remove();frame.remove();fn(value);}
  function receive(e){const d=e.data;if(!/^https:\/\/(?:[a-z0-9-]+\.)?(?:googleusercontent\.com|script\.google\.com)$/.test(e.origin)||!d||d.type!=='SOH_CONTACT_ADMIN_RESPONSE'||d.nonce!==nonce||d.action!==action||typeof d.ok!=='boolean')return;finish(d.ok?resolve:reject,d.ok?d:Error(d.message||'Unable to verify administrator access.'));}
  window.addEventListener('message',receive);timer=setTimeout(()=>finish(reject,Error('Cloud reminder service did not respond. Please retry.')),35000);
  form.submit();
 });
}
const GROUPS={fans:'Spring Of Hope Choir Fans Family',members:'Spring Of Hope Choir Members'};
const PUBLIC={devotional:'Morning devotional',song:'Song recommendation / lyrics / videos',inspiration:'Evening inspiration',app:'Download our app',auditions:'Grand auditions',release:'New music release',publicEvent:'Public event / announcement'};
const INTERNAL={rehearsal:'Rehearsal',performance:'Performance arrangements',uniform:'Uniform requirements',attendance:'Attendance',admin:'Internal administrative notice'};
const ALL={...PUBLIC,...INTERNAL},DEFAULT={fans:{enabled:true,morning:'06:00',afternoon:'13:00',evening:'18:00',categories:Object.keys(PUBLIC)},members:{enabled:true,morning:'07:00',afternoon:'15:00',evening:'19:00',categories:Object.keys(ALL)}};
const e=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const card=title=>{const n=e('section',undefined,'card');n.append(e('h2',title));return n};
const label=(text,input)=>{const n=e('label',text);n.append(input);return n};
const input=(type,value)=>{const n=e('input');n.type=type;n.value=value??'';return n};
const button=(title,cb)=>{const b=e('button',title,'secondary');b.type='button';b.addEventListener('click',cb);return b};
const select=(values)=>{const n=e('select');Object.entries(values).forEach(([v,t])=>{const o=e('option',t);o.value=v;n.append(o)});return n};
const SLOTS={morning:'devotional',afternoon:'song',evening:'inspiration'};
const prayers=[
 ['Psalm 118:24','Thank God for a new day. Ask Him for wisdom in your decisions and kindness in your words.'],
 ['Philippians 4:6–7','Bring your worries to God in prayer. Take each responsibility one step at a time, trusting Him.'],
 ['Psalm 46:1','Whatever today brings, remember that you can turn to God for strength and comfort.'],
 ['Colossians 3:23','Give your best today, even in small tasks. Dedicate your work and your music to God.'],
 ['James 1:5','Ask God for wisdom when you face a difficult choice. Be patient and listen before you speak.'],
 ['Galatians 6:9','Keep doing good, even when progress seems slow. Encourage someone who needs hope today.'],
 ['Psalm 100','Begin with gratitude and praise. May your words and actions reflect the joy of serving God.']
];
const evenings=[
 'As today closes, take a moment to thank God for what went well and entrust tomorrow to Him.',
 'Rest tonight knowing that one difficult day does not define your life. God is still with you.',
 'Remember someone in prayer tonight. A small act of kindness can bring hope to another person.',
 'Let go of what you cannot change tonight. Ask God for peace and courage for tomorrow.',
 'Take a quiet moment to reflect on what God has taught you today. May you rest in peace.',
 'Whatever you achieved today, give thanks. Whatever remains unfinished, approach it with fresh hope tomorrow.',
 'May your heart find rest tonight. Keep your faith, keep your hope, and continue to serve with love.'
];
const clock=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Kampala',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function eastAfricaClock(now=new Date()){
 const p=Object.fromEntries(clock.formatToParts(now).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
 return {date:p.year+'-'+p.month+'-'+p.day,time:p.hour+':'+p.minute};
}
export function dailyQueue(groups,now=new Date(),songs=[]){
 const {date,time}=eastAfricaClock(now),day=Math.floor(Date.parse(date+'T00:00:00Z')/86400000),i=((day%7)+7)%7;
 const available=songs.filter(s=>s&&typeof s.title==='string'&&s.title.trim()&&s.youtube&&s.release!==true);
 const song=available.length?available[((day%available.length)+available.length)%available.length]:null;
 const link=song&&/^https:\/\/(?:www\.)?(?:youtube\.com\/|youtu\.be\/)/i.test(song.youtube)?song.youtube:'';
 const bodies={devotional:'Good morning! — Spring of Hope Choir BRICOSS\n\nToday’s devotional: '+prayers[i][0]+'\n'+prayers[i][1]+'\n\nGod bless you.',song:song?'Today’s song recommendation: '+song.title+' — Spring of Hope Choir BRICOSS.\n'+(link?'Listen: '+link:'Explore our music on the choir website.'):'Today’s music recommendation: take time to listen to a song of praise from Spring of Hope Choir BRICOSS.',inspiration:'Good evening from Spring of Hope Choir BRICOSS!\n\n'+evenings[i]+'\n\nGod bless you.'};
 const out=[];
 for(const [audience,g] of Object.entries(groups||{})){if(!GROUPS[audience]||!g.enabled)continue;for(const [slot,category] of Object.entries(SLOTS)){if(validTime(g[slot])&&Array.isArray(g.categories)&&g.categories.includes(category))out.push({id:date+'_'+audience+'_'+slot,audience,category,body:bodies[category],date,time:g[slot],due:g[slot]<=time})}}
 return out.sort((a,b)=>a.time.localeCompare(b.time));
}
export function draftTargets(d,groups){
 if(!d||d.status!=='draft'||!Object.hasOwn(ALL,d.category)||typeof d.body!=='string'||!d.body.trim()||d.body.length>4000)return [];
 if(Object.hasOwn(INTERNAL,d.category)&&d.audience!=='members')return [];
 if(!['fans','members','both'].includes(d.audience))return [];
 return (d.audience==='both'?['fans','members']:[d.audience]).filter(k=>groups[k]?.enabled&&groups[k]?.categories?.includes(d.category));
}
const validTime=t=>/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(t);
function checkbox(text,checked){const box=input('checkbox');box.checked=checked;const l=e('label');l.style.cssText='display:flex;align-items:center;gap:8px;margin:5px 0';box.style.cssText='width:auto;min-width:16px';l.append(box,e('span',text));return [l,box]}
export async function mountWhatsAppAdmin(host,ctx){
 const {db,user}=ctx;
 const settingsRef=doc(db,'waNotificationSettingsV1','current'), draftsRef=collection(db,'waNotificationDraftsV1');
 const root=card('WhatsApp group notifications'),notice=e('p','Sender: +256 751 545796 · Manual WhatsApp sharing. Automatic cloud sending is disabled. Review the intended group, share the prepared text, then confirm sending.','legacy-notice');
 root.append(notice);host.append(root);
 let saved=DEFAULT,ready=false,refreshDaily=()=>{};
 const feedback=e('p','','muted');feedback.setAttribute('role','status');root.append(feedback);

 const cloud=card('Offline reminders by email'),cloudStatus=e('p','Checking cloud reminder service…','muted');
 cloudStatus.setAttribute('role','status');
 cloud.append(e('p','The cloud checks saved schedules approximately every five minutes and sends private reminder emails to the choir administrator. Enable Gmail notifications on your phone. WhatsApp messages still require manual sharing; no private message text is emailed.'),cloudStatus);
 const cloudButtons=e('div');cloudButtons.style.cssText='display:flex;gap:8px;flex-wrap:wrap';
 let cloudKnown=false,cloudEnabled=false,cloudBusy=false,cloudQueue=Promise.resolve();
 const enableCloud=button('Enable offline reminders',()=>runCloud(()=>syncReminderPlan(true)));
 const syncCloud=button('Sync saved reminders',()=>runCloud(()=>syncReminderPlan(false)));
 const disableCloud=button('Disable reminders',()=>runCloud(async()=>applyCloud(await reminderRequest(user,'waReminderDisable'))));
 const checkCloud=button('Refresh reminder status',()=>runCloud(async()=>applyCloud(await reminderRequest(user,'waReminderStatus'))));
 cloudButtons.append(enableCloud,syncCloud,disableCloud,checkCloud);cloud.append(cloudButtons);root.append(cloud);
 function cloudControls(){enableCloud.disabled=cloudBusy||!ready||!cloudKnown||cloudEnabled;syncCloud.disabled=cloudBusy||!ready||!cloudKnown;disableCloud.disabled=cloudBusy||!cloudKnown||!cloudEnabled;checkCloud.disabled=cloudBusy;}
 function persistConfirmations(){try{localStorage.setItem(storageKey,JSON.stringify(confirmations))}catch{}}
 function applyCloud(data){
  cloudKnown=true;cloudEnabled=data.enabled===true;
  if(Array.isArray(data.confirmedIds)){for(const id of data.confirmedIds)if(typeof id==='string'&&!confirmed(id))confirmations[id]=new Date().toISOString();persistConfirmations();refreshDaily();void refreshDrafts()}
  const stamp=v=>{const d=new Date(v);return v&&Number.isFinite(d.getTime())?d.toLocaleString('en-UG',{timeZone:'Africa/Kampala'}):'not yet recorded'};
  cloudStatus.textContent=(cloudEnabled?'Enabled':'Disabled')+' · Last cloud check: '+stamp(data.lastCheck)+' · Last reminder email: '+stamp(data.lastEmail);
  cloudControls();
 }
 function runCloud(action){
  const work=cloudQueue.then(async()=>{cloudBusy=true;cloudControls();cloudStatus.textContent='Updating cloud reminder service…';try{await action()}catch(err){cloudStatus.textContent='Cloud reminders not verified or synced. '+(err?.message||'Please retry.')+' Reopen and sync before going offline.'}finally{cloudBusy=false;cloudControls()}});
  cloudQueue=work.catch(()=>{});return work;
 }
 async function syncReminderPlan(enable){
  if(!ready)throw Error('Private settings unavailable.');
  const settings=await getDocFromServer(settingsRef);
  const stored=settings.exists()?settings.data().groups||{}:{};
  const plan=Object.fromEntries(Object.keys(DEFAULT).map(k=>[k,{...DEFAULT[k],...stored[k]}]));
  const slots=[];
  for(const [key,g] of Object.entries(plan))if(g.enabled)for(const [slot,category] of Object.entries(SLOTS))if(validTime(g[slot])&&g.categories?.includes(category))slots.push({id:key+'_'+slot,time:g[slot]});
  const now=Date.now(),items=[],snap=await getDocsFromServer(draftsRef);
  for(const s of snap.docs){const d=s.data();if(d.delivery!=='scheduled'||!d.scheduledAt)continue;const at=Date.parse(d.scheduledAt+'+03:00');if(!Number.isFinite(at)||at<now-86400000)continue;if(at>now+366*86400000)throw Error('A scheduled draft is more than one year away.');for(const k of draftTargets(d,plan))items.push({id:'draft_'+s.id+'_'+k,at});}
  if(items.length>60)throw Error('More than 60 scheduled group reminders. Cancel older drafts before syncing.');
  const validIds=new Set([...dailyQueue(plan,new Date()).map(x=>x.id),...items.map(x=>x.id)]);
  const recent=Object.keys(confirmations).filter(id=>validIds.has(id)).slice(0,120);
  applyCloud(await reminderRequest(user,'waReminderSync',{slots,items,confirmed:recent,enable:enable===true}));
 }
 function syncAfterEdit(){return runCloud(()=>syncReminderPlan(false))}
 cloudControls();

 try{const snap=await getDocFromServer(settingsRef);if(snap.exists()){const stored=snap.data().groups||{};saved=Object.fromEntries(Object.keys(DEFAULT).map(k=>[k,{...DEFAULT[k],...stored[k]}]))}ready=true}catch{feedback.textContent='Private WhatsApp storage is not available. No changes can be saved.'}
 const schedule=card('Daily group schedules · East Africa Time'),grid=e('div',undefined,'v46-form-grid'),controls={};
 for(const [key,name] of Object.entries(GROUPS)){
  const g=card(name),d=saved[key];const [enabledLabel,enabled]=checkbox('Include this group in daily scheduling',d.enabled);
  g.append(enabledLabel);const times={};for(const [slot,title] of Object.entries({morning:'Morning devotional',afternoon:'Song recommendation',evening:'Evening inspiration / promotion'})){const t=input('time',d[slot]);t.required=true;times[slot]=t;g.append(label(title,t))}
  g.append(e('h3','Allowed notification categories'));
  const categoryChecks={};for(const [cat,title] of Object.entries(key==='fans'?PUBLIC:ALL)){const [l,b]=checkbox(title,(d.categories||[]).includes(cat));categoryChecks[cat]=b;g.append(l)}
  controls[key]={enabled,times,categoryChecks};grid.append(g)
 }
 schedule.append(grid);
 const save=button('Save group schedules',async()=>{if(!ready)return;const groups={};for(const [k,c] of Object.entries(controls)){groups[k]={enabled:c.enabled.checked,...Object.fromEntries(Object.entries(c.times).map(([s,t])=>[s,t.value])),categories:Object.keys(c.categoryChecks).filter(cat=>c.categoryChecks[cat].checked)};if(!Object.values(c.times).every(t=>validTime(t.value))){feedback.textContent='Choose valid times for every daily slot.';return}}
 save.disabled=true;try{await setDoc(settingsRef,{schema:1,groups,updatedAt:serverTimestamp()});saved=groups;refreshDaily();await refreshDrafts();feedback.textContent='Schedules saved. Daily preparation uses the updated times.';await syncAfterEdit()}catch{feedback.textContent='Schedules could not be saved.'}finally{save.disabled=false}});
 save.disabled=!ready;schedule.append(save);root.append(schedule);
 const compose=card('Prepare WhatsApp announcement'),form=e('div',undefined,'v46-form-grid'),type=select(ALL),audience=select({fans:GROUPS.fans,members:GROUPS.members,both:'Both groups'}),delivery=select({now:'Ready for manual sharing',scheduled:'Schedule for a specific date and time'}),when=input('datetime-local'),whenLabel=label('Delivery date and time (EAT)',when),message=e('textarea');
 message.rows=5;message.maxLength=4000;message.placeholder='Write the notification…';audience.value='both';whenLabel.hidden=true;
 const updateAudience=()=>{const internal=Object.hasOwn(INTERNAL,type.value);for(const o of audience.options)o.disabled=internal&&o.value!=='members';if(internal)audience.value='members';};type.onchange=updateAudience;delivery.onchange=()=>{whenLabel.hidden=delivery.value!=='scheduled'};
 form.append(label('Category',type),label('Recipients',audience),label('Delivery',delivery),whenLabel,label('Message',message));compose.append(form);
 const hint=e('p','Members-only categories cannot be addressed to the Fans Family group. Scheduled announcements become ready at the selected time. Review the intended group before sharing.','muted');compose.append(hint);
 const saveDraft=button('Save private draft',async()=>{if(!ready)return;const body=message.value.trim();if(!body){feedback.textContent='Write a message before saving.';message.focus();return}
 const scheduledAt=delivery.value==='scheduled'?when.value:'';
 if(delivery.value==='scheduled'&&(!scheduledAt||!Number.isFinite(Date.parse(scheduledAt+'+03:00'))||Date.parse(scheduledAt+'+03:00')<=Date.now())){feedback.textContent='Select a future date and time in EAT.';return}
 if(Object.hasOwn(INTERNAL,type.value)&&audience.value!=='members'){feedback.textContent='Internal notices must go to Choir Members only.';return}
 saveDraft.disabled=true;try{await addDoc(draftsRef,{category:type.value,audience:audience.value,body,delivery:delivery.value,scheduledAt,status:'draft',createdBy:user.uid,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});message.value='';feedback.textContent='Announcement saved. Nothing has been sent.';await refreshDrafts();await syncAfterEdit()}catch{feedback.textContent='Draft could not be saved.'}finally{saveDraft.disabled=false}});
 saveDraft.disabled=!ready;compose.append(saveDraft);root.append(compose);
 // Store only confirmation identifiers and timestamps locally; never store private message bodies here.
 const storageKey='soh-wa-manual-confirm-v2:'+user.uid;
 let confirmations={};try{const savedConfirmations=JSON.parse(localStorage.getItem(storageKey)||'{}');if(savedConfirmations&&typeof savedConfirmations==='object'&&!Array.isArray(savedConfirmations))confirmations=savedConfirmations}catch{}
 const confirmed=id=>Object.hasOwn(confirmations,id);
 function record(id){
  confirmations[id]=new Date().toISOString();
  try{localStorage.setItem(storageKey,JSON.stringify(confirmations));feedback.textContent='Marked as sent by you. This is not a WhatsApp delivery receipt.'}
  catch{feedback.textContent='Confirmed for this session only; local storage is unavailable.'}
  void runCloud(async()=>applyCloud(await reminderRequest(user,'waReminderConfirm',{id})));
 }
 function actions(item,rerender){
  const box=e('div');box.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center';
  const name=GROUPS[item.audience],sent=confirmed(item.id);
  box.append(e('strong',sent?'Confirmed sent by you':'Ready for sharing'));
  if(sent)return box;
  const approve=()=>window.confirm('Share only with '+name+' using the choir WhatsApp account (+256 751 545796). Continue?');
  const copy=button('Copy message',async()=>{if(!approve())return;try{await navigator.clipboard.writeText(item.body);feedback.textContent='Copied. Open '+name+' in WhatsApp and paste the message.'}catch{feedback.textContent='Copy unavailable. Select and copy the message text manually.'}});
  const share=button('Share…',async()=>{if(!approve())return;try{await navigator.share({text:item.body});feedback.textContent='Share sheet closed. Verify that the message was sent before confirming.'}catch(err){if(err?.name!=='AbortError')feedback.textContent='Sharing unavailable. Use Copy message instead.'}});
  const open=button('Open WhatsApp',()=>{window.open('https://web.whatsapp.com/','_blank','noopener,noreferrer')});
  const confirm=button('Confirm sent',()=>{if(window.confirm('Have you actually sent this message to '+name+'?')){record(item.id);rerender()}});
  box.append(copy);if(typeof navigator.share==='function')box.append(share);box.append(open,confirm);return box;
 }
 const daily=card('Today’s WhatsApp queue'),dailyInfo=e('p','Times use East Africa Time. This queue prepares messages when the dashboard is open. Confirmations are stored locally and synced to the cloud when available.','muted'),dailyRows=e('div');
 daily.append(dailyInfo,dailyRows);root.insertBefore(daily,compose);
 let lastDueKey='';
 refreshDaily=()=>{
  const items=dailyQueue(saved,new Date(),window.SOH_CATALOG?.songs||[]);
  const {date}=eastAfricaClock();
  const due=items.filter(x=>x.due&&!confirmed(x.id));
  dailyInfo.textContent=date+' · '+due.length+' due and unconfirmed · Confirmations are stored locally and synced to the cloud when available.';
  dailyRows.replaceChildren();
  if(!ready){dailyRows.append(e('p','Private settings unavailable. Sharing disabled.'));return}
  if(!items.length)dailyRows.append(e('p','No daily messages enabled.'));
  for(const item of items){const row=e('article',undefined,'legacy-record');row.append(e('h3',PUBLIC[item.category]),e('small',GROUPS[item.audience]+' · '+item.time+' EAT · '+(confirmed(item.id)?'Confirmed sent':item.due?'Due':'Upcoming')),e('p',item.body,'legacy-record-body'));if(item.due)row.append(actions(item,refreshDaily));dailyRows.append(row)}
  const dueKey=due.map(x=>x.id).join(',');
  if(dueKey&&dueKey!==lastDueKey){feedback.textContent=due.length+' daily WhatsApp message(s) are ready to share.'}
  lastDueKey=dueKey;
 };
 refreshDaily();
 const timer=setInterval(()=>{if(!root.isConnected){clearInterval(timer);return;}refreshDaily();refreshDrafts();},60000);
 const drafts=card('Recent private announcements'),records=e('div');drafts.append(records);root.append(drafts);
 async function refreshDrafts(){records.replaceChildren();if(!ready){records.append(e('p','Private storage unavailable.'));return}try{const snap=await getDocsFromServer(query(draftsRef,orderBy('createdAt','desc'),limit(30)));if(snap.empty)records.append(e('p','No drafts yet.'));for(const s of snap.docs){const d=s.data(),row=e('article',undefined,'legacy-record');row.append(e('h3',ALL[d.category]||d.category),e('small',(GROUPS[d.audience]||'Both groups')+' · '+(d.scheduledAt?d.scheduledAt.replace('T',' ')+' EAT':'Unscheduled')+' · '+d.status),e('p',d.body,'legacy-record-body'));if(d.status==='draft'){
 const due=d.delivery==='now'||(d.delivery==='scheduled'&&(Number.isFinite(Date.parse(d.scheduledAt+'+03:00'))&&Date.parse(d.scheduledAt+'+03:00')<=Date.now()));
 const targets=draftTargets(d,saved);
 if(due){for(const k of targets){const group=e('div');group.append(e('p',GROUPS[k]),actions({id:'draft_'+s.id+'_'+k,audience:k,body:d.body},refreshDrafts));row.append(group)}}
 else row.append(e('p','Scheduled, not ready yet.','muted'));
 if(!targets.length)row.append(e('p','No eligible group under the current schedule and category settings.','muted'));
 const cancel=button('Cancel draft',async()=>{cancel.disabled=true;try{await updateDoc(s.ref,{status:'cancelled',updatedAt:serverTimestamp()});await refreshDrafts();feedback.textContent='Draft cancelled.';await syncAfterEdit()}catch{feedback.textContent='Unable to cancel draft.';cancel.disabled=false}});row.append(cancel)}records.append(row)}}catch{records.append(e('p','Unable to load recent drafts.'))}}
 await refreshDrafts();
 cloudControls();await runCloud(async()=>applyCloud(await reminderRequest(user,'waReminderStatus')));
}
