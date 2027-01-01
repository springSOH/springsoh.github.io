(async function songPage(){
"use strict";
// Static share URLs retain Open Graph metadata; their human visits open the official player.
const shareParams=new URLSearchParams(location.search),seoTitle=document.body?.dataset.seoSong;
if(seoTitle&&shareParams.has("share")){
 const native=/SOHNative\//i.test(navigator.userAgent)||navigator.standalone===true||window.matchMedia("(display-mode: standalone)").matches;
 const destination=new URL(native?"/app-song.html":"/soh-web-song.html",location.origin);
 destination.searchParams.set("song",seoTitle);destination.searchParams.set("from_share","1");
 if(shareParams.get("full")==="1")destination.searchParams.set("full","1");
 if(location.hash)destination.hash=location.hash;
 location.replace(destination.href);return;
}
if(window.SOH_CATALOG_READY)await window.SOH_CATALOG_READY;
const C=window.SOH_CATALOG;if(!C)return;
const M=await import("./song-metrics.mjs?v=1");
const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const byTitle=t=>C.songs.find(s=>s.title.toLowerCase()===String(t||"").toLowerCase());
const isAppSong=document.body.classList.contains("soh-app-song");
const songUrl=s=>(isAppSong?"/app-song.html?song=":"/soh-web-song.html?song=")+encodeURIComponent(s.title)+"&report=2&layout=20261226";
const albumUrl=a=>isAppSong?"app-album.html?album="+encodeURIComponent(a):window.SOH_ALBUM_URL?window.SOH_ALBUM_URL(a):"music.html#albums";
const image=(s,attrs="")=>`<img src="${esc(s.cover)}" alt="${esc(s.title||s.name)} artwork" ${attrs}>`;
const getLocal=key=>{try{const data=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(data)?data:[]}catch{return[]}};
function toggle(key,title){const a=new Set(getLocal(key));const has=a.has(title);has?a.delete(title):a.add(title);try{localStorage.setItem(key,JSON.stringify([...a]));return !has}catch{return null}}
function status(el,msg){if(el)el.textContent=msg}
function youtubeId(raw){try{const u=new URL(raw);if(u.hostname==="youtu.be")return u.pathname.slice(1).split("/")[0];if(u.hostname==="www.youtube.com"||u.hostname==="youtube.com")return u.searchParams.get("v")||""}catch{}return ""}
const ICONS={thumbUp:'<path d="M7 10v11H3V10h4zm0 10h11a2 2 0 0 0 2-1.6l1.5-7A2 2 0 0 0 19.5 9H14l1-4.5A2.8 2.8 0 0 0 12.3 1.5L7 10"/>',heart:'<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z"/>',star:'<path d="m12 3 2.8 5.7 6.3.9-4.6 4.4 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.4 6.3-.9Z"/>',share:'<path d="M14 5l7 7-7 7v-5C7 14 4 17 3 20c0-8 4-12 11-12Z"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',comment:'<path d="M20.8 11.5a8.8 8.8 0 0 1-9 8.5 9.7 9.7 0 0 1-3.7-.7L3 21l1.5-4.6a8.2 8.2 0 0 1-1.7-4.9 8.8 8.8 0 0 1 9-8.5 8.8 8.8 0 0 1 9 8.5Z"/>',music:'<path d="M9 18V5l12-2v13M9 8l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="18" cy="16" rx="3" ry="2.5"/>',video:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4m-4 6h4m10-6h4m-4 6h4"/>',lyrics:'<path d="M6 3h8l4 4v14H6Z M14 3v5h4M9 12h6m-6 4h6"/>',play:'<path d="m9 5 12 7-12 7Z" fill="currentColor" stroke="none"/>',pause:'<path d="M9 5v14m6-14v14" stroke-width="3"/>',volume:'<path d="M3 10h4l5-4v12l-5-4H3ZM16 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14"/>',mute:'<path d="M3 10h4l5-4v12l-5-4H3ZM16 9l5 6m0-6-5 6"/>',external:'<path d="M13 4h7v7m0-7-9 9M10 5H5v14h14v-5"/>'};
function icon(name){return `<svg class="song-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name]||""}</svg>`}
const activity=title=>M.getTotals(title);
const songViewLabel=title=>M.viewLabel(title);
const richSongSlugs={"Abadde Yesu":"abadde-yesu","Atalina Kibi":"atalina-kibi","Ensi Tekungulwa":"ensi-tekungulwa","Ninda Bulinzi":"ninda-bulinzi","Tonta":"tonta","Mungalozo":"mungalozo","Nsakanya":"nsakanya","Jehovah":"jehovah","Webale":"webale","Nina Gwe":"nina-gwe","Abaami":"abaami","Waali":"waali","Bright Comprehensive Maddu":"bright-comprehensive-maddu","Nga Yesu":"nga-yesu","Olwazi":"olwazi","Bogere":"bogere","Era Kale":"era-kale","Yahweh":"yahweh","Ndabirawa":"ndabirawa","Pearl of Africa Uganda":"pearl-of-africa-uganda"};
const publicShareUrl=s=>Object.hasOwn(richSongSlugs,s.title)?'https://springofhopechoir.site/songs/'+richSongSlugs[s.title]+'.html?share=20261231':'https://springofhopechoir.site/soh-web-song.html?song='+encodeURIComponent(s.title)+'&from_share=1';
function share(s,stat){
 const url=publicShareUrl(s),title=s.title+' | Spring of Hope Choir BRICOSS',art=Object.hasOwn(richSongSlugs,s.title)?'/assets/share-v2/'+richSongSlugs[s.title]+'.jpg':s.cover,trigger=document.activeElement;
  const svg=(paths)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>';
 const targets=[
  ['whatsapp','WhatsApp','#21bd63',svg('<path d="M4 20l1.4-4A8 8 0 1 1 9 20z"/><path d="M9 8l1 2-1 1a7 7 0 0 0 4 3l1-1 2 1c.5 2-2 3-5 1s-5-5-4-7z"/>')],
  ['telegram','Telegram','#269fd5',svg('<path d="m3 10 18-7-5 18-5-6-4 3 1-6 10-6-11 7z"/>')],
  ['sms','Messages','#287beb',svg('<path d="M21 11a8 8 0 0 1-8 8H5l-3 2 1-7a8 8 0 0 1 8-11h2a8 8 0 0 1 8 8z"/><path d="M7 9h10M7 13h7"/>')],
  ['email','Email','#c44f47',svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>')],
  ['facebook','Facebook','#1877f2','<span aria-hidden="true" class="soh-share-letter">f</span>'],
  ['x','X','#1b2425','<span aria-hidden="true" class="soh-share-letter">𝕏</span>'],
  ['linkedin','LinkedIn','#0a66c2','<span aria-hidden="true" class="soh-share-letter soh-share-in">in</span>']
 ];

 const d=document.createElement('dialog');d.className='soh-take-dialog soh-song-share-v2';d.id='soh-song-share-v2';d.setAttribute('aria-labelledby','soh-song-share-title');
 d.innerHTML=`<header class="soh-take-header"><span class="soh-take-icon">${svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.5 6.6-4m-6.6 7 6.6 4"/>')}</span><div><h2 id="soh-song-share-title">Share Song</h2><p>Share music from Spring of Hope Choir.</p></div><button type="button" class="soh-take-close" aria-label="Close share song">×</button></header><div class="soh-take-body"><div class="soh-share-preview"><img class="soh-song-share-art" src="${esc(art||'/assets/logo.webp')}" alt="${esc(s.title)} artwork"><div><strong>${esc(s.title)}</strong><small>Spring of Hope Choir BRICOSS</small></div></div><label>Your message (editable)<textarea rows="3" maxlength="1000" id="soh-song-share-message"></textarea></label><label>Official song link<input id="soh-song-share-link" type="url" readonly value="${esc(url)}"></label><button type="button" class="soh-take-primary" data-device-share>Share with apps</button><section class="soh-share-destinations"><h3>Share via</h3><div class="soh-share-grid">${targets.map(([id,label,color,ico])=>`<a data-share-target="${id}" class="soh-share-option" target="_blank" rel="noopener noreferrer"><span class="soh-share-brand" style="--share-color:${color}">${ico}</span><span>${label}</span></a>`).join('')}<button type="button" class="soh-share-option" data-copy-link><span class="soh-share-brand" style="--share-color:#375744">${svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>')}</span><span>Copy link</span></button></div></section><button class="soh-take-secondary" data-copy-message type="button">Copy message and link</button><button class="soh-take-secondary" type="button" data-image-share hidden>Share artwork + link</button><a class="soh-take-secondary" data-download-art href="${esc(art||'/assets/logo.webp')}" download>Download song artwork</a><p class="soh-take-status" role="status" aria-live="polite"></p></div>`;
 const q=x=>d.querySelector(x),msg=q('#soh-song-share-message'),link=q('#soh-song-share-link'),note=q('[role=status]'),encode=encodeURIComponent;
 msg.value='Listen to '+s.title+' by Spring of Hope Choir BRICOSS! Enjoy the song, watch the video and read the lyrics.';
 const full=()=>[msg.value.trim(),url].filter(Boolean).join('\n\n'),target=k=>q('[data-share-target="'+k+'"]');
 function update(){
 target('whatsapp').href='https://wa.me/?text='+encode(full());target('telegram').href='https://t.me/share/url?url='+encode(url)+'&text='+encode(msg.value.trim());
 target('sms').href='sms:?body='+encode(full());target('sms').removeAttribute('target');
 target('email').href='mailto:?subject='+encode(title)+'&body='+encode(full());target('email').removeAttribute('target');
 target('facebook').href='https://www.facebook.com/sharer/sharer.php?u='+encode(url);target('x').href='https://twitter.com/intent/tweet?text='+encode(msg.value.trim())+'&url='+encode(url);target('linkedin').href='https://www.linkedin.com/sharing/share-offsite/?url='+encode(url);
 }
 function record(text){status(stat,text);M.record(s.title,'shares').catch(()=>{});}
 async function copy(text,fallback){try{await navigator.clipboard.writeText(text);return true}catch{const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;left:-9999px';d.append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();if(!ok){fallback.focus();fallback.select()}return ok}}
 q('[data-copy-link]').onclick=async()=>{if(await copy(url,link)){note.textContent='Song link copied.';record('Song link copied.')}else note.textContent='Select and copy the link above.'};
 q('[data-copy-message]').onclick=async()=>{if(await copy(full(),msg)){note.textContent='Message and song link copied.';record('Song message copied.')}else note.textContent='Copy your message and the song link separately.'};
 q('[data-device-share]').onclick=async()=>{if(!navigator.share){note.textContent='Choose a sharing app below, or copy the link.';return}try{await navigator.share({title,text:msg.value.trim(),url});record('Song shared.')}catch(e){if(e.name!=='AbortError')note.textContent='Choose a sharing app below, or copy the link.'}};
 for(const [key] of targets)target(key).addEventListener('click',()=>record('Share destination opened.'));
 msg.addEventListener('input',update);update();
 q('.soh-take-close').onclick=()=>d.close();d.addEventListener('close',()=>{d.remove();document.body.classList.remove('soh-take-open');trigger?.focus?.({preventScroll:true})});
 d.addEventListener('click',e=>{if(e.target!==d)return;const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()});
 document.body.append(d);document.body.classList.add('soh-take-open');d.showModal();
 // Preload an actual JPEG attachment before the gesture, rather than promising a link preview.
 if(art&&navigator.share&&navigator.canShare){fetch(art).then(r=>{if(!r.ok)throw Error();return r.blob()}).then(b=>{const file=new File([b],(richSongSlugs[s.title]||'song')+'.jpg',{type:b.type||'image/jpeg'});if(!navigator.canShare({files:[file]})||!d.isConnected)return;const btn=q('[data-image-share]');btn.hidden=false;btn.onclick=async()=>{try{await navigator.share({files:[file],title,text:full()});record('Artwork shared.')}catch(e){if(e.name!=='AbortError')note.textContent='Download the artwork and attach it with the copied message.'}}}).catch(()=>{})}
}
function bindReactions(root,s,signal){
 const liked=$("[data-reaction=like]",root),fav=$("[data-reaction=favourite]",root),stat=$("[data-song-status]",root),shareButton=$("[data-share-song]",root),download=$("#songDownload",root);
 const selections={likes:false,favourites:false};
 function count(key,value){for(const el of root.querySelectorAll(`[data-count="${key}"]`))el.textContent=M.countText(value);}
 function update(){
  const l=selections.likes,f=selections.favourites,a=activity(s.title);
  liked.setAttribute("aria-pressed",String(l));fav.setAttribute("aria-pressed",String(f));
  liked.setAttribute("aria-label",l?"Unlike this song":"Like this song");fav.setAttribute("aria-label",f?"Remove from favourites":"Add to favourites");
  shareButton.setAttribute("aria-label","Share this song");
  for(const k of ["views","likes","favourites","shares","audioDownloads","videoDownloads"])count(k,a?.[k]);
  count("downloads",a?a.audioDownloads+a.videoDownloads:null);
  liked.querySelector(".song-action-copy>span").textContent=a?.likes===1?"Like":"Likes";
  fav.querySelector(".song-action-copy>span").textContent=a?.favourites===1?"Favourite":"Favourites";
  shareButton.querySelector(".song-action-copy>span").textContent=a?.shares===1?"Share":"Shares";
  const note=$(".song-counter-note",root);if(note)note.textContent=M.getState()==="unavailable"?"Shared counts temporarily unavailable. Comments are public.":"Totals across the app and website. Downloads count links opened.";
  for(const el of root.querySelectorAll("[data-global-view-title]")){const label=songViewLabel(el.dataset.globalViewTitle);el.textContent=el.dataset.globalViewPrefix?el.dataset.globalViewPrefix+" · "+label:label;}
 }
 for(const [el,kind,key] of [[liked,"likes","soh-preview-likes"],[fav,"favourites","soh-preview-favourites"]]){
  el.disabled=true;M.reaction(s.title,kind).then(value=>{if(!signal.aborted){selections[kind]=value;update()}}).catch(()=>{}).finally(()=>{if(!signal.aborted)el.disabled=false});
  el.addEventListener("click",async()=>{if(el.disabled)return;el.disabled=true;try{
   const result=await M.record(s.title,kind);const local=new Set(getLocal(key));result.active?local.add(s.title):local.delete(s.title);
   try{localStorage.setItem(key,JSON.stringify([...local]));}catch{}
   if(!signal.aborted){selections[kind]=result.active;update();status(stat,result.active?"Saved.":"Removed.");}
  }catch{if(!signal.aborted)status(stat,"Could not update the shared reaction. Try again.");}finally{if(!signal.aborted)el.disabled=false;}},{signal});
 }
 const shareCurrent=()=>share(s,stat);shareButton.addEventListener("click",shareCurrent,{signal});$("#songShareTop").addEventListener("click",shareCurrent,{signal});
 root.querySelectorAll("[data-download-format]").forEach(link=>link.addEventListener("click",()=>{status(stat,"Download link opened.");M.record(s.title,link.dataset.downloadFormat).catch(()=>{if(!signal.aborted)status(stat,"Download link opened, but the shared count could not be updated.")});},{signal}));
 window.addEventListener("soh-metrics-change",update,{signal});update();
 M.record(s.title,"views").catch(()=>{if(!signal.aborted)status(stat,"Shared view count could not be updated. You can still use the song page.")});
}
function formatTime(seconds){if(!Number.isFinite(seconds)||seconds<0)return "--:--";const n=Math.floor(seconds);return `${Math.floor(n/60)}:${String(n%60).padStart(2,"0")}`}
function bindAudio(root,signal,s,catalog){if(isAppSong&&window.SOHBackgroundAudio?.bind(root,s,catalog,signal,icon))return;const audio=$(".song-audio-section audio",root),controls=$(".song-audio-controls",root);if(!audio||!controls)return;const play=$("[data-audio-play]",controls),seek=$("[data-audio-seek]",controls),mute=$("[data-audio-mute]",controls),elapsed=$("[data-audio-elapsed]",controls),duration=$("[data-audio-duration]",controls),stat=$("[data-song-status]",root);
function update(){const ready=Number.isFinite(audio.duration)&&audio.duration>0;elapsed.textContent=formatTime(audio.currentTime);duration.textContent=formatTime(audio.duration);seek.disabled=!ready;seek.max=ready?String(audio.duration):"1";seek.value=ready?String(audio.currentTime):"0";seek.style.setProperty("--song-progress",ready?`${Math.min(100,audio.currentTime/audio.duration*100)}%`:"0%");play.innerHTML=icon(audio.paused?"play":"pause");play.setAttribute("aria-label",audio.paused?"Play song":"Pause song");mute.innerHTML=icon(audio.muted?"mute":"volume");mute.setAttribute("aria-label",audio.muted?"Unmute song":"Mute song");mute.setAttribute("aria-pressed",String(audio.muted))}
play.addEventListener("click",async()=>{if(!audio.paused){audio.pause();return}try{await audio.play()}catch{status(stat,"Audio could not play. Use the official music platform link if available.")}update()});seek.addEventListener("input",()=>{if(Number.isFinite(audio.duration))audio.currentTime=Number(seek.value)});mute.addEventListener("click",()=>{audio.muted=!audio.muted;update()});["loadedmetadata","durationchange","timeupdate","play","pause","ended","volumechange","error"].forEach(name=>audio.addEventListener(name,update,{signal}));audio.controls=false;controls.hidden=false;update()}
function actionCard({id="",reaction="",share=false,iconName,label,count}){return `<button type="button" ${id?`id="${id}"`:""} ${reaction?`data-reaction="${reaction}" aria-pressed="false"`:""} ${share?"data-share-song":""}><span class="song-action-icon">${icon(iconName)}</span><span class="song-action-copy"><b data-count="${count}">—</b><span>${label}</span></span></button>`}
function statistic(iconName,label,count){return `<div class="song-stat"><span class="song-stat-icon">${icon(iconName)}</span><b ${count?`data-count="${count}"`:""}>—</b><small>${label}</small></div>`}


 const params=new URLSearchParams(location.search),s=byTitle(params.get("song")||document.body.dataset.seoSong);
 const appSelected=isAppSong&&(params.get("selected")==="1"||params.get("playnext")==="video");
 const resumeAudio=isAppSong&&params.get("resumeAudio")==="1";
 const appAudio=isAppSong&&(resumeAudio||params.get("playnext")==="audio"||location.hash==="#audio");
 const appStartMode=appAudio?"audio":appSelected&&s&&/^[\w-]{11}$/.test(youtubeId(s.youtube))?"video":"";
 if(isAppSong){const clean=new URL(location.href);clean.searchParams.delete("selected");clean.searchParams.delete("playnext");clean.searchParams.delete("resumeAudio");if(clean.href!==location.href)history.replaceState(history.state,"",clean.href);history.scrollRestoration="manual";window.scrollTo(0,0);}
 const startingMode=isAppSong?appStartMode:(params.get("playnext")||"");
 let root=$("#songDetail"),pageController=null, media=null, activeSong=null;
if(!s){root.innerHTML='<h2>Song not found</h2><p>Choose a song from the <a href="music.html#all-songs">music catalogue</a>.</p>';$("#songShareTop").disabled=true;return;}
document.title=s.title+" | Spring of Hope Choir BRICOSS";
const videoFrame=(videoId,title,promo=false,appStart=false)=>`<iframe class="${promo?"":"song-video-frame"}" src="https://www.youtube-nocookie.com/embed/${videoId}?${promo?(isAppSong?`autoplay=${appStart?1:0}&mute=0&playsinline=1&rel=0`:"autoplay=1&mute=1&playsinline=1&rel=0"):(isAppSong&&appStart?"autoplay=1&mute=0&":"")+"playsinline=1&rel=0&enablejsapi=1&origin="+encodeURIComponent(location.origin)}" title="${esc(title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;

// The report dialog is bundled with this shared page for all catalogue songs.
const mountSharedSongReport=(()=>{
const CATEGORIES = Object.freeze({
  audio: 'Audio not playing', video: 'Video not playing', lyrics: 'Incorrect lyrics',
  download: 'Download not working', details: 'Incorrect song details', other: 'Other problem'
});
function validEmail(email) {
  return !email || (email.length<=254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email));
}
function validateReport(category, description, email='') {
  const text=String(description).trim(), contact=String(email).trim();
  if (!Object.hasOwn(CATEGORIES,category)) return {error:'Choose the type of problem.'};
  if (!text || text.length>500) return {error:'Describe the problem in 1–500 characters.'};
  if (!validEmail(contact)) return {error:'Enter a valid email address or leave it blank.'};
  return {category,description:text,email:contact};
}
const submitSongReport=async(song,data)=>(await import('./song-report-data.mjs?v=1')).submitSongReport(song,data);

const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
const svg=(path)=>{const node=document.createElementNS('http://www.w3.org/2000/svg','svg');node.setAttribute('viewBox','0 0 24 24');node.setAttribute('fill','none');node.setAttribute('stroke','currentColor');node.setAttribute('stroke-width','1.8');node.setAttribute('stroke-linecap','round');node.setAttribute('stroke-linejoin','round');node.setAttribute('aria-hidden','true');const p=document.createElementNS(node.namespaceURI,'path');p.setAttribute('d',path);node.append(p);return node;};
const FLAG='M4 22V3m0 1c5-4 10 4 16 0v12c-6 4-11-4-16 0';
const LOCK='M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4m-4 4v2';
const SEND='m22 2-7 20-4-9-9-4 20-7ZM11 13 22 2';
const CHECK='m5 12 5 5L20 7';
const button=(cls,text)=>{const b=el('button',cls,text);b.type='button';return b;};
function mountSongReport(root,song,send=submitSongReport){
  const trigger=root.querySelector('[data-report-song]');if(!trigger)return;
  const d=el('dialog','soh-report-dialog');d.setAttribute('aria-labelledby','soh-report-title');
  const header=el('header','soh-report-header'),flag=el('span','soh-report-flag');flag.append(svg(FLAG));
  const title=el('h2','', 'Report a problem');title.id='soh-report-title';
  const close=button('soh-report-close','×');close.setAttribute('aria-label','Close report form');header.append(flag,title,close);
  const summary=el('div','soh-report-song'),cover=el('img');cover.src=song.cover||'assets/logo.webp';cover.alt=song.title+' artwork';cover.addEventListener('error',()=>{if(!cover.dataset.fallback){cover.dataset.fallback='1';cover.src='assets/logo.webp';}});const songInfo=el('div');songInfo.append(el('strong','',song.title),el('span','',song.album+' · Spring of Hope Choir'));summary.append(cover,songInfo);
  const form=el('form','soh-report-form'),fieldset=el('fieldset','soh-report-categories'),legend=el('legend','','What is the problem?');legend.append(el('span','soh-report-required',' *'));fieldset.append(legend);
  const grid=el('div','soh-report-grid');
  for(const [value,label] of Object.entries(CATEGORIES)){const card=el('label','soh-report-choice'),radio=el('input');radio.type='radio';radio.name='report-category';radio.value=value;radio.required=true;card.append(radio,el('span','',label));grid.append(card);}
  fieldset.append(grid);
  const descLabel=el('label','soh-report-label','Describe the problem');descLabel.htmlFor='soh-report-description';descLabel.append(el('span','soh-report-required',' *'));
  const description=el('textarea');description.id='soh-report-description';description.required=true;description.maxLength=500;description.rows=3;description.placeholder='Tell us what needs to be corrected…';
  const counter=el('small','soh-report-counter','0/500');
  const emailLabel=el('label','soh-report-label','Email address (optional)');emailLabel.htmlFor='soh-report-email';
  const email=el('input');email.type='email';email.id='soh-report-email';email.maxLength=254;email.autocomplete='email';email.placeholder='For follow-up, if needed';
  const privacy=el('p','soh-report-privacy');privacy.append(svg(LOCK),el('span','','Only the choir team can view your submitted report. Avoid sharing sensitive personal details.'));
  const message=el('p','soh-report-message');message.setAttribute('role','status');message.setAttribute('aria-live','polite');message.hidden=true;
  const actions=el('div','soh-report-actions'),cancel=button('soh-report-cancel','Cancel'),submit=button('soh-report-submit');submit.type='submit';submit.append(svg(SEND),el('span','','Send report'));actions.append(cancel,submit);
  form.append(fieldset,descLabel,description,counter,emailLabel,email,privacy,message,actions);
  const done=el('section','soh-report-success');done.hidden=true;const check=el('span','soh-report-success-icon');check.append(svg(CHECK));const doneButton=button('soh-report-submit','Done');done.append(check,el('h3','','Report received!'),el('p','','Thank you for helping us improve our music platform. The choir team will review your report.'),doneButton);
  d.append(header,summary,form,done);root.append(d);
  let busy=false, sent=false, lastSent=0;
  const setMessage=(text)=>{message.textContent=text;message.hidden=!text;};
  function reset(){form.reset();counter.textContent='0/500';setMessage('');form.hidden=false;done.hidden=true;sent=false;}
  function shut(){if(!busy)d.close();}
  close.addEventListener('click',shut);cancel.addEventListener('click',shut);doneButton.addEventListener('click',shut);
  d.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
  d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)shut();});
  d.addEventListener('close',()=>{document.documentElement.classList.remove('soh-report-open');trigger.focus();});
  trigger.addEventListener('click',()=>{if(sent)reset();document.documentElement.classList.add('soh-report-open');d.showModal();});
  description.addEventListener('input',()=>{counter.textContent=description.value.length+'/500';});
  form.addEventListener('input',()=>{if(!busy){setMessage('');}});
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(busy)return;const category=form.querySelector('input[name="report-category"]:checked')?.value||'';
    const data=validateReport(category,description.value,email.value);if(data.error){setMessage(data.error);return;}
    if(Date.now()-lastSent<60000){setMessage('Please wait one minute before sending another report.');return;}
    busy=true;setMessage('');fieldset.disabled=true;description.disabled=true;email.disabled=true;submit.disabled=true;cancel.disabled=true;close.disabled=true;submit.querySelector('span').textContent='Sending…';
    try{
      await send(song,data);lastSent=Date.now();sent=true;form.hidden=true;done.hidden=false;doneButton.focus();
    }catch{
      setMessage('Your report has not been sent. Please try again in a moment. Your message is still here.');
    }finally{busy=false;fieldset.disabled=false;description.disabled=false;email.disabled=false;submit.disabled=false;cancel.disabled=false;close.disabled=false;submit.querySelector('span').textContent='Send report';}
  });
  return d;
}

return mountSongReport;
})();

 
function layoutPublicSong(root,s,related,signal){
 if(!document.body.classList.contains("soh-public-song-v2"))return;
 const q=sel=>root.querySelector(sel),node=(tag,cls)=>{const e=document.createElement(tag);e.className=cls;return e;};
 const main=node("div","soh-song-main-column"),aside=node("aside","soh-song-sidebar"),grid=node("div","soh-song-layout");
 const title=q(".song-title-area"),artist=q(".song-artist"),actions=q(".song-actions"),stats=q(".song-stats"),note=q(".song-counter-note"),description=q(".song-description");
 artist.innerHTML='<a class="soh-song-artist-link" href="index.html"><img src="assets/logo.webp" alt=""><span><strong>Spring of Hope Choir BRICOSS</strong><small>Ready to Serve</small></span></a>';
 const banner=q(".song-art-banner"),bannerName=banner?.querySelector(".banner-copy span");
 if(bannerName)bannerName.innerHTML='<a href="index.html">SPRING OF HOPE CHOIR BRICOSS</a>';
 const audioName=q(".song-audio-heading small");if(audioName)audioName.innerHTML='<a href="index.html">Spring of Hope Choir BRICOSS</a>';
 const meta=node("div","soh-song-meta-line");
 meta.append(q('[data-count="views"]'),document.createTextNode(" views"));
 for(const sel of [".song-meta",".song-writer"]){const e=q(sel);if(e){meta.append(document.createTextNode(" · "),e);}}
 const engagement=node("div","soh-song-engagement");engagement.append(artist,actions);title.append(engagement);
 actions.querySelector("#songDownload .song-action-copy>span").textContent="Download";
 const menu=node("details","soh-song-more");menu.innerHTML='<summary aria-label="More song options" title="More options">•••</summary><div class="soh-song-more-panel"><button type="button" data-copy-song>Copy song link</button>'+ (s.youtube?'<a target="_blank" rel="noopener noreferrer" href="'+esc(s.youtube)+'">Watch on YouTube ↗</a>':'')+(s.listen||s.howwe?'<a target="_blank" rel="noopener noreferrer" href="'+esc(s.listen||s.howwe)+'">Official music platform ↗</a>':'')+'<button type="button" data-more-report>⚑ Report a problem</button></div>';
 actions.append(menu);
 menu.querySelector("[data-more-report]").addEventListener("click",()=>{menu.open=false;q("[data-report-song]").click();});
 menu.querySelector("[data-copy-song]").addEventListener("click",async()=>{menu.open=false;try{await navigator.clipboard.writeText(publicShareUrl(s));status(q("[data-song-status]"),"Song link copied.");M.record(s.title,"shares").catch(()=>status(q("[data-song-status]"),"Copied, but the shared count could not be updated."));}catch{status(q("[data-song-status]"),"Copy the song link from your browser address bar.");}});
 document.addEventListener("click",e=>{if(menu.open&&!menu.contains(e.target))menu.open=false;},{signal});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu.open){menu.open=false;menu.querySelector("summary").focus();}},{signal});
 const info=node("section","soh-song-description-panel");
 const infoHeading=node("div","soh-song-info-heading"),infoText=node("div","soh-song-info-text");infoText.append(meta,description);infoHeading.append(infoText);
 // Keep the existing catalogue lyrics. Show them in a native modal, without leaving the page.
 const oldLyrics=q("#lyrics"),lyricsButton=q("#lyricsToggle"),lyricsPanel=q("#lyricsPanel");
 const lyricsLink=node("div","soh-song-lyrics-link");lyricsLink.id="lyrics";
 const lyricsDialog=node("dialog","soh-song-lyrics-dialog");lyricsDialog.id="lyricsDialog";lyricsDialog.setAttribute("aria-labelledby","lyricsDialogTitle");
 const lyricsHeader=node("header","soh-song-lyrics-header");
 const lyricsHeaderText=node("div","soh-song-lyrics-heading");
 const lyricsTitle=node("h2","");lyricsTitle.id="lyricsDialogTitle";lyricsTitle.textContent="Lyrics";
 const lyricsSong=node("p","");lyricsSong.textContent=s.title+" · Spring of Hope Choir BRICOSS";
 lyricsHeaderText.append(lyricsTitle,lyricsSong);
 const closeLyrics=node("button","soh-song-lyrics-close");closeLyrics.type="button";closeLyrics.setAttribute("aria-label","Close lyrics");closeLyrics.textContent="×";closeLyrics.addEventListener("click",()=>lyricsDialog.close());
 lyricsHeader.append(lyricsHeaderText,closeLyrics);
 lyricsButton.innerHTML=icon("lyrics")+"<span>Lyrics</span>";lyricsButton.removeAttribute("aria-expanded");lyricsButton.setAttribute("aria-haspopup","dialog");lyricsButton.setAttribute("aria-controls","lyricsDialog");
 lyricsLink.append(lyricsButton);infoHeading.append(lyricsLink);info.append(infoHeading);
 lyricsPanel.hidden=false;lyricsDialog.append(lyricsHeader,lyricsPanel);oldLyrics.remove();root.append(lyricsDialog);
 lyricsDialog.addEventListener("click",e=>{if(e.target!==lyricsDialog)return;const b=lyricsDialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)lyricsDialog.close();});
 const audioSection=q("#audio");if(audioSection){
  audioSection.classList.add("soh-song-inline-audio");
  const audio=audioSection.querySelector("audio"),audioControls=audioSection.querySelector(".song-audio-controls");
  if(audio&&audioControls){const volume=node("input","soh-song-volume-range");volume.type="range";volume.min="0";volume.max="1";volume.step="0.01";volume.setAttribute("aria-label","Audio volume");
   const syncVolume=()=>{volume.value=String(audio.muted?0:audio.volume);volume.style.setProperty("--song-progress",String(Number(volume.value)*100)+"%");};
   volume.addEventListener("input",()=>{audio.volume=Number(volume.value);audio.muted=false;syncVolume();},{signal});audio.addEventListener("volumechange",syncVolume,{signal});syncVolume();audioControls.append(volume);
  }info.append(audioSection);
 }
 const counts=node("div","soh-song-download-lines");
 for(const [key,label,ico] of [["audioDownloads","Audio downloads","music"],["videoDownloads","Video downloads","video"]]){
  const line=node("div","soh-song-download-line"),labelNode=node('span','soh-song-download-label');line.innerHTML=icon(ico);labelNode.append(document.createTextNode(label+" ("),q('[data-count="'+key+'"]'),document.createTextNode(")"));line.append(labelNode);counts.append(line);
 }
 info.append(counts,note);note.textContent="Totals across the app and website. Downloads count links opened.";
 const commentStat=q('[data-public-comment-count]');commentStat.hidden=true;q('#song-comment').append(commentStat);
 stats.remove();
 const candidates=[...related,...C.songs.filter(x=>x!==s&&x.title!==s.title&&x.album!==s.album)].filter(x=>x.published!==false&&!x.comingSoon&&!x.coming);
 const unique=[...new Map(candidates.map(x=>[x.title,x])).values()];
 const recommendations=node("section","soh-song-recommendations");
 recommendations.innerHTML='<div class="soh-song-side-heading"><h2>More from Spring of Hope Choir</h2><a href="music.html">See all ›</a></div><div class="soh-song-recommendation-list" tabindex="0" role="region" aria-label="Scrollable song recommendations">'+unique.map(x=>'<a class="soh-song-recommendation" href="'+esc(songUrl(x))+'"><span class="soh-song-thumb">'+image(x,'loading="lazy"')+'<span aria-hidden="true">▶</span></span><span><strong>'+esc(x.title)+'</strong><small>Spring of Hope Choir BRICOSS</small><small data-global-view-title="'+esc(x.title)+'" data-global-view-prefix="'+esc(x.album)+'">'+esc(x.album)+' · '+esc(songViewLabel(x.title))+'</small></span></a>').join("")+'</div>';
 const move=(col,sel)=>{const e=q(sel);if(e)col.append(e);};
 if(q("#video"))move(main,"#video");else if(banner)main.append(banner);
 main.append(title,info);
 move(main,".song-notice");move(main,"#song-comment");
 if(unique.length){aside.append(recommendations);const upNext=q("#up-next");if(upNext)recommendations.insertBefore(upNext,recommendations.querySelector(".soh-song-recommendation-list"));}else move(aside,"#up-next");
 move(aside,".song-support");
 if(banner&&banner.parentNode!==main){const art=node("section","soh-song-artwork-panel");art.innerHTML='<h2>Song artwork</h2><a class="soh-song-artwork-link" href="'+esc(albumUrl(s.album))+'">'+image(s,'loading="lazy"')+'</a><a class="soh-song-artwork-caption" href="'+esc(albumUrl(s.album))+'">'+esc(s.album)+'</a>';aside.append(art);banner.remove();}
 q(".song-keep-listening")?.remove();
 aside.setAttribute("aria-label","Up next and recommended choir music");
 grid.append(main,aside);root.prepend(grid);
 // Keep the original report trigger and dialogs; the menu uses the same trigger.
}

function showSong(song=s,startMode=startingMode){
 const s=song;
 if(isAppSong&&!["video","audio"].includes(startMode))startMode="";
 if(pageController)pageController.abort();
 pageController=new AbortController();const signal=pageController.signal;
 if(media)media.pause();
 if(activeSong){const replacement=root.cloneNode(false);root.replaceWith(replacement);root=replacement;}
 activeSong=s;
 document.title=s.title+" | Spring of Hope Choir BRICOSS";
 const id=youtubeId(s.youtube),hasVideo=/^[\w-]{11}$/.test(id),album=C.albums.some(a=>a.name===s.album)?albumUrl(s.album):"music.html#all-songs";
 const related=C.songs.filter(x=>x.album===s.album&&x.title!==s.title);
const realBanner=s.title.toLowerCase()==="yahweh"&&s.cover==="assets/yahweh.jpeg";
root.innerHTML=`<section class="song-art-banner" aria-label="Official song artwork">${realBanner?`<img class="banner-image" src="assets/yahweh-song-banner.jpg" alt="Yahweh official banner">`:`<img class="banner-bg" src="${esc(s.cover)}" alt="" aria-hidden="true"><div class="banner-copy"><span>SPRING OF HOPE CHOIR BRICOSS</span><h2>${esc(s.title)}</h2><p>Music · People · Purpose</p></div><img class="banner-cover" src="${esc(s.cover)}" alt="${esc(s.title)} artwork">`}${hasVideo?`<a href="#video" class="song-poster-play" aria-label="Go to official music video">▶</a>`:""}</section>
<section class="song-title-area"><p class="song-album-name"><a href="${esc(album)}">${esc(s.album)}</a></p><h2 id="songTitle">${esc(s.title)}</h2><p class="song-artist">Spring of Hope Choir BRICOSS</p>${s.date?`<p class="song-meta">Released ${esc(s.date)}</p>`:""}${s.writer?`<p class="song-writer">Written by ${esc(s.writer)}</p>`:""}<p class="song-description">${esc(s.description||"Listen to "+s.title+" by Spring of Hope Choir BRICOSS.")}</p></section>
${hasVideo?`<section id="video" aria-label="Official video">${videoFrame(id,s.title+" official music video",false,isAppSong&&startMode==="video")}<div class="song-video-toolbar"><span>Official video</span><a href="${esc(s.youtube)}" target="_blank" rel="noopener noreferrer">▶ Watch on YouTube</a></div></section>`:""}
${(isAppSong||s.audio||s.listen||s.howwe)?`<section id="audio" class="song-audio-section" aria-label="Audio player"><div class="song-audio-heading"><span class="song-audio-tile">${icon("music")}</span><div><strong>Listen to the song</strong><small>Spring of Hope Choir BRICOSS</small></div></div>${s.audio?`<audio controls preload="${isAppSong&&window.SOHBackgroundAudio?.supports(s)?"none":"metadata"}" ${isAppSong&&window.SOHBackgroundAudio?.supports(s)?"":`src="${esc(s.audio)}"`} aria-label="Listen to ${esc(s.title)}"></audio><div class="song-audio-controls" hidden><button class="song-play-control" type="button" data-audio-play aria-label="Play song">${icon("play")}</button><span class="song-audio-time"><span data-audio-elapsed>0:00</span> / <span data-audio-duration>--:--</span></span><input type="range" data-audio-seek min="0" max="1" value="0" step="0.1" aria-label="Seek through song" disabled><button class="song-volume-control" type="button" data-audio-mute aria-label="Mute song" aria-pressed="false">${icon("volume")}</button></div>`:""}${!s.audio?`<p class="soh-playback-notice">Audio is not available in the in-app player yet.${s.listen||s.howwe?" Use the official music platform below.":""}</p>`:""}${s.listen||s.howwe?`<a class="song-listen-link" href="${esc(s.listen||s.howwe)}" target="_blank" rel="noopener noreferrer">Listen on the official music platform ${icon("external")}</a>`:""}</section>`:""}
<div class="song-actions" aria-label="Song actions">${actionCard({reaction:"like",iconName:"thumbUp",label:"Likes",count:"likes"})}${actionCard({reaction:"favourite",iconName:"star",label:"Favourites",count:"favourites"})}${actionCard({share:true,iconName:"share",label:"Shares",count:"shares"})}${actionCard({id:"songDownload",iconName:"download",label:"Downloads",count:"downloads"})}</div>
<div class="song-stats" aria-label="Song activity across app and website">${statistic("eye","Views","views")}<div class="song-stat"><span class="song-stat-icon">${icon("comment")}</span><b data-public-comment-count>—</b><small>Comments</small></div>${statistic("music","Audio downloads","audioDownloads")}${statistic("video","Video downloads","videoDownloads")}</div>
<p class="song-counter-note">Totals across the app and website. Downloads count links opened.</p><p class="song-notice" data-song-status role="status"></p>
<section class="song-section-box song-disclosure" id="lyrics"><div class="song-section-heading"><span class="song-section-icon">${icon("lyrics")}</span><div class="song-section-copy"><h2>Lyrics</h2><p class="song-preview-help">Read the official lyrics supplied by the choir.</p></div><button type="button" id="lyricsToggle" aria-expanded="false" aria-controls="lyricsPanel">Show lyrics <span aria-hidden="true">⌄</span></button></div><div class="song-lyrics" id="lyricsPanel" style="text-align:${["left","center","right"].includes(s.lyricsAlign)?s.lyricsAlign:"left"}" hidden>${esc(s.lyrics||"Lyrics for this song have not been restored yet.")}</div></section>
<section class="song-section-box song-disclosure soh-discussion-section" id="song-comment"><div class="song-section-heading"><span class="song-section-icon">${icon("comment")}</span><div class="song-section-copy"><h2>Comments <span id="publicCommentHeading" class="guest-comment-total"></span></h2><p class="song-preview-help" id="guestCommentPreview">Public discussion</p></div><button type="button" id="commentToggle" aria-controls="commentPanel" aria-expanded="true">Hide comments ⌃</button></div><div id="commentPanel"><div class="guest-comments" id="guestComments"><div class="guest-comment-list-toolbar"><div><label for="guestCommentSort">Sort by</label><select id="guestCommentSort" disabled><option value="newest">Newest first</option><option value="liked">Most liked</option></select></div><button type="button" id="guestCommentRefresh" disabled>Refresh</button></div><div id="guestCommentComposer"></div><p id="guestCommentStatus" class="guest-comment-status" role="status" aria-live="polite">Connecting to comments…</p><div id="guestCommentList" class="guest-comment-list"></div><button type="button" id="guestCommentMore" class="guest-comment-more" hidden>Load more comments</button></div></div></section>
${related.length?`<section class="song-keep-listening"><h2>More from ${esc(s.album)}</h2><div class="song-related-grid">${related.map(x=>`<a class="song-related" href="${esc(songUrl(x)+(isAppSong?"&selected=1":""))}">${image(x,'loading="lazy"')}<b>${esc(x.title)}</b><small>${esc(x.album)}</small></a>`).join("")}</div></section>`:""}
<section class="song-section-box song-support"><h2>🎁 Support Spring of Hope Choir</h2><p>Stream, watch and follow us on official platforms.</p><div class="song-support-links"><a href="https://www.youtube.com/@SpringOfHopechoir_BRICOSS?sub_confirmation=1" target="_blank" rel="noopener noreferrer"><strong class="yt">▶</strong><span>YouTube<small>Watch &amp; Subscribe</small></span></a><a href="https://www.tiktok.com/@springofhopechoirbricoss" target="_blank" rel="noopener noreferrer"><strong class="tt">♪</strong><span>TikTok<small>Follow us</small></span></a><a href="https://play.mdundo.com/artist/337148/Spring-Of-Hope-Choir-BRICOSS" target="_blank" rel="noopener noreferrer"><strong class="md">♫</strong><span>Mdundo<small>Listen to music</small></span></a></div></section>
<button type="button" class="song-report" data-report-song>⚑ Report a problem with this song</button>
<dialog class="song-download-dialog" id="downloadDialog"><header><h2>Download this song</h2><form method="dialog"><button aria-label="Close" type="submit">×</button></form></header><p>Select an available format.</p>${s.audio?`<a href="${esc(s.audio)}" data-download-format="audioDownloads" target="_blank" rel="noopener noreferrer">♫ Download Audio ↓</a>`:'<div class="unavailable">Audio download not available</div>'}<div class="unavailable">Video download not connected yet</div></dialog>`;
 // Reuse the initial audio element across songs for uninterrupted, user-authorized playback.
 const newAudio=$(".song-audio-section audio",root);
 if(newAudio){
   if(media){const src=newAudio.getAttribute("src");if(src)media.src=src;else{media.removeAttribute("src");media.load();}media.setAttribute("aria-label",newAudio.getAttribute("aria-label"));newAudio.replaceWith(media);}
   else media=newAudio;
 }else if(media){media.removeAttribute("src");media.load();}
 mountSharedSongReport(root,s);bindReactions(root,s,signal);bindAudio(root,signal,s,C);
 // App-only layout event: reorder the embedded video before the autoplay API binds it.
 const appDetails=isAppSong?{song:s,catalog:C,startMode,resumeAudio:resumeAudio&&s===song&&s.title===params.get("song"),signal,viewLabel:songViewLabel}:null;
 if(appDetails)root.dispatchEvent(new CustomEvent("soh-app-song-layout",{bubbles:true,detail:appDetails}));
 window.SOHSongAutoplay?.mount(root,s,{catalog:C,songUrl,youtubeId,startMode,transition:changeSong,signal,appMode:isAppSong,viewLabel:(isAppSong||document.body.classList.contains("soh-public-song-v2"))?songViewLabel:null});
 layoutPublicSong(root,s,related,signal);
 if(hasVideo){fetch("/scripts/public-video-metadata.json").then(r=>r.ok?r.json():null).then(map=>{const m=map?.[id],v=Number(m?.statistics?.viewCount);const bar=root.querySelector(".song-video-toolbar");if(!signal.aborted&&bar&&m?.status?.privacyStatus==="public"&&Number.isSafeInteger(v)&&v>=0){const count=document.createElement("span");count.className="soh-youtube-views";count.textContent=v.toLocaleString("en-US")+" YouTube views"+(m.checkedOn?" · checked "+m.checkedOn:"");bar.append(count)}}).catch(()=>{})}window.dispatchEvent(new Event("soh-metrics-change"));
 const commentRoot=root;
 import(document.body.classList.contains("soh-public-song-v2")?"./guest-comments.mjs?v=6":"./guest-comments.mjs?v=5").then(m=>{if(!signal.aborted)return m.mountGuestComments(commentRoot,s.title,null,{signal});}).catch(()=>{if(signal.aborted)return;const el=$("#guestCommentStatus",commentRoot);if(el)el.textContent="Comments are temporarily unavailable. Please try again later.";});
const toggleLyrics=()=>{const dialog=$("#lyricsDialog",root);if(dialog){if(!dialog.open)dialog.showModal();return;}const panel=$("#lyricsPanel"),button=$("#lyricsToggle");panel.hidden=!panel.hidden;button.textContent=panel.hidden?"Show lyrics ⌄":"Hide lyrics ⌃";button.setAttribute("aria-expanded",String(!panel.hidden));};
$("#lyricsToggle").addEventListener("click",toggleLyrics);$("#commentToggle").addEventListener("click",()=>{const p=$("#commentPanel"),b=$("#commentToggle");p.hidden=!p.hidden;b.textContent=p.hidden?"See all ⌄":"Hide comments ⌃";b.setAttribute("aria-expanded",String(!p.hidden))});
$("#songDownload").addEventListener("click",()=>$("#downloadDialog").showModal());
if(location.hash==="#lyrics"){toggleLyrics();if(!$("#lyricsDialog",root))requestAnimationFrame(()=>$("#lyrics").scrollIntoView())}else if(location.hash==="#song-comment"){requestAnimationFrame(()=>$("#song-comment").scrollIntoView())}
 if(appDetails)root.dispatchEvent(new CustomEvent("soh-app-song-ready",{bubbles:true,detail:appDetails}));
}
 function changeSong(song,mode,url){
   history.pushState(null,"",url);
   showSong(song,mode);
 }
 window.addEventListener("popstate",()=>{
   const song=byTitle(new URLSearchParams(location.search).get("song")||document.body.dataset.seoSong);
   if(activeSong&&song&&song!==activeSong)showSong(song,"");
 });
 function openPromotion(){
if(document.body.dataset.seoSong||params.get("from_promo")==="1"||params.get("from_share")==="1"||appAudio){showSong(s,startingMode);return}
const candidates=(isAppSong&&window.SOHSongAutoplay?.queue?window.SOHSongAutoplay.queue(C):C.songs).filter(x=>x.title!==s.title&&x.published!==false&&!x.comingSoon&&!x.coming&&/^[\w-]{11}$/.test(youtubeId(x.youtube)));
if(!candidates.length){showSong();return}
const now=new Date(),key=s.title+"-"+now.getUTCFullYear()+"-"+now.getUTCMonth()+"-"+now.getUTCDate();let hash=0;for(const char of key)hash=((hash*31)+char.charCodeAt(0))>>>0;const picked=candidates[hash%candidates.length];
const REQUIRED_MS=10000,site=$("#songSite"),overlay=document.createElement("div");overlay.className="soh-entry-promo";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-labelledby","promoTitle");
overlay.innerHTML=`<div class="soh-entry-promo-stage"><div class="soh-entry-promo-brand">SPRING OF HOPE CHOIR · BRICOSS</div><div class="soh-entry-promo-content"><p class="soh-entry-promo-label">DISCOVER ANOTHER SONG</p><h2 class="soh-entry-promo-title" id="promoTitle">${esc(picked.title)}</h2><div class="soh-entry-promo-video">${videoFrame(youtubeId(picked.youtube),picked.title+" choir promotion",true,appSelected)}</div><p class="soh-entry-promo-note" id="promoNote">${isAppSong?"A short choir promotion. Tap Play if your browser blocks automatic playback.":"A short choir promotion. Use the video\u0027s sound control to listen."}</p><div class="soh-entry-promo-actions"><a class="soh-entry-promo-explore" href="${esc(songUrl(picked)+"&from_promo=1"+(isAppSong?"&selected=1":""))}">Explore ${esc(picked.title)}</a><button class="soh-entry-promo-skip" id="promoSkip" type="button" disabled>Skip Ad in 10s</button></div></div></div>`;
site.inert=true;document.body.classList.add("soh-entry-promo-open");document.body.append(overlay);const skip=$("#promoSkip",overlay),note=$("#promoNote",overlay);
const start=performance.now();let timer=null,finished=false;
function ready(){return performance.now()-start>=REQUIRED_MS}
function update(){const remaining=Math.max(0,Math.ceil((REQUIRED_MS-(performance.now()-start))/1000));if(remaining===0){skip.disabled=false;skip.textContent="Skip Ad";note.textContent="You can continue to your song.";clearInterval(timer)}else{skip.textContent="Skip Ad in "+remaining+"s"}}
function close(){if(finished||!ready())return;finished=true;clearInterval(timer);document.removeEventListener("keydown",escape);overlay.remove();document.body.classList.remove("soh-entry-promo-open");site.inert=false;showSong(s,startingMode);if(isAppSong||!location.hash){window.scrollTo(0,0);$("#songShareTop").focus({preventScroll:true})}}
function escape(e){if(e.key==="Escape"&&ready()){e.preventDefault();close()}}
skip.addEventListener("click",close);document.addEventListener("keydown",escape);timer=setInterval(update,100);update();$(".soh-entry-promo-explore",overlay).focus({preventScroll:true});
}
openPromotion();
})();




