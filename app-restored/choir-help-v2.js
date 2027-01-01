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
 #sohHelpDock{position:fixed;right:18px;bottom:20px;z-index:5000;display:flex;gap:8px;align-items:center;font:600 13px system-ui}
 #sohHelpDock.app{bottom:calc(78px + env(safe-area-inset-bottom,0px));right:max(12px,calc((100vw - 510px)/2 + 12px))}
 #sohHelpDock a,#sohHelpDock button{box-sizing:border-box;display:flex;align-items:center;gap:6px;border:1px solid #b8d7c9;border-radius:24px;padding:11px 14px;background:#075b44;color:white;text-decoration:none;box-shadow:0 3px 13px #001d2450;font:650 13px system-ui;cursor:pointer}
 #sohHelpDock button{background:#f6ce69;color:#11372d;border-color:#f6ce69}
 #sohHelpDock svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8}
 #sohHelpBox{border:1px solid #507568;padding:0;border-radius:20px;background:#f6faf6;color:#18372e;width:min(94vw,560px);max-width:94vw;max-height:84dvh;box-shadow:0 18px 70px #0006;box-sizing:border-box;font:15px/1.5 system-ui;margin:auto}
 #sohHelpBox[open]{display:flex;flex-direction:column}
 #sohHelpBox::backdrop{background:#071e19ad}
 #sohHelpBox .hope-head{display:flex;justify-content:space-between;align-items:center;padding:14px 17px;background:#073e30;color:white;position:static}
 #sohHelpBox h2{font:700 22px Georgia;margin:0;color:white}
 #sohHelpBox .hope-head button{background:transparent;color:white;border:0;font-size:26px;cursor:pointer}
 #sohHelpBox form{display:flex;gap:8px;padding:12px;position:static;margin:0}
 #sohHelpBox input{min-width:0;flex:1;border:1px solid #a8c4b8;border-radius:10px;padding:12px;background:white;color:#173b30;font:16px system-ui}
 #sohHelpBox form button,#sohHelpBox .hope-prompt{background:#eec65f;color:#173b30;border:0;border-radius:10px;padding:10px 14px;font:650 14px system-ui;cursor:pointer}
 #sohHelpResults{overflow:auto;overscroll-behavior:contain;padding:12px;min-height:160px;max-height:57dvh}
 #sohHelpResults a{display:block;color:#07533f;text-decoration:none;font-weight:650;padding:9px 2px;border-bottom:1px solid #c8d9d0}
 #sohHelpResults small{display:block;color:#3a594d;font-weight:400;line-height:1.4;margin-top:3px}
 #sohHelpResults .hope-prompt{margin:4px}
 #sohHelpResults .hope-msg{padding:11px 13px;margin:7px 0;border-radius:14px;white-space:pre-wrap;background:#e4eee7;max-width:94%;overflow-wrap:anywhere}
 #sohHelpResults .hope-user{background:#07533f;color:white;margin-left:auto;width:fit-content}
 @media(max-width:640px){#sohHelpDock{bottom:calc(78px + env(safe-area-inset-bottom,0px));right:12px}#sohHelpDock a,#sohHelpDock button{padding:9px 11px;font-size:12px}}
 `);document.head.append(style);
 const dock=el('div',undefined,APP?'app':'');dock.id='sohHelpDock';const wa=el('a','WhatsApp');wa.href=WA;wa.target='_blank';wa.rel='noopener noreferrer';wa.setAttribute('aria-label','WhatsApp the choir on +256 751 545796');const ai=el('button','Choir Assistant');ai.type='button';dock.append(wa,ai);document.body.append(dock);
 for(const a of document.querySelectorAll('a[href*="wa.me/256755875051"],a[href*="api.whatsapp.com/send?phone=256755875051"],#sohWhatsappSupport')){a.href=WA;if(a.id==='sohWhatsappSupport')a.style.setProperty('display','none','important')}
 for(const n of document.querySelectorAll('a[href*="wa.me/256751545796"]')){if(n.textContent.includes('755'))n.textContent=clean(n.textContent)}
 for(const n of document.querySelectorAll('#sohFaqSupport,.soh-faq-support,.soh-wa-support,.soh-chat-button'))n.style.setProperty('display','none','important');
 for(const b of document.querySelectorAll('.soh81-search,.soh-search-toggle')){b.setAttribute('aria-label','Search all choir content');const span=b.querySelector('span:last-child');if(span&&/search/i.test(span.textContent))span.textContent='Search the choir…'}
 const box=el('dialog');box.id='sohHelpBox';box.setAttribute('aria-labelledby','sohHelpTitle');const head=el('div',undefined,'hope-head'),title=el('h2');title.id='sohHelpTitle';const close=el('button','×');close.type='button';close.setAttribute('aria-label','Close');head.append(title,close);const out=el('div');out.id='sohHelpResults';out.setAttribute('aria-live','polite');const form=el('form'),input=el('input'),send=el('button');input.type='search';input.maxLength=220;send.type='submit';form.append(input,send);box.append(head,out,form);document.body.append(box);
 let chat=false,last='',seq=0,priorFocus=null;
 const msg=(s,user=false)=>{out.append(el('div',s,'hope-msg'+(user?' hope-user':'')));out.scrollTop=out.scrollHeight};
 function link(r,detail=true){const a=el('a',r.title);a.href=r.url;if(detail&&r.body)a.append(el('small',r.body.slice(0,200)+(r.body.length>200?'…':'')));out.append(a);}
 function prompts(){for(const q of ['How do I join?','When are auditions?','Latest release','Book the choir','Where is the choir located?','Download the app']){const b=el('button',q,'hope-prompt');b.type='button';b.onclick=()=>{input.value=q;submit()};out.append(b)}}
 async function search(){const token=++seq,q=input.value.trim();out.replaceChildren();if(!q){prompts();return}out.append(el('p','Searching public choir information…'));await enrich();if(token!==seq||chat)return;out.replaceChildren();const seen=new Set();for(const {r} of ranking(q)){const key=r.url+'|'+(r.type==='answer'?r.title:'');if(seen.has(key))continue;seen.add(key);link(r);if(seen.size>=30)break}if(!seen.size)out.append(el('p','No matches found. Try a different word, or contact the choir.'));link({title:'Ask on WhatsApp',url:WA},false);}
 async function answer(q){msg(q,true);const token=++seq;input.value='';if(/^(hi|hello|hey|good morning|good evening|good afternoon)[!. ]*$/i.test(q)){msg('Hello! How can I help you today? Ask me about choir music, auditions, membership, events, or anything published by the choir.');return}if(/^(thanks|thank you|thank you so much|ok|okay)[!. ]*$/i.test(q)){msg('You’re welcome! I’m here if you have another question.');return}
 const pending=el('div','Looking through choir information…','hope-msg');out.append(pending);await enrich();if(token!==seq||!chat)return;pending.remove();
 let query=q;if(/^(when|where|how|what|who|why|is it|can i|does it)\b/i.test(q)&&/\b(it|that|there|they|this)\b/i.test(q)&&last)query=last+' '+q;last=query;
 const hits=ranking(query),top=hits[0]?.r;
 if(!top||hits[0].score<12||/\b(private|password|guardian|member id|student records)\b/i.test(q)){msg('I don’t have a verified public answer to that. For personal accounts or information that is not published, please contact the choir directly.');link({title:'Chat with the choir on WhatsApp',url:WA},false);return}
 msg(top.body);link({title:'Source: '+top.title,url:top.url},false);const related=hits.find(h=>h.r.url!==top.url&&h.score>=18);if(related)link({title:'Also see: '+related.r.title,url:related.r.url},false);out.scrollTop=out.scrollHeight;
 }
 function submit(){const q=input.value.trim();if(!q)return;if(chat)answer(q);else search()}
 function open(asst){chat=asst;seq++;priorFocus=document.activeElement;last='';title.textContent=chat?'Choir Assistant':'Search the choir';input.placeholder=chat?'Ask a question…':'Search songs, events, pages…';input.setAttribute('aria-label',input.placeholder);send.textContent=chat?'Send':'Search';input.value='';out.replaceChildren();if(chat)msg('Hello! I’m the Spring of Hope Choir knowledge assistant. Ask me about the choir and I’ll check our published information.');prompts();if(!box.open)box.showModal();input.focus();enrich();}
 if(!document.querySelector('.soh81-search,.soh-search-toggle')){const sb=el('button','Search');sb.type='button';sb.onclick=()=>open(false);dock.prepend(sb)} ai.onclick=()=>open(true);close.onclick=()=>box.close();box.addEventListener('close',()=>{seq++;priorFocus?.focus()});form.onsubmit=e=>{e.preventDefault();submit()};let timer;input.oninput=()=>{if(!chat){clearTimeout(timer);timer=setTimeout(search,200)}};
 window.addEventListener('click',e=>{if(e.target.closest('.soh-search-toggle,.soh81-search,[data-global-search]')){e.preventDefault();e.stopImmediatePropagation();open(false)}},true);
 if(document.getElementById('playStoreDownload'))readSettings().then(downloadSettings);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
