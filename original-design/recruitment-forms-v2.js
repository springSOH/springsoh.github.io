const SOH_ENDPOINT="https://script.google.com/macros/s/AKfycbxZuOWV2wokWlPpCDa-ZBYJFneuabtfKv1f8NRNqEQarqRQb96wgCn98iRkVnU0529moA/exec";
const sohId=()=>crypto.randomUUID?.()||[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,"0")).join("");
function sohPost(data,timeout=35000){
 return new Promise((resolve,reject)=>{
  const nonce=sohId(),f=document.createElement("iframe"),form=document.createElement("form"),field=document.createElement("input");
  f.hidden=true;f.name="soh-response-"+nonce;f.title="Private application service";form.hidden=true;form.method="POST";form.action=SOH_ENDPOINT;form.target=f.name;
  field.type="hidden";field.name="payload";field.value=JSON.stringify({...data,responseNonce:nonce,protocol:2});form.append(field);
  let timer;const clean=()=>{clearTimeout(timer);window.removeEventListener("message",receive);f.remove();form.remove();};
  function receive(e){if(!/^https:\/\/(?:script\.google\.com|script\.googleusercontent\.com|[a-z0-9-]+-script\.googleusercontent\.com|[a-z0-9-]+\.script\.googleusercontent\.com)$/i.test(e.origin))return;const r=e.data;if(!r||r.type!=="BRICOSS_ADMISSIONS_RESPONSE"||r.protocol!==2||r.nonce!==nonce||r.action!==data.action||typeof r.ok!=="boolean")return;clean();r.ok?resolve(r):reject(new Error(r.message||"The request could not be confirmed."));}
  window.addEventListener("message",receive);timer=setTimeout(()=>{clean();reject(Object.assign(new Error(window.SOH_NATIVE_JOIN?"We could not confirm the connection yet. Your details remain here. This is not a decision on your application. Please try again or contact the choir office.":"The application service did not respond. Please try again; your details remain on this page."),{unconfirmed:true}));},timeout);
  document.body.append(f,form);try{HTMLFormElement.prototype.submit.call(form);}catch(e){clean();reject(e);}
 });
}
let sohHealthConfirmed=0;
async function sohHealth(){if(window.SOH_NATIVE_JOIN&&Date.now()-sohHealthConfirmed<120000)return;const r=await sohPost({action:"choirHealth"});if(r.integrationVersion!=="3")throw new Error("The application service is not yet ready.");sohHealthConfirmed=Date.now();}
/* Confirmed status reports; never display applicant details returned by a lookup. */
const sohReportEscape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sohReferencePattern=/^SOH-JOIN-\d{8}-[A-F0-9]{20}$/;
function sohStatusInfo(status){
 const statuses={
  'Received':{label:'Received — awaiting review',title:'Your application has been received',message:'The choir office has received your application. The leadership will review your details and confirm school eligibility before making a decision.',next:'No action is required at this time. Please check back for updates.',tone:'pending',step:0},
  'Under review':{label:'Under review',title:'Your application is under review',message:'The choir leadership is assessing your membership application.',next:'Please wait for an update. The choir office may contact you if further information is needed.',tone:'pending',step:1},
  'More information required':{label:'More information required',title:'Further information is needed',message:'The choir leadership requires more information before a decision can be made.',next:'Contact the choir office using the link below and quote your application reference.',tone:'pending',step:1},
  'Accepted':{label:'Accepted',title:'Your choir application has been accepted',message:'The choir leadership has approved your application for membership.',next:'Contact the choir office for your next steps, including rehearsal and membership instructions.',tone:'success',step:2},
  'Not approved':{label:'Not approved',title:'A membership decision has been made',message:'Your choir application has not been approved.',next:'Contact the choir office if you need clarification about the decision.',tone:'neutral',step:2}
 };return statuses[status]||{label:'Status being processed',title:'Your application status is being processed',message:'A confirmed status is not available at the moment.',next:'Please check again later or contact the choir office.',tone:'neutral',step:-1};
}
function sohReportDate(ref){
 if(!sohReferencePattern.test(ref))return '';
 const m=ref.match(/^SOH-JOIN-(\d{4})(\d{2})(\d{2})-/);
 const date=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));
 return isNaN(date.getTime())?'':date.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
}
function sohReceipt(host,r,phone){
 const e=sohReportEscape,info=sohStatusInfo(r.status);
 host.innerHTML='<div class="soh-report-receipt"><div class="soh-report-brand"><img src="assets/logo.webp" alt="Spring of Hope Choir logo"><div><strong>SPRING OF HOPE CHOIR BRICOSS</strong><span>Ready to Serve</span></div></div><div class="soh-report-body"><div class="soh-report-icon" aria-hidden="true">✓</div><h2 tabindex="-1">Application submitted successfully!</h2><p class="soh-report-intro">Thank you for applying to join Spring of Hope Choir BRICOSS. Your application has been received by the choir office for review.</p><div class="soh-report-details"><div class="soh-report-reference"><div><span class="soh-report-label">APPLICATION REFERENCE NUMBER</span><strong>'+e(r.reference)+'</strong></div><button type="button" class="soh-report-copy">Copy reference</button></div><div><span class="soh-report-label">REGISTERED PHONE NUMBER</span><strong>'+e(phone)+'</strong></div><div class="soh-report-status-row"><span class="soh-report-label">APPLICATION STATUS</span><span class="soh-report-pill '+info.tone+'">'+e(info.label)+'</span></div></div><p>Please keep your reference number and registered phone number. You will need both to track your choir application.</p><div class="soh-report-advice">Successful submission does not guarantee membership. The choir leadership will review your application and confirm school eligibility before making a decision.</div><a class="soh-report-action" href="application-track.html">Track my application</a><a class="soh-report-home" href="index.html">Return to homepage</a></div></div>';
 if(window.SOH_NATIVE_JOIN?.screen==='apply')window.SOH_NATIVE_JOIN.receipt(host,r.reference,info);
 const heading=host.querySelector('h2');heading.focus({preventScroll:true});heading.scrollIntoView({block:'center',behavior:'smooth'});
 const copy=host.querySelector('.soh-report-copy');copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(r.reference);copy.textContent='Copied';}catch(_){const range=document.createRange();range.selectNodeContents(host.querySelector('.soh-report-reference strong'));const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);copy.textContent='Select and copy';}});
 document.querySelectorAll('#joinStepper [data-step]').forEach(x=>{x.classList.remove('active');x.classList.add('done');});
}
function sohTimeline(step){
 document.querySelectorAll('.rec-timeline li').forEach((li,i)=>{
  li.classList.toggle('soh-timeline-complete',step>=0&&i<step);
  li.classList.toggle('soh-timeline-current',i===step);
  if(i===step)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');
 });
}
function sohTrackingReport(out,r){
 if(!sohReferencePattern.test(r.reference||''))throw new Error('The application reference could not be confirmed. Please try again.');
 const e=sohReportEscape,info=sohStatusInfo(r.status),date=sohReportDate(r.reference);
 out.className='soh-report-tracking';
 out.innerHTML='<div class="soh-report-result-head"><span class="soh-report-pill '+info.tone+'">'+e(info.label)+'</span><h3>'+e(info.title)+'</h3><p>'+e(info.message)+'</p></div><div class="soh-report-details"><div><span class="soh-report-label">APPLICATION REFERENCE</span><strong>'+e(r.reference)+'</strong></div>'+(date?'<div><span class="soh-report-label">SUBMISSION DATE</span><strong>'+e(date)+'</strong></div>':'')+'</div><div class="soh-report-next"><strong>What happens next?</strong><p>'+e(info.next)+'</p><a href="mailto:springofhopechoirbricoss@gmail.com">Contact the choir office</a></div>';
 sohTimeline(info.step);
}

