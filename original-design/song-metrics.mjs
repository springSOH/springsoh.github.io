// The same public song totals are used by the website and the app.
// Only aggregate numbers are public. Each anonymous account's action state is private.
const config={apiKey:"AIzaSyC-7B3C9pLWCSuhU8EFfwQrIF-OgUV3dTU",authDomain:"spring-of-hope-choir.firebaseapp.com",projectId:"spring-of-hope-choir",storageBucket:"spring-of-hope-choir.firebasestorage.app",messagingSenderId:"399970590055",appId:"1:399970590055:web:c202f2958a98ec51eae3c2"};
const sdk='https://www.gstatic.com/firebasejs/13.4.0/';
const kinds=['views','likes','favourites','shares','audioDownloads','videoDownloads'];
const reactions=new Set(['likes','favourites']);
const cooldown={views:30,shares:3,audioDownloads:3,videoDownloads:3};
const totals=new Map(), zero=()=>Object.fromEntries(kinds.map(k=>[k,0]));
export const songKey=title=>String(title||'').trim().toLowerCase().normalize('NFKC').replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,'-').replace(/-+/g,'-');
const fmt=new Intl.NumberFormat('en-UG');
let state='loading',startPromise,contextPromise,guestPromise;
const notify=()=>window.dispatchEvent(new Event('soh-metrics-change'));
function clean(data){const out=zero();for(const k of kinds){const n=data?.[k];out[k]=Number.isSafeInteger(n)&&n>=0?n:0;}return out;}
async function context(){
 if(!contextPromise)contextPromise=Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-auth.js'),import(sdk+'firebase-firestore.js')]).then(async ([A,U,F])=>{
  const app=A.getApps().find(a=>a.name==='soh-public-metrics')||A.initializeApp(config,'soh-public-metrics');
  const auth=U.getAuth(app),db=F.getFirestore(app);await auth.authStateReady();return {U,F,auth,db};
 });return contextPromise;
}
async function guest(c){if(c.auth.currentUser)return c.auth.currentUser;if(!guestPromise)guestPromise=c.U.signInAnonymously(c.auth).then(r=>r.user).finally(()=>guestPromise=null);return guestPromise;}
function refs(c,title,kind,uid){const id=songKey(title);if(!/^[a-z0-9-]{1,150}$/.test(id)||!/[a-z0-9]/.test(id)||!kinds.includes(kind))throw Error('Invalid music activity');const metric=c.F.doc(c.db,'songMetrics',id);return {metric,action:c.F.doc(metric,'visitors',uid,'actions',kind)};}
export function start(){
 if(!startPromise){const deadline=setTimeout(()=>{if(state==='loading'){state='unavailable';notify();}},12000);startPromise=context().then(c=>{
  c.F.onSnapshot(c.F.collection(c.db,'songMetrics'),{includeMetadataChanges:true},snap=>{
   if(snap.metadata.hasPendingWrites)return;if(snap.metadata.fromCache){if(state==='ready'){state='unavailable';notify();}return;}clearTimeout(deadline);
   totals.clear();snap.forEach(d=>totals.set(d.id,clean(d.data())));state='ready';notify();
  },()=>{state='unavailable';notify();});
 }).catch(()=>{clearTimeout(deadline);state='unavailable';notify();});}return startPromise;
}
export const getState=()=>state;
export const getTotals=title=>state==='ready'?(totals.get(songKey(title))||zero()):null;
export const countText=n=>Number.isSafeInteger(n)?fmt.format(n):'—';
export const viewLabel=title=>{const n=getTotals(title)?.views;return Number.isSafeInteger(n)?fmt.format(n)+(n===1?' view':' views'):'— views';};
export function rank(songs){return [...songs].map((song,index)=>({song,index,views:getTotals(song.title)?.views??null})).sort((a,b)=>(b.views??-1)-(a.views??-1)||a.index-b.index);}
export async function reaction(title,kind){const c=await context(),u=await guest(c);return (await c.F.getDocFromServer(refs(c,title,kind,u.uid).action)).data()?.active===true;}
export async function record(title,kind){
 const c=await context(),u=await guest(c),{metric,action}=refs(c,title,kind,u.uid);
 const result=await c.F.runTransaction(c.db,async tx=>{
  const [m,a]=await Promise.all([tx.get(metric),tx.get(action)]),counts=clean(m.data()),old=a.data();
  if(!reactions.has(kind)&&old?.at?.toMillis&&Date.now()-old.at.toMillis()<cooldown[kind]*1000)return {changed:false,totals:counts,active:true};
  const active=reactions.has(kind)?!old?.active:true;
  counts[kind]+=active?1:-1;
  if(counts[kind]<0)throw Error('Invalid aggregate state');
  tx.set(metric,counts);tx.set(action,{active,at:c.F.serverTimestamp()});return {changed:true,totals:counts,active};
 });
 // The listener supplies authoritative totals. Never merge browser-local historic counts.
 return result;
}
start();
