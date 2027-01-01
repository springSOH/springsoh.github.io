(async () => {
'use strict';
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)], q=new URLSearchParams(location.search);
if(window.SOH_CATALOG_READY)await window.SOH_CATALOG_READY;
const c=window.SOH_CATALOG||{}, songs=c.songs||[], albums=c.albums||[], events=(window.SOH_EVENTS||[]).filter(e=>e.published===true);
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const path=(p,k,v)=>p+'?'+k+'='+encodeURIComponent(v);
const songLink=s=>path('/app-song.html','song',s.title)+'&selected=1', albumLink=a=>path('/app-album.html','album',a.name), eventLink=e=>path('/app-event-detail.html','id',e.id);
const imageUrl=s=>{if(typeof s==='string'&&/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(s)&&s.length<=150000)return s;try{const u=new URL(s||'/assets/logo.webp',location.origin);if(u.protocol==='https:'||u.origin===location.origin)return u.href}catch{}return '/assets/logo.webp'};
const image=s=>esc(imageUrl(s));
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&!e.target.dataset.fallback){e.target.dataset.fallback='1';e.target.src='/assets/logo.webp'}},true);
const youtubeId=value=>{try{const u=new URL(value),h=u.hostname.toLowerCase();if(u.protocol!=='https:')return '';const id=h==='youtu.be'?u.pathname.split('/')[1]:['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(h)?u.searchParams.get('v')||(/^\/(?:embed|shorts|live)\/([\w-]+)/.exec(u.pathname)||[])[1]:'';return /^[\w-]{11}$/.test(id||'')?id:''}catch{return ''}};
const thumb=s=>youtubeId(s.youtube)?'https://i.ytimg.com/vi/'+youtubeId(s.youtube)+'/hqdefault.jpg':s.cover;
const webSong=s=>path('/soh-web-song.html','song',s.title)+'&report=2';
const safeExternal=u=>{try{let v=new URL(u);return v.protocol==='https:'?esc(v.href):''}catch{return ''}};
const text=(id,v)=>{if($(id))$(id).textContent=v}, show=(id,x)=>{if($(id))$(id).hidden=!x}, fill=(id,h)=>{if($(id))$(id).innerHTML=h};
const date=s=>s?new Date(s+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):'';
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Kampala',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).filter(x=>x.type!=='literal').reduce((a,x)=>(a[x.type]=x.value,a),{});
const now=today.year+'-'+today.month+'-'+today.day;
const latest=[...songs].filter(s=>s.release&&s.date&&s.date<=now).sort((a,b)=>b.date.localeCompare(a.date));
const latestVideo=latest.find(s=>youtubeId(s.youtube));
const featured=latest.find(s=>s.title===c.featured&&s.published!==false&&!s.comingSoon&&!s.coming)||latest.find(s=>s.published!==false&&!s.comingSoon&&!s.coming);
const byTitle=t=>songs.find(s=>s.title===t);
const releases=[...new Set([latestVideo?.title,...(c.newReleases||[]),...latest.map(s=>s.title)].filter(Boolean))].map(byTitle).filter(s=>s&&(!s.date||s.date<=now));
const upcoming=events.filter(e=>/^\d{4}-\d{2}-\d{2}$/.test(e.date||'')&&e.date>=now&&!['cancelled','canceled','draft'].includes(String(e.status||'').toLowerCase())).sort((a,b)=>a.date.localeCompare(b.date)||String(a.start||'99:99').localeCompare(String(b.start||'99:99')));
const past=events.filter(e=>e.date<now).sort((a,b)=>b.date.localeCompare(a.date));
let fav=[];try{const read=k=>{const x=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(x)?x:[]};const saved=read('soh-preview-favourites'),old=read('soh-app-favourites');fav=[...new Set([...saved,...old])];if(old.length){localStorage.setItem('soh-preview-favourites',JSON.stringify(fav));localStorage.removeItem('soh-app-favourites')}}catch{}
const metrics=$('musicSearch')?await import('/original-design/song-metrics.mjs?v=1'):null;
const viewLabel=title=>metrics?metrics.viewLabel(title):'— views';
const songCard=(s,showViews=false)=>'<a class="connected-card" href="'+esc(songLink(s))+'"><img loading="lazy" src="'+image(s.cover)+'" alt=""><span><strong>'+esc(s.title)+'</strong><small>'+esc(s.album||'Spring of Hope Choir')+'</small>'+(showViews===true?'<small class="popular-views">'+esc(viewLabel(s.title))+'</small>':'')+'</span><b aria-hidden="true">›</b></a>';
const albumCard=a=>'<a class="connected-card" href="'+esc(albumLink(a))+'"><img loading="lazy" src="'+image(a.cover)+'" alt=""><span><strong>'+esc(a.name)+'</strong><small>'+songs.filter(s=>s.album===a.name).length+' songs</small></span><b aria-hidden="true">›</b></a>';
const eventCard=e=>'<a class="connected-card connected-event" href="'+esc(eventLink(e))+'"><img loading="lazy" src="'+image(e.image)+'" alt=""><span><small>'+esc(date(e.date))+'</small><strong>'+esc(e.title)+'</strong><small>'+esc(e.venue||e.location)+'</small></span><b aria-hidden="true">›</b></a>';
const empty=(msg)=>'<p class="connected-empty">'+esc(msg)+'</p>';
all('.soh-search-toggle').forEach(b=>b.addEventListener('click',()=>location.href='/app-music.html?search=1'));
all('.home-notification-dot').forEach(e=>e.remove());
const sub=$('homeSubscribeToggle');if(sub)sub.onclick=()=>{location.href='/community.html?form=subscribe#community-forms'};
if($('sohappFeaturedTitle')){
 const s=featured;if(s){
 text('sohappFeaturedTitle',s.title);text('sohappFeaturedDescription',s.description||'Explore the song, lyrics and official video.');text('sohappFeaturedAlbum',s.album||'');show('sohappFeaturedAlbum',!!s.album);text('sohappFeaturedDate',date(s.date));show('sohappFeaturedDateWrap',true);
 $('sohappFeaturedArt').src=imageUrl(s.cover);$('sohappFeaturedArt').alt=s.title+' artwork';
 for(const id of ['sohappFeaturedCardLink','sohappFeaturedArtLink','sohappFeaturedTitleLink','sohappFeaturedOpen','sohappFeaturedListen']){const el=$(id);el.href=songLink(s);el.removeAttribute('aria-disabled')}
 $('sohappFeaturedListen').href=path('/app-song.html','song',s.title)+'&playnext=audio';show('sohappFeaturedPlaySymbol',!!youtubeId(s.youtube));show('sohappFeaturedOpen',!!youtubeId(s.youtube));
 }else{show('sohappFeatured',false)}
 fill('sohappFeaturedSongs',(releases.length?releases:songs).slice(0,6).map(songCard).join('')||empty('Music catalogue unavailable.'));
 const refreshUpcoming=()=>{const dateNow=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Kampala',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const p=Object.fromEntries(dateNow.map(x=>[x.type,x.value]));const todayKey=p.year+'-'+p.month+'-'+p.day;const next=upcoming.find(e=>e.date>=todayKey);const season=window.SOH_AUDITION_SEASON?.get();
 const auditionCard=season?.visible?'<a class="connected-card connected-event" href="/app-auditions.html"><img loading="lazy" src="/assets/about.webp" alt=""><span><small>February '+esc(season.year)+' · exact date TBA</small><strong>Grand Music Auditions</strong><small>BRICOSS · Singing and choir performance</small></span><b aria-hidden="true">›</b></a>':'';
 fill('sohappUpcomingEvents',next?eventCard(next):auditionCard||empty('Upcoming event dates will be announced. Visit Events for the latest information.'));};refreshUpcoming();window.addEventListener('pageshow',refreshUpcoming);setInterval(refreshUpcoming,60000);
}
if($('appHeroVideo')){
 const video=$('appHeroVideo'), toggle=$('appHeroMotion'),poster=document.querySelector('.home-hero-photo'),motion=matchMedia('(prefers-reduced-motion: reduce)');let source='',wanted=false,loaded=false;
 const update=()=>{toggle.textContent=video.paused?'Enable background motion':'Pause background motion'};
 const play=()=>{if(!source)return;wanted=true;if(!loaded){video.src=source;loaded=true}video.play().catch(update)};
 const pause=()=>{wanted=false;video.pause();update()};
 video.addEventListener('playing',()=>{video.classList.add('playing');update()});video.addEventListener('pause',update);video.addEventListener('error',()=>{video.classList.remove('playing');toggle.hidden=true;wanted=false});
 toggle.onclick=()=>video.paused?play():pause();document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause();else if(wanted&&!motion.matches)play()});motion.addEventListener?.('change',()=>{if(motion.matches)pause()});
 fetch('/homepage-background.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(config=>{if(safeExternal(config.posterUrl)&&poster)poster.src=config.posterUrl;if(config.mode!=='video'||!safeExternal(config.videoUrl))return;source=config.videoUrl;toggle.hidden=false;update();const network=navigator.connection;if(config.autoplay!==false&&!motion.matches&&!network?.saveData&&!/^(slow-2g|2g)$/.test(network?.effectiveType||'')&&!document.hidden)play()}).catch(()=>{});
}
if($('musicSearch')){
 const tabs=['featured','songs','new','albums','videos','coming','favourites'];
 let tab=tabs.includes(q.get('tab'))?q.get('tab'):q.get('tab')==='all'?'songs':'featured';
 let expanded=false,index=0,topExpanded=false;
 const carousel=[...new Set([latestVideo,...releases,...songs.filter(s=>!s.date||s.date<=now)].filter(Boolean))];
 const motion=matchMedia('(prefers-reduced-motion: reduce)');let paused=motion.matches,timer=null,touch=null;
 const hero=$('musicHero');
 const renderHero=()=>{const s=carousel[index];if(!s)return;
 fill('musicHero','<div class="connected-feature"><a class="connected-feature-art" href="'+esc(songLink(s))+'"><img src="'+image(s.cover)+'" alt="'+esc(s.title)+' artwork"></a><div><small>FEATURED RELEASE</small><h2>'+esc(s.title)+'</h2><p>'+esc(s.description||'Listen, watch or read lyrics on the official song page.')+'</p><a class="connected-button" href="'+esc(songLink(s))+'">Explore Song →</a></div></div><div class="connected-carousel-controls"><button id="featurePrev" type="button" aria-label="Previous song">‹</button><span>'+ (index+1)+' / '+carousel.length+'</span><button id="featurePause" type="button" aria-label="'+(paused?'Resume':'Pause')+' automatic slideshow">'+(paused?'▶ Play':'Ⅱ Pause')+'</button><button id="featureNext" type="button" aria-label="Next song">›</button></div>');
 const move=d=>{index=(index+d+carousel.length)%carousel.length;renderHero();schedule()};
 $('featurePrev').onclick=()=>move(-1);$('featureNext').onclick=()=>move(1);
 $('featurePause').onclick=()=>{paused=!paused;const b=$('featurePause');b.textContent=paused?'▶ Play':'Ⅱ Pause';b.setAttribute('aria-label',(paused?'Resume':'Pause')+' automatic slideshow');schedule()};
 };
 function schedule(){clearInterval(timer);if(!paused&&!document.hidden&&!hero.hidden&&carousel.length>1)timer=setInterval(()=>{if(hero.contains(document.activeElement))return;index=(index+1)%carousel.length;renderHero()},5500)}
 hero.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();index=(index+(e.key==='ArrowRight'?1:-1)+carousel.length)%carousel.length;renderHero();schedule();});
 hero.addEventListener('touchstart',e=>{touch=e.changedTouches[0]?.screenX},{passive:true});hero.addEventListener('touchend',e=>{if(touch==null)return;const d=e.changedTouches[0]?.screenX-touch;touch=null;if(Math.abs(d)>45){index=(index+(d<0?1:-1)+carousel.length)%carousel.length;renderHero();schedule()}},{passive:true});
 document.addEventListener('visibilitychange',schedule);motion.addEventListener?.('change',e=>{paused=e.matches;renderHero();schedule()});
 const releasedSongs=songs.filter(s=>s.release!==false&&!s.comingSoon&&!s.coming&&(!s.date||s.date<=now));
 const renderPopular=()=>{
  const note=document.querySelector('.popular-view-note'),ready=metrics.getState()==='ready';
  if(!ready){fill('popularSongs',empty(metrics.getState()==='loading'?'Loading shared song rankings…':'Shared view counts are temporarily unavailable.'));if(note)note.textContent='';return}
  const rows=metrics.rank(releasedSongs).slice(0,topExpanded?undefined:3);
  fill('popularSongs',rows.map(({song})=>songCard(song,true)).join('')||empty('No released songs available.'));
  if(note)note.textContent='Ranked by total views across the app and website.';
 };
 window.addEventListener('soh-metrics-change',renderPopular);
 window.addEventListener('pageshow',renderPopular);
 const render=()=>{
 const query=$('musicSearch').value.trim().toLowerCase(),searching=Boolean(query),featured=tab==='featured'&&!searching;
 document.body.classList.toggle('soh-music-search-active',searching);
 all('[data-music-tab]').forEach(b=>{let active=b.dataset.musicTab===tab;b.classList.toggle('active',active);b.setAttribute('aria-pressed',active)});
 const search=s=>[s.title,s.album,s.lyrics,'Spring of Hope Choir BRICOSS'].some(v=>String(v||'').toLowerCase().includes(query));
 let list=tab==='albums'?albums.filter(a=>a.name.toLowerCase().includes(query)||songs.some(s=>s.album===a.name&&search(s))):(tab==='new'?releases:songs).filter(s=>search(s)&&(tab!=='videos'||!!youtubeId(s.youtube))&&(tab!=='favourites'||fav.includes(s.title))&&(tab!=='coming'||(s.date&&s.date>now))&&(tab==='coming'||!s.date||s.date<=now));
 show('newReleasesSection',featured&&releases.length>0);show('popularSection',featured&&releasedSongs.length>0);show('sohComingSoonSection',false);show('musicHero',!searching&&carousel.length>0);show('musicResultsSection',!featured);
 if(!$('featurePrev'))renderHero();schedule();
 fill('newReleaseSongs',releases.slice(0,expanded?releases.length:4).map(songCard).join(''));
 renderPopular();
 text('musicResultTitle',searching?'Search results':({featured:'Songs',songs:'All Songs',new:'New Releases',albums:'Albums',videos:'Music Videos',coming:'Coming Soon',favourites:'Favourites'})[tab]);
 text('musicCount',list.length);fill('musicResults',list.map(tab==='albums'?albumCard:songCard).join('')||empty(searching?'No matching results.':tab==='coming'?'No upcoming music releases are currently listed.':tab==='favourites'?'Save songs to favourites from their song pages.':'No matching results.'));
 };
 all('[data-music-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.musicTab;render();const u=new URL(location.href);u.searchParams.set('tab',tab);history.replaceState(null,'',u)});
 $('musicSearch').oninput=render;
 $('musicSearch').addEventListener('keydown',e=>{if(e.key==='Escape'&&$('musicSearch').value){e.preventDefault();$('musicSearch').value='';render()}});
 if(q.has('search'))$('musicSearch').focus();
 $('seeAllReleases').onclick=()=>{tab='new';render()};$('seeAllPopular').onclick=()=>{topExpanded=!topExpanded;const b=$('seeAllPopular');b.setAttribute('aria-expanded',String(topExpanded));b.textContent=topExpanded?'Show less ‹':'See All ›';renderPopular()};
 $('musicRefresh').onclick=()=>location.reload();$('requestMissingSong').onclick=()=>location.href='/music.html#music-support';render();
}
if($('eventsResults')){
 const render=tab=>{all('[data-event-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.eventTab===tab);b.setAttribute('aria-pressed',b.dataset.eventTab===tab)});let e=tab==='past'?past:tab==='calendar'?[...events].sort((a,b)=>a.date.localeCompare(b.date)):upcoming;fill('eventsResults',e.map(eventCard).join('')||empty('No events are currently listed in this section.'))};
 all('[data-event-tab]').forEach(b=>b.onclick=()=>render(b.dataset.eventTab));render(['past','calendar'].includes(q.get('tab'))?q.get('tab'):'upcoming');
}
const detail=$('restoredDetail');
const btn=(label,url)=>'<a class="connected-button" href="'+esc(url)+'">'+esc(label)+'</a>';
if(detail){
 const file=location.pathname.split('/').pop();
 if(file==='app-song.html'){
 const s=songs.find(s=>s.title.toLowerCase()===(q.get('song')||q.get('title')||'').toLowerCase());
 if(!s){detail.innerHTML=empty('Song not found.')+btn('Browse music','/app-music.html');return}
 const vid=youtubeId(s.youtube),listen=s.listen||s.howwe||s.audio;
 detail.innerHTML=btn('← Music','/app-music.html')+'<img class="connected-art" src="'+image(s.cover)+'" alt="'+esc(s.title)+' artwork"><h1>'+esc(s.title)+'</h1><p>'+esc(s.album)+' · Spring of Hope Choir BRICOSS'+(s.date?' · '+esc(date(s.date)):'')+'</p><p>'+esc(s.description||'')+'</p>'+(vid?'<div class="connected-video"><button id="playSongVideo" type="button" aria-label="Play official video"><img src="'+image(thumb(s))+'" alt=""><span>▶ Watch video</span></button></div>':'')+'<div class="song-mini-player"><img src="'+image(s.cover)+'" alt=""><div><strong>'+esc(s.title)+'</strong><small>Spring of Hope Choir BRICOSS</small>'+(safeExternal(s.audio)?'<audio controls preload="none" src="'+esc(s.audio)+'"></audio>':'<small>Audio unavailable</small>')+'</div></div><div class="connected-actions"><button id="songLike" type="button" class="connected-button" disabled title="Live likes not connected">♡<span>Like</span></button><button id="saveFavourite" class="connected-button" type="button"></button><button id="shareSong" class="connected-button" type="button">Share</button>'+(safeExternal(s.audio)?btn('Download',s.audio):'<button disabled>Download</button>')+'</div><div class="song-stat-row">'+['Views','Likes','Comments','Audio DL','Video DL'].map((label,i)=>'<div><i>'+['◉','♥','☏','♫','▣'][i]+'</i><strong>—</strong><small>'+label+'</small></div>').join('')+'</div>'+(s.lyrics?'<details><summary>Lyrics <span>Show Lyrics</span></summary><p class="connected-lyrics">'+esc(s.lyrics)+'</p></details>':'')+'<section class="song-extra"><h3>Comments</h3><p>Visit the official song page for comments.</p>'+btn('See All',webSong(s))+'</section><section class="song-extra"><h3>Support Spring of Hope Choir</h3><p>Stream, watch and follow us on official platforms.</p><div class="song-platforms">'+btn('YouTube',s.youtube||'https://www.youtube.com/@SpringOfHopechoir_BRICOSS')+btn('TikTok','https://www.tiktok.com/@springofhopechoirbricoss')+btn('Mdundo','https://play.mdundo.com/artist/337148/Spring-Of-Hope-Choir-BRICOSS')+'</div></section>'+ (safeExternal(listen)?btn('Alternative audio source',listen):'')+btn('Full song page / report',webSong(s))+'<p id="songActionStatus" role="status"></p>';
 if($('playSongVideo'))$('playSongVideo').onclick=()=>{const iframe=document.createElement('iframe');iframe.src='https://www.youtube.com/embed/'+vid+'?autoplay=1&playsinline=1&rel=0';iframe.title=s.title+' official video';iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';$('playSongVideo').replaceWith(iframe)};
 const b=$('saveFavourite');const update=()=>{b.textContent=fav.includes(s.title)?'Favourite':'Favourite';b.setAttribute('aria-pressed',fav.includes(s.title))};b.onclick=()=>{const next=fav.includes(s.title)?fav.filter(x=>x!==s.title):[...fav,s.title];try{localStorage.setItem('soh-preview-favourites',JSON.stringify(next));fav=next;update()}catch{text('songActionStatus','Could not save your favourite on this device.')}};update();
 $('shareSong').onclick=async()=>{const url=location.origin+webSong(s);try{if(navigator.share)await navigator.share({title:s.title,url});else{await navigator.clipboard.writeText(url);text('songActionStatus','Song link copied.')}}catch(e){if(e.name!=='AbortError')text('songActionStatus','Open the full song page to share its address.')}};
 }else if(file==='app-album.html'){
 const a=albums.find(a=>a.name.toLowerCase()===(q.get('album')||q.get('name')||'').toLowerCase());detail.innerHTML=a?btn('← Albums','/app-music.html?tab=albums')+'<img class="connected-art" src="'+image(a.cover)+'" alt=""><h1>'+esc(a.name)+'</h1>'+songs.filter(s=>s.album===a.name).map(songCard).join(''):empty('Album not found.')+btn('Browse albums','/app-music.html?tab=albums');
 }else if(file==='app-event-detail.html'){
 const e=events.find(e=>e.id===(q.get('id')||q.get('event')));detail.innerHTML=e?btn('← Events','/app-events.html')+'<img class="connected-art" src="'+image(e.image)+'" alt=""><h1>'+esc(e.title)+'</h1><p>'+esc(date(e.date))+' · '+esc(e.start||'')+'</p><p>'+esc(e.venue||'')+' '+esc(e.location||'')+'</p><p>'+esc(e.description||'')+'</p>'+btn('Book the choir','/booking.html'):empty('Event not found.')+btn('Browse events','/app-events.html');
 }else if(file==='app-view.html'){
 const allowed=['/booking.html','/community.html','/support.html','/get-our-app.html','/member-login.html','/join-choir.html','/tracking.html','/application-track.html','/booking-track.html','/music.html','/events.html','/about.html','/media.html','/faq.html','/charity.html'];
 try{const u=new URL(q.get('url')||'/',location.origin);if(u.origin===location.origin&&allowed.includes(u.pathname)){if(u.pathname==='/application-track.html')u.pathname='/tracking.html';location.replace(u.pathname+u.search+u.hash);return}}catch{}
 detail.innerHTML=empty('This page is unavailable in the app.')+btn('Return home','/app.html');
 }
}
if($('joinBack'))$('joinBack').onclick=()=>location.href='/app-more.html';
if($('joinShareBtn'))$('joinShareBtn').onclick=async()=>{if(navigator.share)try{await navigator.share({title:'Join Spring of Hope Choir',url:location.origin+'/join-choir.html'})}catch{}else location.href='/join-choir.html'};
})();


