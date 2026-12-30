export function restoreLayouts(files,catalog,videos,templates,artSlugs){
 const base="https://springofhopechoir.site";
 const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const slug=s=>String(s).trim().toLowerCase().normalize("NFKC").replace(/\s+/g,"-").replace(/[^a-z0-9-]/g,"-").replace(/-+/g,"-");
 const img=s=>String(s.cover||"/assets/logo.webp").startsWith("https://")?s.cover:"/"+String(s.cover||"assets/logo.webp").replace(/^\/+/,"");
 const url=s=>"/songs/"+slug(s.title)+".html",aurl=a=>"/songs/album-"+slug(a)+".html";
 const yid=s=>String(s.youtube||"").match(/(?:youtu\.be\/|[?&]v=)([\w-]{11})(?:[?&#/]|$)/)?.[1];
 const meta=(h,path,art)=>{
  const source=files[path];const block=source.match(/<title>[\s\S]*?<\/title>/)[0]+source.match(/<meta name="description"[^>]+>/)[0]+source.match(/<link rel="canonical"[^>]+>/)[0]+source.match(/<meta name="robots"[^>]+>/)[0]+source.match(/<meta property="og:type"[\s\S]*?<meta name="twitter:card"[^>]+>/)[0]+source.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/)[0];
  let tags=block;if(art){tags=tags.replace(/<meta property="og:url" content="([^"]+)">/,'<meta property="og:url" content="$1?share=20261231">');tags=tags.replace(/<meta property="og:image"[^>]+>/,`<meta property="og:image" content="${base}${art}"><meta property="og:image:secure_url" content="${base}${art}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Official artwork"><meta name="twitter:image" content="${base}${art}">`);}
  const baseTag='<base href="/"><script>document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href^=\\\"#\\\"]");if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;var h=a.getAttribute("href");if(h&&h.length>1){e.preventDefault();location.hash=h;}});</script>';
  return h.replace(/<title>[\s\S]*?<\/title>/,"").replace(/<meta name="description"[^>]+>/i,"").replace(/<link[^>]*rel="canonical"[^>]*>/ig,"").replace(/<meta name="robots"[^>]*>/ig,"").replace(/<head>/i,"<head>"+baseTag+tags);
 };
 const rows=songs=>songs.map(s=>`<a class="v63-song-row" href="${url(s)}"><img src="${esc(img(s))}" alt="${esc(s.title)} artwork" loading="lazy"><span><b>${esc(s.title)}</b><small>${esc(s.album)}${s.lyrics?" · Lyrics":""}</small></span><span class="go" aria-hidden="true">▶</span></a>`).join("");
 const albumRows=songs=>songs.map((s,i)=>`<article class="v64-song-card"><a class="v64-song-art" href="${url(s)}"><span class="v64-song-number">${String(i+1).padStart(2,"0")}</span><img src="${esc(img(s))}" alt="${esc(s.title)} artwork" width="300" height="300" loading="lazy"></a><div class="v64-song-body"><span class="v64-album-pill">${esc(s.album)}</span><a class="v64-song-title" href="${url(s)}">${esc(s.title)}</a><small>Spring of Hope Choir BRICOSS</small></div></article>`).join("");
 for(const s of catalog.songs){
  const key=slug(s.title),p="songs/"+key+".html",vid=yid(s),video=videos[vid],image=img(s),related=catalog.songs.filter(x=>x.album===s.album&&x.title!==s.title);const a=artSlugs.includes(key)?"/assets/share-v2/"+key+".jpg":null;
  let h=meta(templates.song,p,a).replace(/<body\b([^>]+)>/,`<body$1 data-seo-song="${esc(s.title)}">`);
  const info=`<section class="song-title-area"><p class="song-album-name"><a href="${aurl(s.album)}">${esc(s.album)}</a></p><h2 id="songTitle">${esc(s.title)}</h2><p class="song-artist">Spring of Hope Choir BRICOSS</p>${s.date?`<p class="song-meta">Released ${esc(s.date)}</p>`:""}${s.writer?`<p class="song-writer">Written by ${esc(s.writer)}</p>`:""}${s.producer?`<p>Producer: ${esc(s.producer)}</p>`:""}${s.genre?`<p>Genre: ${esc(s.genre)}</p>`:""}<p class="song-description">${esc(s.description)}</p></section>`;
  const v=vid?`<section id="video" aria-label="Official video"><iframe class="song-video-frame" src="https://www.youtube-nocookie.com/embed/${vid}?playsinline=1&rel=0" title="${esc(s.title)} official video" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><div class="song-video-toolbar"><a href="${esc(s.youtube)}">Watch on YouTube</a>${video?.statistics?.viewCount?`<span>${esc(video.statistics.viewCount)} YouTube views${video.checkedOn?" · checked "+esc(video.checkedOn):""}</span>`:""}</div></section>`:"";
  const banner=`<section class="song-art-banner" aria-label="Official song artwork"><img class="banner-bg" src="${esc(image)}" alt="" aria-hidden="true"><div class="banner-copy"><span>SPRING OF HOPE CHOIR BRICOSS</span><h2>${esc(s.title)}</h2><p>Music · People · Purpose</p></div><img class="banner-cover" src="${esc(image)}" alt="${esc(s.title)} artwork"></section>`;
  const lyrics=s.lyrics?`<section class="song-section-box song-disclosure" id="lyrics"><h2>${esc(s.title)} lyrics</h2><div class="song-lyrics">${esc(s.lyrics)}</div></section>`:"";
  const side=`<aside class="soh-song-sidebar"><section class="song-keep-listening"><h2>More from ${esc(s.album)}</h2><div class="song-related-grid">${related.map(x=>`<a class="song-related" href="${url(x)}"><img src="${esc(img(x))}" alt="${esc(x.title)} artwork" loading="lazy"><b>${esc(x.title)}</b></a>`).join("")}</div></section></aside>`;
  h=h.replace(/<main id="songDetail"[^>]*>[\s\S]*?<\/main>/,`<main id="songDetail" class="song-app-main"><div class="soh-song-layout"><div class="soh-song-main-column">${banner}${info}${v}${lyrics}</div>${side}</div></main>`);
  files[p]=h;
  // Old shared links remain usable, with the very same page and canonical metadata, no immediate redirect.
  files["share/song/"+key+".html"]=h;
 }
 const dir="songs/index.html";
 let music=meta(templates.music,dir,null).replace(/<body\b([^>]+)>/,`<body$1 data-seo-directory="1">`);
 music=music.replace(/<section([^>]*id="all-songs"[^>]*?) hidden>/,'<section$1>').replace(/(<div class="v63-song-list" id="v63SongList">)[\s\S]*?(?=<\/div>)/,`$1${rows(catalog.songs)}`);
 // Album and song links already use the approved cards; preserve crawlable paths in the HTML.
 music=music.replace(/href="(?:\/)?soh-web-song\.html\?song=([^"&]+)(?:[^"]*)"/g,(all,t)=>{try{const s=catalog.songs.find(x=>x.title===decodeURIComponent(t));return s?`href="${url(s)}"`:all}catch{return all}});
 files[dir]=music;
 for(const a of catalog.albums){const p="songs/album-"+slug(a.name)+".html",songs=catalog.songs.filter(s=>s.album===a.name);let h=meta(templates.album,p,null).replace(/<body\b([^>]+)>/,`<body$1 data-album="${esc(a.name)}" data-seo-album="1">`);h=h.replace(/(<div class="album-view-head"><img) src="[^"]*" alt="[^"]*"/,`$1 src="${esc(img(a))}" alt="${esc(a.name)} album cover"`).replace("<h1>Album</h1><p>Loading…</p>",`<h1>${esc(a.name)}</h1><p>${songs.length} songs</p>`).replace("Explore the songs in this album.",esc(a.description||"Explore the songs in this album.")).replace('<div class="v64-album-meta"><span>Loading…</span>','<div class="v64-album-meta"><span>'+songs.length+' songs</span>').replace('<div class="album-song-list v64-song-grid"></div>',`<div class="album-song-list v64-song-grid">${albumRows(songs)}</div>`);files[p]=h}
 return files
}
