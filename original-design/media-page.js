(async()=>{'use strict';
const $=s=>document.querySelector(s);

/* In-page category navigation; links remain shareable and browser history works. */
const tabBar=$('.v67-media-tabs');
const tabs=[...tabBar.querySelectorAll('[role="tab"]')];
const panels=new Map(tabs.map(tab=>[tab.getAttribute('aria-controls'),document.getElementById(tab.getAttribute('aria-controls'))]));
const knownPanel=id=>id==='shorts'?'playlists':panels.has(id)?id:null;
const hashPanel=()=>knownPanel(location.hash.slice(1));
function activatePanel(id,{updateURL=false,scroll=false,focus=false}={}){
  if(!panels.has(id))return;
  for(const tab of tabs){
    const active=tab.getAttribute('aria-controls')===id;
    tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
    panels.get(tab.getAttribute('aria-controls')).hidden=!active;
    if(active&&focus){tab.focus({preventScroll:true});tab.scrollIntoView({block:'nearest',inline:'nearest'});}
  }
  if(updateURL){
    const url=new URL(location.href);url.hash=id;url.searchParams.delete('gallery');url.searchParams.delete('playlist');
    if(url.href!==location.href)history.pushState(null,'',url);
  }
  if(scroll)requestAnimationFrame(()=>tabBar.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
}
for(const tab of tabs)tab.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();activatePanel(tab.getAttribute('aria-controls'),{updateURL:true});
});
tabBar.addEventListener('keydown',e=>{
  const i=tabs.indexOf(e.target);if(i<0)return;
  const step={'ArrowLeft':-1,'ArrowRight':1}[e.key];
  let next=step!==undefined?(i+step+tabs.length)%tabs.length:e.key==='Home'?0:e.key==='End'?tabs.length-1:-1;
  if(next<0)return;e.preventDefault();activatePanel(tabs[next].getAttribute('aria-controls'),{updateURL:true,focus:true});
});
for(const link of document.querySelectorAll('.soh-media-stage a[href^="#"]')){
  const id=knownPanel(link.hash.slice(1));if(!id)continue;
  link.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();activatePanel(id,{updateURL:true,scroll:true});});
}
function restoreFromHash(){const id=hashPanel();if(id||!location.hash)activatePanel(id||'videos');}
window.addEventListener('hashchange',restoreFromHash);
window.addEventListener('popstate',restoreFromHash);
activatePanel(hashPanel()||'videos');

