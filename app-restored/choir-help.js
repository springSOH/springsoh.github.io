(()=>{
'use strict';
const wa='https://wa.me/256751545796',channel='https://whatsapp.com/channel/0029Vb6pzN64CrfoNPyJOU2s';
const app=location.pathname.startsWith('/app-')||location.pathname==='/app.html'||/SOHNative/.test(navigator.userAgent)||new URLSearchParams(location.search).get('app')==='1';
const make=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el};
const style=make('style',`
#hopeTools{display:flex;gap:7px;justify-content:center;flex-wrap:wrap;margin:12px auto;padding:0 8px}
#hopeTools>* ,#hopeBox button,.hopeFollow{font:600 14px/1.4 system-ui!important;display:inline-flex;align-items:center;justify-content:center;padding:11px 15px!important;border-radius:24px!important;border:1px solid #438669!important;background:#064f3f!important;color:white!important;text-decoration:none!important;cursor:pointer}
#hopeTools button,#hopeBox button{background:#ffda78!important;color:#12372e!important;border-color:#edc259!important}
#hopeBox{position:fixed;inset:0;margin:auto!important;width:min(94vw,540px);max-width:94vw;max-height:82dvh;box-sizing:border-box;background:#0e2e25;color:#fff;border:1px solid #548374;padding:18px;border-radius:20px;font:16px/1.45 system-ui;box-shadow:0 14px 55px #0005}
#hopeBox[open]{display:flex;flex-direction:column;gap:12px}
#hopeBox::backdrop{background:#00140fbb}
#hopeBox header,#hopeBox form{position:static;display:flex;align-items:center;justify-content:space-between;gap:8px;background:none;padding:0}
#hopeBox strong{color:#ffda78;font:700 21px Georgia}
#hopeBox input{width:100%;min-width:0;box-sizing:border-box;font:16px system-ui;color:#112e26;background:white;border:0;border-radius:10px;padding:13px}
#hopeResults{overflow:auto;overscroll-behavior:contain}
#hopeResults a{display:block;color:#ffda78;padding:12px 4px;border-top:1px solid #ffffff30;text-decoration:none;font-weight:650}
#hopeResults small,.hopeFollowNote{display:block;font:14px/1.5 system-ui;margin:5px 0 10px}
#hopeResults small{color:#f1f6f2}
#hopeResults button{margin:4px}
.hopeFollow{margin:8px 0}
`);document.head.append(style);
const form=document.querySelector('#sohAppSubscribeForm,form[data-form="subscribe"]');
if(form){
 const email=form.querySelector('[name=email]'), consent=form.querySelector('[name=consent]'), submit=form.querySelector('[type=submit]');
 const chooser=make('fieldset');chooser.innerHTML='<legend>Delivery method</legend>'+['Email','WhatsApp','Both'].map((v,i)=>'<label class="soh-app-subscribe-check cm-check"><input type="radio" name="hopeDelivery" value="'+i+'" '+(!i?'checked':'')+'> '+v+'</label>').join('');
 const prior=form.querySelector('fieldset');if(prior){prior.replaceWith(chooser);const hidden=make('input');hidden.type='hidden';hidden.name='channel';hidden.value='email';form.append(hidden)}else email.closest('label').before(chooser);
 const block=make('div'),link=make('a','Open WhatsApp channel ↗'),note=make('span','Tap Follow in WhatsApp to receive public updates. Email subscriptions are separate.');
 link.className='hopeFollow';link.href=channel;note.className='hopeFollowNote';block.append(link,note);chooser.after(block);
 const sync=()=>{const mode=chooser.querySelector(':checked').value;block.hidden=mode==='0';block.style.display=block.hidden?'none':'block';
 for(const field of [email,consent]){field.required=mode!=='1';field.closest('label').style.setProperty('display',mode==='1'?'none':'','important')}
 submit.style.setProperty('display',mode==='1'?'none':'','important');
 if(!submit.disabled)submit.textContent=mode==='2'?'Subscribe by email':'Subscribe for Updates';
 };
 chooser.onchange=sync;form.addEventListener('formdata',e=>e.formData.delete('hopeDelivery'));
 form.addEventListener('submit',e=>{if(chooser.querySelector(':checked').value==='1'){e.preventDefault();e.stopImmediatePropagation();location.href=channel}},true);
 form.addEventListener('reset',()=>{let both=chooser.querySelector(':checked').value==='2';
 const result=document.querySelector('#cm-result-text');if(result&&both){result.append(make('br'),link.cloneNode(true),note.cloneNode(true))}setTimeout(()=>{if(both)chooser.lastElementChild.querySelector('input').checked=true;sync()},0)});sync();
}
const home=['/','/index.html','/app.html'].includes(location.pathname);
const bar=make('div'),help=make('a','WhatsApp Help'),bot=make('button','AI Assistant');
bar.id='hopeTools';help.href=wa;bot.type='button';bar.append(help,bot);
const top=document.querySelector('.home-topbar,.soh81-header,body > header');
const hero=document.querySelector('.home-hero,.soh-cinematic-hero,.more-hero');if(hero)hero.after(bar);else if(home && top)top.after(bar);else if(home||location.pathname==='/app-more.html') (document.querySelector('main')||document.body).prepend(bar);
else return;
const box=make('dialog'),head=make('header'),title=make('strong'),close=make('button','×'),ask=make('form'),input=make('input'),send=make('button'),out=make('div');
box.id='hopeBox';out.id='hopeResults';title.id='hopeTitle';box.setAttribute('aria-labelledby',title.id);close.setAttribute('aria-label','Close');input.type='search';input.maxLength=160;out.setAttribute('aria-live','polite');
head.append(title,close);ask.append(input,send);box.append(head,ask,out);document.body.append(box);close.onclick=()=>box.close();
const pages=[
['About the choir','about','Spring of Hope Choir BRICOSS is a gospel choir at Bright Comprehensive Secondary School in Maddu, Gomba District, Uganda.','who history school location'],
['Contact the choir','contact','Call or WhatsApp +256 751 545796.','phone number address directions email location talk'],
['Join the choir','join-choir','Complete the new member application to join the choir.','membership register application form apply'],
['Grand auditions','auditions','Check the current audition notice and application details.','sing tryout audition dates'],
['Book the choir','booking','Request a choir performance using the booking form.','invite wedding ministry booking'],
['Community and updates','community','Subscribe to updates, share a testimony or submit a prayer request.','news notifications newsletter'],
['Music and albums','music','Find songs, lyrics, videos and recordings.','listen download audio'],
['Events','events','See upcoming and past choir events.','concert schedule calendar'],
['Media and gallery','media','Browse photos and videos.','pictures'],
['Charity','charity','Explore the choir’s charity work.','outreach'],
['Support the choir','support','See ways to support the choir.','donate donation'],
['Get the app','get-our-app','Find app installation instructions.','download android play store'],
['Member account','app-members','Sign in to access your own member information.','login attendance profile'],
['Reviews','reviews','Rate the app or read public reviews.','rating'],
['Privacy','privacy','Read the privacy policy.','data'],
['Frequently asked questions','faq','Browse questions about the choir and app.','help']
];
const route=p=>'/'+(app?({music:'app-music',events:'app-events','join-choir':'app-join',auditions:'app-auditions'}[p]||p):p)+'.html'+(app?'?app=1':'');
let rows=pages.map(([t,p,d,k])=>[t,route(p),d,k]);
rows.push(['WhatsApp Help',wa,'Message the choir on 0751 545796.','contact chat'],['WhatsApp updates',channel,'Open the channel and tap Follow.','subscribe']);
const norm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
let chat=false,started=false;
async function enrich(){
 if(started)return;started=true;
 await Promise.allSettled(pages.filter(x=>!['app-members','music','events'].includes(x[1])).map(async ([t,p])=>{
 const r=await fetch('/'+p+'.html');if(!r.ok)return;const doc=new DOMParser().parseFromString(await r.text(),'text/html');
 doc.querySelectorAll('script,style,nav,footer,form,dialog,header').forEach(n=>n.remove());
 for(const d of doc.querySelectorAll('details')){const q=d.querySelector('summary');if(q){q.remove();rows.push([q.textContent,route(p),d.textContent.trim(),'']);d.remove()}}
 for(const n of doc.querySelectorAll('main p,article p,section p')){const v=n.textContent.trim();if(v.length>30&&v.length<1200)rows.push([t,route(p),v,''])}
 }));
 if(box.open&&input.value)draw()
}
function draw(){
 out.replaceChildren();
 const q=norm(input.value),terms=q.split(' ').filter(w=>w&&!/^(how|what|where|when|the|a|an|to|can|do|i|my|is|of|are|me|you|please|show|tell|about|for|your|in|on|and|who)$/.test(w));
 if(!q){if(chat)out.append(make('p','Hello! Ask me about Spring of Hope Choir. I search our public information.'));
 for(const label of ['How do I join the choir?','Latest release','Book the choir','Contact information','Auditions','Events']){const b=make('button',label);b.onclick=()=>{input.value=label;draw()};out.append(b)}return}
 const data=rows.slice(),c=window.SOH_CATALOG||{},songs=c.songs||[],today=new Date().toLocaleDateString('sv-SE',{timeZone:'Africa/Kampala'});
 const newest=songs.filter(s=>s.release&&s.date&&s.date<=today).sort((a,b)=>b.date.localeCompare(a.date))[0];
 for(const s of songs){
 const url=(app?'/app-song.html?song=':'/soh-web-song.html?song=')+encodeURIComponent(s.title)+(app?'&selected=1':'');
 data.push([s.title,url,[s.album,s.date,s.lyrics].filter(Boolean).join(' · '),'song lyrics music '+(s.youtube?'video ':'')+(s===newest?'latest release new':'')]);
 if(s===newest)data.push(['Latest release · '+s.title,url,[s.album,s.date].filter(Boolean).join(' · '),'newest song'])
 }
 for(const a of c.albums||[])data.push([a.name,app?'/app-album.html?album='+encodeURIComponent(a.name):'/'+window.SOH_ALBUM_URL(a.name),'Album','album']);
 for(const e of window.SOH_EVENTS||[])if(e.published===true)data.push([e.title,app?'/app-event-detail.html?id='+encodeURIComponent(e.id):'/events.html',[e.date,e.start,e.venue,e.location,e.description].filter(Boolean).join(' · '),'event '+(e.date>=today?'upcoming':'past')]);
 const hits=data.map(row=>{const [t,u,d,k]=row,h=norm(t),body=norm(d),keys=norm(k);
 let score=terms.reduce((v,w)=>v+(h.split(' ').includes(w)?10:h.includes(w)?6:keys.includes(w)?5:body.includes(w)?2:0),0);
 if(h.length>=4&&(' '+q+' ').includes(' '+h+' '))score+=30;
 if(h===q)score+=80;else if(h.includes(q))score+=24;else if(body.includes(q))score+=8;
 if(q.includes('latest release')&&h.startsWith('latest release'))score+=100;
 return {row,score}
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 const seen=new Set();
 for(const {row:[t,u,d]} of hits){
 if(seen.has(u))continue;seen.add(u);
 const a=make('a',t);a.href=u;let pos=d.toLowerCase().indexOf(q);if(pos<0)pos=d.toLowerCase().indexOf(terms.sort((a,b)=>b.length-a.length)[0]);
 const len=chat?360:145,start=d.length<=len?0:Math.max(0,pos-45);
 a.append(make('small',(start?'…':'')+d.slice(start,start+len)+(d.length>start+len?'…':'')));out.append(a);
 if(seen.size>=(chat?4:40))break
 }
 if(!seen.size)out.append(make('p','I couldn’t find a match in the public choir information. Try another phrase or ask the choir.'));
 const a=make('a','Ask on WhatsApp ↗');a.href=wa;out.append(a);out.scrollTop=0
}
function open(assistant){
 chat=assistant;title.textContent=chat?'Spring of Hope Assistant':'Search the choir';send.textContent=chat?'Ask':'Search';input.placeholder=chat?'Type your question…':'Songs, lyrics, events, help…';input.setAttribute('aria-label',input.placeholder);input.value='';draw();box.showModal();input.focus();enrich();
 if(!window.SOH_EVENTS){const e=make('script');e.src='/original-design/events-catalog.js?v=3';e.onload=draw;document.head.append(e)}
 if(!window.SOH_CATALOG){const s=make('script');s.src='/original-design/music-catalog.js?v=7';s.onload=draw;document.head.append(s)}
 Promise.resolve(window.SOH_CATALOG_READY).then(draw)
}
bot.onclick=()=>open(true);input.oninput=()=>{if(!chat||!input.value)draw()};ask.onsubmit=e=>{e.preventDefault();draw()};
document.addEventListener('click',e=>{if(e.target.closest('.soh-search-toggle,.soh81-search')){e.preventDefault();e.stopImmediatePropagation();open(false)}},true);
})();