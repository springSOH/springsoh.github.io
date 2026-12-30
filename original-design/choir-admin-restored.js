import {mountReviewSummary,mountReviewAdmin,refreshReviewIndicator,renderReviewIndicator,resetReviewIndicator} from './app-review-admin-v1.mjs?v=1';
import {mountContactSummary,refreshContactIndicator,renderContactIndicator,resetContactIndicator} from './contact-admin-inbox.mjs?v=1';
import {aliasAvailable,aliasRequest} from './member-alias-client-v1.mjs?v=1';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,onAuthStateChanged,getIdTokenResult,signOut} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,doc,collection,getDocFromServer,getDocsFromServer,query,where,writeBatch,setDoc,addDoc,updateDoc,serverTimestamp,runTransaction} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const app=initializeApp({apiKey:"AIzaSyC-7B3C9pLWCSuhU8EFfwQrIF-OgUV3dTU",authDomain:"spring-of-hope-choir.firebaseapp.com",projectId:"spring-of-hope-choir",storageBucket:"spring-of-hope-choir.firebasestorage.app",messagingSenderId:"399970590055",appId:"1:399970590055:web:c202f2958a98ec51eae3c2"});
const db=getFirestore(app),auth=getAuth(app),adminEmail='springofhopechoirbricoss@gmail.com',admin=document.body.dataset.role==='admin';
const $=id=>document.getElementById(id),view=$('view'),nav=[...document.querySelectorAll('[data-section]')],labels=Object.fromEntries(nav.map(b=>[b.dataset.section,b.querySelector("span:last-child")?.textContent||b.textContent]));
let user,member,epoch=0,current='dashboard',busy=false;
const shared=['announcements','rehearsals','events','resources','uniforms'];
function el(tag,value,cls){const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n}
function append(p,...ns){p.append(...ns);return p}
function button(text,fn,secondary=false){const b=el('button',text,secondary?'secondary':'');b.type='button';b.onclick=()=>run(fn);return b}
function status(msg=''){$('status').textContent=msg}
function card(title){return append(el('section',undefined,'card'),el('h2',title))}
function field(form,name,label,type='text',value='',max=200,required=true){const id='field-'+name;const l=el('label',label);l.htmlFor=id;const input=el(type==='textarea'?'textarea':'input');input.id=id;input.name=name;if(type!=='textarea')input.type=type;input.value=value;input.maxLength=max;input.required=required;form.append(l,input);return input}
function submit(form,label,fn){const b=el('button',label);b.type='submit';form.append(append(el('div',undefined,'actions'),b));form.onsubmit=e=>{e.preventDefault();run(fn);};}
async function permitted(){const u=auth.currentUser;if(!u)return false;const t=await getIdTokenResult(u);if(t.claims.email_verified!==true)return false;const isAdmin=t.claims.email===adminEmail&&['google.com','password'].includes(t.signInProvider);if(admin!==isAdmin){if(isAdmin)location.replace('admin-dashboard.html'+(new URLSearchParams(location.search).get('embedded')==='1'?'?from=app&embedded=1':new URLSearchParams(location.search).get('from')==='app'?'?from=app':''));else if(admin)location.replace('member-dashboard.html'+(new URLSearchParams(location.search).get('embedded')==='1'?'?from=app&embedded=1':new URLSearchParams(location.search).get('from')==='app'?'?from=app':''));return false;}if(admin)return true;const m=await getDocFromServer(doc(db,'choirMembers',u.uid));if(!m.exists())return false;const d=m.data();const i=await getDocFromServer(doc(db,'memberInvites',d.inviteKey));if(!i.exists()||i.data().active!==true||i.data().claimedBy!==u.uid||d.email!==t.claims.email)return false;member=d;return true}
function lock(msg){if(admin){resetContactIndicator();resetReviewIndicator();}epoch++;view.replaceChildren();$('portal').hidden=true;$('gate').hidden=false;$('gate-message').textContent=msg;}
async function run(fn){if(busy)return;busy=true;status();try{if(!await permitted()){lock('Your membership is not active. Return to sign in.');return}await fn();}catch(e){if(e.code==='permission-denied'){lock('Access could not be verified. Return to sign in.');}else status('Unable to complete the action. Please try again.');}finally{busy=false}}
async function items(ref){const snap=await getDocsFromServer(admin?ref:query(ref,where('archived','==',false)));return snap.docs.filter(x=>!x.data().archived).sort((a,b)=>(b.data().updatedAt?.seconds||0)-(a.data().updatedAt?.seconds||0))}
const content=s=>collection(db,'portalContent',s,'items'),personal=(uid,s)=>collection(db,'portalPersonal',uid,s);
function record(snap){const d=snap.data(),r=el('div',undefined,'record');append(r,el('h3',d.title),el('p', [d.date,d.status].filter(Boolean).join(' · '),'muted'),el('p',d.body));return r}
function fillList(c,rows,empty){if(!rows.length)c.append(el('p',empty));else for(const row of rows)c.append(record(row))}
function editBox(ref,refresh,snap){const d=snap?.data()||{},c=card(snap?'Edit record':'Add record'),f=el('form');const title=field(f,'title','Title','text',d.title||'');const date=field(f,'date','Date (optional)','date',d.date||'',30,false);const statusInput=field(f,'record-status','Status (optional)','text',d.status||'',100,false);const body=field(f,'body','Details','textarea',d.body||'',10000,false);submit(f,snap?'Save changes':'Publish to portal',async()=>{const data={title:title.value.trim(),body:body.value,date:date.value,status:statusInput.value,archived:false,updatedAt:serverTimestamp()};if(!data.title)return; if(snap)await updateDoc(snap.ref,data);else await addDoc(ref,data);await refresh();status('Saved to the private portal.');});c.append(f);return c}
async function manage(ref,title,container,refresh){const rows=await items(ref),c=card(title);if(!rows.length)c.append(el('p','No records yet.'));for(const snap of rows){const r=record(snap);if(admin)r.append(append(el('div',undefined,'actions'),button('Edit',()=>{container.prepend(editBox(ref,refresh,snap));container.firstChild.scrollIntoView({block:'start'})},true),button('Archive',async()=>{if(confirm('Archive this record?')){await updateDoc(snap.ref,{archived:true,updatedAt:serverTimestamp()});await refresh();status('Archived.')}},true)));c.append(r)}if(admin)container.append(editBox(ref,refresh));container.append(c)}
async function register(container,refresh){const c=card('Member ID administration'),f=el('form');c.append(el('p','Issue each member a private Member ID bound to their email address.'));const mail=field(f,'member-email','Member email address','email','',254);const phone=aliasAvailable?field(f,'member-phone','Official registered phone (optional)','tel','',25,false):null;submit(f,'Generate Member ID',async()=>{const email=mail.value.trim().toLowerCase();if(email===adminEmail){status('The official choir account already has administrator access.');return;}const id='SOH-'+Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id+'|'+email));const key=Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,'0')).join('');const b=writeBatch(db);b.set(doc(db,'registrationChecks',key),{active:true});b.set(doc(db,'memberInvites',key),{email,memberId:id,active:true,claimedBy:'',createdAt:serverTimestamp()});await b.commit();let aliasNote='';if(aliasAvailable)try{if(phone?.value.trim())await aliasRequest('adminLink',{idToken:await user.getIdToken(),email,memberId:id,phone:phone.value});else await aliasRequest('adminSync',{idToken:await user.getIdToken()});}catch{aliasNote=' The ID was issued; sign-in aliases still need syncing.';}await refresh();status('Member ID issued. Copy it from the register and share it privately.'+aliasNote);});c.append(f);container.append(c);const rows=await getDocsFromServer(collection(db,'memberInvites'));const list=card('Issued Member IDs');if(rows.empty)list.append(el('p','No Member IDs issued yet.'));for(const snap of rows.docs){const d=snap.data(),r=el('div',undefined,'record');append(r,el('h3',d.email),el('p',d.memberId+' · '+(!d.active?'Revoked':d.claimedBy?'Registered':'Available')));const actions=el('div',undefined,'actions');if(d.active){actions.append(button('Copy Member ID',async()=>{await navigator.clipboard.writeText(d.memberId);status('Member ID copied.');},true),button('Revoke',async()=>{if(!confirm('Revoke this Member ID and remove portal access?'))return;const b=writeBatch(db);b.update(snap.ref,{active:false});b.update(doc(db,'registrationChecks',snap.id),{active:false});await b.commit();await refresh();status('Member ID revoked.');},true));}r.append(actions);list.append(r)}container.append(list)}
/* Patron profile: extra personal fields live in a separate, private document.
   The existing display-name document and verified administrator authorization are preserved. */
