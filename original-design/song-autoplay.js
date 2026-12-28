(function () {
  "use strict";
  const PREF = "soh-song-autoplay-v1", APP_PREF="soh-app-video-autoplay-v2", DELAY = 5000;
  const modeLabel = mode => mode === "video" ? "Video" : "Audio";
  const isMode = mode => mode === "video" || mode === "audio";
  const published = (s, today) => {
    const status = String(s.status || "").toLowerCase();
    if (s.published === false || s.released === false || s.comingSoon || s.coming || ["upcoming","coming soon","draft","scheduled","unreleased"].includes(status)) return false;
    const date = String(s.date || s.releaseDate || "");
    return !/^\d{4}-\d{2}-\d{2}/.test(date) || date.slice(0,10) <= today;
  };
  const day = () => {const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA", {timeZone:"Africa/Kampala",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(p=>[p.type,p.value]));return parts.year+"-"+parts.month+"-"+parts.day;};
  function queue(catalog, today = day()) {
    const albums = [...new Set([...(catalog.albums || []).map(a => a.name), ...catalog.songs.map(s => s.album)])];
    return albums.flatMap(album => catalog.songs.filter(s => s.album === album && published(s,today)));
  }
  const supported = (s, mode, youtubeId) => mode === "video" ? /^[\w-]{11}$/.test(youtubeId(s.youtube)) : mode === "audio" && !!s.audio;
  const preferredMode = (s, youtubeId) => supported(s,"video",youtubeId) ? "video" : supported(s,"audio",youtubeId) ? "audio" : "";
  function neighbour(songs, current, mode, step, youtubeId) {
    const n = songs.length, from = songs.findIndex(s => s.title === current.title);
    if (!n) return null;
    // Follow the album sequence, wrapping at the end. Never select the current song.
    for (let i = 1; i <= n; i++) {
      const index = ((from < 0 ? (step > 0 ? -1 : 0) : from) + step*i + n*2) % n;
      const candidate = songs[index];
      if (candidate.title !== current.title && (isMode(mode) ? supported(candidate,mode,youtubeId) : preferredMode(candidate,youtubeId))) return candidate;
    }
    return null;
  }
  const readPreference = (appMode=false) => {try{return appMode?localStorage.getItem(APP_PREF)==="on":localStorage.getItem(PREF)!=="off"}catch{return !appMode}};
  let youtubeAPIPromise=null;
  function loadYouTubeAPI() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if(youtubeAPIPromise)return youtubeAPIPromise;
    youtubeAPIPromise=new Promise((resolve,reject) => {
      let timer;
      const old = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        try { if (typeof old === "function") old(); } finally {clearTimeout(timer);resolve(window.YT);}
      };
      timer=setTimeout(()=>reject(new Error("Video API unavailable")),15000);
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script=document.createElement("script");script.src="https://www.youtube.com/iframe_api";
        script.addEventListener("error",()=>{clearTimeout(timer);reject(new Error("Video API unavailable"))},{once:true});
        document.head.append(script);
      }
    }).catch(error=>{youtubeAPIPromise=null;throw error});
    return youtubeAPIPromise;
  }
  function mount(root,current,{catalog,songUrl,youtubeId,startMode="",transition,signal,viewLabel=null,appMode=false}) {
    const songs=queue(catalog), audio=root.querySelector(".song-audio-section audio"), frame=root.querySelector("#video iframe.song-video-frame");
    const actions=root.querySelector(".song-actions");
    if (!actions) return;
    let enabled=readPreference(appMode), mode=isMode(startMode)&&supported(current,startMode,youtubeId)?startMode:preferredMode(current,youtubeId);
    let next=null, previous=null, player=null, playerReady=false, apiFailed=false, playingMode="", timer=null, deadline=0, unloading=false;
    let pendingVideo=startMode==="video", videoStartTimer=null, videoTick=null;
    const native=appMode&&window.SOHBackgroundAudio?.available?window.SOHBackgroundAudio:null, nativeSong=native?.supports(current);
    const listen=(el,event,fn,options={})=>el.addEventListener(event,fn,{...options,signal});
    const direction=(step,background=false)=>neighbour(nativeSong&&mode==="audio"?songs.filter(s=>native.supports(s)):songs,current,appMode?(nativeSong&&mode==="audio"?"audio":"video"):background?"audio":mode,step,youtubeId);
    const targetModeFor=(target,background=false)=>appMode?(nativeSong&&mode==="audio"?(native.supports(target)?"audio":""):(supported(target,"video",youtubeId)?"video":"")):background?"audio":supported(target,mode,youtubeId)?mode:preferredMode(target,youtubeId);
    const panel=document.createElement("section");panel.className="soh-up-next";panel.id="up-next";panel.setAttribute("aria-labelledby","soh-up-next-heading");
    panel.innerHTML='<div class="soh-up-next-heading"><h2 id="soh-up-next-heading">Up next</h2><button type="button" class="soh-autoplay-toggle" role="switch" aria-checked="true"><span class="soh-autoplay-switch" aria-hidden="true"></span><span>Autoplay</span><strong data-autoplay-state>On</strong></button></div><div class="soh-up-next-body"><img class="soh-up-next-cover" alt=""><div class="soh-up-next-info"><strong data-next-title></strong><span data-next-album></span><span data-next-mode></span></div><div class="soh-up-next-actions"><button type="button" data-previous aria-label="Previous song" title="Previous song">‹ Previous</button><button type="button" data-cancel-next hidden>Cancel</button><button type="button" data-play-next>Play next ›</button></div></div><div class="soh-up-next-countdown" hidden><div class="soh-up-next-track" aria-hidden="true"><span></span></div><span data-countdown-text></span></div><p class="soh-up-next-note" role="status" aria-live="polite"></p>';
    actions.before(panel);
    const $=sel=>panel.querySelector(sel), toggle=$(".soh-autoplay-toggle"), cover=$(".soh-up-next-cover"), nextButton=$("[data-play-next]"), previousButton=$("[data-previous]"), cancel=$("[data-cancel-next]"), progress=$(".soh-up-next-countdown"), note=$(".soh-up-next-note");
    cover.addEventListener("error",()=>{if(cover.getAttribute("src")!=="assets/logo.webp")cover.src="assets/logo.webp"});
    function message(text=""){note.textContent=text;note.hidden=!text;}
    function playerNotice(targetMode,text){
      const section=root.querySelector(targetMode==="video"?"#video":"#audio");
      if(!section)return;
      let notice=section.querySelector(".soh-playback-notice");
      if(!notice){notice=document.createElement("p");notice.className="soh-playback-notice";notice.setAttribute("role","status");section.append(notice);}
      notice.textContent=text;notice.hidden=!text;
    }
    function updateNextViews(){ $("[data-next-album]").textContent=next?[next.album,typeof viewLabel==="function"?viewLabel(next.title):""].filter(Boolean).join(" · "):""; }
    window.addEventListener("soh-metrics-change",updateNextViews,{signal});
    function render() {
      next=direction(1,document.hidden);
      previous=direction(-1,document.hidden);
      toggle.setAttribute("aria-checked",String(enabled));$("[data-autoplay-state]").textContent=enabled?"On":"Off";
      nextButton.disabled=!next;previousButton.disabled=!previous;
      cover.hidden=!next;if(next)cover.src=next.cover||"assets/logo.webp";
      $("[data-next-title]").textContent=next?.title||"End of available songs";
      updateNextViews();
      $("[data-next-mode]").textContent=next?modeLabel(targetModeFor(next,document.hidden)):"";
    }
    function feedbackBusy(includeClosedReport=true) {
      const active=document.activeElement;
      if (root.querySelector("dialog[open]") || root.querySelector('#song-comment[data-autoplay-feedback="busy"]')) return true;
      if (active?.closest?.("#song-comment") && active.matches("input,textarea,[contenteditable=true]")) return true;
      return [...root.querySelectorAll("#song-comment textarea")].some(t=>t.value.trim()) ||
        [...root.querySelectorAll(".guest-composer-submit")].some(b=>b.textContent.trim()==="Posting…") ||
        (includeClosedReport && [...root.querySelectorAll(".soh-report-dialog:not([open]) textarea")].some(t=>t.value.trim()&&!t.closest("form")?.hidden));
    }
    function stop(text=""){
      if(timer!==null)clearInterval(timer);timer=null;deadline=0;
      progress.hidden=true;cancel.hidden=true;panel.classList.remove("is-counting");
      nextButton.textContent="Play next ›";message(text);
    }
    function navigate(target,auto=false) {
      if(!target||unloading)return;
      if(feedbackBusy(auto)){stop("Finish or clear your comment or report before changing songs.");return}
      if(auto&&(!enabled||(appMode&&document.hidden))){stop();return}
      const targetMode=targetModeFor(target,document.hidden);
      if(!targetMode)return;
      const url=new URL(songUrl(target),location.href);
      if(appMode&&!auto&&targetMode==="audio"){url.searchParams.set("playnext","audio");url.hash="audio";unloading=true;stop();location.assign(url.href);return;}
      if(appMode&&!auto){url.searchParams.set("selected","1");url.searchParams.delete("from_promo");url.searchParams.delete("playnext");url.hash="";unloading=true;stop();location.assign(url.href);return;}
      url.searchParams.set("from_promo","1");url.searchParams.set("playnext",targetMode);url.hash=targetMode==="video"?"video":"audio";
      unloading=true;stop();
      if(typeof transition==="function"){
        // Keep the same document and media element, preserving the user's playback permission.
        url.searchParams.delete("playnext");
        transition(target,targetMode,url.href);
      }else location.assign(url.href);
    }
    function tick() {
      if(!enabled||(appMode&&document.hidden)){stop();return}
      if(feedbackBusy()){stop("Autoplay paused while you use comments or reports.");return}
      const remaining=Math.max(0,deadline-Date.now());
      $("[data-countdown-text]").textContent="Playing in "+Math.ceil(remaining/1000)+"s";
      progress.querySelector(".soh-up-next-track span").style.width=(remaining/DELAY*100)+"%";
      if(remaining===0||document.hidden){render();if(next)navigate(next,true);else stop("No more songs with audio available for background listening.");}
    }
    function ended(endedMode) {
      if(playingMode!==endedMode)return;
      playingMode="";
      if(!enabled||unloading||timer!==null||(appMode&&(endedMode!=="video"||document.hidden)))return;
      mode=endedMode;render();
      if(!next){if(document.hidden)message("No more songs with audio available for background listening.");return;}
      if(feedbackBusy()){message("Autoplay paused while you use comments or reports.");return}
      if(document.hidden){navigate(next,true);return}
      deadline=Date.now()+DELAY;progress.hidden=false;cancel.hidden=false;panel.classList.add("is-counting");
      nextButton.textContent="Play now ›";message("Next "+modeLabel(targetModeFor(next)).toLowerCase()+" will start automatically.");
      // Keep the controls outside the embedded video. Reveal them after playback,
      // unless the tab is hidden or the listener is interacting with feedback.
      if(!document.hidden&&!document.fullscreenElement)panel.scrollIntoView({block:"nearest",behavior:"smooth"});
      timer=setInterval(tick,100);tick();
    }
    function videoPosition(){try{return Number(player?.getCurrentTime())||0}catch{return 0}}
    function pauseVideo(){if(playerReady){try{if([1,3].includes(player.getPlayerState()))player.pauseVideo()}catch{}}}
    function clearNativeStage(){if(videoTick!==null){clearInterval(videoTick);videoTick=null;}if(native&&!document.hidden)native.clearVideo();}
    function stageNativeVideo(){if(!native)return;native.pauseForVideo();if(!nativeSong){native.clearVideo();return;}native.stage(current,catalog,enabled,videoPosition());if(videoTick===null)videoTick=setInterval(()=>{if(!document.hidden)native.videoPosition(videoPosition())},500);}
    function backgroundVideo(){pauseVideo();}
    if(native){window.SOHAudioBackground=backgroundVideo;listen(root,"soh-native-audio-intent",()=>{clearNativeStage();pauseVideo()});listen(window,"soh-native-audio-update",e=>{if(e.detail.active&&e.detail.id===current.title&&playingMode!=="audio"){clearNativeStage();started("audio")}});native.requestState();}
    function started(newMode){
      if(unloading||signal?.aborted)return;
      pendingVideo=false;clearTimeout(videoStartTimer);
      if(newMode==="video"&&native){if(document.hidden){pauseVideo();return;}stageNativeVideo();}
      if(playingMode!==newMode){
        playingMode=newMode;
        if(newMode==="video"&&audio&&!audio.paused)audio.pause();
        if(newMode==="audio"&&playerReady){try{if([1,3].includes(player.getPlayerState()))player.pauseVideo()}catch{}}
      }
      mode=newMode;playerNotice(newMode,"");stop();render();
    }
    toggle.addEventListener("click",()=>{
      enabled=!enabled;native?.setAutoplay(enabled);try{localStorage.setItem(appMode?APP_PREF:PREF,enabled?"on":"off")}catch{}
      if(!enabled)stop("Autoplay is off.");else message(appMode&&mode==="video"?"Autoplay is on. Videos will continue after playback ends.":"Autoplay is on. Songs will continue after playback ends.");
      render();
    });
    nextButton.addEventListener("click",()=>navigate(next));
    previousButton.addEventListener("click",()=>navigate(previous));
    cancel.addEventListener("click",()=>stop("Autoplay cancelled for this song."));
    listen(root,"focusin",()=>{if(timer!==null&&feedbackBusy())stop("Autoplay paused while you use comments or reports.")});
    listen(root,"input",()=>{if(timer!==null&&feedbackBusy())stop("Autoplay paused while you use comments or reports.")});
    listen(root,"click",e=>{if(timer!==null&&e.target.closest("[data-report-song], #songDownload, #song-comment"))stop("Autoplay paused while you use comments or reports.")},{capture:true});
    listen(document,"visibilitychange",()=>{
      if(native&&document.hidden)backgroundVideo();
      if(pendingVideo&&document.hidden)fallbackAudio("Continuing with audio while this tab is in the background.");
      if(timer!==null)tick();else render();
    });
    listen(window,"storage",e=>{if(e.key===(appMode?APP_PREF:PREF)){enabled=readPreference(appMode);if(!enabled)stop("Autoplay is off.");render();}});
    listen(window,"pagehide",()=>{unloading=true;stop();clearTimeout(videoStartTimer)});
    listen(window,"pageshow",e=>{if(e.persisted){unloading=false;playingMode=audio&&!audio.paused?"audio":"";render()}});
    render();
    if(!mode)message("Choose the next song to keep listening. External players cannot advance this page automatically.");
    // Consume the one-time start request, so reloading won't start playback again.
    if(isMode(startMode)){
      const url=new URL(location.href);url.searchParams.delete("playnext");history.replaceState(history.state,"",url.href);
    }
    function reveal(section){if(appMode){if(!document.hidden)window.scrollTo({top:0,behavior:"instant"});return}if(section&&!document.hidden)section.scrollIntoView({block:"start",behavior:"instant"})}
    function startAudio(){
      if(!audio||unloading||signal?.aborted)return;
      pendingVideo=false;clearTimeout(videoStartTimer);mode="audio";render();if(!appMode)reveal(audio.closest(".song-audio-section"));if(playerReady){try{player.pauseVideo()}catch{}}
      if(nativeSong){clearNativeStage();native.play(current,catalog,enabled);return;}
      audio.play().catch(()=>{if(!signal?.aborted&&!unloading)playerNotice("audio","Could not start audio automatically. Tap Play to retry.");});
    }
    function fallbackAudio(reason){
      if(!pendingVideo||unloading||signal?.aborted)return;
      pendingVideo=false;clearTimeout(videoStartTimer);
      if(appMode){playerNotice("video","Tap Play if the video did not start. Audio will not start automatically.");return;}
      if(playerReady){try{player.pauseVideo()}catch{}}
      if(audio){playerNotice("video",reason);startAudio();}
      else playerNotice("video","Press Play to continue watching. Audio is not available for this song.");
    }
    if(audio){
      listen(audio,"play",()=>started("audio"));
      listen(audio,"ended",()=>ended("audio"));
      listen(audio,"error",()=>{if(playingMode==="audio"){playingMode="";stop("Audio could not continue. Choose the next song or try again.")}});
      if(appMode)listen(root,"soh-start-audio",startAudio);
      if(startMode==="audio"&&!appMode)startAudio();
    }
    if(frame){
      if(pendingVideo&&document.hidden)fallbackAudio("Continuing with audio while this tab is in the background.");
      loadYouTubeAPI().then(YT=>{
        if(unloading||signal?.aborted)return;
        player=new YT.Player(frame,{events:{
          onReady:e=>{
            if(unloading||signal?.aborted)return;
            player=e.target;playerReady=true;
            try{if(mode==="audio"&&(audio&&!audio.paused||native?.state().active))player.pauseVideo();else if(player.getPlayerState()===1)started("video")}catch{}
            if(pendingVideo&&playingMode!=="audio"){
              reveal(root.querySelector("#video"));
              const r=frame.getBoundingClientRect(),h=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0)),w=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0));
              // YouTube autoplay is only allowed when more than half the player is visible.
              if(document.hidden||!r.height||!r.width||h*w/(r.height*r.width)<=0.5){fallbackAudio("Continuing with audio because the video is not fully visible.");return;}
              try{if(appMode){player.unMute();player.setVolume(100);}player.playVideo();videoStartTimer=setTimeout(()=>fallbackAudio("Video did not start automatically. Continuing with audio."),8000)}catch{fallbackAudio("Video could not start automatically. Continuing with audio.")}
            }
          },
          onStateChange:e=>{
            if(unloading||signal?.aborted)return;
            if(e.data===1){if(native&&document.hidden){pauseVideo();return;}started("video");}
            else if(e.data===0){clearNativeStage();ended("video");}
            else if(e.data===2||e.data===-1){clearNativeStage();}
          },
          onAutoplayBlocked:()=>fallbackAudio("Video autoplay was blocked. Continuing with audio."),
          onError:()=>{if(unloading||signal?.aborted||playingMode==="audio")return;if(pendingVideo){fallbackAudio("Video is unavailable. Continuing with audio.");return}if(playingMode==="video")playingMode="";playerNotice("video","Video is unavailable. Choose the next song or use the official link.")}
        }});
      }).catch(()=>{if(unloading||signal?.aborted)return;apiFailed=true;if(pendingVideo)fallbackAudio("Video player is unavailable. Continuing with audio.");else if(mode==="video")message("Automatic video playback is unavailable. You can still choose the next song.")});
    }else if(pendingVideo)fallbackAudio("Video is unavailable. Continuing with audio.");
    function destroy(){unloading=true;stop();clearTimeout(videoStartTimer);clearNativeStage();if(window.SOHAudioBackground===backgroundVideo)delete window.SOHAudioBackground;if(player){try{player.destroy()}catch{}}}
    signal?.addEventListener("abort",destroy,{once:true});
    return {panel,ended,started,destroy,getState:()=>({enabled,mode,next,previous,counting:timer!==null,apiFailed})};
  }
  window.SOHSongAutoplay={mount,queue,neighbour,supported,preferredMode};
})();

