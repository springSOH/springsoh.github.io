import {decodeDocument} from './music-catalog-model.mjs?v=2';
// Public read, using Firestore's REST get. No sign-in, write capability or secret.
const ENDPOINT='https://firestore.googleapis.com/v1/projects/spring-of-hope-choir/databases/(default)/documents/publicMusicCatalog/current?key=AIzaSyC-7B3C9pLWCSuhU8EFfwQrIF-OgUV3dTU';
const CACHE_KEY='soh-published-music-catalog-v1';
export async function loadPublishedCatalog(baseline){
 let cached=null;
 try{const raw=localStorage.getItem(CACHE_KEY);if(raw)cached=decodeDocument(JSON.parse(raw)).catalog}catch{}
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3000);
 try{
  const response=await fetch(ENDPOINT,{cache:'no-store',signal:controller.signal});
  if(response.status===404){try{localStorage.removeItem(CACHE_KEY)}catch{};return baseline}
  if(!response.ok)throw Error('Catalogue unavailable');
  const json=await response.json(),fields=json.fields||{},doc={schema:Number(fields.schema?.integerValue),revision:Number(fields.revision?.integerValue),payload:fields.payload?.stringValue};
  const model=decodeDocument(doc);
  try{localStorage.setItem(CACHE_KEY,JSON.stringify(doc))}catch{}
  return model.catalog
 }catch{return cached||baseline}finally{clearTimeout(timer)}
}