async function profiles(container,refresh){
 const account=user,ref=doc(db,'portalProfiles',account.uid),snapshot=await getDocFromServer(ref),data=snapshot.data()||{};
 const name=(typeof data.displayName==='string'&&data.displayName.trim())||account.displayName||'Administrator';
 const email=account.email||'Not provided';
 const privateRef=doc(db,'patronProfiles',account.uid);
 let extra={},connected=false;
 try{const privateSnapshot=await getDocFromServer(privateRef);extra=privateSnapshot.data()||{};connected=true}catch(error){if(error?.code!=='permission-denied'&&error?.code!=='unavailable'&&error?.code!=='deadline-exceeded')console.warn('Private profile unavailable');}
 const value=key=>typeof extra[key]==='string'?extra[key]:'';
 const shown=key=>value(key)||'Not provided';
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Kampala',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const part=type=>today.find(x=>x.type===type)?.value||'';
 const todayISO=part('year')+'-'+part('month')+'-'+part('day');
 const dateLabel=key=>{const raw=value(key);return /^\d{4}-\d{2}-\d{2}$/.test(raw)?raw.split('-').reverse().join('/'): 'Not provided'};
 const age=()=>{const dob=value('dob');if(!/^\d{4}-\d{2}-\d{2}$/.test(dob)||dob>todayISO)return 'Not provided';const years=Number(todayISO.slice(0,4))-Number(dob.slice(0,4))-(todayISO.slice(5)<dob.slice(5)?1:0);return years>=0?String(years):'Not provided'};

 const details=[
  ['Full name',name],['Choir position','Patron'],['System access','Administrator'],['Sex',shown('sex')],
  ['Date of birth',dateLabel('dob')],['Age',age()],['Class',shown('class')],['Voice',shown('voice')],
  ['Phone',connected&&Object.hasOwn(extra,'phone')?shown('phone'):account.phoneNumber||'Not provided'],['Email',email],['Username',value('username')||'Not set'],['Date joined choir',dateLabel('joined')],
  ['Parent / Guardian',shown('guardian')],['Guardian phone',shown('guardianPhone')],['Account status','Active','profile-positive'],['Position verification','Not recorded']
 ];
 const intro=container.firstChild,headerActions=el('div',undefined,'profile-header-actions'),edit=el('button','Edit My Profile','profile-edit-button');
 edit.type='button';edit.id='editProfileBtn';
 const badge=intro.lastElementChild;if(badge)headerActions.append(badge);headerActions.append(edit);intro.append(headerActions);intro.classList.add('profile-section-head');
 const c=el('section',undefined,'card profile-admin-card');c.setAttribute('aria-label','Patron profile');
 const photo=el('div',undefined,'profile-admin-photo'),avatar=el('div',undefined,'profile-admin-avatar');
 let initials=name.trim().split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]?.toUpperCase()).join('')||'SOH';
 avatar.textContent=initials;
 // Accept only Google's HTTPS avatar host for the authenticated account.
 if(typeof account.photoURL==='string'){
  try{const url=new URL(account.photoURL);if(url.protocol==='https:'&&/(^|\.)googleusercontent\.com$/.test(url.hostname)){
   const image=el('img');image.src=url.href;image.alt='';image.referrerPolicy='no-referrer';image.addEventListener('error',()=>{avatar.textContent=initials;},{once:true});avatar.append(image);avatar.classList.add('has-google-photo');
  }}catch{}
 }
 const memberId=append(el('div',undefined,'profile-admin-id'),el('span','Member ID'),el('strong','Not assigned'));
 const verify=append(el('div',undefined,'profile-account-verified'),el('span','✓'),el('span','Verified account'));
 photo.append(avatar,memberId,verify);
 const grid=el('dl',undefined,'profile-admin-details');
 for(const [label,value,state] of details){const item=el('div',undefined,'profile-detail');item.append(el('dt',label),el('dd',value,state||((value==='Not provided'||value==='Not recorded')?'profile-missing':'')));grid.append(item)}
 c.append(photo,grid);container.append(c);
 if(!connected){
  const connection=append(el('aside',undefined,'notice'),el('strong','Private profile connection unavailable'),el('p','Your existing name remains editable. Additional fields cannot be saved until the private database connection is available.'),button('Retry connection',refresh,true));
  container.append(connection);
 }else container.append(el('p','Your profile details are private. Your verified account email and photo, member ID and administrator access are managed separately.','profile-help'));
 const dialog=el('dialog',undefined,'profile-edit-dialog');dialog.id='profileEditModal';dialog.setAttribute('aria-labelledby','profile-edit-title');
 const title=el('h2','Edit Patron Profile');title.id='profile-edit-title';
 const close=el('button','×','profile-close');close.type='button';close.setAttribute('aria-label','Close profile editor');
 const heading=append(el('header',undefined,'profile-modal-head'),title,close);
 const form=el('form',undefined,'profile-edit-form'),editGrid=el('div',undefined,'profile-edit-grid');
 const explanation=el('p',connected?'Edit your private profile. Username is a display name only; your verified account email, photo and administrator access do not change.':'Private profile storage is not connected. Only your name can currently be saved. Close this window and retry the connection before editing the other details.','profile-edit-note');
 const controls={};
 function control(label,key,value,type='text',config={}){
  const group=el('div',undefined,'profile-edit-field'+(config.full?' full':'')),l=el('label',label),input=el(type==='select'?'select':'input');input.id='profile-edit-'+key;l.htmlFor=input.id;
  if(type==='select'){for(const [v,t] of [['','Not set'],['Male','Male'],['Female','Female'],['Prefer not to say','Prefer not to say']]){const option=el('option',t);option.value=v;input.append(option)}}else input.type=type;
  input.value=value||'';input.name=key;input.maxLength=config.max||150;input.autocomplete='off';if(type==='date')input.max=todayISO;input.required=!!config.required;input.disabled=!!config.disabled;input.readOnly=!!config.readonly;
  if(config.placeholder)input.placeholder=config.placeholder;
  group.append(l,input);editGrid.append(group);controls[key]=input;return input
 }
 const fullName=control('Full name','displayName',name,'text',{full:true,required:true,max:100});
 const privateFields={
  phone:[connected&&Object.hasOwn(extra,'phone')?value('phone'):account.phoneNumber||'','tel',40],
  username:[value('username'),'text',80],
  sex:[value('sex'),'select',20],
  dob:[value('dob'),'date',10],
  class:[value('class'),'text',100],
  voice:[value('voice'),'text',100],
  joined:[value('joined'),'date',10],
  guardian:[value('guardian'),'text',150],
  guardianPhone:[value('guardianPhone'),'tel',40]
 };
 const privateControl=(label,key,placeholder)=>{const [initial,type,max]=privateFields[key];return control(label,key,initial,type,{disabled:!connected,max,placeholder})};
 privateControl('Phone','phone');
 control('Verified email','email',email,'email',{readonly:true});
 privateControl('Username (display only)','username','Optional display name');
 privateControl('Sex','sex');
 privateControl('Date of birth','dob');
 privateControl('Class','class','Not provided');
 privateControl('Voice','voice','Not provided');
 privateControl('Date joined choir','joined');
 privateControl('Guardian / Contact person','guardian','Not provided');
 privateControl('Guardian phone','guardianPhone');
 const modalStatus=el('p','','profile-modal-status');modalStatus.setAttribute('role','status');
 const save=el('button','Save Profile');save.type='submit';
 const cancel=el('button','Cancel','secondary');cancel.type='button';
 const actions=append(el('footer',undefined,'profile-modal-actions'),cancel,save);
 form.append(explanation,editGrid,modalStatus,actions);dialog.append(heading,form);container.append(dialog);
 const closeDialog=()=>{if(!save.disabled&&dialog.open)dialog.close()};
 close.onclick=closeDialog;cancel.onclick=closeDialog;
 dialog.addEventListener('cancel',e=>{if(save.disabled)e.preventDefault()});
 dialog.addEventListener('click',e=>{if(e.target===dialog)closeDialog()});
 edit.onclick=()=>{fullName.value=name;for(const [key,[initial]] of Object.entries(privateFields))controls[key].value=initial;modalStatus.textContent='';if(!dialog.open){dialog.showModal();fullName.focus()}};
 form.onsubmit=async e=>{
  e.preventDefault();if(save.disabled)return;
  const nextName=fullName.value.trim();
  if(!nextName||nextName.length>100){modalStatus.textContent='Enter a full name of 1–100 characters.';fullName.focus();return}
  const next={};
  if(connected){
   for(const [key,[initial,type,max]] of Object.entries(privateFields)){const val=controls[key].value.trim();if(val.length>max){modalStatus.textContent='Please shorten '+key+'.';controls[key].focus();return}next[key]=val;}
   if(!['','Male','Female','Prefer not to say'].includes(next.sex)){modalStatus.textContent='Please choose a valid sex option.';return}
   if([next.dob,next.joined].some(d=>d&&(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d>todayISO))){modalStatus.textContent='Please enter valid dates that are not in the future.';return}
   if(next.dob&&next.joined&&next.joined<next.dob){modalStatus.textContent='Date joined choir cannot be before date of birth.';return}
  }
  save.disabled=true;save.textContent='Saving…';modalStatus.textContent='';
  try{
   // Recheck the same existing verified administrator gate immediately before writing.
   if(!await permitted()||auth.currentUser?.uid!==account.uid){dialog.close();lock('Your account is not authorized. Return to sign in.');return}
   if(connected){
    // Both private details and the existing name save together, or neither does.
    const batch=writeBatch(db);
    batch.set(ref,{displayName:nextName,updatedAt:serverTimestamp()});
    batch.set(privateRef,{...next,updatedAt:serverTimestamp()});
    await batch.commit();
   }else await setDoc(ref,{displayName:nextName,updatedAt:serverTimestamp()});
   dialog.close();await refresh();status('Profile saved.');
  }catch(error){
   modalStatus.textContent=error?.code==='permission-denied'?'The database did not allow this change. Your profile has not been saved.':'Unable to save your profile. Check your connection and try again.';
  }finally{save.disabled=false;save.textContent='Save Profile'}
 };
}
async function assignments(container,kind,refresh){if(!admin){await manage(personal(user.uid,kind),kind==='tasks'?'My assigned tasks':'My attendance',container,refresh);return}const c=card(kind==='attendance'?'Select member to record attendance':'Assign tasks to a member'),r=await getDocsFromServer(collection(db,'memberInvites')),select=el('select');select.setAttribute('aria-label','Registered member');const empty=el('option','Choose a registered member');empty.value='';select.append(empty);for(const s of r.docs){const d=s.data();if(d.active&&d.claimedBy){const o=el('option',d.email);o.value=d.claimedBy;select.append(o)}}c.append(select);container.append(c);const sub=el('div');container.append(sub);select.onchange=()=>run(async()=>{sub.replaceChildren();if(select.value){const uid=select.value;await manage(personal(uid,kind),kind==='tasks'?'Assigned tasks':'Attendance records',sub,async()=>{sub.replaceChildren();await manage(personal(uid,kind),kind==='tasks'?'Assigned tasks':'Attendance records',sub,async()=>{await refresh()})});}})}
function metric(label,value){return append(el('div',undefined,'metric'),el('span',label),el('strong',value))}
/* Restored visual structure. Only the original authenticated portal operations
   and explicitly available read-only sources are used. No legacy /api calls. */
