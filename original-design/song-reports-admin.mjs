import {firebaseClient,isReportsAdmin,ADMIN_EMAIL,CATEGORIES,INQUIRY_CATEGORIES,REPORT_STATUSES,validEmail} from './song-report-data.mjs?v=2';
const $=s=>document.querySelector(s);
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const status=$('#reports-status'),login=$('#report-login'),signout=$('#report-signout'),workspace=$('#report-workspace'),list=$('#report-list'),filter=$('#report-filter'),typeFilter=$('#report-type'),more=$('#report-more'),stats=$('#report-stats'),account=$('#report-account');
let client,unsubscribe=null,rows=[],max=50,authorized=false;
const say=(message,error=false)=>{status.textContent=message;status.classList.toggle('error',error);};
function clear(){unsubscribe?.();unsubscribe=null;rows=[];authorized=false;workspace.hidden=true;list.replaceChildren();stats.textContent='';account.textContent='';}
function date(ts){try{return new Intl.DateTimeFormat('en-UG',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Kampala'}).format(ts.toDate());}catch{return 'Date unavailable';}}
function render(){
 if(!authorized)return;
 const selected=filter.value,type=typeFilter.value,visible=rows.filter(r=>(selected==='all'||r.status===selected)&&(type==='all'||(type==='inquiry')===(r.type==='musicInquiry')));
 stats.textContent=rows.length+' messages loaded · '+rows.filter(r=>r.status==='pending').length+' pending';
 list.replaceChildren();
 if(!visible.length)list.append(make('p','report-empty','No matching messages.'));
 for(const row of visible){
  const inquiry=row.type==='musicInquiry',titleText=row.songTitle||(inquiry?'Music inquiry':row.songId);
  const article=make('article','report-item'),header=make('div','report-item-header'),titleWrap=make('div'),title=make(inquiry?'span':'a','report-title',titleText);
  if(!inquiry)title.href='soh-web-song.html?song='+encodeURIComponent(row.songTitle||'')+'&report=2';
  titleWrap.append(title,make('p','report-meta',(inquiry?'Music inquiry':row.album||'Song report')+' · '+date(row.createdAt)));
  const badge=make('span','report-badge',REPORT_STATUSES[row.status]||'Unknown');badge.dataset.status=row.status;header.append(titleWrap,badge);
  const kind=make('strong','report-kind',(inquiry?INQUIRY_CATEGORIES[row.category]:CATEGORIES[row.category])||'Other message'),description=make('p','report-description',row.description||'');
  const id=make('p','report-meta','Report ID: '+row.id);
  const footer=make('div','report-item-actions'),label=make('label','report-select-label','Status'),select=make('select');select.setAttribute('aria-label','Status for '+titleText);
  for(const [v,l] of Object.entries(REPORT_STATUSES)){const opt=make('option','',l);opt.value=v;opt.selected=row.status===v;select.append(opt);}
  label.append(select);
  const save=make('button','report-secondary','Save status');save.type='button';save.disabled=true;
  select.addEventListener('change',()=>{save.disabled=select.value===row.status;});
  save.addEventListener('click',async()=>{if(!authorized)return;save.disabled=true;try{await client.F.updateDoc(client.F.doc(client.db,'songReports',row.id),{status:select.value,reviewedAt:client.F.serverTimestamp()});say('Report status updated.');}catch{say('Could not update the report. Check your connection and access.',true);save.disabled=false;}});
  footer.append(label,save);
  const contact=inquiry?row.contact:row.email;
  if(typeof contact==='string'&&contact&&validEmail(contact)){const reply=make('a','report-secondary','Reply by email');reply.href='mailto:'+encodeURIComponent(contact)+'?subject='+encodeURIComponent('Spring of Hope Choir: '+titleText);footer.append(reply);}
  const del=make('button','report-delete','Delete');del.type='button';
  del.addEventListener('click',async()=>{if(!authorized||!confirm('Permanently delete this message? This cannot be undone.'))return;del.disabled=true;try{await client.F.deleteDoc(client.F.doc(client.db,'songReports',row.id));say('Report deleted.');}catch{say('Could not delete the report.',true);del.disabled=false;}});
  footer.append(del);article.append(header,kind,description);
  if(inquiry&&row.name)article.append(make('p','report-meta','Name: '+row.name));
  if(contact)article.append(make('p','report-meta','Contact: '+contact));
  article.append(id,footer);list.append(article);
 }
 more.hidden=rows.length<max;
}
function watch(){
 unsubscribe?.();say('Loading reports…');
 const {F,db}=client;
 unsubscribe=F.onSnapshot(F.query(F.collection(db,'songReports'),F.orderBy('createdAt','desc'),F.limit(max)),snap=>{if(!authorized)return;rows=snap.docs.map(d=>({...d.data(),id:d.id}));render();say('Reports are up to date.');},()=>{rows=[];render();say('Reports could not be loaded. Confirm that the song report security rules have been published.',true);});
}
filter.addEventListener('change',render);typeFilter.addEventListener('change',render);more.addEventListener('click',()=>{max+=50;watch();});
login.addEventListener('click',async()=>{if(!client)return;login.disabled=true;say('Opening Google sign-in…');try{const provider=new client.U.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});await client.U.signInWithPopup(client.auth,provider);}catch(e){say(e?.code==='auth/operation-not-allowed'?'Google sign-in is not enabled in Firebase. Ask the project administrator to enable it.':e?.code==='auth/unauthorized-domain'?'This website domain must be authorized in Firebase Authentication.':'Google sign-in did not finish. Please try again.',true);}finally{login.disabled=false;}});
signout.addEventListener('click',async()=>{clear();await client.U.signOut(client.auth);});
(async()=>{
 try{
  client=await firebaseClient(true);login.disabled=false;
  client.U.onAuthStateChanged(client.auth,async user=>{
   clear();signout.hidden=!user;login.hidden=!!user;
   if(!user){say('Sign in with the choir’s authorized Google account.');return;}
   try{
    if(!await isReportsAdmin(user)){say('This account is not authorized to read song reports. Sign out and use the choir account.',true);return;}
    if(client.auth.currentUser!==user)return;
    authorized=true;account.textContent=user.email||ADMIN_EMAIL;workspace.hidden=false;max=50;watch();
   }catch{say('Could not verify your access. Please sign out and try again.',true);}
  });
 }catch{say('Unable to connect to Firebase. Check your connection and refresh.',true);}
})();
