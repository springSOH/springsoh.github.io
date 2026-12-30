// Read public aggregate counters only. Opening this search page never increments the existing player counter.
const el=document.getElementById('song-page-views');
if(el){
 const key=el.dataset.song;
 if(/^[a-z0-9-]{1,150}$/.test(key))fetch("https://firestore.googleapis.com/v1/projects/spring-of-hope-choir/databases/(default)/documents/songMetrics/"+encodeURIComponent(key)+"?key=AIzaSyC-7B3C9pLWCSuhU8EFfwQrIF-OgUV3dTU",{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Views unavailable');return r.json()}).then(d=>{const n=Number(d.fields?.views?.integerValue);if(Number.isSafeInteger(n)&&n>=0)el.textContent=n.toLocaleString('en-US')+' website and app song page views'}).catch(()=>{});
}