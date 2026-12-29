(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = (window.SOH_EVENTS || []).filter(e => e.published !== false && !['cancelled','canceled','draft','hidden','unpublished'].includes(String(e.status).toLowerCase()));
  // YYYY-MM-DD in East Africa Time: keep an event under Upcoming through its listed calendar day.
  const today = () => new Intl.DateTimeFormat('en-CA', {timeZone:'Africa/Kampala',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).reduce((a,p)=>(a[p.type]=p.value,a),{});
  function group(e) {
    const p = today(), day = p.year+'-'+p.month+'-'+p.day;
    return /^\d{4}-\d{2}-\d{2}$/.test(e.date || '') && e.date < day ? 'past' : 'upcoming';
  }
  const tabs = Array.from(document.querySelectorAll('[data-event-tab]'));
  const grid = $('sohEventsGrid'), search = $('sohEventSearch'), dialog = $('sohEventDialog');
  let tab='upcoming', current=today(), month=new Date(Date.UTC(+current.year,+current.month-1,1)), selected='';
  let lastButton;
  const params = new URLSearchParams(location.search);
  if (['upcoming','calendar','past'].includes(params.get('tab'))) tab=params.get('tab');
  const el=(tag, cls, value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
  const dateObj=d=>new Date((d||'')+'T12:00:00+03:00');
  const validDate=d=>!Number.isNaN(dateObj(d).getTime());
  function fullDate(d){return validDate(d)?new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'Africa/Kampala'}).format(dateObj(d)):'Date to be announced';}
  function time(t){if(!/^\d{2}:\d{2}$/.test(t||''))return '';const [h,m]=t.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+' '+(h>=12?'PM':'AM');}
  function times(e){return time(e.start)?time(e.start)+(time(e.end)?' – '+time(e.end):''):'Time to be announced';}
  function dateBadge(e){
    const badge=el('div','soh-event-date');
    badge.setAttribute('aria-label',fullDate(e.date));
    if(validDate(e.date)){const d=dateObj(e.date), parts=new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'Africa/Kampala'}).formatToParts(d).reduce((a,p)=>(a[p.type]=p.value,a),{});badge.append(el('b','',parts.day),el('span','',parts.month.toUpperCase()),el('small','',parts.year));}
    else badge.append(el('span','','TBA'));
    return badge;
  }
  function cover(e){
    const poster=el('div','soh-event-poster');
    const fallback=()=>{
      const holder=el('div','soh-event-cover '+(e.poster_style==='gold'?'gold':'green'));
      const logo=el('img');logo.src='assets/logo.webp';logo.alt='';
      holder.append(logo,el('small','','Spring of Hope Choir BRICOSS'),el('strong','',e.title),el('p','',e.subtitle||e.type||'Music · Worship · Ministry'));poster.replaceChildren(holder);
    };
    if(e.image && /^assets\/[a-zA-Z0-9_.-]+$/.test(e.image)){const img=el('img');img.src=e.image;img.alt=e.title+' – original event poster';img.addEventListener('error',fallback,{once:true});poster.append(img);}else fallback();
    return poster;
  }
  function meta(e,detail=false){
    const list=el('ul','soh-event-meta');
    const rows=[['⌖',e.venue],['⌖',e.location],['◷',times(e)],['♫',e.theme||e.type]];
    if(detail)rows.unshift(['▦',fullDate(e.date)]);
    for(const [icon,value] of rows){if(!value)continue;const li=el('li'), ic=el('span','',icon);ic.setAttribute('aria-hidden','true');li.append(ic,el('span','',value));list.append(li);}
    return list;
  }
  function button(label,onclick){const b=el('button','soh-event-button',label);b.type='button';b.addEventListener('click',onclick);return b;}
  function details(e,trigger){
    lastButton=trigger;const content=$('sohEventDialogContent'), layout=el('div','soh-event-detail'), body=el('div'), titleline=el('div','soh-event-titleline');
    titleline.append(dateBadge(e),el('h3','',e.title));body.append(el('div','soh-event-status',group(e)==='past'?'Archived announcement':'Upcoming event'),titleline,meta(e,true));
    if(e.description)body.append(el('p','',e.description));
    if(group(e)==='past')body.append(el('p','soh-event-archive-note','Details are retained from the original scheduled event listing.'));
    const actions=el('div');const book=el('a','soh-event-button','Invite / Book the Choir');book.href='booking.html';actions.append(book);
    if(e.youtube_live_url && /^https:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\//i.test(e.youtube_live_url)){const video=el('a','soh-event-button',group(e)==='past'?'Watch video':'Watch live');video.href=e.youtube_live_url;video.target='_blank';video.rel='noopener noreferrer';actions.append(video);}
    body.append(actions);layout.append(cover(e),body);content.replaceChildren(layout);dialog.showModal();$('sohCloseEvent').focus();
  }
  function card(e){
    const article=el('article','soh-event-card'), content=el('div','soh-event-body'), title=el('div','soh-event-titleline');
    title.append(dateBadge(e),el('h2','',e.title));
    let b=button('View Details',()=>details(e,b));b.setAttribute('aria-label','View details for '+e.title);
    content.append(title,meta(e),b);article.append(cover(e),content);return article;
  }
  const dayKey=(y,m,d)=>String(y).padStart(4,'0')+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
  function renderCalendar(matching){
    const host=$('sohEventCalendar');host.hidden=tab!=='calendar';if(host.hidden)return;
    const y=month.getUTCFullYear(),m=month.getUTCMonth(),first=(month.getUTCDay()+6)%7,days=new Date(Date.UTC(y,m+1,0)).getUTCDate(),p=today(),now=p.year+'-'+p.month+'-'+p.day;
    $('sohCalTitle').textContent=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(month);
    const cells=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(w=>el('div','soh-cal-weekday',w));
    for(let i=0;i<first;i++){const blank=el('div','soh-cal-blank');blank.setAttribute('aria-hidden','true');cells.push(blank)}
    for(let d=1;d<=days;d++){const key=dayKey(y,m,d),count=matching.filter(e=>e.date===key).length,b=el('button','soh-cal-day'+(key===now?' today':''),d);b.type='button';b.setAttribute('aria-label',fullDate(key)+(count?', '+count+' programme'+(count===1?'':'s'):''));b.setAttribute('aria-pressed',String(selected===key));if(count)b.append(el('span','soh-cal-dot','●'));b.onclick=()=>{selected=selected===key?'':key;render();const next=Array.from($('sohCalGrid').querySelectorAll('button')).find(x=>x.getAttribute('aria-label')===b.getAttribute('aria-label'));next?.focus()};cells.push(b)}
    for(let i=(first+days)%7;i!==0&&i<7;i++){const blank=el('div','soh-cal-blank');blank.setAttribute('aria-hidden','true');cells.push(blank)}
    $('sohCalGrid').replaceChildren(...cells);
  }
  function render(){
    const upcoming=all.filter(e=>group(e)==='upcoming'),past=all.filter(e=>group(e)==='past');
    $('sohUpcomingCount').textContent=upcoming.length;$('sohPastCount').textContent=past.length;
    tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.eventTab===tab)));
    $('sohArchiveNote').hidden=tab!=='past'||past.length===0;
    const q=search.value.trim().toLocaleLowerCase(),matches=e=>!q||[e.title,e.subtitle,e.type,e.venue,e.location,e.theme,e.description,e.date].filter(Boolean).join(' ').toLocaleLowerCase().includes(q);
    const prefix=dayKey(month.getUTCFullYear(),month.getUTCMonth(),1).slice(0,7),p=today();
    $('sohEventAuditions').hidden=!(tab==='upcoming'||(tab==='calendar'&&!selected&&prefix>=p.year+'-'+p.month&&prefix<='2027-12'))||Boolean(q&&!('2027 grand auditions new continuing members bricoss registration'.includes(q)));
    $('sohEventListHeading').textContent=tab==='upcoming'?'Upcoming Events':tab==='past'?'Past programmes':selected?fullDate(selected)+' programmes':'Programmes this month';
    renderCalendar(all.filter(matches));
    const active=(tab==='calendar'?all.filter(e=>validDate(e.date)&&e.date.startsWith(prefix)&&(!selected||e.date===selected)):tab==='past'?past:upcoming).filter(matches);
    active.sort((a,b)=>tab==='past'?String(b.date||'').localeCompare(String(a.date||'')):String(a.date||'').localeCompare(String(b.date||'')));
    if(active.length){grid.replaceChildren(...active.map(card));}
    else{
      const box=el('div','soh-event-empty');
      box.append(el('h2','',q?'No matching events':tab==='calendar'?'No confirmed programmes '+(selected?'on this date':'this month'):tab==='upcoming'?'No confirmed event dates yet':'No past events to show'),el('p','',q?'Try a different title, venue or location.':tab==='calendar'?'Choose another date or browse a different month.':tab==='upcoming'?'New dates will appear here when announced.':'Past event announcements will appear here as they are archived.'));
      if(q)box.append(button('Clear search',()=>{search.value='';render();search.focus();}));
      else if(tab==='upcoming'&&past.length)box.append(button('View past events',()=>select('past')));
      grid.replaceChildren(box);
    }
  }
  function select(value){tab=value;render();}
  function shift(n){month=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+n,1));selected='';render()}
  $('sohCalPrev').onclick=()=>shift(-1);$('sohCalNext').onclick=()=>shift(1);$('sohCalToday').onclick=()=>{const p=today();month=new Date(Date.UTC(+p.year,+p.month-1,1));selected='';render()};
  tabs.forEach(b=>b.addEventListener('click',()=>select(b.dataset.eventTab)));
  search.addEventListener('input',render);
  $('sohCloseEvent').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  dialog.addEventListener('close',()=>lastButton?.focus());
  const selectedEvent = all.find(e => String(e.id) === params.get('event'));
  if (selectedEvent) { tab = group(selectedEvent); render(); details(selectedEvent); } else render();
  window.addEventListener('focus',()=>{if(!dialog.open)render();});
})();

