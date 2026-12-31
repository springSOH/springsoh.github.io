import {mountMemberDirectory,directoryData} from './member-management-v3.mjs?v=1';
import {mountMemberProfile,validMemberProfile,profileAvatar} from './portal-profile-v2.mjs?v=2';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,onAuthStateChanged,getIdTokenResult,signOut} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,doc,collection,getDocFromServer,getDocsFromServer,query,where,writeBatch,setDoc,addDoc,updateDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const app=initializeApp({apiKey:"AIzaSyC-7B3C9pLWCSuhU8EFfwQrIF-OgUV3dTU",authDomain:"spring-of-hope-choir.firebaseapp.com",projectId:"spring-of-hope-choir",storageBucket:"spring-of-hope-choir.firebasestorage.app",messagingSenderId:"399970590055",appId:"1:399970590055:web:c202f2958a98ec51eae3c2"});
const db=getFirestore(app),auth=getAuth(app),adminEmail='springofhopechoirbricoss@gmail.com',admin=document.body.dataset.role==='admin';
const $=id=>document.getElementById(id),view=$('view'),nav=[...document.querySelectorAll('[data-section]')],labels=Object.fromEntries(nav.map(b=>[b.dataset.section,b.textContent]));
const nativeVersion=(navigator.userAgent.match(/SOHNative\/(\d+)\.(\d+)\.(\d+)/)||[]).slice(1).map(Number);
const legacyNative=nativeVersion.length===3&&(nativeVersion[0]*10000+nativeVersion[1]*100+nativeVersion[2]<30405);
let user,member,memberDetails=null,memberDraft=null,memberApproval=null,epoch=0,current='dashboard',busy=false;
const shared=['announcements','rehearsals','events','resources','uniforms'];
function el(tag,value,cls){const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n}
function append(p,...ns){p.append(...ns);return p}
function button(text,fn,secondary=false){const b=el('button',text,secondary?'secondary':'');b.type='button';b.onclick=()=>run(fn);return b}
function status(msg=''){$('status').textContent=msg}
function card(title){return append(el('section',undefined,'card'),el('h2',title))}
function field(form,name,label,type='text',value='',max=200,required=true){const id='field-'+name;const l=el('label',label);l.htmlFor=id;const input=el(type==='textarea'?'textarea':'input');input.id=id;input.name=name;if(type!=='textarea')input.type=type;input.value=value;input.maxLength=max;input.required=required;form.append(l,input);return input}
function submit(form,label,fn){const b=el('button',label);b.type='submit';form.append(append(el('div',undefined,'actions'),b));form.onsubmit=e=>{e.preventDefault();run(fn);};}
async function permitted(){const u=auth.currentUser;if(!u)return false;const t=await getIdTokenResult(u);if(t.claims.email_verified!==true)return false;const isAdmin=t.claims.email===adminEmail&&['google.com','password'].includes(t.signInProvider);if(admin!==isAdmin){if(isAdmin)location.replace('admin-dashboard.html'+(new URLSearchParams(location.search).get('embedded')==='1'?'?from=app&embedded=1':new URLSearchParams(location.search).get('from')==='app'?'?from=app':''));else if(admin)location.replace('member-dashboard.html'+(new URLSearchParams(location.search).get('embedded')==='1'?'?from=app&embedded=1':new URLSearchParams(location.search).get('from')==='app'?'?from=app':''));return false;}if(admin)return true;const m=await getDocFromServer(doc(db,'choirMembers',u.uid));if(!m.exists())return false;const d=m.data();const i=await getDocFromServer(doc(db,'memberInvites',d.inviteKey));if(!i.exists()||i.data().active!==true||i.data().claimedBy!==u.uid||d.email!==t.claims.email)return false;member=d;return true}
function lock(msg){epoch++;view.replaceChildren();$('portal').hidden=true;$('gate').hidden=false;$('gate-message').textContent=msg;}
async function run(fn){if(busy)return;busy=true;status();try{if(!await permitted()){lock('Your membership is not active. Return to sign in.');return}await fn();}catch(e){if(e.code==='permission-denied'){lock('Access could not be verified. Return to sign in.');}else status('Unable to complete the action. Please try again.');}finally{busy=false}}
async function items(ref){const snap=await getDocsFromServer(admin?ref:query(ref,where('archived','==',false)));return snap.docs.filter(x=>!x.data().archived).sort((a,b)=>(b.data().updatedAt?.seconds||0)-(a.data().updatedAt?.seconds||0))}
const content=s=>collection(db,'portalContent',s,'items'),personal=(uid,s)=>collection(db,'portalPersonal',uid,s);
function record(snap){const d=snap.data(),r=el('div',undefined,'record');append(r,el('h3',d.title),el('p', [d.date,d.status].filter(Boolean).join(' · '),'muted'),el('p',d.body));return r}
function fillList(c,rows,empty){if(!rows.length)c.append(el('p',empty));else for(const row of rows)c.append(record(row))}
function editBox(ref,refresh,snap){const d=snap?.data()||{},c=card(snap?'Edit record':'Add record'),f=el('form');const title=field(f,'title','Title','text',d.title||'');const date=field(f,'date','Date (optional)','date',d.date||'',30,false);const statusInput=field(f,'record-status','Status (optional)','text',d.status||'',100,false);const body=field(f,'body','Details','textarea',d.body||'',10000,false);submit(f,snap?'Save changes':'Publish to portal',async()=>{const data={title:title.value.trim(),body:body.value,date:date.value,status:statusInput.value,archived:false,updatedAt:serverTimestamp()};if(!data.title)return; if(snap)await updateDoc(snap.ref,data);else await addDoc(ref,data);await refresh();status('Saved to the private portal.');});c.append(f);return c}
async function manage(ref,title,container,refresh){const rows=await items(ref),c=card(title);if(!rows.length)c.append(el('p','No records yet.'));for(const snap of rows){const r=record(snap);if(admin)r.append(append(el('div',undefined,'actions'),button('Edit',()=>{container.prepend(editBox(ref,refresh,snap));container.firstChild.scrollIntoView({block:'start'})},true),button('Archive',async()=>{if(confirm('Archive this record?')){await updateDoc(snap.ref,{archived:true,updatedAt:serverTimestamp()});await refresh();status('Archived.')}},true)));c.append(r)}if(admin)container.append(editBox(ref,refresh));container.append(c)}
async function register(container,refresh){const c=card('Member ID administration'),f=el('form');c.append(el('p','Issue each member a private Member ID bound to their email address.'));const mail=field(f,'member-email','Member email address','email','',254);submit(f,'Generate Member ID',async()=>{const email=mail.value.trim().toLowerCase();if(email===adminEmail){status('The official choir account already has administrator access.');return;}const id='SOH-'+Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id+'|'+email));const key=Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,'0')).join('');const b=writeBatch(db);b.set(doc(db,'registrationChecks',key),{active:true});b.set(doc(db,'memberInvites',key),{email,memberId:id,active:true,claimedBy:'',createdAt:serverTimestamp()});await b.commit();await refresh();status('Member ID issued. Copy it from the register and share it privately.');});c.append(f);container.append(c);const rows=await getDocsFromServer(collection(db,'memberInvites'));const list=card('Issued Member IDs');if(rows.empty)list.append(el('p','No Member IDs issued yet.'));for(const snap of rows.docs){const d=snap.data(),r=el('div',undefined,'record');append(r,el('h3',d.email),el('p',d.memberId+' · '+(!d.active?'Revoked':d.claimedBy?'Registered':'Available')));const actions=el('div',undefined,'actions');if(d.active){actions.append(button('Copy Member ID',async()=>{await navigator.clipboard.writeText(d.memberId);status('Member ID copied.');},true),button('Revoke',async()=>{if(!confirm('Revoke this Member ID and remove portal access?'))return;const b=writeBatch(db);b.update(snap.ref,{active:false});b.update(doc(db,'registrationChecks',snap.id),{active:false});await b.commit();await refresh();status('Member ID revoked.');},true));}r.append(actions);list.append(r)}container.append(list)}
async function profiles(container,refresh){
 const account=user,ref=doc(db,'memberProfilesV2',account.uid);
 mountMemberProfile(container,{data:validMemberProfile(memberDetails)?memberDetails:memberDraft||memberDetails,forceRequired:!validMemberProfile(memberDetails),approval:memberApproval,account,member,onSave:async p=>{
  if(!await permitted()||auth.currentUser?.uid!==account.uid)throw {safeMessage:'Your membership is not active. Sign in again.'};
  const wasComplete=validMemberProfile(memberDetails);
  const batch=writeBatch(db);
  batch.set(ref,{...p,updatedAt:serverTimestamp()});
  batch.set(doc(db,'portalProfiles',account.uid),{displayName:p.fullName,updatedAt:serverTimestamp()});
  batch.set(doc(db,'memberDirectoryV3',account.uid),directoryData(p,memberApproval));
  await batch.commit();memberDetails=p;
  if(!validMemberProfile(memberDetails))throw {safeMessage:'Complete the profile to proceed.'};
  const destination=wasComplete?'profile':'dashboard';history.replaceState(null,'','#'+destination);await navigate(destination);status('Your member profile has been saved.');
 }});
}
async function assignments(container,kind,refresh){if(!admin){await manage(personal(user.uid,kind),kind==='tasks'?'My assigned tasks':'My attendance',container,refresh);return}const c=card(kind==='attendance'?'Select member to record attendance':'Assign tasks to a member'),r=await getDocsFromServer(collection(db,'memberInvites')),select=el('select');select.setAttribute('aria-label','Registered member');const empty=el('option','Choose a registered member');empty.value='';select.append(empty);for(const s of r.docs){const d=s.data();if(d.active&&d.claimedBy){const o=el('option',d.email);o.value=d.claimedBy;select.append(o)}}c.append(select);container.append(c);const sub=el('div');container.append(sub);select.onchange=()=>run(async()=>{sub.replaceChildren();if(select.value){const uid=select.value;await manage(personal(uid,kind),kind==='tasks'?'Assigned tasks':'Attendance records',sub,async()=>{sub.replaceChildren();await manage(personal(uid,kind),kind==='tasks'?'Assigned tasks':'Attendance records',sub,async()=>{await refresh()})});}})}
function metric(label,value){return append(el('div',undefined,'metric'),el('span',label),el('strong',value))}
async function originalDashboard(container){const hero=el('section',undefined,'hero');append(hero,el('div',admin?'CHOIR ADMINISTRATION':'MEMBERS PORTAL','eyebrow'),el('h1',admin?'Welcome, Administrator':'Welcome back'+(user.displayName?', '+user.displayName:'')),el('p',admin?'Manage the choir’s members, rehearsals and ministry activities.':'Your rehearsals, announcements and member resources in one place.'));container.append(hero);const [ann,reh,events]=await Promise.all(shared.slice(0,3).map(s=>items(content(s))));const g=el('div',undefined,'grid');if(admin){const invited=await getDocsFromServer(collection(db,'memberInvites'));g.append(metric('Registered members',invited.docs.filter(s=>s.data().active&&s.data().claimedBy).length),metric('Available Member IDs',invited.docs.filter(s=>s.data().active&&!s.data().claimedBy).length),metric('Rehearsal notices',reh.length),metric('Event notices',events.length));}else{const [at,tasks]=await Promise.all([items(personal(user.uid,'attendance')),items(personal(user.uid,'tasks'))]);g.append(metric('Attendance records',at.length),metric('Rehearsal notices',reh.length),metric('Event notices',events.length),metric('Assigned tasks',tasks.length));}container.append(g);const quick=card('Quick access');quick.append(append(el('div',undefined,'actions'),...([admin?'members':'profile','attendance','rehearsals','events','announcements','resources'].map(s=>button(labels[s],()=>navigate(s),true)))));container.append(quick);const a=card('Recent announcements');fillList(a,ann.slice(0,4),'No announcements published yet.');container.append(a);const next=card('Rehearsals and events');fillList(next,[...reh.slice(0,3),...events.slice(0,3)],'No rehearsal or event notices yet.');container.append(next)}
async function dashboard(container){
 if(admin)return originalDashboard(container);
 const root=el('section',undefined,'member-overview');
 const name=memberDetails?.fullName||user.displayName||'Choir member';
 const now=new Date(),fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Kampala',weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const greeting=append(el('section',undefined,'member-welcome'),append(el('div'),el('div',fmt.format(now),'member-date'),el('h1','Welcome back, '+name),el('p','Your choir schedule, ministry updates and personal records.')),el('img'));
 greeting.lastChild.src='assets/logo.webp';greeting.lastChild.alt='Spring of Hope Choir logo';root.append(greeting);
 const [ann,reh,events,at,tasks,resources]=await Promise.all([
  items(content('announcements')),items(content('rehearsals')),items(content('events')),
  items(personal(user.uid,'attendance')),items(personal(user.uid,'tasks')),items(content('resources'))
 ]);
 const open=(s,l)=>button(l||labels[s],()=>navigate(s),true);
 const id=String(member?.memberId||'');
 const idText=id?(id.length>8?'•••• '+id.slice(-6):'••••'):'Not available';
 const profile=append(el('section',undefined,'member-id-card'),profileAvatar(name,memberDetails?.photo,user.photoURL),append(el('div',undefined,'member-id-info'),el('small','CHOIR MEMBER CARD'),el('h2',name),el('span','Member ID  '+idText,'member-id-number'),el('span','Active membership','member-active')),open('profile','My profile →'));
 root.append(profile);
 const auditionCard=card("My Auditions");auditionCard.append(el("p","Apply for the 2027 auditions or check your application status."),open("auditions","My Auditions"));root.append(auditionCard);
 const g=el('div',undefined,'grid member-metrics');
 for(const [section,label,value,icon] of [['attendance','Attendance records',at.length,'✓'],['rehearsals','Rehearsal notices',reh.length,'♪'],['events','Event notices',events.length,'▣'],['events','Assigned tasks',tasks.length,'☑']]){
  const n=open(section,'');n.className='metric member-metric';n.append(el('span',icon,'member-metric-icon'),append(el('span',undefined,'member-metric-copy'),el('span',label),el('strong',String(value))));g.append(n);
 }root.append(g);
 const quick=card('Quick access');quick.classList.add('member-quick');
 const shortcuts=el('div',undefined,'member-quick-grid');
 for(const [section,icon] of [['profile','◎'],['attendance','✓'],['rehearsals','♫'],['events','▣'],['announcements','◉'],['resources','▤'],['uniforms','◇'],['directory','♟']]){
  const b=open(section,'');b.append(el('span',icon),el('strong',labels[section]));shortcuts.append(b);
 }quick.append(shortcuts);root.append(quick);
 const panels=el('div',undefined,'member-panel-grid');
 function updatedCard(title,rows,empty,section,cls){
  const c=card(title);c.classList.add(cls);fillList(c,rows,empty);c.append(append(el('div',undefined,'actions'),open(section,'View '+(section==='events'?'events & tasks':section)+' →')));return c;
 }
 const dates=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Kampala',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
 const today=dates.year+'-'+dates.month+'-'+dates.day;
 const scheduled=[...reh,...events].filter(s=>/^\d{4}-\d{2}-\d{2}$/.test(s.data().date||'')&&s.data().date>=today).sort((a,b)=>a.data().date.localeCompare(b.data().date));
 const announcements=updatedCard('Choir announcements',ann.slice(0,3),'No announcements published yet.','announcements','member-announcements');
 const schedule=updatedCard('Upcoming rehearsals & events',scheduled.slice(0,4),'No upcoming dated notices.','events','member-schedule');schedule.append(open('rehearsals','All rehearsal notices →'));
 const attendance=card('My attendance');attendance.classList.add('member-attendance');
 const counts=['present','late','excused','absent'].map(status=>at.filter(s=>String(s.data().status||'').trim().toLowerCase()===status).length);
 const attendanceGrid=el('div',undefined,'member-attendance-grid');
 for(let i=0;i<4;i++)attendanceGrid.append(append(el('div',undefined,'member-attendance-status'),el('strong',String(counts[i])),el('small',['Present','Late','Excused','Absent'][i])));
 attendance.append(attendanceGrid);
 if(!at.length)attendance.append(el('p','No attendance records yet.','muted'));
 else if(counts.reduce((a,b)=>a+b,0)<at.length)attendance.append(el('p','Some records have no recognized attendance status.','muted'));
 attendance.append(open('attendance','View my attendance →'));
 const assignment=updatedCard('My assigned tasks',tasks.slice(0,3),'No tasks assigned yet.','events','member-tasks');
 const learning=updatedCard('Member resources',resources.slice(0,3),'No resources published yet.','resources','member-resources');
 const account=card('Account & privacy');account.classList.add('member-account');
 const deleteLink=el('a','Account or data deletion');deleteLink.href='/delete-account/';deleteLink.className='member-delete-link';if(new URLSearchParams(location.search).get('embedded')==='1')deleteLink.target='_top';
 account.append(el('p','Manage your profile and account preferences.'),append(el('div',undefined,'actions'),open('profile','Edit profile'),deleteLink));
 panels.append(announcements,schedule,attendance,assignment,learning,account);root.append(panels);container.append(root);
}
async function myAuditions(container){
 const {trackAudition,statuses}=await import('./auditions-data.mjs?v=1');
 const appMode=new URLSearchParams(location.search).get('from')==='app'||new URLSearchParams(location.search).get('embedded')==='1';
 const landing=appMode?'app-auditions.html':'auditions.html',intro=card('2027 Grand Music Auditions');
 const apply=el('a','Apply for auditions','admin-link');apply.href=landing;apply.target=appMode?'_top':'_self';
 const details=el('a','View audition details and announcement video','admin-link');details.href=landing;details.target=apply.target;
 intro.append(el('p','Continuing choir members · BRICOSS, Maddu'),el('p','Use the official registration form to submit your application.'),append(el('div',undefined,'actions'),apply,details));
 const tracking=card('My application'),form=el('form'),result=el('div');result.setAttribute('role','status');
 tracking.append(el('p','Enter your audition tracking ID and the phone number used when applying. Your application is not automatically linked to your account.'),form,result);
 const ref=field(form,'audition-reference','Audition tracking ID','text','',80),phone=field(form,'audition-phone','Registration phone number','tel','',24);
 ref.autocomplete='off';phone.autocomplete='off';
 const b=el('button','Check / refresh status');b.type='submit';form.append(b);
 form.onsubmit=async ev=>{ev.preventDefault();if(!form.reportValidity())return;b.disabled=true;result.replaceChildren(el('p','Checking securely…'));try{if(!await permitted())throw Error('Please sign in again.');const d=await trackAudition(ref.value,phone.value);const steps=el('ol',undefined,'audition-status-steps');statuses.forEach(k=>{const li=el('li',k);if(k===d.status){li.className='current';li.setAttribute('aria-current','step')}steps.append(li)});result.replaceChildren(el('h3',d.status),steps,el('p','Your status is shown only after verifying the tracking ID and phone number.'));}catch(err){result.replaceChildren(el('p',err.code?'Unable to verify this application. Check your details and try again.':err.message));}finally{b.disabled=false}};
 container.append(intro,tracking);
}
async function navigate(section){if(!labels[section])section='dashboard';const ticket=++epoch;current=section;view.replaceChildren(el('p','Loading…'));status();nav.forEach(b=>{b.classList.toggle('active',b.dataset.section===section);b.setAttribute('aria-current',b.dataset.section===section?'page':'false')});$('page-title').textContent=labels[section];document.querySelector('.sidebar').classList.remove('open');try{if(!await permitted()){lock('Your account is not authorized. Return to sign in.');return;}
 if(!admin){
  const [profile,approval]=await Promise.all([getDocFromServer(doc(db,'memberProfilesV2',user.uid)),getDocFromServer(doc(db,'memberPositionApprovalsV2',user.uid))]);
  if(ticket!==epoch)return;
  memberDetails=profile.data()||null;memberApproval=approval.data()||null;
  memberDraft=!validMemberProfile(memberDetails)?(await getDocFromServer(doc(db,'memberRegistrationDraftsV3',member.inviteKey))).data()||null:null;
  if(!legacyNative&&!validMemberProfile(memberDetails)&&section!=='profile'){history.replaceState(null,'','#profile');return navigate('profile');}
 }
 const pane=el('div'),refresh=()=>navigate(section);if(section==='dashboard')await dashboard(pane);else if(section==='profile')await profiles(pane,refresh);else if(section==='auditions'&&!admin)await myAuditions(pane);else if(section==='directory'&&!admin)await mountMemberDirectory(pane,{db});else if(admin&&(section==='members'||section==='roles'))await register(pane,refresh);else if(shared.includes(section)){await manage(content(section),labels[section],pane,refresh);if(section==='events')await assignments(pane,'tasks',refresh);}else if(section==='attendance')await assignments(pane,'attendance',refresh);else{const c=card(labels[section]);c.append(el('p',section==='directory'?'The private member directory is not enabled. You can view and edit your own profile.':'This original dashboard module is retained in the menu. Its old server connection is not restored, so live editing and records are not available here yet.'));pane.append(c);}if(ticket===epoch)view.replaceChildren(pane);}catch(e){if(ticket!==epoch)return;if(e.code==='permission-denied')lock('Access could not be verified. Return to sign in.');else view.replaceChildren(el('p','Unable to load this section. Check your connection and try again.'),button('Retry',()=>navigate(section)));}}
