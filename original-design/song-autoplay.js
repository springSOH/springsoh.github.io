(function () {
  "use strict";
  const PREF = "soh-song-autoplay-v1", DELAY = 5000;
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
  const readPreference = () => {try{return localStorage.getItem(PREF) !== "off"}catch{return true}};
  function loadYouTubeAPI() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    return new Promise((resolve,reject) => {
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
    });
  }
  function mount(root,current,{catalog,songUrl,youtubeId,startMode=""}) {
    const songs=queue(catalog), audio=root.querySelector(".song-audio-section audio"), frame=root.querySelector("#video iframe.song-video-frame");
    const actions=root.querySelector(".song-actions");
    if (!actions) return;
    let enabled=readPreference(), mode=isMode(startMode)&&supported(current,startMode,youtubeId)?startMode:preferredMode(current,youtubeId);
    let next=null, previous=null, player=null, playerReady=false, apiFailed=false, playingMode="", timer=null, deadline=0, unloading=false;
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
    function render() {
      next=neighbour(songs,current,mode,1,youtubeId);
      previous=neighbour(songs,current,mode,-1,youtubeId);
      toggle.setAttribute("aria-checked",String(enabled));$("[data-autoplay-state]").textContent=enabled?"On":"Off";
      nextButton.disabled=!next;previousButton.disabled=!previous;
      cover.hidden=!next;if(next)cover.src=next.cover||"assets/logo.webp";
      $("[data-next-title]").textContent=next?.title||"End of available songs";
      $("[data-next-album]").textContent=next?.album||"";
      $("[data-next-mode]").textContent=next?modeLabel(mode||preferredMode(next,youtubeId)):"";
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
      if(auto&&!enabled){stop();return}
      const targetMode=mode||preferredMode(target,youtubeId);
      const url=new URL(songUrl(target),location.href);
      url.searchParams.set("from_promo","1");url.searchParams.set("playnext",targetMode);url.hash=targetMode==="video"?"video":"audio";
      unloading=true;stop();location.assign(url.href);
    }
    function tick() {
      if(!enabled){stop();return}
      if(feedbackBusy()){stop("Autoplay paused while you use comments or reports.");return}
      const remaining=Math.max(0,deadline-Date.now());
      $("[data-countdown-text]").textContent="Playing in "+Math.ceil(remaining/1000)+"s";
      progress.querySelector(".soh-up-next-track span").style.width=(remaining/DELAY*100)+"%";
      if(remaining===0) navigate(next,true);
    }
    function ended(endedMode) {
      if(playingMode!==endedMode)return;
      playingMode="";
      if(!enabled||unloading||timer!==null)return;
      mode=endedMode;render();
      if(!next)return;
      if(feedbackBusy()){message("Autoplay paused while you use comments or reports.");return}
      deadline=Date.now()+DELAY;progress.hidden=false;cancel.hidden=false;panel.classList.add("is-counting");
      nextButton.textContent="Play now ›";message("Next "+modeLabel(mode).toLowerCase()+" will start automatically.");
      // Keep the controls outside the embedded video. Reveal them after playback,
      // unless the tab is hidden or the listener is interacting with feedback.
      if(!document.hidden&&!document.fullscreenElement)panel.scrollIntoView({block:"nearest",behavior:"smooth"});
      timer=setInterval(tick,100);tick();
    }
    function started(newMode){
      if(playingMode!==newMode){
        playingMode=newMode;
        if(newMode==="video"&&audio&&!audio.paused)audio.pause();
        if(newMode==="audio"&&playerReady){try{if([1,3].includes(player.getPlayerState()))player.pauseVideo()}catch{}}
      }
      mode=newMode;playerNotice(newMode,"");stop();render();
    }
    toggle.addEventListener("click",()=>{
      enabled=!enabled;try{localStorage.setItem(PREF,enabled?"on":"off")}catch{}
      if(!enabled)stop("Autoplay is off.");else message("Autoplay is on.");
      render();
    });
    nextButton.addEventListener("click",()=>navigate(next));
    previousButton.addEventListener("click",()=>navigate(previous));
    cancel.addEventListener("click",()=>stop("Autoplay cancelled for this song."));
    root.addEventListener("focusin",()=>{if(timer!==null&&feedbackBusy())stop("Autoplay paused while you use comments or reports.")});
    root.addEventListener("input",()=>{if(timer!==null&&feedbackBusy())stop("Autoplay paused while you use comments or reports.")});
    root.addEventListener("click",e=>{if(timer!==null&&e.target.closest("[data-report-song], #songDownload, #song-comment"))stop("Autoplay paused while you use comments or reports.")},true);
    document.addEventListener("visibilitychange",()=>{if(timer!==null)tick()});
    window.addEventListener("storage",e=>{if(e.key===PREF){enabled=readPreference();if(!enabled)stop("Autoplay is off.");render();}});
    window.addEventListener("pagehide",()=>{unloading=true;stop()});
    window.addEventListener("pageshow",e=>{if(e.persisted){unloading=false;playingMode="";render()}});
    render();
    if(!mode)message("Choose the next song to keep listening. External players cannot advance this page automatically.");
    // Consume the one-time start request, so reloading won't start playback again.
    if(isMode(startMode)){
      const url=new URL(location.href);url.searchParams.delete("playnext");history.replaceState(history.state,"",url.href);
    }
    function reveal(section){if(section&&!document.hidden)section.scrollIntoView({block:"start",behavior:"instant"})}
    if(audio){
      audio.addEventListener("play",()=>started("audio"));
      audio.addEventListener("ended",()=>ended("audio"));
      audio.addEventListener("error",()=>{if(playingMode==="audio"){playingMode="";stop("Audio could not continue. Choose the next song or try again.")}});
      if(startMode==="audio"){
        reveal(audio.closest(".song-audio-section"));
        audio.play().catch(()=>playerNotice("audio","Press Play to continue listening."));
      }
    }
    if(frame){
      loadYouTubeAPI().then(YT=>{
        player=new YT.Player(frame,{events:{
          onReady:e=>{
            player=e.target;playerReady=true;
            try{if(player.getPlayerState()===1)started("video")}catch{}
            if(startMode==="video"&&playingMode!=="audio"){
              reveal(root.querySelector("#video"));
              // Do not request playback for a hidden or mostly offscreen embed.
              const r=frame.getBoundingClientRect(),visible=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));
              if(document.hidden||!r.height||visible/r.height<0.5){playerNotice("video","Press Play to continue watching.");return;}
              try{player.playVideo()}catch{playerNotice("video","Press Play to continue watching.")}
            }
          },
          onStateChange:e=>{
            if(e.data===1)started("video");
            else if(e.data===0)ended("video");
          },
          onAutoplayBlocked:()=>playerNotice("video","Press Play to continue watching."),
          onError:()=>{if(playingMode==="audio")return;if(playingMode==="video")playingMode="";playerNotice("video","Video is unavailable. Choose the next song or use the official link.")}
        }});
      }).catch(()=>{apiFailed=true;if(mode==="video")message("Automatic video playback is unavailable. You can still choose the next song.")});
    }
    return {panel,ended,started,getState:()=>({enabled,mode,next,previous,counting:timer!==null,apiFailed})};
  }
  window.SOHSongAutoplay={mount,queue,neighbour,supported,preferredMode};
})();
