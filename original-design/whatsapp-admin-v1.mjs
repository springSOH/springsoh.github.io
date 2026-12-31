import {doc,collection,getDocFromServer,getDocsFromServer,setDoc,addDoc,updateDoc,query,orderBy,limit,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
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
const validTime=t=>/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(t);
function checkbox(text,checked){const box=input('checkbox');box.checked=checked;const l=e('label');l.style.cssText='display:flex;align-items:center;gap:8px;margin:5px 0';box.style.cssText='width:auto;min-width:16px';l.append(box,e('span',text));return [l,box]}
export async function mountWhatsAppAdmin(host,ctx){
 const {db,user}=ctx;
 const settingsRef=doc(db,'waNotificationSettingsV1','current'), draftsRef=collection(db,'waNotificationDraftsV1');
 const root=card('WhatsApp group notifications'),notice=e('p','Sender: +256 751 545796 · Not connected to an automatic sender. Schedules and messages are private drafts; no messages will be sent yet.','legacy-notice');
 root.append(notice);host.append(root);
 let saved=DEFAULT,ready=false;
 const feedback=e('p','','muted');feedback.setAttribute('role','status');root.append(feedback);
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
 save.disabled=true;try{await setDoc(settingsRef,{schema:1,groups,updatedAt:serverTimestamp()});saved=groups;feedback.textContent='Schedules saved privately. Automatic delivery is still inactive.'}catch{feedback.textContent='Schedules could not be saved.'}finally{save.disabled=false}});
 save.disabled=!ready;schedule.append(save);root.append(schedule);
 const compose=card('Prepare WhatsApp announcement'),form=e('div',undefined,'v46-form-grid'),type=select(ALL),audience=select({fans:GROUPS.fans,members:GROUPS.members,both:'Both groups'}),delivery=select({now:'As soon as delivery is connected',scheduled:'Schedule for a specific date and time'}),when=input('datetime-local'),whenLabel=label('Delivery date and time (EAT)',when),message=e('textarea');
 message.rows=5;message.maxLength=4000;message.placeholder='Write the notification…';audience.value='both';whenLabel.hidden=true;
 const updateAudience=()=>{const internal=Object.hasOwn(INTERNAL,type.value);for(const o of audience.options)o.disabled=internal&&o.value!=='members';if(internal)audience.value='members';};type.onchange=updateAudience;delivery.onchange=()=>{whenLabel.hidden=delivery.value!=='scheduled'};
 form.append(label('Category',type),label('Recipients',audience),label('Delivery',delivery),whenLabel,label('Message',message));compose.append(form);
 const hint=e('p','Members-only categories cannot be addressed to the Fans Family group. Drafts will not be sent until a sender is configured and delivery is activated.','muted');compose.append(hint);
 const saveDraft=button('Save private draft',async()=>{if(!ready)return;const body=message.value.trim();if(!body){feedback.textContent='Write a message before saving.';message.focus();return}
 const scheduledAt=delivery.value==='scheduled'?when.value:'';
 if(delivery.value==='scheduled'&&(!scheduledAt||!Number.isFinite(Date.parse(scheduledAt+'+03:00'))||Date.parse(scheduledAt+'+03:00')<=Date.now())){feedback.textContent='Select a future date and time in EAT.';return}
 if(Object.hasOwn(INTERNAL,type.value)&&audience.value!=='members'){feedback.textContent='Internal notices must go to Choir Members only.';return}
 saveDraft.disabled=true;try{await addDoc(draftsRef,{category:type.value,audience:audience.value,body,delivery:delivery.value,scheduledAt,status:'draft',createdBy:user.uid,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});message.value='';feedback.textContent='Draft saved. Nothing has been sent.';await refreshDrafts()}catch{feedback.textContent='Draft could not be saved.'}finally{saveDraft.disabled=false}});
 saveDraft.disabled=!ready;compose.append(saveDraft);root.append(compose);
 const drafts=card('Recent private drafts'),records=e('div');drafts.append(records);root.append(drafts);
 async function refreshDrafts(){records.replaceChildren();if(!ready){records.append(e('p','Private storage unavailable.'));return}try{const snap=await getDocsFromServer(query(draftsRef,orderBy('createdAt','desc'),limit(30)));if(snap.empty)records.append(e('p','No drafts yet.'));for(const s of snap.docs){const d=s.data(),row=e('article',undefined,'legacy-record');row.append(e('h3',ALL[d.category]||d.category),e('small',(GROUPS[d.audience]||'Both groups')+' · '+(d.scheduledAt?d.scheduledAt.replace('T',' ')+' EAT':'Unscheduled')+' · '+d.status),e('p',d.body,'legacy-record-body'));if(d.status==='draft'){const cancel=button('Cancel draft',async()=>{cancel.disabled=true;try{await updateDoc(s.ref,{status:'cancelled',updatedAt:serverTimestamp()});await refreshDrafts();feedback.textContent='Draft cancelled.'}catch{feedback.textContent='Unable to cancel draft.';cancel.disabled=false}});row.append(cancel)}records.append(row)}}catch{records.append(e('p','Unable to load recent drafts.'))}}
 await refreshDrafts();
}
