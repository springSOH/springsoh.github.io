import './media-data.js?v=1';
const copy=x=>JSON.parse(JSON.stringify(x));
const MAX=650000;
const extras=[
 {id:'PLAT-013',title:'WhatsApp',description:'Join the choir group',link:'https://chat.whatsapp.com/L7pwKLh89t63piaUSo8TVe?s=cl&p=a&mlu=4&ilr=4&iam=2'},
 {id:'PLAT-014',title:'X',description:'Choir news & updates',link:'https://x.com/springofhope01'},
 {id:'PLAT-015',title:'Telegram',description:'Join our community',link:'https://t.me/springofhopechoir'}
];
export function originalMedia(){return {galleries:[
 {id:'choir-family',title:'Choir Family',description:'Photographs from the choir’s journey.',photos:[['assets/choir.jpg','Spring of Hope Choir BRICOSS'],['assets/about.webp','A choir ministry moment']]},
 {id:'music-releases',title:'Music Releases',description:'Official artwork from our albums and song releases.',automatic:true,photos:[]},
 {id:'ministry-outreach',title:'Ministry & Outreach',description:'Archived ministry and event announcements.',photos:[['assets/event-matuga-2026.webp','Matuga Special Ministration · Event announcement'],['assets/event-kireka-2026.webp','Kireka Camp Meeting · Event announcement']]}
 ],playlists:copy(window.SOH_MEDIA_ARCHIVE.playlists),platforms:[...copy(window.SOH_MEDIA_ARCHIVE.platforms),...copy(extras)]}}
const txt=(x,n,required=false)=>{if(typeof x!=='string'||x.length>n||required&&!x.trim())throw Error('Invalid or missing text (maximum '+n+' characters).');return x.trim()};
const id=x=>{x=txt(x,80,true);if(!/^[A-Za-z0-9_-]+$/.test(x))throw Error('Invalid identifier.');return x};
const arr=(x,n)=>{if(!Array.isArray(x)||x.length>n)throw Error('Too many entries.');return x};
export function safeImage(x){x=txt(x,150000,true);if(/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/]+={0,2}$/i.test(x)||/^\/?assets\/[a-z0-9_ .%()&/-]+$/i.test(x)&&!x.includes('..'))return x;return safeLink(x)}
export function safeLink(x){x=txt(x,2048,true);let u;try{u=new URL(x)}catch{throw Error('Enter a valid HTTPS link.')}if(u.protocol!=='https:'||u.username||u.password)throw Error('Only HTTPS links are accepted.');return u.href}
export function normalizeMedia(raw){const result={
 galleries:arr(raw.galleries,40).map(g=>({id:id(g.id),title:txt(g.title,120,true),description:txt(g.description||'',800),automatic:g.id==='music-releases'&&g.automatic===true,photos:arr(g.photos,50).map(p=>{if(!Array.isArray(p)||p.length!==2)throw Error('Invalid photo.');return [safeImage(p[0]),txt(p[1]||'',250)]})})),
 playlists:arr(raw.playlists,40).map(p=>({id:id(p.id),title:txt(p.title,120,true),description:txt(p.description||'',800),cover:p.cover?safeImage(p.cover):'assets/logo.webp',active:p.active!==false,songs:arr(p.songs,100).map(s=>txt(s,150,true))})),
 platforms:arr(raw.platforms,40).map(p=>({id:id(p.id),title:txt(p.title,120,true),description:txt(p.description||'',250),link:safeLink(p.link)}))
 };for(const entries of Object.values(result)){if(new Set(entries.map(r=>r.id)).size!==entries.length)throw Error('Duplicate media identifier.')}return result}
export function payload(raw){const s=JSON.stringify(normalizeMedia(raw));if(new TextEncoder().encode(s).byteLength>MAX)throw Error('The catalogue is full. Use image links or smaller uploads.');return s}
export function decode(d){if(d.schema!==1||!Number.isSafeInteger(d.revision)||d.revision<1||typeof d.payload!=='string'||new TextEncoder().encode(d.payload).byteLength>MAX)throw Error('Invalid published catalogue.');return {revision:d.revision,catalog:normalizeMedia(JSON.parse(d.payload))}}
const KEY='soh-media-catalog-v1';
const URLROOT='https://firestore.googleapis.com/v1/projects/spring-of-hope-choir/databases/(default)/documents/publicMediaCatalogV1/current?key=AIzaSyC-7B3C9pLWCSuhU8EFfwQrIF-OgUV3dTU';
export async function loadPublicMedia(){let cached;try{cached=decode(JSON.parse(localStorage.getItem(KEY))).catalog}catch{}const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),2500);try{const r=await fetch(URLROOT,{signal:ctrl.signal,cache:'no-store'});if(r.status===404){try{localStorage.removeItem(KEY)}catch{}return normalizeMedia(originalMedia())}if(!r.ok)throw Error('Unavailable');const f=(await r.json()).fields,d={schema:Number(f.schema.integerValue),revision:Number(f.revision.integerValue),payload:f.payload.stringValue},v=decode(d);try{localStorage.setItem(KEY,JSON.stringify(d))}catch{}return v.catalog}catch{return cached||normalizeMedia(originalMedia())}finally{clearTimeout(timer)}}