nav.forEach(b=>b.onclick=()=>{location.hash=b.dataset.section;if(current===b.dataset.section)navigate(current)});
window.addEventListener('hashchange',()=>{if(user&&!$('portal').hidden)navigate(location.hash.slice(1))});
$('menutoggle').onclick=()=>document.querySelector('.sidebar').classList.toggle('open');
$('logout').onclick=async()=>{lock('Signing out…');await signOut(auth);(new URLSearchParams(location.search).get('embedded')==='1'?window.top:window).location.replace(new URLSearchParams(location.search).get('from')==='app'?'/app-members.html?screen=signin':'member-login.html')};
onAuthStateChanged(auth,async u=>{user=u;lock('Checking your account securely…');if(!u){(new URLSearchParams(location.search).get('embedded')==='1'?window.top:window).location.replace(new URLSearchParams(location.search).get('from')==='app'?'/app-members.html?screen=signin':'member-login.html');return;}try{if(!await permitted()){lock('Your account requires an active Member ID or official administrator access.');return;} $('identity').textContent=u.email;$('gate').hidden=true;$('portal').hidden=false;await navigate(location.hash.slice(1)||'dashboard');}catch(e){lock('Unable to verify access. Return to sign in and try again.');}});
window.addEventListener('pageshow',()=>{if(user&&!$('portal').hidden)navigate(current)});
setInterval(async()=>{if(user&&!$('portal').hidden)try{if(!await permitted())lock('Your membership is no longer active.');}catch(e){lock('Unable to verify access. Return to sign in.');}},60000);

