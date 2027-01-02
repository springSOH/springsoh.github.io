// Private account profile UI; no Firebase credentials or account permissions are changed here.
export const cl=['Senior One (S.1)','Senior Two (S.2)','Senior Three (S.3)','Senior Four (S.4)','Senior Five (S.5)','Senior Six (S.6)'];
export const voices=['Soprano','Mezzo-Soprano','Alto','Contralto','Countertenor','Tenor','Baritone','Bass'];
export const positions=['Member','President','Vice President','Secretary','Assistant Secretary','Uniform Manager','Assistant Uniform Manager Boys','Assistant Uniform Manager Girls','Welfare','Mobilizer Girls','Mobilizer Boys'];
export const sexes=['Female','Male'];
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const append=(p,...ns)=>{p.append(...ns);return p};
const btn=(label,action,secondary=false)=>{const n=el('button',label,secondary?'secondary':'');n.type='button';n.addEventListener('click',action);return n};
const dateToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Kampala',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).reduce((a,p)=>({...a,[p.type]:p.value}),{});
const today=()=>{const p=dateToday();return p.year+'-'+p.month+'-'+p.day};
const mask=id=>id?'•••• '+String(id).slice(-6):'Not assigned';
const validPhoto=s=>typeof s==='string'&&s.length<=100000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
const str=(v)=>typeof v==='string'?v.trim():'';
const dateValid=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s&&s<=today();
const phoneValid=s=>/^\+?[0-9() .-]{7,25}$/.test(s)&&s.replace(/\D/g,'').length>=7;
const nameValid=s=>s.length>=2&&s.length<=100;
export function validMemberProfile(p,allowNoPhoto=false){
 return !!p&&nameValid(str(p.fullName))&&str(p.username).length>=2&&str(p.username).length<=80&&sexes.includes(p.sex)&&dateValid(p.dob)&&cl.includes(p.className)&&voices.includes(p.voice)&&positions.includes(p.choirPosition)&&phoneValid(str(p.phone))&&nameValid(str(p.guardianName))&&phoneValid(str(p.guardianPhone))&&dateValid(p.dateJoined)&&p.dateJoined>=p.dob&&(validPhoto(p.photo)||(allowNoPhoto&&p.photo===''));
}
function ageOf(dob){if(!dateValid(dob))return 'Not provided';const t=today();return String(+t.slice(0,4)-+dob.slice(0,4)-(t.slice(5)<dob.slice(5)?1:0));}
const formatDate=s=>dateValid(s)?s.split('-').reverse().join('/'):s||'Not provided';
export function profileAvatar(name,photo,accountPhoto){
 const a=el('div',undefined,'v2-profile-avatar');a.setAttribute('aria-label','Profile picture');
 const initial=(str(name).split(/\s+/).slice(0,2).map(s=>s[0]?.toUpperCase()).join('')||'SOH');a.textContent=initial;
 let source=validPhoto(photo)?photo:'';
 if(!source&&accountPhoto)try{const u=new URL(accountPhoto);if(u.protocol==='https:'&&/(^|\.)googleusercontent\.com$/.test(u.hostname))source=u.href}catch{}
 if(source){const img=el('img');img.alt='';img.referrerPolicy='no-referrer';img.src=source;img.addEventListener('error',()=>img.remove(),{once:true});a.append(img);}
 return a;
}
function field(form,label,key,value,type='text',{required=true,max=100,choices=null,full=false,readOnly=false}={}){
 const group=el('div',undefined,'v2-profile-field'+(full?' full':'')),lab=el('label',label+(required&&!readOnly?' *':'')),input=el(choices?'select':'input');
 input.id='profile-v2-'+key;input.name=key;lab.htmlFor=input.id;
 if(choices){const blank=el('option','Choose '+label.toLowerCase());blank.value='';input.append(blank);for(const x of choices){const o=el('option',x);o.value=x;input.append(o);}}
 else{input.type=type;input.maxLength=max;if(type==='date')input.max=today();if(type==='tel')input.autocomplete='tel';}
 input.value=value||'';input.required=required&&!readOnly;input.readOnly=readOnly;
 group.append(lab,input);form.append(group);return input;
}
function makeSection(title,rows,cls=''){
 const c=append(el('section',undefined,'v2-profile-section '+cls),el('h2',title)),dl=el('dl');
 for(const [label,value] of rows){const row=el('div',undefined,'v2-profile-row');row.append(el('dt',label),el('dd',String(value||'Not provided')));dl.append(row)}c.append(dl);return c;
}
function badge(text,cls=''){return el('span',text,'v2-profile-badge '+cls)}
function pictureControl(value,name,accountPhoto,onChange,{required=false}={}){
 const wrap=el('div',undefined,'v2-picture-control'),avatarWrap=el('div'),input=el('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';input.hidden=true;
 const status=el('p','','v2-photo-status');status.setAttribute('role','status');
 let photo=value;
 const render=()=>avatarWrap.replaceChildren(profileAvatar(name,photo,accountPhoto));render();
 const select=btn('Choose / update photo',()=>input.click());
 const help=el('small',(required?'Profile photo required. ':'')+'JPG, PNG or WebP, up to 5 MB. Crop to a square; displayed as a circle.');
 wrap.append(avatarWrap,append(el('div'),select,input,help,status));
 const native=(navigator.userAgent.match(/SOHNative\/(\d+)\.(\d+)\.(\d+)/)||[]).slice(1).map(Number);
 if(native.length===3&&native[0]*10000+native[1]*100+native[2]<30405)wrap.append(el('p','If the image picker does not open, finish your profile in the website browser or update the Android app when the update is available. No reinstall is needed.','v2-profile-note'));
 input.addEventListener('change',async()=>{
  const file=input.files?.[0];input.value='';if(!file)return;status.textContent='';
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){status.textContent='Choose a JPG, PNG or WebP photo under 5 MB.';return}
  try{const result=await cropPhoto(file);if(result){photo=result;onChange(result);render();status.textContent='Photo ready. Save your profile to apply it.';}}catch{status.textContent='Could not open this image. Try another photo.'}
 });
 return wrap;
}
export async function cropPhoto(file){
 const url=URL.createObjectURL(file);
 const image=new Image();image.src=url;
 try{
  await image.decode();
  if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>40_000_000)throw new Error('Unsupported size');
  return await new Promise(resolve=>{
   const layer=el('dialog',undefined,'v2-crop-dialog');layer.setAttribute('aria-label','Crop profile photo');
   const canvas=el('canvas');canvas.width=canvas.height=320;canvas.setAttribute('aria-label','Square photo crop; adjust horizontal and vertical sliders to move');
   const stage=append(el('div',undefined,'v2-crop-stage'),canvas,el('span',undefined,'v2-crop-circle'));
   const sliders=el('div',undefined,'v2-crop-sliders'),controls={};
   for(const [key,label,min,max,value,step] of [['zoom','Zoom',1,4,1,0.01],['x','Move horizontally',0,100,50,1],['y','Move vertically',0,100,50,1]]){
    const r=el('input');r.type='range';r.min=min;r.max=max;r.value=value;r.step=step;const l=el('label',label);l.id='crop-label-'+key;r.setAttribute('aria-labelledby',l.id);controls[key]=r;l.append(r);sliders.append(l);r.addEventListener('input',draw);
   }
   const geometry=()=>{
    const sz=Math.min(image.naturalWidth,image.naturalHeight)/Number(controls.zoom.value);
    return {sz,x:(image.naturalWidth-sz)*Number(controls.x.value)/100,y:(image.naturalHeight-sz)*Number(controls.y.value)/100}
   };
   function draw(){const {sz,x,y}=geometry(),ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,320,320);ctx.drawImage(image,x,y,sz,sz,0,0,320,320)}
   let pointer=null;
   canvas.addEventListener('pointerdown',e=>{pointer={id:e.pointerId,x:e.clientX,y:e.clientY,px:Number(controls.x.value),py:Number(controls.y.value)};canvas.setPointerCapture(e.pointerId)});
   canvas.addEventListener('pointermove',e=>{if(!pointer||e.pointerId!==pointer.id)return;const r=canvas.getBoundingClientRect(),{sz}=geometry(),width=image.naturalWidth-sz,height=image.naturalHeight-sz;const clamp=v=>Math.max(0,Math.min(100,v));if(width>0)controls.x.value=clamp(pointer.px-(e.clientX-pointer.x)*sz/r.width/width*100);if(height>0)controls.y.value=clamp(pointer.py-(e.clientY-pointer.y)*sz/r.height/height*100);draw()});
   for(const event of ['pointerup','pointercancel'])canvas.addEventListener(event,()=>pointer=null);
   const finish=value=>{if(layer.open)layer.close();layer.remove();resolve(value)};
   layer.addEventListener('cancel',e=>{e.preventDefault();finish(null)});
   const save=btn('Use photo',()=>{const out=el('canvas');out.width=out.height=256;out.getContext('2d').drawImage(canvas,0,0,256,256);let data='';for(const q of [.88,.75,.60,.45,.30]){data=out.toDataURL('image/jpeg',q);if(validPhoto(data))break}if(validPhoto(data))finish(data);else finish(null)});
   layer.append(el('h2','Crop profile photo'),el('p','Move and zoom the square area. The circle shows the final profile view.'),stage,sliders,append(el('div',undefined,'v2-profile-actions'),btn('Reset',()=>{controls.zoom.value=1;controls.x.value=controls.y.value=50;draw()},true),btn('Cancel',()=>finish(null),true),save));
   document.body.append(layer);draw();layer.showModal();
  });
 }finally{URL.revokeObjectURL(url)}
}
function hero(name,photo,accountPhoto,role,access,edit){
 const header=el('section',undefined,'v2-profile-hero');const a=profileAvatar(name,photo,accountPhoto),info=el('div',undefined,'v2-profile-identity');
 info.append(el('h1',name),append(el('div',undefined,'v2-profile-badges'),badge(role,'role'),badge(access,'access'),badge('Active','active')),el('p','✓ Verified account','v2-verified'));
 header.append(a,info);if(edit)header.append(edit);return header;
}
function formDialog(title,form,{required=false}={}){
 const dialog=el('dialog',undefined,'v2-profile-dialog');dialog.setAttribute('aria-label',title);
 const cancel=btn('×',()=>dialog.close(),true);cancel.setAttribute('aria-label','Close editor');
 dialog.append(append(el('header',undefined,'v2-profile-dialog-head'),el('h2',title),cancel),form);dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 document.body.append(dialog);dialog.showModal();return dialog;
}
function setupSave(form,onSave,saveText='Save profile',onCancel){
 const state=el('p','','v2-profile-form-status');state.setAttribute('role','status');
 const submit=el('button',saveText);submit.type='submit';
 const actions=el('div',undefined,'v2-profile-actions');if(onCancel)actions.append(btn('Cancel',onCancel,true));actions.append(submit);form.append(state,actions);
 form.addEventListener('submit',async e=>{e.preventDefault();if(submit.disabled)return;submit.disabled=true;state.textContent='Saving…';try{await onSave();state.textContent='Profile saved.'}catch(error){state.textContent=error?.safeMessage||(error?.code==='permission-denied'?'Access could not be verified. Your profile was not saved.':'Could not save your profile. Check your connection and try again.')}finally{submit.disabled=false}});
 return state;
}
function memberEditor(container,{data,account,member,onSave,required=false,adminMode=false,create=false,allowNoPhoto=false}){
 const form=el('form',undefined,'v2-profile-form'),fields={},initial=data||{};let photo=initial.photo||'';
 form.append(el('p',adminMode?'Private student record. The account email and Member ID are securely assigned; no shared password is created.':'Your private details are visible only to you and the authorized choir administration. Your name, class, voice and confirmed position are visible to active choir members.','v2-profile-note'),pictureControl(photo,initial.fullName||account.displayName,account.photoURL,p=>photo=p,{required:!allowNoPhoto}),el('h3','Personal information'));
 const personal=el('div',undefined,'v2-profile-grid');
 fields.fullName=field(personal,'Full name','fullName',initial.fullName||account.displayName,'text',{full:true});
 fields.sex=field(personal,'Sex','sex',initial.sex,'text',{choices:sexes});
 fields.dob=field(personal,'Date of birth','dob',initial.dob,'date');
 fields.username=field(personal,'Username (display only)','username',initial.username,'text',{max:80,full:true});
 form.append(personal,el('h3','Choir membership'));
 const choir=el('div',undefined,'v2-profile-grid');
 fields.className=field(choir,'Class','className',initial.className,'text',{choices:cl});
 fields.voice=field(choir,'Voice','voice',initial.voice,'text',{choices:voices});
 fields.choirPosition=field(choir,'Choir position','choirPosition',initial.choirPosition||'Member','text',{choices:positions});
 fields.dateJoined=field(choir,'Date joined choir','dateJoined',initial.dateJoined,'date');
 form.append(choir,el('p','Leadership positions are subject to patron verification. Selecting one does not change your account access.','v2-profile-note'),el('h3','Contact and guardian'));
 const contact=el('div',undefined,'v2-profile-grid');
 fields.phone=field(contact,'Phone number','phone',initial.phone,'tel',{max:25});
 const emailField=field(contact,create?'Registration email':'Account email','email',account.email,'email',{required:create,readOnly:!create,max:254});
 fields.guardianName=field(contact,'Parent / guardian name','guardianName',initial.guardianName,'text',{full:true});
 fields.guardianPhone=field(contact,'Parent / guardian phone','guardianPhone',initial.guardianPhone,'tel',{max:25,full:true});
 form.append(contact,el('p','Your contact number is stored for choir use. Changing it here does not change your registered sign-in phone number.','v2-profile-note'));
 const security=makeSection('Account access',[['Member ID',mask(member.memberId)],['System access','Member'],[create?'Registration email (unverified)':'Verified email',account.email]],'v2-security');form.append(security);
 let previewId='',previewEmail='';
 if(create&&adminMode){
  const hint=el('p','Enter a valid registration email to generate the Member ID. It becomes active only after saving.','v2-profile-note');emailField.parentElement.append(hint);
  const values=security.querySelectorAll('dd');values[0].style.overflowWrap='anywhere';values[0].setAttribute('aria-live','polite');
  const syncId=()=>{const mail=emailField.value.trim().toLowerCase();const valid=mail.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)&&mail!=='springofhopechoirbricoss@gmail.com';if(!valid){previewId='';previewEmail='';values[0].textContent='Not assigned';values[2].textContent='Not provided';hint.textContent='Enter a valid registration email to generate the Member ID.';return;}if(mail!==previewEmail||!previewId){previewId='SOH-'+Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();previewEmail=mail;}values[0].textContent=previewId;values[2].textContent=mail;hint.textContent='Member ID generated. Scroll to Account access to view it. Save to activate.';};emailField.addEventListener('input',syncId);emailField.addEventListener('change',syncId);syncId();
 }
 let dialog;
 setupSave(form,async()=>{const p=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value.trim()]));p.photo=photo;if(!validMemberProfile(p,allowNoPhoto))throw{safeMessage:'Complete all required details and use valid phone numbers and dates.'};await onSave(p,emailField.value.trim().toLowerCase(),create?previewId:undefined);if(dialog?.open)dialog.close();},required?'Complete registration':create?'Add member':'Save profile',required?null:()=>dialog?.close());
 if(required){container.append(append(el('section',undefined,'v2-profile-section v2-onboarding'),el('h1','Complete your member profile'),el('p','Your email and Member ID have been verified. Fill in the full registration form to finish setting up your member account.'),form));}
 else dialog=formDialog(create?'Add member':'Edit member profile',form);
}
export function openAdminMemberEditor(ctx){memberEditor(null,{...ctx,adminMode:true,required:false});}
export function mountMemberProfile(container,ctx){
 const {data,approval,account,member}=ctx;
 if(ctx.forceRequired||!validMemberProfile(data)){memberEditor(container,{...ctx,required:true});return;}
 const root=el('div',undefined,'v2-profile root-member-profile personal-profile-v5');
 const verified=data.choirPosition==='Member'||approval?.position===data.choirPosition;
 const position=verified&&data.choirPosition!=='Member'?data.choirPosition:'Choir Member';
 const edit=btn('Edit profile & photo',()=>memberEditor(container,ctx));edit.dataset.memberEdit='1';
 const identity=append(el('div',undefined,'v2-profile-identity'),el('h1',data.fullName),el('p','Member ID: '+mask(member.memberId),'member-id-number'),el('p','Active membership','v2-verified'));
 const head=append(el('section',undefined,'v2-profile-hero personal-profile-hero'),profileAvatar(data.fullName,data.photo,account.photoURL),identity);
 root.append(head);
 const tiles=el('section',undefined,'member-identity-grid');
 const classLabel=String(data.className||'').match(/\((S\.\d)\)/)?.[1]||data.className;
 for(const [label,value,icon] of [['Class',classLabel,'🎓'],['Voice',data.voice,'♪'],['Position',position,'♟']]){
  tiles.append(append(el('div',undefined,'member-identity-tile'),append(el('div',undefined,'member-identity-label'),el('span',icon,'member-identity-icon'),el('span',label)),el('strong',value||'Not set')));
 }root.append(tiles);
 const grid=el('div',undefined,'v2-profile-layout');
 grid.append(makeSection('Personal details',[['Full name',data.fullName],['Username (display only)',data.username],['Sex',data.sex],['Date of birth',formatDate(data.dob)],['Age',ageOf(data.dob)],['Phone',data.phone],['Date joined',formatDate(data.dateJoined)]],'v2-personal'),
 makeSection('Choir membership',[['Class',data.className],['Voice',data.voice],['Requested position',data.choirPosition],['Position status',verified?'Confirmed / member':'Awaiting patron verification']],'v2-membership'));
 root.append(grid);
 const guardian=el('details',undefined,'v2-profile-section v2-guardian personal-guardian');
 guardian.append(append(el('summary'),el('strong','🔒 Guardian information'),el('small','Visible only to you and authorized choir administration.')),makeSection('Guardian details',[['Parent / guardian',data.guardianName],['Guardian phone',data.guardianPhone]],'v2-guardian-inner'));
 root.append(guardian,edit);
 const accountDetails=el('details',undefined,'v2-profile-section personal-account');
 accountDetails.append(el('summary','Account & security'),makeSection('Account details',[['Verified email',account.email],['System access','Member'],['Account status','Active']],'v2-security'));
 root.append(accountDetails);
 const del=el('a','Request account or data deletion','v2-delete-link');del.href='/delete-account/';if(new URLSearchParams(location.search).get('embedded')==='1')del.target='_top';root.append(del);container.append(root);
}
export function mountPatronProfile(container,{account,name,data,onSave,connected=true}){
 const p=data||{},root=el('div',undefined,'v2-profile root-patron-profile');
 const open=()=>{const form=el('form',undefined,'v2-profile-form');let photo=p.photo||'';
 form.append(el('p','Your verified email, Overall Patron position and administrator access cannot be changed in this form.','v2-profile-note'));
 if(connected)form.append(pictureControl(photo,name,account.photoURL,v=>photo=v));
 const g=el('div',undefined,'v2-profile-grid'),full=field(g,'Full name','patronFullName',name,'text',{full:true}),username=field(g,'Display name','patronUsername',p.username,'text',{required:false,max:80}),phone=field(g,'Phone','patronPhone',p.phone,'tel',{required:false,max:25}),occupation=field(g,'Occupation','patronOccupation',p.occupation||'Teacher','text',{max:80}),institution=field(g,'Institution','patronInstitution',p.institution||'Bright Comprehensive Secondary School','text',{full:true,max:150});
 if(!connected)for(const n of [username,phone,occupation,institution])n.disabled=true;
 form.append(g,makeSection('Protected account access',[['Verified email',account.email],['Choir position','Overall Patron'],['System access','Administrator']],'v2-security'));
 let dialog;setupSave(form,async()=>{const next={username:username.value.trim(),phone:phone.value.trim(),occupation:occupation.value.trim(),institution:institution.value.trim(),photo};if(!nameValid(full.value.trim())||(connected&&((next.phone&&!phoneValid(next.phone))||!next.occupation||!next.institution||(photo&&!validPhoto(photo)))))throw{safeMessage:'Enter valid professional information.'};await onSave(full.value.trim(),next);if(dialog?.open)dialog.close();},'Save profile',()=>dialog?.close());dialog=formDialog('Edit Patron Profile',form)};
 root.append(hero(name,p.photo,account.photoURL,'Overall Patron','Administrator',btn('Edit profile & photo',open)));
 const grid=el('div',undefined,'v2-profile-layout');grid.append(makeSection('Professional details',[['Occupation',p.occupation||'Teacher'],['Institution',p.institution||'Bright Comprehensive Secondary School'],['Phone',p.phone],['Display name',p.username||'Not set']],'v2-personal'),makeSection('Account & security',[['Verified email',account.email],['Choir position','Overall Patron'],['System access','Administrator'],['Account status','Active']],'v2-security'));root.append(grid);if(!connected)root.append(el('p','Private profile storage is unavailable. Only the name can be edited currently.','v2-profile-note'));container.append(root);
}
export async function mountPositionReview(container,{readProfiles,readApproval,approve,permitted}){
 const section=append(el('section',undefined,'card v2-position-review'),el('h2','Member profile & position verification'),el('p','Review registered member details. Choir leadership titles do not grant administrator access.'));container.append(section);
 try{const profiles=await readProfiles();if(!profiles.length){section.append(el('p','No completed member profiles yet.'));return}
 for(const row of profiles){const p=row.data;if(!validMemberProfile(p))continue;const approval=await readApproval(row.uid).catch(()=>null),confirmed=p.choirPosition==='Member'||approval?.position===p.choirPosition;
 const details=el('details',undefined,'v2-review-record'),summary=el('summary');summary.append(profileAvatar(p.fullName,p.photo),append(el('span'),el('strong',p.fullName),el('small',p.className+' · '+p.voice+' · '+p.choirPosition)),badge(confirmed?'Confirmed':'Pending review',confirmed?'active':'access'));details.append(summary,makeSection('Private member record',[['Full name',p.fullName],['Class',p.className],['Voice',p.voice],['Sex',p.sex],['Date of birth',formatDate(p.dob)],['Phone',p.phone],['Username',p.username],['Parent / guardian',p.guardianName],['Guardian phone',p.guardianPhone],['Date joined',formatDate(p.dateJoined)]]));
 if(!confirmed){const action=btn('Confirm '+p.choirPosition,async()=>{action.disabled=true;try{if(!await permitted())throw Error('denied');if(!confirm('Confirm '+p.fullName+' as '+p.choirPosition+'?'))return;await approve(row.uid,p.choirPosition);details.querySelector('.v2-profile-badge').textContent='Confirmed';action.remove()}catch{action.textContent='Could not verify — retry'}finally{action.disabled=false}});details.append(action)}
 section.append(details);}
 }catch{section.append(el('p','Completed member profiles are unavailable. Check the private database connection.'));}
}

