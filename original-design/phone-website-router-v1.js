/* SOH phone website routing — existing app and desktop pages remain the source of truth. */
(function () {
  'use strict';
  if (window.top !== window.self || /SOHNative\//i.test(navigator.userAgent) ||
      navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches) return;
  var u = new URL(location.href), p = u.pathname, q = u.searchParams;
  var phone = navigator.userAgentData && typeof navigator.userAgentData.mobile === 'boolean'
    ? navigator.userAgentData.mobile : /iPhone|iPod|Windows Phone|Android.*Mobile/i.test(navigator.userAgent);
  var key = 'soh-site-view-v1', pref = '';
  try { pref = sessionStorage.getItem(key) || ''; } catch (_) {}
  function remember(value) { try { if (value) sessionStorage.setItem(key,value); else sessionStorage.removeItem(key); } catch (_) {} }
  function setPath(path) { u.pathname = path; }
  function saveUrl() { if (u.href !== location.href) history.replaceState(history.state,'',u.href); }
  function go() { if (u.href !== location.href) { location.replace(u.href); return true; } return false; }
  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',fn,{once:true}); else fn(); }
  var map = {
    '/':'/app.html', '/index.html':'/app.html', '/music.html':'/app-music.html',
    '/soh-web-song.html':'/app-song.html', '/soh-web-album.html':'/app-album.html',
    '/events.html':'/app-events.html', '/auditions.html':'/app-auditions.html',
    '/member-login.html':'/app-members.html', '/join.html':'/app-join.html',
    '/join-choir.html':'/app-join.html', '/tracking.html':'/app-members.html',
    '/application-track.html':'/app-members.html', '/booking-track.html':'/app-members.html',
    '/support.html':'/app-view.html'
  };
  var legacyAlbums = {
    '/album-abadde-yesu.html':'Abadde Yesu','/album-breaking-limits.html':'Breaking Limits',
    '/album-jehovah.html':'Jehovah','/album-seasons.html':'Seasons'
  };
  var shared = ['/about.html','/media.html','/community.html','/charity.html',
    '/faq.html','/contact.html','/privacy.html','/booking.html','/notifications.html'];
  var reverse = {
    '/app.html':'/index.html','/app-more.html':'/index.html','/app-music.html':'/music.html',
    '/app-song.html':'/soh-web-song.html','/app-album.html':'/soh-web-album.html',
    '/app-events.html':'/events.html','/app-event-detail.html':'/events.html',
    '/app-members.html':'/member-login.html','/app-auditions.html':'/auditions.html',
    '/app-join.html':'/join.html','/app-view.html':'/support.html'
  };
  var isApp = Object.prototype.hasOwnProperty.call(reverse,p);
  var isShared = shared.indexOf(p) !== -1;
  var isMixed = isShared && q.get('app') === '1';
  var marked = q.get('siteview') === 'mobile';
  var full = q.get('full') === '1';
  var desktop = full || (pref === 'desktop' && !marked);
  function toDesktop() {
    if (isApp) {
      setPath(reverse[p]);
      if (p === '/app-event-detail.html' && q.has('id')) {
        q.set('event',q.get('id')); q.delete('id');
      }
      if (p === '/app-members.html' && q.get('screen') === 'track') {
        setPath(q.get('type') === 'booking' ? '/booking-track.html' : '/tracking.html'); q.delete('screen');
      }
      if (p === '/app-join.html') {
        if (q.get('screen') === 'track') setPath('/application-track.html');
        if (q.get('screen') === 'apply') setPath('/join-choir.html');
        q.delete('screen'); q.delete('from');
      }
      if (p === '/app-view.html') { q.delete('mode'); q.delete('from'); }
    }
    q.delete('siteview'); q.delete('app'); q.delete('appform');
  }
  if (!phone) {
    // The browser's own Desktop site option normally changes its user agent.
    // Never redirect a normal desktop visit or an explicit desktop PWA preview.
    if (marked || pref === 'mobile') {
      remember('');
      if (isApp || isMixed) { toDesktop(); q.delete('full'); go(); }
      else if (marked) { q.delete('siteview'); saveUrl(); }
    }
    return;
  }
  if (desktop) {
    remember('desktop');
    if (isApp || isMixed || marked) {
      toDesktop();
      q.set('full','1');
      if (go()) return;
    }
    // Explicit choice on a phone: render the genuine desktop layout at desktop width.
    var viewport = document.querySelector('meta[name="viewport"]');
    if (viewport) viewport.setAttribute('content','width=1280');
    ready(function () {
      var link = document.createElement('a'), destination = new URL(location.href);
      destination.searchParams.delete('full'); destination.searchParams.set('siteview','mobile');
      link.href = destination.href; link.textContent = 'Switch to mobile view';
      link.setAttribute('aria-label','Switch to the mobile website');
      link.style.cssText = 'position:fixed;bottom:20px;left:20px;z-index:2147483000;background:#0b3c30;color:#f7d479;border:2px solid #f7d479;border-radius:12px;padding:18px 22px;font:700 25px system-ui,sans-serif;box-shadow:0 2px 14px #0005;text-decoration:none;max-width:85vw';
      link.addEventListener('click',function(){remember('mobile');});
      document.body.appendChild(link);
    });
    return;
  }
  remember('mobile');
  // Existing payment return and recovery links must retain their original flow.
  if (p === '/support.html' && Array.from(q.keys()).some(function(k) {
    return /payment|reference|receipt|transaction|checkout|callback|token|status|return/i.test(k);
  })) return;
  // The existing music support fallback relies on this web section.
  if (p === '/music.html' && u.hash === '#music-support') return;
  if (isApp || isMixed) {
    q.set('siteview','mobile'); saveUrl();
  } else if (isShared) {
    q.set('app','1'); q.set('siteview','mobile'); go(); return;
  } else if (Object.prototype.hasOwnProperty.call(legacyAlbums,p)) {
    setPath('/app-album.html'); q.set('album',legacyAlbums[p]); q.set('siteview','mobile'); go(); return;
  } else if (Object.prototype.hasOwnProperty.call(map,p)) {
    setPath(map[p]); q.delete('app'); q.delete('appform'); q.set('siteview','mobile');
    if (p === '/music.html' && !q.has('tab')) {
      var tabs = {'#all-songs':'songs','#albums':'albums','#music-videos':'videos'};
      if (tabs[u.hash]) q.set('tab',tabs[u.hash]);
    }
    if (p === '/events.html' && (q.has('event') || q.has('id'))) {
      setPath('/app-event-detail.html'); q.set('id',q.get('event') || q.get('id')); q.delete('event');
    }
    if (p === '/member-login.html' && !q.has('screen')) q.set('screen','signin');
    if (p === '/tracking.html' || p === '/application-track.html' || p === '/booking-track.html') {
      q.set('screen','track'); if (p === '/booking-track.html') q.set('type','booking');
    }
    if (p === '/join-choir.html') q.set('screen','apply');
    if ((p === '/join.html' || p === '/join-choir.html') && !q.has('from')) q.set('from','more');
    if (p === '/support.html') { q.set('mode','support'); if (!q.has('from')) q.set('from','more'); }
    go(); return;
  }
  if (p === '/app-more.html') ready(function(){
    var section = document.querySelector('.full-website'), link = document.querySelector('[data-open-full-website]');
    if (!section || !link) return;
    var heading = section.querySelector('h2'), description = section.querySelector('p');
    if (heading) heading.textContent='Desktop website';
    if (description) description.textContent='Switch to the existing full desktop layout.';
    link.href='/index.html?full=1'; link.removeAttribute('target');
    if (link.firstChild && link.firstChild.nodeType===3) link.firstChild.nodeValue='Open desktop website ';
    link.addEventListener('click',function(){remember('desktop');});
  });
})();