(()=>{
'use strict';
const host=document.getElementById('joinFlow'); if(!host)return;
const agePolicy={min:11,max:20,outside:'review'};
const joinPolicy={requiresBricoss:true,schoolUrl:'https://brightcompss.github.io/admissions.html'};
const state={step:1,fullName:'',age:'',gender:'',currentSchool:'',classLevel:'',district:'',phone:'',whatsapp:'',email:'',isBricoss:'',willingBricoss:'',guardianName:'',guardianPhone:'',musicInterest:'',reason:'',commitment:false,mission:false,truthful:false,schoolApplicationReference:'',schoolApplicantPhone:'',schoolVerified:false,schoolStatus:''};
let formRequirements={};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stepper=()=>document.querySelectorAll('#joinStepper [data-step]').forEach(x=>{const n=Number(x.dataset.step);x.classList.toggle('active',n===state.step);x.classList.toggle('done',n<state.step)});
const req=(key,def='required')=>String(formRequirements?.join_choir?.[key]||def);
const visible=(key,def='required')=>req(key,def)!=='hidden';
const isRequired=(key,def='required')=>req(key,def)==='required';
const star=(key,def='required')=>isRequired(key,def)?' *':'';
const attr=(key,def='required')=>isRequired(key,def)?' required':'';
function fld(key,label,control,def='required',cls=''){if(!visible(key,def))return'';return `<label class="${cls}">${label}${star(key,def)}${control.replace('@@REQ@@',attr(key,def))}</label>`}
function read(form){new FormData(form).forEach((v,k)=>{if(Object.prototype.hasOwnProperty.call(state,k))state[k]=v==='on'?true:v;})}
const AUD_KEY='soh-audition-2027-journey';
let receipt=null;try{receipt=JSON.parse(sessionStorage.getItem(AUD_KEY)||'null')}catch{}
const auditionMode=new URLSearchParams(location.search).get('audition')==='2027'||(!!receipt&&location.hash.includes('sohReturn'));
const AUD_APP_KEY='soh-audition-app-return-v1';
let auditionApp=false;if(auditionMode){const q=new URLSearchParams(location.search),inApp=location.pathname==='/app-join.html'||q.get('from')==='app';try{if(inApp){auditionApp=true;sessionStorage.setItem(AUD_APP_KEY,String(Date.now()+7200000))}else if(location.hash.includes('sohReturn')){auditionApp=Number(sessionStorage.getItem(AUD_APP_KEY))>Date.now()}else{sessionStorage.removeItem(AUD_APP_KEY)}}catch{auditionApp=inApp;}}
const auditionReturn=auditionApp?'app-auditions.html':'auditions.html';
const JOURNEY_KEY=auditionMode?'soh-audition-application-journey-v3':'soh-application-journey-v3';
const auditionData=()=>import(new URL('original-design/auditions-data.mjs?v=1',location.href));
const auditionUI=()=>import(new URL('original-design/auditions-ui.mjs?v=7',location.href));
async function auditionLink(kind,ref,status){if(!auditionMode||!receipt||!ref)return true;try{const m=await auditionData();await m.linkAudition(receipt,kind,ref,status);return true}catch{return false}}
async function registerNew(form){if(receipt)return receipt;const m=await auditionData();receipt=await m.registerAudition({...state,sex:state.gender,guardianRelationship:'',consent:form.querySelector('[name=auditionConsent]').checked},'New');try{sessionStorage.setItem(AUD_KEY,JSON.stringify(receipt))}catch{}return receipt}

let journeyId=sohId(),submissionId=sohId(),busy=false;
function saveJourney(){if(state.step===1)return;try{sessionStorage.setItem(JOURNEY_KEY,JSON.stringify({state,journeyId,submissionId,expires:Date.now()+7200000}));}catch(_){}}
function restoreJourney(){try{const d=JSON.parse(sessionStorage.getItem(JOURNEY_KEY)||'null');if(d&&d.expires>Date.now()&&d.state&&d.state.step>=1&&d.state.step<=5){for(const key of Object.keys(state))if(Object.prototype.hasOwnProperty.call(d.state,key))state[key]=d.state[key];journeyId=d.journeyId;submissionId=d.submissionId;}else sessionStorage.removeItem(JOURNEY_KEY);}catch(_){}}
function showMsg(el,message,error=false){el.className='soh87-note'+(error?' error':'');el.textContent=message;}
function stateFields(){const out={};for(const k of ['fullName','age','gender','currentSchool','classLevel','district','phone','whatsapp','email','guardianName','guardianPhone'])out[k]=state[k];return out;}
async function startSchoolTransfer(f,msg){
 if(busy)return;
 if(!f.querySelector('[name=transferConsent]').checked){showMsg(msg,'Please confirm permission to share your basic details with BRICOSS.',true);return;}
 const btn=f.querySelector('[type=submit]');busy=true;btn.disabled=true;btn.textContent='Opening school admission…';showMsg(msg,'Connecting securely to BRICOSS…');
 try{await sohHealth();saveJourney();if(!sessionStorage.getItem(JOURNEY_KEY))throw new Error('Please allow this tab to save the temporary application before continuing.');const r=await sohPost({action:'handoffStart',...stateFields(),journeyId,transferConsent:true});if(!/^[a-f0-9]{64}$/.test(r.token||''))throw new Error('The school transfer was not confirmed.');const schoolLink=joinPolicy.schoolUrl+'?from=soh#soh='+r.token;if(window.SOH_NATIVE_JOIN?.screen==='apply')window.SOH_NATIVE_JOIN.schoolHandoff(schoolLink,msg);else location.assign(schoolLink);}
 catch(e){showMsg(msg,e.message,!e.unconfirmed);}finally{busy=false;btn.disabled=false;btn.textContent='Continue';}
}
async function schoolLookup(ref,phone,msg){
 if(busy)return false;busy=true;showMsg(msg,'Checking school application…');
 try{await sohHealth();const r=await sohPost({action:'choirSchoolStatus',reference:ref,phone});state.schoolApplicationReference=r.reference;state.schoolApplicantPhone=phone;state.schoolVerified=r.status==='Admission offered';state.schoolStatus=r.status;saveJourney();const linked=await auditionLink('school',r.reference,r.status);showMsg(msg,'School application: '+r.status+'. '+(state.schoolVerified?'You may submit the choir application.':'Final choir submission awaits an admission offer.')+(!linked?' The audition link could not be saved. Keep your school reference.':''));return true;}
 catch(e){state.schoolVerified=false;showMsg(msg,e.message,!e.unconfirmed);return false;}finally{busy=false;}
}
async function resumeSchool(){
 const token=new URLSearchParams(location.hash.slice(1)).get('sohReturn');if(!token)return;
 const msg=document.createElement('div');msg.className='soh87-note';msg.textContent='Restoring your choir application…';host.prepend(msg);if(!state.fullName||!state.phone){showMsg(msg,'Your previous choir draft is no longer available. Re-enter your details and verify your existing BRICOSS application at Step 2.',true);history.replaceState(null,'',location.pathname+location.search);return;}
 try{await sohHealth();const r=await sohPost({action:'handoffReturn',token,journeyId});state.schoolApplicationReference=r.reference;state.schoolApplicantPhone=r.phone;state.schoolStatus=r.status;state.schoolVerified=r.status==='Admission offered';state.step=3;await auditionLink('school',r.reference,r.status);const clean=new URL(location.href);clean.hash='';if(auditionMode){clean.searchParams.set('audition','2027');if(auditionApp){clean.searchParams.set('from','app');if(clean.pathname==='/app-join.html')clean.searchParams.set('screen','apply');}}history.replaceState(null,'',clean.pathname+clean.search);render();}
 catch(e){showMsg(msg,e.message+' You can resume at School Eligibility with your school reference and phone number.',!e.unconfirmed);}
}

function render(){saveJourney();stepper();if(window.SOH_NATIVE_JOIN?.screen==='apply')window.scrollTo({top:0,behavior:'instant'});if(state.step===1)return personal();if(state.step===2)return eligibility();if(state.step===3)return choir();if(state.step===4)return commitment();if(state.step===5)return review();}
function personal(){host.dataset.sohEditKey='joinApplication.step1';host.innerHTML=`<h2>Tell us about yourself</h2><p>Start with your basic details. If you need school admission, the application will pause until the school confirms your admission before final choir submission.</p><form id="s1"><div class="soh87-grid">
${fld('fullName','Full Name',`<input name="fullName" value="${esc(state.fullName)}"@@REQ@@>`)}
${fld('age','Age',`<input type="number" min="1" max="100" name="age" value="${esc(state.age)}"@@REQ@@>`)}
${fld('gender','Gender',`<select name="gender"@@REQ@@><option value="">Select</option>${['Female','Male','Prefer not to say'].map(v=>`<option ${state.gender===v?'selected':''}>${v}</option>`).join('')}</select>`)}
${fld('currentSchool','Current School',`<input name="currentSchool" value="${esc(state.currentSchool)}"@@REQ@@>`)}
${fld('classLevel','Current Class / Level',`<input name="classLevel" value="${esc(state.classLevel)}" placeholder="e.g. S2"@@REQ@@>`)}
${fld('district','District / Area',`<input name="district" value="${esc(state.district)}"@@REQ@@>`)}
${fld('phone','Phone Number',`<input type="tel" name="phone" value="${esc(state.phone)}"@@REQ@@>`)}
${fld('whatsapp','WhatsApp Number',`<input type="tel" name="whatsapp" value="${esc(state.whatsapp)}"@@REQ@@>`,'optional')}
${fld('email','Email Address',`<input type="email" name="email" value="${esc(state.email)}"@@REQ@@>`,'optional','wide')}
${fld('guardianName','Parent / Guardian Name',`<input name="guardianName" value="${esc(state.guardianName)}"@@REQ@@>`)}
${fld('guardianPhone','Parent / Guardian Contact',`<input type="tel" name="guardianPhone" value="${esc(state.guardianPhone)}"@@REQ@@>`)}
</div>${auditionMode&&!receipt?`<div class="soh87-note"><strong>2027 Grand Auditions</strong><p>Auditions are open to students entering S.1, S.2, S.3 or S.5 in 2027.</p><p>When you continue, your audition registration will be submitted first and you will receive a tracking ID. Your school and choir applications will follow.</p><label class="soh87-check"><input type="checkbox" name="auditionConsent" required><span>I have parent or guardian permission to submit these details privately to the choir administration for auditions and follow-up.</span></label></div>`:''}<div id="auditionRegistrationMessage" role="status"></div><p style="font-size:12px">Your answers stay temporarily in this browser tab. Keep the tab open during school admission. They are sent only when you choose to transfer or submit.</p><div class="soh87-note">Applicants should generally be between ${agePolicy.min} and ${agePolicy.max} years of age. Applicants outside that range ${agePolicy.outside==='reject'?'cannot continue with the application.':'may still submit, but their application will require Patron review.'}</div><div class="soh87-actions"><button class="soh87-btn primary" type="submit">Continue</button></div></form>`;host.querySelector('#s1').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget;read(f);if(!auditionMode||receipt){state.step=2;render();return}if(busy)return;busy=true;const b=f.querySelector('[type=submit]'),msg=host.querySelector('#auditionRegistrationMessage');b.disabled=true;showMsg(msg,'Registering for auditions…');try{const r=await registerNew(f);state.step=2;render();const ui=await auditionUI();ui.showReceipt(r,{next:true})}catch(err){showMsg(msg,err.code?'Could not confirm the audition registration. Please retry.':err.message,true)}finally{busy=false;b.disabled=false}}}
function eligibility(){if(joinPolicy.requiresBricoss===false){state.step=3;render();return}host.dataset.sohEditKey='joinApplication.step2';host.innerHTML=`<h2>School eligibility</h2><p>Spring of Hope Choir BRICOSS is based at Bright Comprehensive Secondary School, Maddu, Gomba.</p><form id="s2"><div class="soh87-question"><h3>Are you currently a student at Bright Comprehensive Secondary School (BRICOSS)?</h3><div class="soh87-choices"><label class="soh87-choice"><input type="radio" name="isBricoss" value="yes" ${state.isBricoss==='yes'?'checked':''} required> Yes</label><label class="soh87-choice"><input type="radio" name="isBricoss" value="no" ${state.isBricoss==='no'?'checked':''} required> No</label></div></div><div id="willingWrap" class="soh87-question" ${state.isBricoss==='no'?'':'hidden'}><h3>Are you willing to apply to join Bright Comprehensive Secondary School as a student?</h3><div class="soh87-choices"><label class="soh87-choice"><input type="radio" name="willingBricoss" value="yes" ${state.willingBricoss==='yes'?'checked':''}> Yes</label><label class="soh87-choice"><input type="radio" name="willingBricoss" value="no" ${state.willingBricoss==='no'?'checked':''}> No</label></div></div><div id="transferChoice" hidden class="soh87-note"><strong>School admission</strong><p>Continue to BRICOSS. Your basic and guardian details will be transferred securely so you do not need to enter them again.</p><label class="soh87-check"><input type="checkbox" name="transferConsent"><span>I have permission to share these details with the BRICOSS Admissions Office.</span></label><details style="margin-top:12px"><summary>Already submitted a BRICOSS application?</summary><label>School application reference<input name="existingRef" placeholder="BRICOSS-…" autocomplete="off"></label><label>Registered phone number<input name="existingPhone" type="tel"></label><button class="soh87-btn ghost" type="button" id="existingSchool">Verify and continue</button></details></div><div id="eligibilityMessage" role="status"></div><div class="soh87-actions"><button class="soh87-btn ghost" type="button" id="back">Back</button><button class="soh87-btn primary" type="submit">Continue</button></div></form>`;
const f=host.querySelector('#s2'),wrap=host.querySelector('#willingWrap'),msg=host.querySelector('#eligibilityMessage'),transfer=host.querySelector('#transferChoice');
function syncTransfer(){transfer.hidden=!(f.querySelector('[name=isBricoss]:checked')?.value==='no'&&f.querySelector('[name=willingBricoss]:checked')?.value==='yes');}
f.addEventListener('change',syncTransfer);syncTransfer();host.querySelector('#existingSchool').onclick=async()=>{read(f);const ref=f.elements.existingRef.value.trim().toUpperCase(),phone=f.elements.existingPhone.value.trim();if(await schoolLookup(ref,phone,msg)){state.step=3;render();}};
f.querySelectorAll('[name=isBricoss]').forEach(r=>r.onchange=()=>{wrap.hidden=r.value!=='no'||!r.checked;if(r.checked&&r.value==='yes'){f.querySelectorAll('[name=willingBricoss]').forEach(x=>x.checked=false);msg.innerHTML=''}});host.querySelector('#back').onclick=()=>{state.step=1;render()};f.onsubmit=e=>{e.preventDefault();read(f);if(state.isBricoss==='yes'){state.currentSchool='Bright Comprehensive Secondary School';state.schoolApplicationReference='';state.schoolApplicantPhone='';state.schoolVerified=false;state.schoolStatus='';state.step=3;render();return}if(!state.willingBricoss){msg.innerHTML='<div class="soh87-note error">Please tell us whether you are willing to apply to Bright Comprehensive Secondary School.</div>';return}if(state.willingBricoss==='yes'&&state.schoolApplicationReference){state.step=3;render();return}if(state.willingBricoss==='no'){host.innerHTML=`<div class="soh87-success"><div class="icon">ℹ️</div><h2>Choir application cannot continue</h2><p>Spring of Hope Choir is a choir of Bright Comprehensive Secondary School. You need to be a BRICOSS student to be eligible to become part of the choir.</p><p>If you are not willing to apply to join the school, the choir application cannot continue at this time.</p><div class="soh87-actions" style="justify-content:center"><a class="soh87-btn ghost" href="${window.SOH_NATIVE_JOIN?.screen==='apply'?window.SOH_NATIVE_JOIN.route('intro'):'join.html'}">Return to Join Choir</a></div></div>`;return}
startSchoolTransfer(f,msg);}}
function choir(){host.dataset.sohEditKey='joinApplication.step3';host.innerHTML=`<h2>Choir details</h2><p>Tell us how you would like to participate musically and why you want to join the choir.</p>${state.schoolApplicationReference&&!state.schoolVerified?`<div class="soh87-note"><strong>BRICOSS school application submitted.</strong> Reference: <strong>${esc(state.schoolApplicationReference)}</strong>. You may continue filling the choir form now; final submission will wait until your school admission is confirmed. <button type="button" class="soh87-btn ghost" id="schoolRefresh">Check school status</button><div id="schoolStatusMessage" role="status"></div>.</div>`:''}<form id="s3"><div class="soh87-grid">
${fld('musicInterest','Musical Role / Interest',`<select name="musicInterest"@@REQ@@><option value="">Select one</option>${['Soprano','Alto','Tenor','Bass','Instrumentalist','Not sure yet'].map(v=>`<option ${state.musicInterest===v?'selected':''}>${v}</option>`).join('')}</select>`,'required','wide')}
${fld('reason','Why do you want to join Spring of Hope Choir?',`<textarea name="reason" rows="5"@@REQ@@>${esc(state.reason)}</textarea>`,'required','wide')}
</div><div class="soh87-actions"><button class="soh87-btn ghost" type="button" id="back">Back</button><button class="soh87-btn primary" type="submit">Continue</button></div></form>`;host.querySelector('#back').onclick=()=>{state.step=2;render()};const refresh=host.querySelector('#schoolRefresh');if(refresh)refresh.onclick=()=>schoolLookup(state.schoolApplicationReference,state.schoolApplicantPhone,host.querySelector('#schoolStatusMessage'));host.querySelector('#s3').onsubmit=e=>{e.preventDefault();read(e.currentTarget);state.step=4;render()}}
function commitment(){host.dataset.sohEditKey='joinApplication.step4';const check=(key,text)=>visible(key,'required')?`<label class="soh87-check"><input type="checkbox" name="${key}" ${state[key]?'checked':''}${attr(key,'required')}><span>${text}${star(key,'required')}</span></label>`:'';host.innerHTML=`<h2>Commitment and mission</h2><p>Membership involves more than singing. Please confirm that you understand the responsibilities and ministry identity of the choir.</p><form id="s4"><div class="soh87-checks">${check('commitment','I am ready to participate responsibly in rehearsals, performances, ministry activities and my school responsibilities.')}${check('mission','I understand and respect the Christian mission of Spring of Hope Choir and its commitment to gospel ministry.')}${check('truthful','I confirm that the information I have provided is correct to the best of my knowledge.')}</div><div class="soh87-actions"><button class="soh87-btn ghost" type="button" id="back">Back</button><button class="soh87-btn primary" type="submit">Review Application</button></div></form>`;host.querySelector('#back').onclick=()=>{state.step=3;render()};host.querySelector('#s4').onsubmit=e=>{e.preventDefault();read(e.currentTarget);state.step=5;render()}}
function review(){host.dataset.sohEditKey='joinApplication.step5';const age=Number(state.age),outside=age<agePolicy.min||age>agePolicy.max,ageNote=outside?(agePolicy.outside==='reject'?`<div class="soh87-note error">The current eligible age range is ${agePolicy.min}–${agePolicy.max}. This application cannot be submitted under the current age policy.</div>`:`<div class="soh87-note">Your age is outside the general ${agePolicy.min}–${agePolicy.max} range, so the Patron will review this application as an age exception.</div>`):'';host.innerHTML=`<h2>Review your application</h2><p>Check your information before submitting. You can still go back and make corrections.</p><div class="soh87-summary">${[['Full Name',state.fullName],['Age / Gender',`${state.age} · ${state.gender}`],['School / Class',`${state.currentSchool} · ${state.classLevel}`],['District / Area',state.district],['Phone',state.phone],['WhatsApp',state.whatsapp||'Not provided'],['Email',state.email||'Not provided'],['Parent / Guardian',`${state.guardianName} · ${state.guardianPhone}`],['Musical Interest',state.musicInterest],['Why I want to join',state.reason]].map(([a,b],i)=>`<div class="${i===9?'wide':''}"><span>${esc(a)}</span><strong>${esc(b)}</strong></div>`).join('')}</div>${ageNote}${state.schoolApplicationReference&&!state.schoolVerified?`<div class="soh87-note">Your BRICOSS application (${esc(state.schoolApplicationReference)}) is awaiting confirmation. Your choir answers are saved; you may submit the choir application only once school admission is confirmed.</div>`:''}<label class="soh87-check"><input type="checkbox" id="choirConsent"><span>I have permission to send my application and guardian contact details to the official Spring of Hope Choir BRICOSS inbox. School academic documents are not shared.</span></label><div id="submitMsg" role="status"></div><div class="soh87-actions"><button class="soh87-btn ghost" type="button" id="back">Back</button><button class="soh87-btn gold" type="button" id="submit">Submit Application</button></div>`;host.querySelector('#back').onclick=()=>{state.step=4;render()};const sb=host.querySelector('#submit');if(outside&&agePolicy.outside==='reject'){sb.disabled=true;sb.title=`Eligible age is ${agePolicy.min}-${agePolicy.max}`;}else sb.onclick=submit}
async function submit(){
 if(busy)return;const msg=host.querySelector('#submitMsg'),btn=host.querySelector('#submit');
 if(!host.querySelector('#choirConsent').checked){showMsg(msg,'Please confirm consent before submitting.',true);return;}
 busy=true;btn.disabled=true;btn.textContent='Submitting application…';showMsg(msg,'Connecting to the official choir application service…');
 try{
  await sohHealth();
  if(state.isBricoss!=='yes'){
   const r=await sohPost({action:'choirSchoolStatus',reference:state.schoolApplicationReference,phone:state.schoolApplicantPhone});
   state.schoolStatus=r.status;state.schoolVerified=r.status==='Admission offered';saveJourney();await auditionLink('school',r.reference,r.status);
   if(!state.schoolVerified)throw new Error('School application: '+r.status+'. Final choir submission is available after the school records an admission offer.');
  }
  const r=await sohPost({action:'choirSubmit',...stateFields(),isBricoss:state.isBricoss,schoolApplicationReference:state.schoolApplicationReference,schoolApplicantPhone:state.schoolApplicantPhone,musicInterest:state.musicInterest,reason:state.reason,commitment:state.commitment,mission:state.mission,truthful:state.truthful,choirConsent:true,requestId:submissionId},120000);
  if(!/^SOH-JOIN-\d{8}-[A-F0-9]{20}$/.test(r.reference||''))throw new Error('The choir application receipt could not be confirmed. Contact the choir before creating a new application.');
  const phone=state.phone;try{sessionStorage.removeItem(JOURNEY_KEY);}catch(_){}
  sohReceipt(host,r,phone);
  if(auditionMode){const back=host.querySelector('.soh-report-home');if(back){back.href=auditionReturn;back.textContent='Back to Auditions';}}
  if(auditionMode&&receipt){const ok=await auditionLink('choir',r.reference,'Submitted');try{const ui=await auditionUI();ui.showReceipt(receipt,{final:true,returnTo:auditionReturn,choirReference:r.reference,warning:ok?'':'The choir application succeeded, but its audition link could not be confirmed. Keep both references so administration can match them.'});}catch{}try{sessionStorage.removeItem(AUD_KEY);sessionStorage.removeItem(AUD_APP_KEY)}catch{}}

 }catch(e){showMsg(msg,e.message,!e.unconfirmed);}finally{busy=false;btn.disabled=false;btn.textContent='Submit Application';}
}
restoreJourney();
render();
resumeSchool();
})();
(function(){
 const form=document.getElementById('v70AppTrackForm');if(!form)return;
 const out=document.getElementById('v70AppResult'),btn=form.querySelector('button[type=submit]'),
 ref=form.elements.reference,phone=form.elements.phone;
 function reset(){out.replaceChildren();out.className='';sohTimeline(-1);ref.setCustomValidity('');phone.setCustomValidity('');}
 ref.addEventListener('input',reset);phone.addEventListener('input',reset);
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(btn.disabled)return;
  const code=ref.value.trim().toUpperCase(),number=phone.value.trim(),digits=number.replace(/\D/g,'');
  if(!sohReferencePattern.test(code)){ref.setCustomValidity('Enter the full SOH-JOIN application reference from your receipt.');ref.reportValidity();return;}
  if(!/^[+\d\s()-]+$/.test(number)||digits.length<7||digits.length>15){phone.setCustomValidity('Enter the registered phone number, for example a 10-digit Ugandan number.');phone.reportValidity();return;}
  btn.disabled=true;ref.disabled=true;phone.disabled=true;btn.textContent='Checking status…';out.className='soh-report-loading';out.textContent='Checking your application securely…';sohTimeline(-1);
  try{await sohHealth();const r=await sohPost({action:'choirTrack',reference:code,phone:number});if(r.reference!==code)throw new Error('The application reference could not be confirmed. Please try again.');sohTrackingReport(out,r);}
  catch(error){out.textContent=error.message;out.className=error.unconfirmed&&window.SOH_NATIVE_JOIN?'soh87-note':'soh-report-error';sohTimeline(-1);}
  finally{btn.disabled=false;ref.disabled=false;phone.disabled=false;btn.textContent='Check Status →';}
 });
})();

