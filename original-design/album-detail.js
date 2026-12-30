(async ()=>{"use strict";
if(window.SOH_CATALOG_READY)await window.SOH_CATALOG_READY;
const catalog=window.SOH_CATALOG,root=document.getElementById("albumDetail"),params=new URLSearchParams(location.search),name=document.body.dataset.album||params.get("album");if(!catalog||!root)return;
const tracks=catalog.songs.filter(s=>s.album===name),album=catalog.albums.find(a=>a.name===name)||(name==="Single"&&tracks.length?{name:"Single",cover:tracks[0].cover,description:"Individual releases from Spring of Hope Choir."}:null);
if(!album){root.replaceChildren();const h=document.createElement("h1"),a=document.createElement("a");h.textContent="Album not found";a.href="music.html#albums";a.textContent="Back to albums";root.append(h,a);return;}
document.title=album.name+" | Spring of Hope Choir BRICOSS";root.querySelector(".album-view-head h1").textContent=album.name;
const about=root.querySelector(".v64-album-about p");if(album.description&&about)about.textContent=album.description;
const requested=params.get("play")||params.get("song");
const songUrl=t=>document.body.dataset.seoAlbum?"/songs/"+String(t).trim().toLowerCase().normalize("NFKC").replace(/\s+/g,"-").replace(/[^a-z0-9-]/g,"-").replace(/-+/g,"-")+".html":"soh-web-song.html?song="+encodeURIComponent(t)+"&report=2";
if(requested&&tracks.some(s=>s.title.toLowerCase()===requested.toLowerCase())){location.replace(songUrl(tracks.find(s=>s.title.toLowerCase()===requested.toLowerCase()).title));return;}
const count=tracks.length+" "+(tracks.length===1?"song":"songs");
root.querySelector(".album-view-head p").textContent=count;root.querySelector(".v64-album-meta span").textContent=count;
const cover=root.querySelector(".album-view-head img");cover.src=album.cover;cover.alt=album.name+" album cover";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const host=root.querySelector(".album-song-list");
host.innerHTML=tracks.map((s,i)=>'<article class="v64-song-card" data-song="'+esc(s.title)+'"><a class="v64-song-art" href="'+esc(songUrl(s.title))+'" aria-label="Open '+esc(s.title)+' song page"><span class="v64-song-number">'+String(i+1).padStart(2,"0")+'</span><img src="'+esc(s.cover||"assets/logo.webp")+'" alt="'+esc(s.title)+' artwork" width="300" height="300" '+(i>=4?'loading="lazy"':'')+'></a><div class="v64-song-body"><span class="v64-album-pill">'+esc(name)+'</span><a class="v64-song-title" href="'+esc(songUrl(s.title))+'">'+esc(s.title)+'</a><small>Spring of Hope Choir BRICOSS</small></div></article>').join("")||'<p class="album-empty">No songs are listed in this album yet.</p>';
})();

