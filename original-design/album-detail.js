(()=>{"use strict";
const catalog=window.SOH_CATALOG,root=document.getElementById("albumDetail"),name=document.body.dataset.album;if(!catalog||!root)return;
const album=catalog.albums.find(a=>a.name===name);if(!album)return;
const tracks=catalog.songs.filter(s=>s.album===name),params=new URLSearchParams(location.search),requested=params.get("play")||params.get("song");
const songUrl=t=>"soh-web-song.html?song="+encodeURIComponent(t)+"&report=2";
if(requested&&tracks.some(s=>s.title.toLowerCase()===requested.toLowerCase())){location.replace(songUrl(tracks.find(s=>s.title.toLowerCase()===requested.toLowerCase()).title));return;}
const count=tracks.length+" "+(tracks.length===1?"song":"songs");
root.querySelector(".album-view-head p").textContent=count;root.querySelector(".v64-album-meta span").textContent=count;
const cover=root.querySelector(".album-view-head img");cover.src=album.cover;cover.alt=album.name+" album cover";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const host=root.querySelector(".album-song-list");
host.innerHTML=tracks.map((s,i)=>'<article class="v64-song-card" data-song="'+esc(s.title)+'"><a class="v64-song-art" href="'+esc(songUrl(s.title))+'" aria-label="Open '+esc(s.title)+' song page"><span class="v64-song-number">'+String(i+1).padStart(2,"0")+'</span><img src="'+esc(s.cover||"assets/logo.webp")+'" alt="'+esc(s.title)+' artwork" width="300" height="300" '+(i>=4?'loading="lazy"':'')+'></a><div class="v64-song-body"><span class="v64-album-pill">'+esc(name)+'</span><a class="v64-song-title" href="'+esc(songUrl(s.title))+'">'+esc(s.title)+'</a><small>Spring of Hope Choir BRICOSS</small></div></article>').join("")||'<p class="album-empty">No songs are listed in this album yet.</p>';
})();