const archive=window.SOH_MEDIA_ARCHIVE;
const appMode=document.documentElement.classList.contains('soh-app-content');
if(appMode&&window.SOH_CATALOG_READY)await window.SOH_CATALOG_READY;
const catalogueToday=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Kampala',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).filter(x=>x.type!=='literal').reduce((a,x)=>(a[x.type]=x.value,a),{});
const catalogueNow=catalogueToday.year+'-'+catalogueToday.month+'-'+catalogueToday.day;
const songs=(window.SOH_CATALOG?.songs||[]).filter(s=>s.title&&s.published!==false&&s.isPublished!==false&&s.hidden!==true&&!s.comingSoon&&!s.coming&&!['draft','private','unpublished','hidden','coming-soon'].includes(String(s.status||'').toLowerCase())&&(!s.date||s.date<=catalogueNow));
const songPage=s=>(appMode?'app-song.html':'soh-web-song.html')+'?song='+encodeURIComponent(s.title)+'&report=2';
const el=(tag,cls,txt)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(txt!==undefined)node.textContent=txt;return node};
function image(src,alt){const img=el('img');img.src=src||'assets/logo.webp';img.alt=alt||'';img.loading='lazy';img.onerror=()=>{img.onerror=null;img.src='assets/logo.webp'};return img}
const icons={'YouTube':['▶','#e5001d'],'TikTok':['♪','#101014'],'Facebook':['f','#1877f2'],'Instagram':['◎','#c13584'],'Spotify':['≋','#158d46'],'Mdundo':['♫','#d27b00'],'Howwe':['H','#e95628'],'Apple Music':['♫','#e93654'],'Amazon Music':['a','#1275a8'],'LinkedIn':['in','#0a66c2'],'Music In Africa':['M','#477b40'],'Ettendo':['e','#075e4b'],'WhatsApp':['◉','#168643'],'X':['𝕏','#111'],'Telegram':['➤','#2082b6']};
const platforms=[...archive.platforms,{title:'WhatsApp',description:'Join the choir group',link:'https://chat.whatsapp.com/L7pwKLh89t63piaUSo8TVe?s=cl&p=a&mlu=4&ilr=4&iam=2'},{title:'X',description:'Choir news & updates',link:'https://x.com/springofhope01'},{title:'Telegram',description:'Join our community',link:'https://t.me/springofhopechoir'}];
for(const p of platforms){const a=el('a','v67-platform');a.href=p.link;a.target='_blank';a.rel='noopener noreferrer';const [symbol,color]=icons[p.title]||['↗','#444'];const icon=el('span','media-platform-icon',symbol);icon.style.setProperty('--platform-color',color);icon.setAttribute('aria-hidden','true');const label=el('span');label.append(el('b','',p.title),el('small','',p.description));a.append(icon,label);$('#v68PlatformGrid').append(a)}
const videos=songs.filter(s=>/^https:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\//i.test(s.youtube||'')).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
function videoThumbnail(s){const clip=String(s.youtube||'').match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);const img=image(clip?'https://i.ytimg.com/vi/'+clip[1]+'/hqdefault.jpg':s.cover,s.title);if(clip)img.onerror=()=>{img.onerror=null;img.src=s.cover||'assets/logo.webp'};return img}
const latest=songs.filter(s=>s.release&&s.date).sort((a,b)=>b.date.localeCompare(a.date));
const latestVideo=latest.find(s=>videos.some(v=>v.title===s.title));
const featured=appMode?(latestVideo||videos[0]):videos[0],feature=$('#mediaFeaturedVideo');
if(feature&&featured){
 const hasVideo=videos.some(s=>s.title===featured.title);
 const visual=el('a','media-feature-visual');visual.href=appMode?songPage(featured):songPage(featured)+'#video';visual.setAttribute('aria-label','Open '+featured.title+' song page');visual.append(videoThumbnail(featured),el('span','media-feature-play',hasVideo?'▶':'♫'));
 const copy=el('div','media-feature-copy');copy.append(el('small','',appMode?'Latest Release':'Featured Music Video'),el('h2','',featured.title),el('p','media-feature-kind',hasVideo?'Official music video':'Music release'));
 if(featured.description)copy.append(el('p','',featured.description));
 const actions=el('div','media-feature-actions'),watch=el('a','media-feature-primary',hasVideo?'▶ Watch Video':'♫ Listen'),detail=el('a','media-feature-secondary','♫ Song Page');watch.href=visual.href;detail.href=songPage(featured);actions.append(watch,detail);copy.append(actions);feature.replaceChildren(visual,copy);feature.hidden=false;
}
const grid=$('#sohMusicVideoGrid'),search=$('#mediaVideoSearch');
function renderVideos(){
 const q=(search?.value||'').trim().toLowerCase();const matches=videos.filter(s=>(s.title+' '+(s.album||'')).toLowerCase().includes(q));if(appMode&&!q&&matches.length>1&&featured){const i=matches.findIndex(s=>s.title===featured.title);if(i>=0)matches.splice(i,1);}grid.replaceChildren();
 for(const s of matches){const card=el('article','soh-media-video-card'),visual=el('a','visual');visual.href=songPage(s);visual.setAttribute('aria-label','Watch '+s.title);const play=el('span','play-icon','▶');play.setAttribute('aria-hidden','true');visual.append(videoThumbnail(s),play);const body=el('div','body'),action=el('a','action','Open song page ↗');action.href=songPage(s);body.append(el('h3','',s.title),el('p','','Official music video · '+(s.album||'Single')),action);card.append(visual,body);grid.append(card)}
 if(!matches.length)grid.append(el('div','soh-media-empty',q?'No videos match your search.':'No music videos have been published yet.'));
}
search?.addEventListener('input',renderVideos);renderVideos();
const find=title=>songs.find(s=>s.title.toLowerCase()===title.toLowerCase())||({'Boogere':'Bogere','Bright Comprehensive':'Bright Comprehensive Maddu'}[title]&&songs.find(s=>s.title===({'Boogere':'Bogere','Bright Comprehensive':'Bright Comprehensive Maddu'}[title])));
const galleryData=[
{id:'choir-family',title:'Choir Family',description:'Photographs from the choir’s journey.',photos:[['assets/choir.jpg','Spring of Hope Choir BRICOSS'],['assets/about.webp','A choir ministry moment']]},
{id:'music-releases',title:'Music Releases',description:'Official artwork from our albums and song releases.',photos:songs.filter(s=>s.cover).map(s=>[s.cover,s.title+' · '+s.album])},
{id:'ministry-outreach',title:'Ministry & Outreach',description:'Archived ministry and event announcements.',photos:[['assets/event-matuga-2026.webp','Matuga Special Ministration · Event announcement'],['assets/event-kireka-2026.webp','Kireka Camp Meeting · Event announcement']]}
];
const galleryDialog=$('#mediaGalleryDialog'),playlistDialog=$('#mediaPlaylistDialog');let activeGallery=null,photoIndex=0;
function showDialog(dialog){if(dialog.open)return;dialog.showModal()}
function renderPhoto(){const [src,caption]=activeGallery.photos[photoIndex];const img=$('#mediaViewerImg');img.src=src;img.alt=caption;img.onerror=()=>{img.onerror=null;img.src='assets/logo.webp'};$('#mediaViewerCaption').textContent=caption;$('#mediaViewerCounter').textContent=(photoIndex+1)+' / '+activeGallery.photos.length;$('#mediaPrev').disabled=photoIndex===0;$('#mediaNext').disabled=photoIndex===activeGallery.photos.length-1}
function movePhoto(delta){if(!activeGallery)return;const next=photoIndex+delta;if(next>=0&&next<activeGallery.photos.length){photoIndex=next;renderPhoto()}}
function openGallery(g){activeGallery=g;photoIndex=0;$('#mediaGalleryTitle').textContent=g.title;renderPhoto();showDialog(galleryDialog)}
function cardButton(cls,title,description,cover,tag,handler){const button=el('button',cls);button.type='button';button.append(image(cover,''));const body=el('span','media-card-body');body.append(el('strong','',title),el('small','',description),el('span','',tag));button.append(body);button.addEventListener('click',handler);return button}
for(const g of galleryData)if(g.photos.length)$('#mediaGalleryGrid').append(cardButton('media-gallery-card',g.title,g.description,g.photos[0][0],g.photos.length+' images · Open gallery',()=>openGallery(g)));
$('#mediaPrev').addEventListener('click',()=>movePhoto(-1));$('#mediaNext').addEventListener('click',()=>movePhoto(1));
galleryDialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();movePhoto(-1)}else if(e.key==='ArrowRight'){e.preventDefault();movePhoto(1)}});
let touchX;$('#mediaViewerImg').addEventListener('touchstart',e=>touchX=e.changedTouches[0].clientX,{passive:true});$('#mediaViewerImg').addEventListener('touchend',e=>{if(touchX===undefined)return;const dx=e.changedTouches[0].clientX-touchX;if(Math.abs(dx)>50)movePhoto(dx>0?-1:1);touchX=undefined},{passive:true});
const playlists=archive.playlists.filter(p=>p.active!==false).map(p=>({...p,entries:p.id==='new-releases'?songs.filter(s=>s.release).sort((a,b)=>(b.date||'').localeCompare(a.date||'')):p.songs.map(find).filter(Boolean)}));
function openPlaylist(p){$('#mediaPlaylistTitle').textContent=p.title;$('#mediaPlaylistDescription').textContent=p.description;const list=$('#mediaPlaylistList');list.replaceChildren();for(const s of p.entries){const a=el('a');a.href=songPage(s);const label=el('span');label.append(el('strong','',s.title),el('small','',s.album));a.append(image(s.cover,''),label,el('span','media-playlist-arrow','▶'));list.append(a)}showDialog(playlistDialog)}
for(const p of playlists){const fallback=p.entries[0]?.cover||'assets/logo.webp';$('#mediaPlaylistGrid').append(cardButton('media-playlist-card',p.title,p.description,fallback,p.entries.length+' songs · Open playlist',()=>openPlaylist(p)))}
for(const dialog of [galleryDialog,playlistDialog]){dialog.querySelector('.media-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});}

/* Use the same catalogues as the Music and Events pages. */
const allSongList=$('#mediaAllSongList');
for(const s of [...songs].sort((a,b)=>(b.date||'').localeCompare(a.date||''))){
  const a=el('a');a.href=songPage(s);const label=el('span');
  label.append(el('strong','',s.title),el('small','',s.album||'Single'));
  a.append(image(s.cover,''),label,el('span','media-playlist-arrow','▶'));allSongList.append(a);
}
if(!songs.length)allSongList.append(el('div','soh-media-empty','No published songs are listed yet.'));
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Kampala',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).reduce((a,p)=>(a[p.type]=p.value,a),{});
const day=today.year+'-'+today.month+'-'+today.day;
const isPast=e=>/^\d{4}-\d{2}-\d{2}$/.test(e.date||'')&&e.date<day;
const events=(window.SOH_EVENTS||[]).filter(e=>e.published!==false&&!['cancelled','canceled','draft','private','unpublished','hidden'].includes(String(e.status).toLowerCase())).sort((a,b)=>Number(isPast(a))-Number(isPast(b))||(isPast(a)?String(b.date||'').localeCompare(String(a.date||'')):String(a.date||'').localeCompare(String(b.date||''))));
const eventGrid=$('#mediaEventGrid');
for(const e of events){
  const item=el('article','media-event-card');const info=el('div');
  const date=new Date((e.date||'')+'T12:00:00+03:00');
  const dateText=Number.isNaN(date.getTime())?'Date to be announced':new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'Africa/Kampala'}).format(date);
  info.append(el('span','media-event-status'+(isPast(e)?'':' upcoming'),isPast(e)?'Archived announcement':'Upcoming event'),el('h3','',e.title),el('p','',dateText),el('p','',[e.venue,e.location].filter(Boolean).join(' · ')));
  if(e.image)item.append(image(e.image,''));
  item.append(info);eventGrid.append(item);
}
if(!events.length)eventGrid.append(el('div','soh-media-empty','No published choir events are listed yet.'));

const query=new URLSearchParams(location.search);const playlist=playlists.find(p=>p.id===query.get('playlist'));if(playlist){activatePanel('playlists',{scroll:true});openPlaylist(playlist)}
const gallery=galleryData.find(g=>g.id===query.get('gallery'));if(gallery){activatePanel('photo-gallery',{scroll:true});openGallery(gallery)}
})();
