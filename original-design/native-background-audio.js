/* Native Android player for the official choir catalogue. Browser playback is unchanged. */
(function(){
"use strict";
const bridge=window.SOHNativeMedia,available=!!bridge&&typeof bridge.postMessage==="function";
let state={ready:false};
function send(type,data={}){if(!available)return;try{bridge.postMessage(JSON.stringify({type,...data}))}catch{}}
const read=raw=>{if(!raw||typeof raw!=="object")return;state=raw;window.dispatchEvent(new CustomEvent("soh-native-audio-update",{detail:state}));};
if(available){bridge.onmessage=e=>{try{read(JSON.parse(e.data))}catch{}};window.addEventListener("soh-native-audio-state",e=>read(e.detail));}
function url(raw,art=false){try{if(!raw)return "";const u=new URL(raw,location.origin+"/");if(u.protocol!=="https:"||u.username||u.password||(u.port&&u.port!=="443"))return "";if(["springofhopechoir.site","media.springofhopechoir.site"].includes(u.hostname))return u.href;if(!art&&["howwe.ug","www.howwe.ug"].includes(u.hostname)&&u.pathname.startsWith("/download/song/"))return u.href;}catch{}return "";}
function supports(song){return available&&!!url(song?.audio);}
function payload(song,catalog,enabled,seconds=0){
 const candidates=window.SOHSongAutoplay?.queue(catalog)||[],seen=new Set(),items=[];
 for(const s of candidates){if(!supports(s)||seen.has(s.title))continue;seen.add(s.title);items.push({title:s.title,album:s.album||"",audio:url(s.audio),cover:url(s.cover,true)||location.origin+"/assets/logo.webp"});}
 if(!items.some(s=>s.title===song.title))return null;
 let index=items.findIndex(s=>s.title===song.title),from=Math.max(0,index-45);
 return {id:song.title,autoplay:!!enabled,seconds:Math.max(0,Number(seconds)||0),items:items.slice(from,from+100)};
}
function play(song,catalog,enabled,seconds=0){const p=payload(song,catalog,enabled,seconds);if(p)send("play",p)}
function stage(song,catalog,enabled,seconds=0){const p=payload(song,catalog,enabled,seconds);if(p)send("stage",p);else send("clearVideo")}
function pref(){try{return localStorage.getItem("soh-app-video-autoplay-v2")==="on"}catch{return false}}
function time(s){return Number.isFinite(s)&&s>=0?Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0"):"--:--"}
function bind(root,song,catalog,signal,icon){
 if(!supports(song))return false;
 const audio=root.querySelector(".song-audio-section audio"),c=root.querySelector(".song-audio-controls");
 if(!audio||!c)return false;
 audio.pause();audio.removeAttribute("src");audio.load();audio.controls=false;c.hidden=false;
 const q=k=>c.querySelector("[data-audio-"+k+"]"),playButton=q("play"),seek=q("seek"),mute=q("mute");
 const section=audio.closest(".song-audio-section"),notice=document.createElement("p"),other=document.createElement("a");
 notice.className="soh-playback-notice";notice.setAttribute("role","status");notice.hidden=true;
 other.className="song-listen-link";other.hidden=true;section.append(notice,other);
 let seeking=false;
 function update(){
  const same=state.id===song.title,active=same&&state.active,dur=same?Number(state.duration)||0:0,pos=same?Number(state.position)||0:0;
  q("elapsed").textContent=time(pos);q("duration").textContent=dur?time(dur):"--:--";
  seek.disabled=dur<=0;seek.max=String(dur||1);if(!seeking)seek.value=String(dur?Math.min(pos,dur):0);
  seek.style.setProperty("--song-progress",dur?Math.min(100,pos/dur*100)+"%":"0%");
  playButton.innerHTML=icon(active?"pause":"play");playButton.setAttribute("aria-label",active?"Pause song":"Play song");
  mute.innerHTML=icon(same&&state.muted?"mute":"volume");mute.setAttribute("aria-label",same&&state.muted?"Unmute song":"Mute song");mute.setAttribute("aria-pressed",String(!!(same&&state.muted)));
  const msg=same&&state.error?state.error:same&&state.buffering?"Loading audio…":"";
  if(notice.textContent!==msg)notice.textContent=msg;notice.hidden=!msg;
  other.hidden=!state.id||same||!state.active;
  if(!other.hidden){const u=new URL("/app-song.html",location.origin);u.searchParams.set("song",state.id);u.searchParams.set("resumeAudio","1");other.href=u.href;other.textContent="Now playing: "+state.id+" →";}
 }
 const listen=(e,n,f)=>e.addEventListener(n,f,{signal});
 listen(playButton,"click",()=>{if(state.id===song.title&&state.active)send("pause",{id:song.title});else{root.dispatchEvent(new Event("soh-native-audio-intent"));play(song,catalog,pref());}});
 listen(seek,"input",()=>{seeking=true;q("elapsed").textContent=time(Number(seek.value))});
 listen(seek,"change",()=>{send("seek",{id:song.title,seconds:Number(seek.value)});seeking=false});
 listen(mute,"click",()=>send("mute",{id:song.title,muted:!(state.id===song.title&&state.muted)}));
 listen(window,"soh-native-audio-update",update);
 listen(document,"visibilitychange",()=>{if(!document.hidden)send("state")});
 listen(window,"pageshow",()=>send("state"));
 const poll=setInterval(()=>{if(!document.hidden)send("state")},750);
 signal?.addEventListener("abort",()=>clearInterval(poll),{once:true});
 update();send("state");return true;
}
window.SOHBackgroundAudio={available,supports,bind,play,stage,state:()=>state,videoPosition:seconds=>send("videoPosition",{seconds}),clearVideo:()=>send("clearVideo"),pauseForVideo:()=>send("pauseForVideo"),setAutoplay:enabled=>send("autoplay",{enabled}),requestState:()=>send("state")};
})();
