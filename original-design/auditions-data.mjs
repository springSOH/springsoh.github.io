import {initializeApp,getApps,getApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getFirestore,doc,writeBatch,getDocFromServer,setDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const config={apiKey:"AIzaSyC-7B3C9pLWCSuhU8EFfwQrIF-OgUV3dTU",authDomain:"spring-of-hope-choir.firebaseapp.com",projectId:"spring-of-hope-choir",storageBucket:"spring-of-hope-choir.firebasestorage.app",messagingSenderId:"399970590055",appId:"1:399970590055:web:c202f2958a98ec51eae3c2"};
const db=getFirestore(getApps().length?getApp():initializeApp(config));
export const statuses=['Received','Under review','Awaiting school admission','Eligible for auditions','Invitation ready','Audition completed','Decision available'];
const hex=(n)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');
export function normalizePhone(v){let p=String(v||'').replace(/[\s()-]/g,'');if(p.startsWith('+256'))p='0'+p.slice(4);else if(p.startsWith('256'))p='0'+p.slice(3);if(!/^0\d{9}$/.test(p))throw Error('Enter a valid 10-digit Ugandan phone number.');return p}
export async function trackingKey(ref,phone){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ref+'|'+normalizePhone(phone)))),b=>b.toString(16).padStart(2,'0')).join('')}
const clean=(v,max)=>String(v??'').trim().slice(0,max);
export async function registerAudition(fields, memberType, credential){
 const {fullName,sex,age,guardianName,guardianPhone,phone,email,classLevel,currentSchool,guardianRelationship,consent}=fields;
 if(!consent)throw Error('Please confirm permission to submit these details.');
 const guardian=normalizePhone(guardianPhone),personal=String(phone||'').trim()?normalizePhone(phone):'',trackingPhone=personal||guardian;
 if(clean(fullName,150).length<2||clean(guardianName,150).length<2||!['Male','Female','Prefer not to say'].includes(sex)||!Number.isInteger(Number(age))||Number(age)<1||Number(age)>100)throw Error('Please check the name, sex, age and guardian details.');
 const reference=credential?.reference||'SOH-AUD-2027-'+hex(16).toUpperCase(),writeKey=credential?.writeKey||hex(32),trackKey=await trackingKey(reference,trackingPhone);
 const receipt={reference,writeKey,trackKey,trackingPhone};
 const record={reference,cycle:2027,memberType,fullName:clean(fullName,150),sex,age:Number(age),classLevel:clean(classLevel,40),currentSchool:clean(currentSchool,150),guardianName:clean(guardianName,150),guardianRelationship:clean(guardianRelationship,40),guardianPhone:guardian,phone:personal,email:clean(email,254),trackingPhone,trackKey,writeKey,consent:true,source:'online',status:'Received',schoolVerified:false,memberVerified:false,createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
 const batch=writeBatch(db);batch.set(doc(db,'auditionApplications',reference),record);batch.set(doc(db,'auditionTracking',trackKey),{reference,status:'Received',updatedAt:serverTimestamp()});await batch.commit();return receipt;
}
export async function trackAudition(reference,phone){reference=String(reference).trim().toUpperCase();if(!/^SOH-AUD-2027-[A-F0-9]{32}$/.test(reference))throw Error('Please enter the complete audition tracking ID.');const key=await trackingKey(reference,phone);const snapshot=await getDocFromServer(doc(db,'auditionTracking',key));if(!snapshot.exists())throw Error('No application matches that tracking ID and phone number.');const d=snapshot.data();if(d.reference!==reference||!statuses.includes(d.status))throw Error('Your application status could not be verified.');return {reference,status:d.status,updatedAt:d.updatedAt};}
export async function linkAudition(receipt,kind,linkedReference,reportedStatus){if(!receipt?.reference||!receipt?.writeKey||!['school','choir'].includes(kind)||!linkedReference)return;await setDoc(doc(db,'auditionApplicationLinks',receipt.writeKey,'records',kind),{reference:receipt.reference,linkedReference:clean(linkedReference,120),reportedStatus:clean(reportedStatus,100),updatedAt:serverTimestamp()});}
