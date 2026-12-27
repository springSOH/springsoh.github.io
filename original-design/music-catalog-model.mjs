// Shared schema for the published music catalogue. No credentials or private data.
export const MAX_PAYLOAD_BYTES=750000,MAX_COVER_LENGTH=150000;
const text=(value,label,max,{required=false,trim=true}={})=>{
 if(value==null)value='';if(typeof value!=='string')throw Error(label+' must be text.');
 const s=trim?value.trim():value;
 if(required&&!s.trim())throw Error(label+' is required.');
 if(s.length>max)throw Error(label+' is too long (maximum '+max+' characters).');return s
};
export function songKey(title){return String(title).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
export function validArtwork(s){
 if(typeof s!=='string'||!s||s.length>MAX_COVER_LENGTH)return false;
 if(/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(s))return true;
 if(/^\/?assets\/[A-Za-z0-9_ .%()&/-]+$/.test(s)&&!s.includes('..'))return true;
 try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&s.length<=2048}catch{return false}
}
export function validMediaLink(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&s.length<=2048}catch{return false}}
export function youtubeId(s){try{const u=new URL(s),h=u.hostname.toLowerCase();if(!validMediaLink(s))return '';const id=h==='youtu.be'?u.pathname.split('/')[1]:['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(h)?u.searchParams.get('v')||(/^\/(?:embed|shorts|live)\/([\w-]+)/.exec(u.pathname)||[])[1]:'';return /^[\w-]{11}$/.test(id||'')?id:''}catch{return ''}}
const art=(s,label)=>{s=text(s,label,MAX_COVER_LENGTH)||'assets/logo.webp';if(!validArtwork(s))throw Error(label+' must be an HTTPS image URL, a website asset or an uploaded image.');return s};
const link=(s,label)=>{s=text(s,label,2048);if(s&&!validMediaLink(s))throw Error(label+' must be a valid HTTPS link.');return s};
const date=(s,label)=>{s=text(s,label,10);if(s&&(!/^\d{4}-\d{2}-\d{2}$/.test(s)||Number.isNaN(Date.parse(s))||new Date(s+'T00:00:00Z').toISOString().slice(0,10)!==s))throw Error(label+' must be a valid date.');return s};
const array=(v,label,max)=>{if(!Array.isArray(v)||v.length>max)throw Error(label+' must contain no more than '+max+' items.');return v};
const lower=s=>s.toLocaleLowerCase('en');
export function normalizeCatalog(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid catalogue.');
 const names=new Set(),albumNames=new Set(),ids=new Set();
 const albums=array(raw.albums,'Albums',100).map((a,i)=>{
  if(!a||typeof a!=='object')throw Error('Invalid album.');
  const name=text(a.name,'Album name',120,{required:true}),key=lower(name);
  if(albumNames.has(key))throw Error('Duplicate album: '+name);albumNames.add(key);
  const result={name,cover:art(a.cover,'Album artwork')};if(a.description!=null)result.description=text(a.description,'Album description',3000,{trim:false});return result
 });
 const songs=array(raw.songs,'Songs',300).map((s,i)=>{
  if(!s||typeof s!=='object')throw Error('Invalid song.');
  const title=text(s.title,'Song title',150,{required:true}),key=lower(title),id=songKey(title),album=text(s.album,'Album',120,{required:true});
  if(names.has(key)||!id||ids.has(id))throw Error('Duplicate or invalid song title: '+title);
  if(album!=='Single'&&!albums.some(a=>a.name===album))throw Error('Choose an existing album for '+title+'.');
  names.add(key);ids.add(id);
  const result={title,album,cover:art(s.cover,'Artwork for '+title),youtube:link(s.youtube,'YouTube link'),audio:link(s.audio,'Audio / download link'),howwe:link(s.howwe,'Howwe page'),listen:link(s.listen,'Streaming link'),lyrics:text(s.lyrics,'Lyrics',12000,{trim:false}),lyricsAlign:['left','center','right'].includes(s.lyricsAlign)?s.lyricsAlign:'left',description:text(s.description,'Song description',4000,{trim:false}),release:s.release===true};
  if(result.youtube&&!youtubeId(result.youtube))throw Error('Enter a valid YouTube video link for '+title+'.');
  if(s.date)result.date=date(s.date,'Release date');
  // The release label is intentional; future dated releases still follow the existing public page logic.
  for(const field of ['writer','producer','genre'])if(s[field]!=null)result[field]=text(s[field],field,200);
  for(const field of ['songwriter','composer'])if(s[field]!=null)result[field]=text(s[field],field,200);
  return result
 });
 const actual=new Set(songs.map(s=>s.title));
 const curate=(arr,label)=>[...new Set(array(arr??[],label,300).map(t=>text(t,label,150)).filter(t=>actual.has(t)))];
 const featured=typeof raw.featured==='string'&&actual.has(raw.featured)?raw.featured:'';
 return {songs,albums,featured,newReleases:curate(raw.newReleases,'New releases'),topPicks:curate(raw.topPicks,'Top picks')}
}
export function catalogPayload(value){const payload=JSON.stringify(normalizeCatalog(value));if(new TextEncoder().encode(payload).byteLength>MAX_PAYLOAD_BYTES)throw Error('Catalogue storage limit reached. Use smaller artwork or HTTPS image links.');return payload}
export function decodeDocument(data){
 if(!data||data.schema!==1||!Number.isSafeInteger(data.revision)||data.revision<1||typeof data.payload!=='string'||new TextEncoder().encode(data.payload).byteLength>MAX_PAYLOAD_BYTES)throw Error('The published catalogue has an invalid format.');
 return {catalog:normalizeCatalog(JSON.parse(data.payload)),revision:data.revision}
}
export function albumPageUrl(name){const known={'Abadde Yesu':'album-abadde-yesu.html','Jehovah':'album-jehovah.html','Breaking Limits':'album-breaking-limits.html','Seasons':'album-seasons.html'};return Object.hasOwn(known,name)?known[name]:'soh-web-album.html?album='+encodeURIComponent(name)}
