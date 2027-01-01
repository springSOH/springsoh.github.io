(()=>{
'use strict';
if(window.top!==window||window.SOH_HELP_V2)return;window.SOH_HELP_V2=true;
const WA='https://wa.me/256751545796',PLAY='https://play.google.com/store/apps/details?id=com.springofhopechoir.bricoss',APP=/^\/app(?:-.*)?\.html$/.test(location.pathname)||/SOHNative/.test(navigator.userAgent)||new URLSearchParams(location.search).get('app')==='1';
const pages=[
['About the choir','about','Spring of Hope Choir BRICOSS was founded in 2023 at Bright Comprehensive Secondary School, Maddu, Gomba, Uganda. Its motto is Ready to Serve.','history founder school location mission'],
['Contact the choir','contact','Message the choir on WhatsApp at +256 751 545796 or use the contact form.','phone number email address directions talk'],
['Join the choir','join-choir','Complete the new member application to join the choir.','membership register application form apply'],
['Grand Music Auditions','auditions','Read the current audition notice and registration requirements.','sing tryout audition date registration'],
['Book the choir','booking','Request a performance using the choir booking form.','invite wedding church ministry booking'],
['Community and updates','community','Subscribe to updates and explore community activities.','news notifications newsletter prayer testimony'],
['Music and albums','music','Find songs, lyrics, videos and recordings.','listen download audio'],
['Events','events','Review upcoming and past choir events.','concert schedule calendar'],
['Media and gallery','media','Browse public music videos and photos.','pictures video gallery'],
['Charity','charity','Explore the choir’s charity work.','outreach community'],
['Support the choir','support','See how to support the ministry.','donate donation contribution'],
['Get the app','get-our-app','Install the signed Android APK directly from our official site, or use the web app.','download android installation play store update'],
['Member account','app-members','Sign in to access your own member information.','login attendance profile account'],
['Reviews','reviews','Review the choir app.','rating feedback'],
['Privacy policy','privacy','Read our privacy policy.','data privacy'],
['Frequently asked questions','faq','Browse published answers about the choir and app.','help questions'],
['Notifications','notifications','Read published choir notifications.','updates announcements news']
];
const routes={music:'app-music',events:'app-events','join-choir':'app-join',auditions:'app-auditions'};
const href=p=>'/'+(APP?(routes[p]||p):p)+'.html'+(APP?'?app=1':'');
const el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n};
const norm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
const terms=s=>norm(s).split(' ').filter(w=>w&&!/^(how|what|where|when|the|a|an|to|can|do|i|my|is|of|are|me|you|please|show|tell|about|for|your|in|on|and|who|it|they|that|this|was|were|does|did|there|their)$/.test(w));
const clean=s=>String(s||'').replace(/(?:\+?256[\s-]*755[\s-]*875[\s-]*051|0755[\s-]*875[\s-]*051)/g,'+256 751 545796').replace(/\s+/g,' ').trim();
let rows=pages.map(([title,p,body,keys])=>({title,url:href(p),body,keys,type:'page'}));
rows.push({title:'Who founded Spring of Hope Choir?',url:href('about'),body:'Mr. Nsamba Seth established Spring of Hope Choir at Bright Comprehensive Secondary School in 2023.',keys:'founder founded director leadership history',type:'answer'}, {title:'When are the 2027 auditions?',url:href('auditions'),body:'The published notice says the Grand Music Auditions are planned for February 2027. Check the auditions page for the current details.',keys:'audition dates February registration',type:'answer'}, {title:'WhatsApp help',url:WA,body:'Chat with the choir on +256 751 545796.',keys:'phone contact message help',type:'answer'});
let settings={playEnabled:false,knowledge:''},settingsPromise;
function readSettings(){return settingsPromise||(settingsPromise=fetch('https://firestore.googleapis.com/v1/projects/spring-of-hope-choir/databases/(default)/documents/publicChoirSettings/support',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(!j?.fields)return;settings.playEnabled=j.fields.playEnabled?.booleanValue===true;settings.knowledge=j.fields.knowledge?.stringValue||'';for(const line of settings.knowledge.split('\n')){const i=line.indexOf('|');if(i>0){const title=line.slice(0,i).trim(),body=line.slice(i+1).trim();if(title&&body)rows.push({title,body:clean(body),url:href('faq'),keys:'official answer',type:'answer',priority:12})}}}).catch(()=>{}));}
function downloadSettings(){const a=document.getElementById('playStoreDownload'),official=document.getElementById('officialDownload');if(!a||!official)return;const card=a.closest('article');if(!card)return;const h=card.querySelector('h3'),p=card.querySelector('.card-top p'),note=card.querySelector('.card-note');if(settings.playEnabled){h.textContent='Google Play Store';p.textContent='Install from the official Google Play listing.';note.textContent='Available on supported Android devices.';a.href=PLAY;a.removeAttribute('download');document.querySelector('#playClickCount + span')?.replaceChildren(document.createTextNode('Google Play visits'));a.target='_blank';a.rel='noopener noreferrer';a.textContent='Open Google Play';}else{a.href=official.href;a.download=official.download;}}
function loadScript(url){return new Promise(resolve=>{const s=el('script');s.src=url;s.onload=s.onerror=resolve;document.head.append(s)});}
let enrichPromise;function enrich(){return enrichPromise||(enrichPromise=Promise.allSettled([readSettings(),...pages.filter(x=>!['app-members','music','events','notifications','reviews','get-our-app'].includes(x[1])).map(async ([title,p])=>{
 const r=await fetch('/'+p+'.html');if(!r.ok)return;const d=new DOMParser().parseFromString(await r.text(),'text/html');d.querySelectorAll('script,style,nav,footer,form,dialog,header,template,[hidden]').forEach(n=>n.remove());
 for(const item of d.querySelectorAll('details')){const q=item.querySelector('summary');if(!q)continue;const t=clean(q.textContent);q.remove();const body=clean(item.textContent);if(t&&body)rows.push({title:t,url:href(p),body,keys:title,type:'answer'});item.remove()}
 for(const n of d.querySelectorAll('main p,article p,section p')){const body=clean(n.textContent);if(body.length>35&&body.length<1500&&!/^(Get Choir Updates|Receive daily song|A gospel choir based)/.test(body))rows.push({title,url:href(p),body,keys:title,type:'passage'})}
}),window.SOH_CATALOG?Promise.resolve():loadScript('/original-design/music-catalog.js?v=7'),window.SOH_EVENTS?Promise.resolve():loadScript('/original-design/events-catalog.js?v=3')]).then(()=>Promise.resolve(window.SOH_CATALOG_READY)).catch(()=>{}));}
function catalog(){const all=rows.slice(),c=window.SOH_CATALOG||{},today=new Date().toLocaleDateString('sv-SE',{timeZone:'Africa/Kampala'}),songs=(c.songs||[]).filter(s=>s.published!==false&&s.status!=='draft'&&(!s.date||s.date<=today));
 const newest=songs.filter(s=>s.release===true&&s.date).sort((a,b)=>b.date.localeCompare(a.date))[0];
 for(const s of songs){const url=(APP?'/app-song.html?song=':'/soh-web-song.html?song=')+encodeURIComponent(s.title)+(APP?'&selected=1':'');const body=[s.album&&'Album: '+s.album,s.date&&'Released: '+s.date,s.writer&&'Writer: '+s.writer,s.producer&&'Producer: '+s.producer,s.description||s.desc].filter(Boolean).join(' · ');all.push({title:s.title,url,body:body||'Open the official song page for the music video, lyrics and release details.',keys:'song music lyrics video '+(s.lyrics||''),type:'song'});if(s===newest)all.push({title:'Latest release: '+s.title,url,body,keys:'newest latest release song recent music',type:'song',priority:10})}
 for(const a of c.albums||[]){let url=APP?'/app-album.html?album='+encodeURIComponent(a.name):'/'+(window.SOH_ALBUM_URL?.(a.name)||'music.html');all.push({title:a.name+' album',url,body:'Explore songs from '+a.name+'.',keys:'album music',type:'album'})}
 for(const e of window.SOH_EVENTS||[])if(e.published===true)all.push({title:e.title,url:APP?'/app-event-detail.html?id='+encodeURIComponent(e.id):'/events.html',body:[e.date,e.start,e.venue,e.location,e.description].filter(Boolean).join(' · '),keys:'event '+(e.date>=today&&e.status!=='cancelled'?'upcoming':'past'),type:'event'});
 return all;
}
function ranking(query){const q=norm(query),words=terms(query);if(!words.length)return [];return catalog().map(r=>{const t=norm(r.title),k=norm(r.keys),b=norm(r.body),tw=t.split(' '),kw=k.split(' '),bw=b.split(' ');const matched=words.filter(w=>tw.includes(w)||kw.includes(w)||bw.includes(w)||t.includes(w));let score=words.reduce((v,w)=>v+(tw.includes(w)?12:t.includes(w)?7:kw.includes(w)?5:bw.includes(w)?3:0),0);if(t===q)score+=100;else if(t.includes(q))score+=35;else if(b.includes(q))score+=12;if(matched.length===words.length)score+=12;if(r.type==='answer')score+=5;if(r.priority&&matched.length)score+=r.priority;if(q.includes('latest release')&&t.startsWith('latest release'))score+=100;return {r,score,matched:matched.length}}).filter(h=>h.matched&&h.score>4).sort((a,b)=>b.score-a.score)}
function init(){
 const style=el('style',`
 #sohHelpDock{position:fixed;right:18px;bottom:20px;z-index:5000;display:flex;gap:10px;align-items:center}
 #sohHelpDock.app{bottom:calc(78px + env(safe-area-inset-bottom,0px));right:max(12px,calc((100vw - 510px)/2 + 12px))}
 #sohHelpDock a,#sohHelpDock button{box-sizing:border-box;display:grid;place-items:center;width:52px;height:52px;border:1px solid #ffffff50;border-radius:50%;padding:0;background:#13894d;color:white;text-decoration:none;box-shadow:0 4px 18px #001d2450;cursor:pointer;transition:transform .16s,box-shadow .16s}
 #sohHelpDock a:hover,#sohHelpDock button:hover{transform:translateY(-2px);box-shadow:0 6px 18px #001d2465}
 #sohHelpDock button{background:#efc866;color:#11372d;border-color:#f7d981}
 #sohHelpDock svg{width:26px;height:26px;display:block}
 #sohHelpDock :focus-visible,.soh-help-panel :focus-visible{outline:2px solid #dfb44d;outline-offset:3px}
 .soh-help-panel{border:1px solid #507568;padding:0;border-radius:18px;background:#f6faf6;color:#18372e;box-sizing:border-box;font:14px/1.5 system-ui;box-shadow:0 16px 48px #0005}
 .soh-help-panel[open]{display:flex;flex-direction:column}
 .soh-help-panel .hope-head{display:flex;align-items:center;gap:10px;padding:13px 14px;background:#073e30;color:white;position:static;flex-shrink:0}
 .soh-help-panel h2{font:700 18px/1.3 system-ui;margin:0;color:#fff}
 .soh-help-panel .hope-head button{margin-left:auto;background:transparent;color:white;border:0;font-size:24px;line-height:1;min-width:32px;min-height:32px;cursor:pointer}
 .soh-help-panel form{display:flex;gap:8px;padding:11px 12px;position:static;margin:0;flex-shrink:0}
 .soh-help-panel input{min-width:0;flex:1;border:1px solid #a8c4b8;border-radius:10px;padding:11px;background:white;color:#173b30;font:16px system-ui}
 .soh-help-panel form button,.soh-help-panel .hope-prompt{background:#eec65f;color:#173b30;border:0;border-radius:10px;padding:10px 14px;font:650 14px system-ui;cursor:pointer}
 .soh-help-results{overflow:auto;overscroll-behavior:contain;padding:12px;min-height:0;max-height:57dvh}
 .soh-help-results a{display:block;color:#07533f;text-decoration:none;font-weight:650;padding:9px 2px;border-bottom:1px solid #c8d9d0;overflow-wrap:anywhere}
 .soh-help-results small{display:block;color:#3a594d;font-weight:400;line-height:1.4;margin-top:3px}
 .soh-help-results .hope-prompt{margin:4px}
 .soh-help-results .hope-msg{padding:11px 13px;margin:7px 0;border-radius:14px;white-space:pre-wrap;background:#e4eee7;max-width:94%;overflow-wrap:anywhere}
 .soh-help-results .hope-user{background:#07533f;color:white;margin-left:auto;width:fit-content}
 #sohChatBox{position:fixed;inset:auto 18px 82px auto;margin:0;width:min(370px,calc(100vw - 36px));max-width:none;max-height:min(570px,calc(100dvh - 110px));z-index:5001;background:#0d2b23;color:#f6f8f3;border-color:#53766a;border-radius:16px;overflow:hidden}
 #sohChatBox.app{right:max(12px,calc((100vw - 510px)/2 + 12px));bottom:calc(140px + env(safe-area-inset-bottom,0px));max-height:min(570px,calc(100dvh - 156px - env(safe-area-inset-bottom,0px)))}
 #sohChatBox .hope-head{background:#124939;border-bottom:1px solid #53766a;padding:12px}
 #sohChatBox .hope-avatar{width:37px;height:37px;flex:0 0 37px;border-radius:50%;display:grid;place-items:center;background:#edc66a;color:#103a2c}
 #sohChatBox .hope-avatar svg{width:23px;height:23px}
 #sohChatBox h2{font-size:15px;font-weight:750}
 #sohChatBox .hope-subtitle{display:block;font:12px/1.4 system-ui;color:#c9dbc9;margin-top:3px}
 #sohChatBox .soh-help-results{padding:12px;flex:1 1 auto;max-height:none;scrollbar-width:thin}
 #sohChatBox .hope-msg{background:#1c3c31;border:1px solid #36584a;color:#f6f8f3;max-width:96%;border-radius:12px;margin:0 0 10px;padding:10px 11px}
 #sohChatBox .hope-user{background:#eac364;color:#173b30;border-color:#eac364;margin-left:auto}
 #sohChatBox .hope-prompt{display:block;text-align:left;width:100%;margin:5px 0;box-sizing:border-box;background:#17382c;color:#f5d785;border:1px solid #55734d;border-radius:8px;font-weight:550;padding:10px 12px}
 #sohChatBox .hope-prompt:hover{background:#214b38}
 #sohChatBox .soh-help-results a{color:#f3d67e;border-bottom-color:#406455}
 #sohChatBox .hope-note{font:11px/1.5 system-ui;margin:0;padding:8px 12px 0;color:#b7c9bc;border-top:1px solid #355548;flex-shrink:0}
 #sohChatBox form{padding:8px 12px 12px}
 #sohChatBox input{background:#09251e;border-color:#547369;color:white;border-radius:9px}
 #sohChatBox input::placeholder{color:#b4c0b8}
 #sohChatBox form button{display:grid;place-items:center;width:44px;height:44px;padding:0;flex:0 0 44px;border-radius:9px}
 #sohChatBox form button svg{width:21px;height:21px}
 @media(max-width:640px){#sohHelpDock{bottom:calc(78px + env(safe-area-inset-bottom,0px));right:12px}#sohHelpDock a,#sohHelpDock button{width:48px;height:48px}#sohHelpDock svg{width:24px;height:24px}#sohChatBox{right:12px;bottom:calc(136px + env(safe-area-inset-bottom,0px));width:min(370px,calc(100vw - 24px));max-height:calc(100dvh - 152px - env(safe-area-inset-bottom,0px))}#sohChatBox.app{bottom:calc(136px + env(safe-area-inset-bottom,0px))}}
 
 /* Global search lives in page flow; the floating dock contains support only. */
 .soh-inline-headsearch{display:flex!important;align-items:center;gap:8px;box-sizing:border-box;width:clamp(145px,11.5vw,205px);height:42px;padding:0 10px;margin:0;border:1px solid #9eb8ae90;border-radius:11px;background:#0e382e;color:#f6f8f3;flex-shrink:0}
 .soh-inline-headsearch svg,.soh-inline-searchform svg{width:19px;height:19px;flex:0 0 19px;color:inherit}
 .soh-inline-headsearch input,.soh-inline-searchform input{width:100%;min-width:0;border:0!important;outline:none!important;box-shadow:none!important;background:transparent!important;color:inherit!important;padding:4px 0!important;margin:0!important;font:14px/1.35 system-ui!important;appearance:none}
 .soh-inline-headsearch input::placeholder,.soh-inline-searchform input::placeholder{color:inherit;opacity:.78}
 .soh-inline-headsearch:focus-within,.soh-inline-searchform:focus-within{outline:2px solid #eec761;outline-offset:2px}
 #sohInlineSearch[hidden],#sohInlineSearch .soh-inline-searchform[hidden],#sohInlineSearchResults[hidden]{display:none!important}
 #sohInlineSearch{box-sizing:border-box;width:calc(100% - 36px);max-width:1100px;margin:14px auto;padding:13px 16px;border:1px solid #bdd2c6;border-radius:14px;background:#f6faf6;color:#183d30;font:14px/1.5 system-ui;position:relative;z-index:1}
 #sohInlineSearch.app{width:100%;max-width:none;margin:0 0 13px;padding:10px;background:#102c24;color:#f5f7ef;border-color:#46685a}
 .soh-inline-searchform{display:flex;align-items:center;gap:10px;background:#0f3329;color:#f4f8f2;border:1px solid #547364;border-radius:11px;padding:9px 11px;margin:0}
 .soh-inline-searchform input{font-size:16px!important}
 .soh-inline-clear{border:0;background:transparent;color:inherit;cursor:pointer;font:22px/1 system-ui;padding:4px;flex-shrink:0}
 .soh-inline-resultshead{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 0 9px}
 .soh-inline-resultshead strong{font:700 16px/1.4 system-ui;color:inherit}
 .soh-inline-resultshead button{border:0;background:none;color:inherit;padding:4px;cursor:pointer;font:600 12px system-ui;text-decoration:underline}
 #sohInlineSearchResults{margin:0}
 #sohInlineSearchResults .soh-inline-resultslist{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 #sohInlineSearch.app .soh-inline-resultslist{grid-template-columns:1fr}
 #sohInlineSearchResults a{display:block;border:1px solid #c7dbd0;border-radius:9px;padding:10px 12px;color:#124b37;font-weight:700;text-decoration:none;overflow-wrap:anywhere;background:#fff}
 #sohInlineSearch.app #sohInlineSearchResults a{background:#183b30;border-color:#456858;color:#eed181}
 #sohInlineSearchResults a:hover,#sohInlineSearchResults a:focus-visible{border-color:#cdac55;outline:1px solid #cdac55}
 #sohInlineSearchResults small{display:block;color:#47675a;font-size:12px;font-weight:400;line-height:1.45;margin-top:4px}
 #sohInlineSearch.app #sohInlineSearchResults small{color:#c0d0c5}
 #sohInlineSearchResults p{margin:4px 0 8px;color:inherit}
 #sohInlineSearch .soh-inline-searchform:not([hidden]) + #sohInlineSearchResults:not([hidden]){margin-top:12px}
 @media(max-width:760px){#sohInlineSearchResults .soh-inline-resultslist{grid-template-columns:1fr}#sohInlineSearch{width:calc(100% - 24px)}}
 @media(prefers-reduced-motion:reduce){#sohHelpDock a,#sohHelpDock button{transition:none}}
 `);document.head.append(style);
 const icon={whatsapp:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M20.7 11.6a8.7 8.7 0 0 1-12.9 7.7l-4.5 1.2 1.2-4.3a8.7 8.7 0 1 1 16.2-4.6Z"/><path fill="currentColor" stroke="none" d="M8.1 7.2c-.5 0-1.5.4-1.5 2 0 1.8 1.3 3.2 1.5 3.4.3.3 2.1 2.7 5 3.5 1.9.6 2.8.1 3.3-.7.2-.3.4-1.1.2-1.3-.2-.2-1.8-.9-2.1-1-.4-.1-.6 0-.8.3l-.7.8c-.2.2-.5.1-1-.1-1.3-.6-2.4-1.6-3-2.7-.2-.3-.2-.6 0-.8.3-.3.6-.7.7-.9.1-.3 0-.5-.1-.7L8.9 7.5c-.1-.3-.3-.3-.8-.3Z"/></svg>',chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11.3c0 4.3-3.6 7.4-8 7.4h-1.1L6 21v-4.1a7.1 7.1 0 0 1-2-5.6C4 7.1 7.6 4 12 4s8 3.1 8 7.3Z"/><path d="M8 11.3h.1m3.9 0h.1m3.9 0h.1" stroke-width="2.6"/></svg>',search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.7"/><path d="m16 16 4.5 4.5"/></svg>',send:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="m3 4 18 8-18 8 4-8-4-8Z"/><path d="M7 12h14"/></svg>'};
 const setIcon=(n,name,label)=>{n.innerHTML=icon[name];n.setAttribute('aria-label',label);n.title=label;return n};
 const dock=el('div',undefined,APP?'app':'');dock.id='sohHelpDock';
 const wa=setIcon(el('a'),'whatsapp','WhatsApp the choir on +256 751 545796');wa.href=WA;wa.target='_blank';wa.rel='noopener noreferrer';
 const ai=setIcon(el('button'),'chat','Choir Assistant');ai.type='button';ai.setAttribute('aria-expanded','false');ai.setAttribute('aria-controls','sohChatBox');dock.append(wa,ai);document.body.append(dock);
 for(const a of document.querySelectorAll('a[href*="wa.me/256755875051"],a[href*="api.whatsapp.com/send?phone=256755875051"],#sohWhatsappSupport')){a.href=WA;if(a.id==='sohWhatsappSupport')a.style.setProperty('display','none','important')}
 for(const n of document.querySelectorAll('a[href*="wa.me/256751545796"]')){if(n.textContent.includes('755'))n.textContent=clean(n.textContent)}
 for(const n of document.querySelectorAll('#sohFaqSupport,.soh-faq-support,.soh-wa-support,.soh-chat-button'))n.style.setProperty('display','none','important');
 for(const b of document.querySelectorAll('.soh81-search,.soh-search-toggle')){b.setAttribute('aria-label','Search all choir content');const span=b.querySelector('span:last-child');if(span&&/search/i.test(span.textContent))span.textContent='Search the choir…'}
 function makePanel(chat){
  const box=el('dialog',undefined,'soh-help-panel'+(chat&&APP?' app':''));box.id=chat?'sohChatBox':'sohHelpBox';box.setAttribute('aria-labelledby',box.id+'Title');
  const head=el('div',undefined,'hope-head'),title=el('h2',chat?'Spring of Hope Assistant':'Search the choir');title.id=box.id+'Title';const heading=el('div');heading.append(title);
  if(chat){const avatar=el('div',undefined,'hope-avatar');avatar.innerHTML=icon.chat;head.append(avatar);heading.append(el('span','Choir information & support','hope-subtitle'))}
  const close=el('button','×');close.type='button';close.setAttribute('aria-label','Close');head.append(heading,close);
  const out=el('div',undefined,'soh-help-results');out.id=chat?'sohChatResults':'sohHelpResults';out.setAttribute('aria-live','polite');
  const form=el('form'),input=el('input'),send=el('button',chat?undefined:'Search');input.type='search';input.maxLength=220;input.placeholder=chat?'Ask a question…':'Search songs, events, pages…';input.setAttribute('aria-label',input.placeholder);send.type='submit';if(chat)setIcon(send,'send','Send');form.append(input,send);box.append(head,out);
  if(chat)box.append(el('div','Answers are based on published choir information.','hope-note'));box.append(form);document.body.append(box);return {box,out,form,input,close};
 }
 const chatUI=makePanel(true);
 const {box:chatBox,out:chatOut,input:chatInput}=chatUI;

 let last='',idleTimer,answerPending=false;
 const clearIdle=()=>{clearTimeout(idleTimer);idleTimer=undefined};
 function armIdle(){clearIdle();if(chatBox.open&&!answerPending)idleTimer=setTimeout(()=>closeChat(),5000)}
 function closeChat(){clearIdle();if(!chatBox.open)return;const focusInside=chatBox.contains(document.activeElement);chatBox.close();ai.setAttribute('aria-expanded','false');if(focusInside)ai.focus({preventScroll:true})}
 function openChat(){if(chatBox.open){closeChat();return}chatBox.show();ai.setAttribute('aria-expanded','true');ai.focus({preventScroll:true});armIdle();enrich()}
 for(const event of ['pointerdown','pointermove','keydown','input','wheel','focusin','scroll'])chatBox.addEventListener(event,armIdle,{passive:true,capture:true});
 chatBox.addEventListener('close',()=>{clearIdle();ai.setAttribute('aria-expanded','false')});chatUI.close.onclick=closeChat;ai.onclick=openChat;
 const msg=(s,user=false)=>{chatOut.append(el('div',s,'hope-msg'+(user?' hope-user':'')));chatOut.scrollTop=chatOut.scrollHeight};
 function link(out,r,detail=true){const a=el('a',r.title);a.href=r.url;if(detail&&r.body)a.append(el('small',r.body.slice(0,200)+(r.body.length>200?'…':'')));out.append(a);}
 function prompts(out,submit){for(const q of ['How do I join?','When are auditions?','Latest release','Book the choir','Where is the choir located?','Download the app']){const b=el('button',q,'hope-prompt');b.type='button';b.onclick=()=>submit(q);out.append(b)}}
 async function answer(q){
  if(answerPending)return;msg(q,true);chatInput.value='';answerPending=true;clearIdle();
  try{
   if(/^(hi|hello|hey|good morning|good evening|good afternoon)[!. ]*$/i.test(q)){msg('Hello! How can I help you today? Ask me about choir music, auditions, membership, events, or anything published by the choir.');return}
   if(/^(thanks|thank you|thank you so much|ok|okay)[!. ]*$/i.test(q)){msg('You’re welcome! I’m here if you have another question.');return}
   const pending=el('div','Looking through choir information…','hope-msg');chatOut.append(pending);chatOut.scrollTop=chatOut.scrollHeight;try{await enrich()}finally{pending.remove()}
   let query=q;if(/^(when|where|how|what|who|why|is it|can i|does it)\b/i.test(q)&&/\b(it|that|there|they|this)\b/i.test(q)&&last)query=last+' '+q;last=query;
   const hits=ranking(query),top=hits[0]?.r;
   if(!top||hits[0].score<12||/\b(private|password|guardian|member id|student records)\b/i.test(q)){msg('I don’t have a verified public answer to that. For personal accounts or information that is not published, please contact the choir directly.');link(chatOut,{title:'Chat with the choir on WhatsApp',url:WA},false);return}
   msg(top.body);link(chatOut,{title:'Source: '+top.title,url:top.url},false);const related=hits.find(h=>h.r.url!==top.url&&h.score>=18);if(related)link(chatOut,{title:'Also see: '+related.r.title,url:related.r.url},false);chatOut.scrollTop=chatOut.scrollHeight;
  }catch{msg('I couldn’t load that information. Please try again or contact the choir.')}
  finally{answerPending=false;armIdle()}
 }
 msg('Hello! I’m the Spring of Hope Choir knowledge assistant. How can I help you today?');prompts(chatOut,q=>answer(q));
 chatUI.form.onsubmit=e=>{e.preventDefault();const q=chatInput.value.trim();if(q)answer(q)};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&chatBox.open){e.preventDefault();closeChat()}});
 const globalTriggers=[...document.querySelectorAll('.soh81-search,.soh-search-toggle,[data-global-search]')].filter(n=>n.tagName==='BUTTON'||n.tagName==='A');
 const pageMain=document.querySelector('main');
 if(globalTriggers.length&&pageMain){
  const section=el('section',undefined,APP?'app':'');section.id='sohInlineSearch';section.hidden=true;section.setAttribute('aria-label','Search the choir');
  const inlineForm=el('form',undefined,'soh-inline-searchform');inlineForm.setAttribute('role','search');inlineForm.hidden=true;
  const inlineInput=el('input');inlineInput.type='search';inlineInput.autocomplete='off';inlineInput.maxLength=220;inlineInput.placeholder='Search the choir…';inlineInput.setAttribute('aria-label','Search all choir content');
  const clear=el('button','×','soh-inline-clear');clear.type='button';clear.setAttribute('aria-label','Close search');
  const searchGlyph=el('span');searchGlyph.innerHTML=icon.search;searchGlyph.style.display='flex';
  inlineForm.append(searchGlyph,inlineInput,clear);
  const resultBox=el('section');resultBox.id='sohInlineSearchResults';resultBox.hidden=true;
  const resultsHead=el('div',undefined,'soh-inline-resultshead'),resultTitle=el('strong','Search results'),closeResults=el('button','Clear results');
  closeResults.type='button';resultsHead.append(resultTitle,closeResults);const searchOut=el('div',undefined,'soh-inline-resultslist');searchOut.setAttribute('aria-live','polite');resultBox.append(resultsHead,searchOut);section.append(inlineForm,resultBox);
  if(APP)pageMain.prepend(section);else pageMain.before(section);
  const desktopButton=globalTriggers.find(n=>n.classList.contains('soh81-search')&&n.closest('.soh81-actions'));let desktopInput=null,desktopForm=null,searchSeq=0,searchTimer,activeTrigger=null;
  function sync(q){inlineInput.value=q;if(desktopInput)desktopInput.value=q}
  function clearSearch(hideInline=true){clearTimeout(searchTimer);searchSeq++;sync('');searchOut.replaceChildren();resultBox.hidden=true;if(hideInline)inlineForm.hidden=true;section.hidden=inlineForm.hidden;for(const b of globalTriggers)b.setAttribute('aria-expanded','false')}
  function showInline(trigger){if(chatBox.open)closeChat();activeTrigger=trigger;const menuBtn=document.getElementById('soh81MenuBtn');if(trigger?.closest('#soh81MobilePanel')&&menuBtn?.getAttribute('aria-expanded')==='true')menuBtn.click();section.hidden=false;inlineForm.hidden=false;trigger?.setAttribute('aria-expanded','true');inlineInput.focus();if(inlineInput.value.trim())search(inlineInput.value);else enrich()}
  async function search(value){const token=++searchSeq,q=value.trim();sync(value);searchOut.replaceChildren();if(!q){resultBox.hidden=true;section.hidden=inlineForm.hidden;return}section.hidden=false;resultBox.hidden=false;resultTitle.textContent='Search results';searchOut.append(el('p','Searching public choir information…'));await enrich();if(token!==searchSeq)return;searchOut.replaceChildren();const seen=new Set();for(const {r} of ranking(q)){const key=r.url+'|'+(r.type==='answer'?r.title:'');if(seen.has(key))continue;seen.add(key);link(searchOut,r);if(seen.size>=24)break}resultTitle.textContent=seen.size?'Search results · '+seen.size:'Search results';if(!seen.size){searchOut.append(el('p','No matches found. Try another word.'));link(searchOut,{title:'Ask on WhatsApp',url:WA},false)}}
  function queue(value){sync(value);clearTimeout(searchTimer);searchSeq++;if(!value.trim()){resultBox.hidden=true;section.hidden=inlineForm.hidden;return}searchTimer=setTimeout(()=>search(value),180)}
  inlineInput.addEventListener('input',()=>queue(inlineInput.value));inlineForm.onsubmit=e=>{e.preventDefault();clearTimeout(searchTimer);search(inlineInput.value)};
  clear.onclick=()=>{clearSearch();activeTrigger?.focus()};closeResults.onclick=()=>{clearSearch(inlineForm.hidden);(inlineForm.hidden?desktopInput:inlineInput)?.focus()};
  if(desktopButton){desktopForm=el('form',undefined,'soh-inline-headsearch');desktopForm.setAttribute('role','search');const glyph=el('span');glyph.innerHTML=icon.search;glyph.style.display='flex';desktopInput=el('input');desktopInput.type='search';desktopInput.maxLength=220;desktopInput.autocomplete='off';desktopInput.placeholder='Search the choir…';desktopInput.setAttribute('aria-label','Search all choir content');desktopForm.append(glyph,desktopInput);desktopButton.replaceWith(desktopForm);
   desktopInput.addEventListener('focus',()=>{if(chatBox.open)closeChat();enrich()});
   desktopInput.addEventListener('input',()=>queue(desktopInput.value));
   desktopForm.onsubmit=e=>{e.preventDefault();clearTimeout(searchTimer);search(desktopInput.value)};
   desktopInput.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();clearSearch()}});
  }
  for(const trigger of globalTriggers){if(trigger===desktopButton)continue;trigger.setAttribute('aria-label','Search all choir content');trigger.setAttribute('aria-controls',section.id);trigger.setAttribute('aria-expanded','false')}
  inlineInput.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();clearSearch();activeTrigger?.focus()}});
  window.addEventListener('click',e=>{const trigger=e.target.closest('.soh-search-toggle,.soh81-search,[data-global-search]');if(trigger&&globalTriggers.includes(trigger)){e.preventDefault();e.stopImmediatePropagation();showInline(trigger)}},true);
 }
 if(document.getElementById('playStoreDownload'))readSettings().then(downloadSettings);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
