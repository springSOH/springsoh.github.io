import config from './guest-comment-config.mjs?v=2';
export const CATEGORIES = Object.freeze({
  audio: 'Audio not playing', video: 'Video not playing', lyrics: 'Incorrect lyrics',
  download: 'Download not working', details: 'Incorrect song details', other: 'Other problem'
});
export const INQUIRY_CATEGORIES = Object.freeze({
  'missing-song': 'Missing song', 'lyrics-request': 'Request lyrics',
  'song-correction': 'Correct song information', 'music-other': 'Other music inquiry'
});
export function validateMusicInquiry({category, description, songTitle='', name='', contact=''}) {
  const data={category,description:String(description??'').trim(),songTitle:String(songTitle??'').trim(),name:String(name??'').trim(),contact:String(contact??'').trim()};
  if(!Object.hasOwn(INQUIRY_CATEGORIES,category))return {error:'Choose an inquiry type.'};
  if(!data.description||data.description.length>500)return {error:'Write an inquiry of 1–500 characters.'};
  if(data.songTitle.length>100||data.name.length>80||data.contact.length>254)return {error:'Please shorten your song title, name or contact details.'};
  if(category==='music-other')data.songTitle='';
  return data;
}
export const REPORT_STATUSES = Object.freeze({
  pending: 'Pending', reviewing: 'Under review', resolved: 'Resolved', dismissed: 'Dismissed'
});
export const ADMIN_EMAIL='springofhopechoirbricoss@gmail.com';
const SDK='https://www.gstatic.com/firebasejs/13.4.0/';
export function songKey(title) {
  return String(title).trim().toLowerCase().normalize('NFKC').replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,'-').replace(/-+/g,'-');
}
export function validEmail(email) {
  return !email || (email.length<=254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email));
}
export function validateReport(category, description, email='') {
  const text=String(description).trim(), contact=String(email).trim();
  if (!Object.hasOwn(CATEGORIES,category)) return {error:'Choose the type of problem.'};
  if (!text || text.length>500) return {error:'Describe the problem in 1–500 characters.'};
  if (!validEmail(contact)) return {error:'Enter a valid email address or leave it blank.'};
  return {category,description:text,email:contact};
}
let clientPromise;
export async function firebaseClient(admin=false) {
  const [A,U,F]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
  const name=admin?'soh-reports-admin':'soh-reports-guest';
  const app=A.getApps().find(a=>a.name===name)||A.initializeApp(config,name);
  const auth=U.getAuth(app),db=F.getFirestore(app);
  await auth.authStateReady();
  return {auth,db,U,F};
}
export async function submitSongReport(song,{category,description,email}) {
  const data=validateReport(category,description,email);
  if(data.error)throw Error(data.error);
  if(!clientPromise)clientPromise=firebaseClient().catch(e=>{clientPromise=null;throw e;});
  const {auth,db,U,F}=await clientPromise;
  if(auth.currentUser&&!auth.currentUser.isAnonymous)await U.signOut(auth);
  const user=auth.currentUser||(await U.signInAnonymously(auth)).user;
  const report=F.doc(F.collection(db,'songReports'));
  const rate=F.doc(db,'guestReportRate',user.uid);
  const batch=F.writeBatch(db);
  batch.set(report,{...data,songId:songKey(song.title),songTitle:song.title,album:song.album,authorId:user.uid,status:'pending',createdAt:F.serverTimestamp()});
  batch.set(rate,{at:F.serverTimestamp(),reportId:report.id});
  await batch.commit();
  return report.id;
}
export async function submitMusicInquiry(input) {
  const data=validateMusicInquiry(input);
  if(data.error)throw Error(data.error);
  if(!clientPromise)clientPromise=firebaseClient().catch(e=>{clientPromise=null;throw e;});
  const {auth,db,U,F}=await clientPromise;
  if(auth.currentUser&&!auth.currentUser.isAnonymous)await U.signOut(auth);
  const user=auth.currentUser||(await U.signInAnonymously(auth)).user;
  const report=F.doc(F.collection(db,'songReports'));
  const rate=F.doc(db,'guestReportRate',user.uid);
  const batch=F.writeBatch(db);
  batch.set(report,{...data,type:'musicInquiry',authorId:user.uid,status:'pending',createdAt:F.serverTimestamp()});
  batch.set(rate,{at:F.serverTimestamp(),reportId:report.id});
  await batch.commit();
  return report.id;
}
export async function isReportsAdmin(user) {
  if(!user||user.isAnonymous)return false;
  const token=await user.getIdTokenResult();
  return token.claims.email===ADMIN_EMAIL && token.claims.email_verified===true && token.signInProvider==='google.com';
}