const descriptions={
 dashboard:'Manage members, rehearsals, music and the choir’s ministry from one place.',
 profile:'Your Spring of Hope Choir Patron account and membership information.',members:'Issue Member IDs, review registration and manage access.',
 elections:'Manage ballot categories, candidates, voters and election results.',
 auditions:'Review new and continuing choir audition registrations.',applications:'Review public applications to join the choir.',admissions:'Review BRICOSS school applications.',
 attendance:'Record and review attendance for registered members.',rehearsals:'Plan and publish rehearsal notices.',
 events:'Manage private event notices, assigned tasks and review the public calendar.',
 music:'Add and edit albums, songs, artwork, lyrics and links, then publish to the website and app.',
 lyrics:'Edit song lyrics and publish them through the shared music catalogue.',media:'Manage public photos and videos.',
 bookings:'Review choir booking requests.',uniforms:'Manage event uniform instructions.',
 donations:'Track donations and supporters.',announcements:'Create and manage announcements for the private portal.',
 resources:'Share resources with registered choir members.',leadership:'Coordinate leadership communication.',
 website:'Review the published website and its pages.',notifications:'Manage member notifications, account recovery and incoming choir messages.',reviews:'Read app and website feedback, monitor ratings and approve permitted comments.',
 content:'Manage public app content, promotions and community submissions.',reports:'Review available operational records and analytics.',
 social:'Review social media account performance.',roles:'Review administrator access and member registrations.',
 faqknowledge:'Manage FAQ and support knowledge.',settings:'Review website and operational settings.',audit:'Review administrative activity and audit history.'
};
const liveSections=new Set(['reviews','dashboard','profile','members','auditions','attendance','rehearsals','events','uniforms','announcements','resources','roles']);
const partialSections=new Set(['music','lyrics','website','reports','content','notifications','faqknowledge','media']);
function intro(section){const h=el('header',undefined,'section-intro'),copy=el('div');copy.append(el('h1',section==='dashboard'?'Administration Dashboard':labels[section]),el('p',descriptions[section]||''));const mode=el('span',liveSections.has(section)?'Private portal':partialSections.has(section)?'Available tools':'Reconnection required','mode'+(liveSections.has(section)||partialSections.has(section)?'':' pending'));h.append(copy,mode);return h}
function link(label,href){const a=el('a',label,'admin-link');a.href=href;return a}
function go(section,label=labels[section]){return button(label,()=>{if(location.hash.slice(1)===section) return navigate(section);location.hash=section},true)}
function notice(title,body){return append(el('aside',undefined,'notice'),el('strong',title),el('div',body))}
function panel(title,description,actions=[]){const c=card(title);if(description)c.append(el('p',description));if(actions.length)c.append(append(el('div',undefined,'actions'),...actions));return c}
function pending(container,explanation){container.append(notice('Original service not connected',explanation||'This section has been retrieved from the backup. The old administration service is unavailable, so editing, record retrieval and submissions are disabled.'))}
function panels(container,defs){const grid=el('div',undefined,'subgrid');for(const [title,description,actions] of defs)grid.append(panel(title,description,actions||[]));container.append(grid)}
function table(headers,rows,empty='No records to display.'){const wrap=el('div',undefined,'data-table-wrap'),t=el('table',undefined,'data-table'),head=el('thead'),tr=el('tr'),body=el('tbody');for(const title of headers){const th=el('th',title);th.scope='col';tr.append(th)}head.append(tr);for(const row of rows){const r=el('tr');for(const value of row){const td=el('td');if(value instanceof Node)td.append(value);else td.textContent=String(value??'—');r.append(td)}body.append(r)}if(!rows.length){const td=el('td',empty,'empty');td.colSpan=headers.length;body.append(append(el('tr'),td))}t.append(head,body);wrap.append(t);return wrap}
function statusTable(container,title,headers,explanation){const c=card(title);c.append(table(headers,[],explanation||'Records cannot be retrieved until the service is reconnected.'));container.append(c)}
function noteMetric(label,value,note){const m=metric(label,value);if(note)m.append(el('small',note,'kpi-note'));return m}
function titleImage(song){const a=el('div');if(typeof song.cover==='string'&&/^assets\/[\w .%()&/-]+$/i.test(song.cover)){const img=el('img');img.src=song.cover;img.alt='';img.loading='lazy';a.append(img)}return a}
function songs(){return Array.isArray(window.SOH_CATALOG?.songs)?window.SOH_CATALOG.songs.filter(s=>typeof s.title==='string'&&s.title.trim()):[]}
function songLink(song){return link('Open song','soh-web-song.html?'+new URLSearchParams({song:song.title,report:'2'}))}
function musicLibrary(container,lyricsOnly=false){const rows=songs();if(!window.SOH_CATALOG){container.append(notice('Catalogue unavailable','The published music catalogue could not load. Reload the page to try again.'));return}
 const g=el('div',undefined,'grid');g.append(noteMetric('Published songs',rows.length,'Current website catalogue'),noteMetric('Albums',new Set(rows.map(s=>s.album).filter(Boolean)).size,'Represented in catalogue'),noteMetric('Songs with lyrics',rows.filter(s=>typeof s.lyrics==='string'&&s.lyrics.trim()).length,'Published text available'));container.append(g);
 if(!lyricsOnly)container.append(panel('Music Support Inquiries','Review real song reports and music inquiries through the existing protected administration tool.',[link('Open Music Support','song-reports-admin.html'),link('View public music page','music.html')]));
 container.append(notice('Catalogue preview','The list is read-only and updates from the same catalogue used by the website. Uploading songs, editing albums and changing lyrics will require the catalogue editor to be reconnected.'));
 const c=card(lyricsOnly?'Song lyrics register':'Songs & albums'),filters=el('div',undefined,'filters'),search=el('input'),albums=el('select'),count=el('span',undefined,'filter-count'),results=el('div');
 search.type='search';search.placeholder='Search song titles…';search.setAttribute('aria-label','Search song titles');albums.setAttribute('aria-label','Filter by album');
 const all=el('option','All albums');all.value='';albums.append(all);for(const album of [...new Set(rows.map(s=>s.album).filter(Boolean))].sort()){const o=el('option',album);o.value=album;albums.append(o)}
 function draw(){const query=search.value.trim().toLowerCase(),selected=albums.value,filtered=rows.filter(s=>(!selected||s.album===selected)&&s.title.toLowerCase().includes(query));count.textContent=filtered.length+' of '+rows.length+' songs';const data=filtered.map(s=>[titleImage(s),s.title,s.album||'—',lyricsOnly?(typeof s.lyrics==='string'&&s.lyrics.trim()?'Available':'Not supplied'):[s.youtube?'Video':'',s.audio||s.listen||s.howwe?'Audio':''].filter(Boolean).join(' · ')||'—',songLink(s)]);results.replaceChildren(table(['Artwork','Song','Album',lyricsOnly?'Lyrics':'Media',''],data,'No matching songs.'))}
 search.addEventListener('input',draw);albums.addEventListener('change',draw);filters.append(search,albums,count);c.append(filters,results);container.append(c);draw();
}
function publicEvents(container){const c=card('Published website events');c.append(el('p','Current public catalogue, separate from private member notices.'));if(!Array.isArray(window.SOH_EVENTS))c.append(el('p','Public event catalogue unavailable.'));else c.append(table(['Event','Date','Venue'],window.SOH_EVENTS.filter(e=>e.published!==false).sort((a,b)=>String(a.date).localeCompare(String(b.date))).map(e=>[e.title,e.date,e.venue]),'No published events.'));c.append(append(el('div',undefined,'actions'),link('Open public events','events.html')));container.append(c)}
async function getMetrics(){const [invited,ann,reh,events]=await Promise.all([getDocsFromServer(collection(db,'memberInvites')),items(content('announcements')),items(content('rehearsals')),items(content('events'))]);return {registered:invited.docs.filter(s=>s.data().active&&s.data().claimedBy).length,available:invited.docs.filter(s=>s.data().active&&!s.data().claimedBy).length,ann,reh,events}}
function dashboardTile(section){const n=nav.find(b=>b.dataset.section===section),b=button('',()=>{location.hash=section},true);b.className='manage-tile';const icon=el('span',n?.querySelector('.nav-icon')?.textContent||'›','tile-icon');icon.setAttribute('aria-hidden','true');const copy=append(el('span',undefined,'tile-copy'),el('strong',labels[section]),el('small',descriptions[section]));b.append(icon,copy,el('span','›'));return b}
async function previousDashboard(container){
 if(window.SOH_CATALOG_READY)await window.SOH_CATALOG_READY;
 const metrics=await getMetrics(),banner=el('section',undefined,'election-banner');banner.append(el('span','✓','banner-icon'),append(el('div'),el('strong','Election Control & Voting'),el('p','Review the restored election setup and results sections. Voting service reconnection is required.')),go('elections','Manage Elections'));container.append(banner);
 const g=el('div',undefined,'grid');g.append(noteMetric('Registered members',metrics.registered,'Active registrations'),noteMetric('Available Member IDs',metrics.available,'Awaiting registration'),noteMetric('Rehearsal notices',metrics.reh.length,'Private portal'),noteMetric('Event notices',metrics.events.length,'Private portal'),noteMetric('Published songs',window.SOH_CATALOG?songs().length:'—','Public catalogue'),noteMetric('Announcements',metrics.ann.length,'Private portal'));container.append(g);
 const grid=el('div',undefined,'dashboard-grid'),activity=card('Recent Activity');fillList(activity,metrics.ann.slice(0,3),'No announcements published yet.');activity.append(append(el('div',undefined,'actions'),go('announcements','View announcements'),go('audit','Audit logs')));
 const att=panel('Attendance Overview (This Month)','Attendance records are stored individually for each registered member. A monthly aggregate is not currently available.',[go('attendance','View / record attendance')]);
 const upcoming=card('Upcoming Events'),today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Kampala',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()),parts=Object.fromEntries(today.map(p=>[p.type,p.value])),date=parts.year+'-'+parts.month+'-'+parts.day;
 fillList(upcoming,metrics.events.filter(s=>s.data().date&&s.data().date>=date).sort((a,b)=>a.data().date.localeCompare(b.data().date)).slice(0,4),'No upcoming dated private event notices.');upcoming.append(append(el('div',undefined,'actions'),go('events','View events and calendar')));
 const shortcuts=card('Quick Shortcuts'),quick=el('div',undefined,'shortcuts');quick.append(go('members','Generate Member ID'),go('attendance','Mark Attendance'),go('announcements','Create Announcement'),go('events','Add Event Notice'),go('music','Music & Albums'),go('reports','Reports & Analytics'));shortcuts.append(quick);
 grid.append(activity,att,upcoming,shortcuts);container.append(grid);
 container.append(panel('Social Media Performance','YouTube and TikTok analytics require an authorized account connection. No estimated or invented statistics are displayed.',[go('social','Social Media Analytics')]));
 container.append(el('h2','Manage & Control','manage-heading'));const tiles=el('div',undefined,'manage-grid');for(const n of nav.filter(n=>n.dataset.section!=='dashboard'))tiles.append(dashboardTile(n.dataset.section));container.append(tiles);
}
async function dashboard(container){
 if(!admin)return previousDashboard(container);
 mountContactSummary(container);mountReviewSummary(container);
 const {renderOriginalDashboard}=await import('./admin-dashboard-original.mjs?v=2');
 return renderOriginalDashboard(container,{el,append,go,link,items,content,personal,db,collection,getDocsFromServer});
}
function dashboardHeader(section){
 const active=admin&&section==='dashboard',tools=$('dashboard-tools');
 if(!tools){$('page-title').textContent=labels[section];return}
 $('page-title').textContent=active?'Admin Dashboard':labels[section];
 $('dashboard-subtitle').textContent=active?"Welcome back! Here's what's happening with the choir.":'Spring of Hope Choir · Administration';
 $('logout').textContent=active?'Log Out':'Sign out';
 tools.hidden=!active;tools.replaceChildren();
 if(active){
  const choices=el('details',undefined,'zip-quick-menu'),summary=el('summary','⚡ Quick Actions'),menu=el('div',undefined,'zip-quick-options');
  for(const [s,l] of [['members','Add New Member'],['attendance','Mark Attendance'],['announcements','Create Announcement'],['events','Add New Event'],['music','Upload New Song'],['reports','Generate Report']])menu.append(go(s,l));
  choices.append(summary,menu);
  const notify=go('notifications','♧');notify.className='zip-notify';notify.setAttribute('aria-label','Open notifications');
  const logo=el('img');logo.src='assets/logo.webp';logo.alt='Choir logo';
  tools.append(choices,notify,logo);renderContactIndicator();
 }
}
const publicPages=[['Home','index.html'],['Music','music.html'],['Album – Abadde Yesu','album-abadde-yesu.html'],['Album – Jehovah','album-jehovah.html'],['Album – Breaking Limits','album-breaking-limits.html'],['Album – Seasons','album-seasons.html'],['Schedule & Events','events.html'],['Media','media.html'],['About','about.html'],['Join Choir','join-choir.html'],['Charity','charity.html'],['Bookings','booking.html'],['Support','support.html'],['FAQ','faq.html'],['Contact','contact.html'],['Get our App','get-our-app.html']];
function websitePreview(container){container.append(notice('Website Editor V17 · Preview only','The original editor saved changes through a retired server. The public website has not been changed. Select a page to open the current published version.'));
 const c=card('Website Editing Tools'),sel=el('select');sel.setAttribute('aria-label','Select website page');for(const [label,href] of publicPages){const o=el('option',label);o.value=href;sel.append(o)}const a=link('Open published page ↗',sel.value);a.target='_blank';a.rel='noopener';sel.onchange=()=>a.href=sel.value;c.append(sel,append(el('div',undefined,'actions'),a));container.append(c);
 panels(container,[['Edit Content','Text content, button text, destination, links, images and alternative text. Saving is unavailable.'],['Style','Typography, font size, colour, background, alignment, corner radius, opacity and spacing. Editing is unavailable.'],['Visibility','Section visibility and page-level settings. Editing is unavailable.']]);
}
async function modulePage(container,section){
 switch(section){
 case 'music':
 case 'lyrics':{
  if(window.SOH_CATALOG_READY)await window.SOH_CATALOG_READY;
  const {mountMusicEditor}=await import('./music-admin-editor.mjs?v=3');
  return mountMusicEditor(container,{user,db,auth,getDocFromServer,doc,runTransaction,serverTimestamp,permitted,lock,lyricsOnly:section==='lyrics'});
 }
 case 'elections':
 pending(container,'The original election control centre requires its secure voting backend. No election or voting changes will be made.');
 panels(container,[['Election Setup','Election title, opening and closing dates, ballot categories, visibility and voting eligibility.'],['Ballot Categories & Nominees','Create ballot posts and manage candidate details, photos, class and voice section.'],['Temporary Election IDs','Issue and manage temporary voter access.'],['Election Results Dashboard','Review results, export and project results after connection.']]);
 statusTable(container,'Nominee / ballot register',['Post','Nominee','Eligibility','Status']);return;
 case 'applications':
 pending(container,'The public choir application form remains on the website. Reviewing submissions and changing application status needs the private intake service.');
 container.append(panel('Choir Applications','Review the applicant register after the original service is connected.',[link('Open public join form','join-choir.html'),link('Public application tracking','application-track.html')]));
 statusTable(container,'Received applications',['Reference','Applicant','Contact','Date','Status']);return;
 case 'admissions':
 pending(container,'The separate BRICOSS Admissions module was retrieved from the backup. Its school database is not connected to this choir portal.');
 panels(container,[['Received Applications','Search by applicant, reference, class or phone; filter by review status.'],['Review an Application','Review details, request information, approve, admit or reject; unavailable until the school service is connected.']]);
 statusTable(container,'School applications',['Reference','Applicant','Class','Received','Status']);return;
 case 'media':
 container.append(panel('Media Gallery','Open the currently published photo and video gallery.',[link('View public gallery','media.html')]));
 pending(container,'The original gallery upload and editing service is unavailable. The existing public gallery is unchanged.');
 panels(container,[['Gallery Photos','Manage images, descriptions and publication status.'],['Gallery Videos','Manage video links and featured media.']]);return;
 case 'bookings':
 pending(container,'The public booking and tracking forms remain connected to their existing service. The private booking review API is not available in this portal.');
 container.append(panel('Bookings Report','Public booking service.',[link('Open booking form','booking.html'),link('Track a booking','booking-track.html')]));
 statusTable(container,'Booking requests',['Reference','Organisation','Event date','Venue','Status']);return;
 case 'donations':
 pending(container,'The original private donation ledger and payment reconciliation API are not connected. No payment totals are estimated.');
 const dg=el('div',undefined,'grid');dg.append(noteMetric('Total donations','—','Not connected'),noteMetric('This month','—','Not connected'),noteMetric('Supporters','—','Not connected'));container.append(dg);
 container.append(panel('Donation Tracker','The public support page is unchanged.',[link('Open support page','support.html')]));
 statusTable(container,'Donation history',['Date','Reference','Amount','Method','Status']);return;
 case 'leadership':
 pending(container,'The original leadership chat service is offline. This portal does not expose private messages or attempt to send them.');
 panels(container,[['Leadership Chat','Leadership conversations and messages will appear after reconnection.'],['Member Announcements','Use the existing private announcement tool for choir-wide notices.',[go('announcements','Open Announcements')]]]);return;
 case 'website':return websitePreview(container);
 case 'notifications':
 pending(container,'Push notifications and password-recovery request management require their original service.');
 panels(container,[['Notification Centre','Compose and deliver member notifications after reconnection. Private announcements remain available.',[go('announcements','Open Announcements')]],['Password Recovery Requests','Review and process requests through the secure account-recovery service when reconnected.']]);
 statusTable(container,'Recovery requests',['Request date','Account','Status']);return;
 case 'content':
 container.append(panel('Promotion Control Centre','Review the public website and app. Campaign scheduling and editing are not connected.',[go('website','Website Editor'),link('Open public app','app.html')]));
 panels(container,[['Current Campaign','Campaign records are unavailable until the original campaign service is reconnected.'],['Community Submissions','Public submissions review requires the original service.',[link('View community page','community.html')]],['Song Comments & Reports','Review reports and music inquiries through the existing secure Music Support tool. Comment moderation is not part of that tool.',[link('Open Music Support','song-reports-admin.html')]],['Public Content Editing','Open the restored website editor preview.',[go('website','Edit Public Website')]]]);return;
 case 'reports':{
 const metrics=await getMetrics(),g=el('div',undefined,'grid');g.append(noteMetric('Registered members',metrics.registered,'Active registrations'),noteMetric('Available Member IDs',metrics.available,'Awaiting registration'),noteMetric('Rehearsal notices',metrics.reh.length,'Private portal'),noteMetric('Event notices',metrics.events.length,'Private portal'),noteMetric('Announcements',metrics.ann.length,'Private portal'));container.append(g);
 panels(container,[['Attendance Reports','Individual attendance records are available in Attendance. Aggregate reporting is not connected.',[go('attendance','Open Attendance')]],['Music Reports & Inquiries','Read and manage real reports in the protected Music Support centre.',[link('Open Music Support','song-reports-admin.html')]],['Public Engagement Counts','Song reactions, views and downloads on the website are tracked locally on each visitor’s device. Site-wide totals are not available here.'],['Social Media Analytics','Direct analytics service requires reconnection.',[go('social','Open social analytics')]]]);return;}
 case 'social':
 pending(container,'Direct YouTube and TikTok analytics require an authorized data connection. No account metrics are available from the old server.');
 panels(container,[['YouTube','Channel subscribers, views, watch time and video performance are unavailable.'],['TikTok','Followers, video views and engagement are unavailable.'],['Date range & reports','Daily and custom-date reports will be available only when analytics are connected.']]);return;
 case 'faqknowledge':
 container.append(panel('FAQ & Q&A Support Manager','Review the current published help page.',[link('Open public FAQ','faq.html')]));
 pending(container,'The original FAQ editing and AI knowledge administration API is not connected.');
 panels(container,[['FAQ Entries','Manage questions, answers and categories.'],['AI Knowledge','Manage approved support knowledge and assistant guidance.']]);return;
 case 'settings':
 pending(container,'Legacy settings and reset operations are not connected. No public configuration, account permissions or data will be reset.');
 panels(container,[['Website Appearance','Review the current website through the editor preview.',[go('website','Website Editor')]],['Account Recovery','Review the recovery module’s connection status.',[go('notifications','Recovery Requests')]],['Public Engagement Counts','Device-local engagement totals cannot be reset centrally.'],['Join Choir Application & Form Requirements','Review current public form.',[link('View join form','join-choir.html')]],['Member Positions','Role and position editing is unavailable. Existing Member ID access is managed in Users & Roles.',[go('roles','Users & Roles')]],['Website-wide Operational Controls','Legacy feature and operational settings are unavailable.'],['Manage Structured Website Content','Review currently available panels.',[go('music','Music & Albums'),go('events','Schedule & Events'),go('media','Media Gallery'),go('bookings','Bookings'),go('donations','Donations')]],['Reset & Maintenance','Destructive reset tools are intentionally unavailable until a secure backend and backups are verified.']]);return;
 case 'audit':
 pending(container,'The original administrative audit log database is not connected. Export and clear controls are unavailable; no historical entries are fabricated.');
 statusTable(container,'Administrative Audit Logs',['Time','Administrator','Action','Module','Details']);return;
 default:container.append(notice('Not connected','No management service is available for this section.'));
 }
}
function openSidebar(open){document.querySelector('.sidebar').classList.toggle('open',open);$('menutoggle').setAttribute('aria-expanded',String(open));$('nav-backdrop').hidden=!open}
async function navigate(section){
 if(!Object.hasOwn(labels,section))section='dashboard';const ticket=++epoch;current=section;view.replaceChildren(el('p','Loading…'));status();
 nav.forEach(b=>{b.classList.toggle('active',b.dataset.section===section);if(b.dataset.section===section)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 dashboardHeader(section);openSidebar(false);
 try{
  if(!await permitted()){lock('Your account is not authorized. Return to sign in.');return}
  const pane=el('div'),refresh=()=>navigate(section);if(section!=='dashboard'||!admin)pane.append(intro(section));
  if(section==='dashboard')await dashboard(pane);
  else if(admin&&section==='reviews')await mountReviewAdmin(pane,user);
  else if(section==='profile')await profiles(pane,refresh);
  else if(admin&&section==='auditions'){const {mountAuditionsAdmin}=await import('./auditions-admin.mjs?v=1');await mountAuditionsAdmin(pane,{db,run,refresh,status,permitted});}
  else if(admin&&['members','elections','applications','admissions','attendance','rehearsals','events','media','bookings','uniforms','donations','announcements','resources','leadership','website','notifications'].includes(section)){
   const {mountOriginalModule}=await import('./admin-original-modules.mjs?v=3');
   await mountOriginalModule(pane,section,{db,user,content,personal,items,getDocsFromServer,collection,doc,addDoc,updateDoc,writeBatch,serverTimestamp,run,status,refresh,register,manage});if(section==='notifications')mountReviewSummary(pane);
  }
  else if(section==='members'||section==='roles'){
   if(section==='roles')pane.append(panel('Administrator access','The official verified choir email has administrator access through Google or email and password. Member IDs grant registered member access only.'));
   await register(pane,refresh);
   if(section==='members')pane.append(notice('Additional member tools','Excel import, profile editing for other members and permanent account deletion from the original portal require reconnection. Member ID creation and revocation remain available.'));
  }
  else if(shared.includes(section)){await manage(content(section),labels[section]+' · private portal',pane,refresh);if(section==='events'){await assignments(pane,'tasks',refresh);publicEvents(pane)}}
  else if(section==='attendance')await assignments(pane,'attendance',refresh);
  else await modulePage(pane,section);
  if(ticket===epoch){view.replaceChildren(pane);window.scrollTo(0,0);if(admin){renderContactIndicator();refreshContactIndicator(user);renderReviewIndicator();refreshReviewIndicator(user);}}
 }catch(e){if(ticket!==epoch)return;if(e.code==='permission-denied')lock('Access could not be verified. Return to sign in.');else view.replaceChildren(intro(section),el('p','Unable to load this section. Check your connection and try again.'),button('Retry',()=>navigate(section)));}
}
nav.forEach(b=>b.onclick=()=>{location.hash=b.dataset.section;if(current===b.dataset.section)navigate(current)});
window.addEventListener('hashchange',()=>{if(user&&!$('portal').hidden)navigate(location.hash.slice(1))});
$('menutoggle').onclick=()=>openSidebar(!document.querySelector('.sidebar').classList.contains('open'));
$('nav-backdrop').onclick=()=>openSidebar(false);
window.addEventListener('keydown',e=>{if(e.key==='Escape')openSidebar(false)});
$('logout').onclick=async()=>{lock('Signing out…');await signOut(auth);(new URLSearchParams(location.search).get('embedded')==='1'?window.top:window).location.replace(new URLSearchParams(location.search).get('from')==='app'?'/app-members.html?screen=signin':'member-login.html')};
onAuthStateChanged(auth,async u=>{user=u;lock('Checking your account securely…');if(!u){(new URLSearchParams(location.search).get('embedded')==='1'?window.top:window).location.replace(new URLSearchParams(location.search).get('from')==='app'?'/app-members.html?screen=signin':'member-login.html');return;}try{if(!await permitted()){lock('Your account requires an active Member ID or official administrator access.');return;} $('identity').textContent=u.email;$('gate').hidden=true;$('portal').hidden=false;await navigate(location.hash.slice(1)||'dashboard');}catch(e){lock('Unable to verify access. Return to sign in and try again.');}});
window.addEventListener('pageshow',()=>{if(user&&!$('portal').hidden)navigate(current)});
setInterval(async()=>{if(user&&!$('portal').hidden)try{if(!await permitted())lock('Your membership is no longer active.');}catch(e){lock('Unable to verify access. Return to sign in.');}},60000);




// Refresh only the verified administrator's unread badge while the dashboard is active.
if(admin)setInterval(()=>{if(user&&!$('portal').hidden&&!document.hidden){refreshContactIndicator(user);refreshReviewIndicator(user);}},60000);
