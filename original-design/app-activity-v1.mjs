// Shared app activity. Counts are never merged with old browser-local totals.
const config={apiKey:"AIzaSyC-7B3C9pLWCSuhU8EFfwQrIF-OgUV3dTU",authDomain:"spring-of-hope-choir.firebaseapp.com",projectId:"spring-of-hope-choir",storageBucket:"spring-of-hope-choir.firebasestorage.app",messagingSenderId:"399970590055",appId:"1:399970590055:web:c202f2958a98ec51eae3c2"};
const sdk='https://www.gstatic.com/firebasejs/13.4.0/';
const downloadKinds=['googlePlayClicks','officialApkClicks','androidFirstOpens','pwaFirstOpens'];
const shareKinds=['appShares','sharedLinkVisits','sharedLinkDownloads'];
export const kinds=[...downloadKinds,...shareKinds];
const cooldowns={googlePlayClicks:10000,officialApkClicks:10000,appShares:60000};
const fmt=new Intl.NumberFormat('en-UG');
let contextPromise,guestPromise;
const installs=new Map();
function context(){
 if(!contextPromise)contextPromise=Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-auth.js'),import(sdk+'firebase-firestore.js')]).then(async ([A,U,F])=>{
  const app=A.getApps().find(a=>a.name==='soh-public-metrics')||A.initializeApp(config,'soh-public-metrics');
  const auth=U.getAuth(app),db=F.getFirestore(app);await auth.authStateReady();return {U,F,auth,db};
 }).catch(e=>{contextPromise=null;throw e});
 return contextPromise;
}
async function guest(c){
 if(c.auth.currentUser?.isAnonymous)return c.auth.currentUser;
 if(c.auth.currentUser)throw Error('Anonymous activity authentication unavailable');
 if(!guestPromise)guestPromise=c.U.signInAnonymously(c.auth).then(r=>r.user).finally(()=>guestPromise=null);
 return guestPromise;
}
const count=s=>{if(!s.exists())return 0;const n=s.data().count;if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid activity total');return n};
const ref=(c,k)=>c.F.doc(c.db,'appActivityV1',k);
export async function readAppActivity(){
 const c=await context(),docs=await Promise.all(kinds.map(k=>c.F.getDocFromServer(ref(c,k))));
 return Object.fromEntries(kinds.map((k,i)=>[k,count(docs[i])]));
}
export async function recordAppActivity(k){
 if(!kinds.includes(k))throw Error('Invalid activity kind');
 const c=await context(),u=await guest(c),metric=ref(c,k),action=c.F.doc(metric,'visitors',u.uid);
 return c.F.runTransaction(c.db,async tx=>{
  const [m,a]=await Promise.all([tx.get(metric),tx.get(action)]);
  if(a.exists()&&(!cooldowns[k]||Date.now()-(a.data().at?.toMillis()||0)<cooldowns[k]))return false;
  tx.set(metric,{count:count(m)+1});tx.set(action,{at:c.F.serverTimestamp()});return true;
 });
}
let shareWatch;
export function mountAppShareCount(){
 if(shareWatch||!document.querySelector('[data-soh-app-share-count]'))return;
 shareWatch=context().then(c=>c.F.onSnapshot(ref(c,'appShares'),{includeMetadataChanges:true},snap=>{
  if(snap.metadata.fromCache)return;
  const n=count(snap);
  document.querySelectorAll('[data-soh-app-share-count]').forEach(el=>{el.textContent=fmt.format(n);el.title='Recorded share actions across all devices';});
 },()=>{document.querySelectorAll('[data-soh-app-share-count]').forEach(el=>el.title='Shared total temporarily unavailable')})).catch(()=>{shareWatch=null});
}
export function prepareAppShare(){return context().then(guest).catch(()=>{});}
export function trackAppInstall(kind){
 if(!['androidFirstOpens','pwaFirstOpens'].includes(kind))return;
 const key='soh_app_activity_recorded_v1_'+kind;
 try{if(localStorage.getItem(key)==='1')return}catch{}
 if(installs.has(kind))return installs.get(kind);
 const job=recordAppActivity(kind).then(()=>{try{localStorage.setItem(key,'1')}catch{}},()=>{}).finally(()=>installs.delete(kind));
 installs.set(kind,job);return job;
}
export function installTracking(){
 if(window.top!==window)return;
 const native=/SOHNative\//i.test(navigator.userAgent);
 const pwa=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 if(native)trackAppInstall('androidFirstOpens');
 else if(pwa)trackAppInstall('pwaFirstOpens');
 if(!native)window.addEventListener('appinstalled',()=>trackAppInstall('pwaFirstOpens'),{once:true});
 window.addEventListener('online',()=>{if(native)trackAppInstall('androidFirstOpens');else if(pwa)trackAppInstall('pwaFirstOpens')});
}
export function mountDownloadStats(){
 const status=document.getElementById('downloadStatsStatus');
 if(!status)return;
 const ids=['playClickCount','apkClickCount','androidOpenCount','pwaInstallCount'];
 let pending=0,latest=null,refreshing=false,failedClick=false;
 function draw(n){latest=n;downloadKinds.forEach((k,i)=>document.getElementById(ids[i]).textContent=fmt.format(n[k]));for(const [i,k] of shareKinds.entries()){const el=document.getElementById(['appShareCount','sharedVisitCount','sharedDownloadCount'][i]);if(el)el.textContent=fmt.format(n[k]);}document.getElementById('totalClickCount').textContent=fmt.format(n.googlePlayClicks+n.officialApkClicks)}
 async function refresh(){
  if(refreshing||pending)return;refreshing=true;
  try{const n=await readAppActivity();if(!pending){draw(n);status.textContent=failedClick?'Shared totals · a click could not be recorded':'Shared totals · all visitors'}}
  catch{if(!pending)status.textContent=latest?'Last confirmed global totals · offline':'Shared totals temporarily unavailable'}
  finally{refreshing=false;}
 }
 const fromShare=['app','20261231'].includes(new URLSearchParams(location.search).get('share'));
 if(fromShare)recordAppActivity('sharedLinkVisits').then(refresh,()=>{});
 async function click(kind){
  pending++;status.textContent='Recording activity…';
  try{await recordAppActivity(kind);if(fromShare)await recordAppActivity('sharedLinkDownloads');failedClick=false}catch{failedClick=true}
  finally{pending--;if(!pending){refresh();if(failedClick)status.textContent='Click not confirmed · retry if needed'}}
 }
 for(const [id,k] of [['officialDownload','officialApkClicks'],['retryDownload','officialApkClicks'],['playStoreDownload','googlePlayClicks']]){
  document.getElementById(id)?.addEventListener('click',e=>click(id==='playStoreDownload'&&e.currentTarget.hasAttribute('download')?'officialApkClicks':k));
 }
 // Prepare the SDK; sign in anonymously only when recording activity.
 context().catch(()=>{});
 refresh();window.addEventListener('online',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 setInterval(()=>{if(!document.hidden)refresh()},30000);
 installTracking();
}
export function mountAdminAppActivity(container,onCounts){
 const section=document.createElement('section');section.className='zip-card card';
 const title=document.createElement('h3');title.textContent='App downloads, shares & installation activity';
 const grid=document.createElement('div');grid.className='zip-social-stats';grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:12px';
 const data=[['officialApkClicks','Official APK clicks'],['googlePlayClicks','Google Play visits'],['androidFirstOpens','Android first opens'],['pwaFirstOpens','PWA installs detected'],['appShares','App shares'],['sharedLinkVisits','Visits from shared links'],['sharedLinkDownloads','Download clicks from shared links']];
 const numbers=data.map(([key,label])=>{const b=document.createElement('div'),l=document.createElement('small'),v=document.createElement('strong');l.textContent=label;v.textContent='—';b.append(l,document.createElement('br'),v);grid.append(b);return [key,v]});
 const note=document.createElement('p');note.className='muted';note.textContent='Downloads and installs tracked since 30 Dec 2026; share activity from 1 Jan 2027. Shares count sharing actions, not confirmed deliveries. Shared-link visits and download clicks are counted once per anonymous browser identity. First opens and PWA installs are estimates.';
 const status=document.createElement('p');status.setAttribute('role','status');status.textContent='Loading shared totals…';
 const button=document.createElement('button');button.type='button';button.className='secondary';button.textContent='Refresh statistics';
 section.append(title,grid,note,status,button);container.append(section);
 async function refresh(){button.disabled=true;try{const counts=await readAppActivity();for(const [key,v] of numbers)v.textContent=fmt.format(counts[key]);status.textContent='Shared totals · all visitors';onCounts?.(counts)}catch{status.textContent='Shared activity temporarily unavailable'}finally{button.disabled=false}}
 button.addEventListener('click',refresh);refresh();
}
