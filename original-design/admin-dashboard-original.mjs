// Dashboard-only restoration of the owner's original ZIP.
// Fetches only the authenticated portal's existing records. Never writes data.
const dateOnly = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d||''));
const kampalaDay = d => {
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Kampala',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).map(x=>[x.type,x.value]));
  return p.year+'-'+p.month+'-'+p.day;
};
const prettyDate = d => new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));
const STATUS=['present','late','excused','absent'];
const COLORS=['#1e9a53','#f2b51d','#4093cc','#e94d4d'];
export function attendanceSummary(rows,start,end){
 const counts=[0,0,0,0],days=new Map();
 for(const row of rows){
  const d=row.date,kind=STATUS.indexOf(String(row.status||'').trim().toLowerCase());
  if(!dateOnly(d)||d<start||d>end||kind<0)continue;
  counts[kind]++;
  const day=days.get(d)||[0,0,0,0];day[kind]++;days.set(d,day);
 }
 const total=counts.reduce((a,b)=>a+b,0);
 const percentage=c=>{const expected=c[0]+c[1]+c[3];return expected?Math.round((c[0]+c[1])*100/expected):null};
 return {counts,total,percent:percentage(counts),trend:[...days].sort(([a],[b])=>a.localeCompare(b)).map(([date,c])=>({date,percent:percentage(c)})).filter(x=>x.percent!==null)};
}
export async function renderOriginalDashboard(container,{el,append,go,items,content,personal,db,collection,getDocsFromServer}){
 const root=el('section',undefined,'zip-dashboard'),today=kampalaDay(new Date());
 const initialStart=today.slice(0,7)+'-01',lastDay=new Date(Date.UTC(+today.slice(0,4),+today.slice(5,7),0)).getUTCDate(),initialEnd=today.slice(0,7)+'-'+lastDay;
 const available=async p=>{try{return await p}catch{return null}};
 const [invites,ann,reh,eventDocs]=await Promise.all([available(getDocsFromServer(collection(db,'memberInvites'))),available(items(content('announcements'))),available(items(content('rehearsals'))),available(items(content('events')))]);
 const memberIds=invites?[...new Set(invites.docs.filter(s=>s.data().active&&s.data().claimedBy).map(s=>s.data().claimedBy))]:null;
 let attendance=memberIds?[]:null;
 // Limit parallel collection reads, preserving a complete aggregate or explicitly unavailable.
 if(memberIds)for(let i=0;i<memberIds.length;i+=12){
  const results=await Promise.all(memberIds.slice(i,i+12).map(uid=>available(items(personal(uid,'attendance')))));
  if(results.some(r=>r===null)){attendance=null;break}
  attendance.push(...results.flat().map(s=>s.data()));
 }
 const eventMap=new Map();
 for(const e of [...(eventDocs||[]).map(s=>s.data()),...(Array.isArray(window.SOH_EVENTS)?window.SOH_EVENTS.filter(e=>e.published!==false):[])]){
  if(dateOnly(e.date)&&e.date>=today&&e.title)eventMap.set(e.date+'|'+e.title.toLowerCase(),e);
 }
 const events=[...eventMap.values()].sort((a,b)=>a.date.localeCompare(b.date));
 const eventAvailable=eventDocs!==null||Array.isArray(window.SOH_EVENTS);
 const toolbar=el('div',undefined,'zip-date-toolbar'),start=el('input'),end=el('input'),rangeNote=el('span',undefined,'zip-date-note');
 start.type=end.type='date';start.id='rangeStart';end.id='rangeEnd';start.value=initialStart;end.value=initialEnd;
 start.setAttribute('aria-label','Start date');end.setAttribute('aria-label','End date');
 toolbar.append(rangeNote,append(el('label'),el('span','Date Range:'),start,el('span','–'),end));root.append(toolbar);
 const voting=el('button','Open Voting Page');voting.type='button';voting.disabled=true;voting.title='Voting service reconnection required';
 const election=append(el('section',undefined,'zip-election'),el('div','✓','zip-election-icon'),append(el('div',undefined,'zip-election-copy'),el('small','CHOIR ELECTIONS'),el('strong','Election Control & Voting'),el('span','Create/edit posts and candidates, manage temporary S.4 voters, open/close voting, or cast your own vote. Voting service reconnection is required.')),append(el('div',undefined,'zip-election-actions'),go('elections','Manage Elections'),voting));
 const kpis=el('div',undefined,'zip-kpi-grid');
 function kpi(section,icon,title,value,note,color){
  const b=go(section,'');b.className='zip-kpi '+color;
  const v=el('strong',value),n=el('em',note);b.append(el('span',icon,'zip-kpi-icon'),append(el('span'),el('small',title),v,n));kpis.append(b);return {v,n};
 }
 kpi('members','♣','Total Members',memberIds===null?'—':memberIds.length,'Choir register','green');
 const attendanceKpi=kpi('attendance','◕','Attendance (Avg.)','—','This month','blue');
 kpi('events','▣','Upcoming Events',eventAvailable?events.length:'—',events.length?'Next: '+prettyDate(events[0].date):eventAvailable?'No event yet':'Not connected','gold');
 kpi('bookings','♩','Bookings','—','Requests · not connected','purple');
 kpi('donations','♡','Donations (This Month)','UGX —','Support received · not connected','mint');
 const appKpi=kpi('reports','▯','Detected app installs','—','First opens / PWA estimates','sky');
 root.append(kpis);
 import('./app-activity-v1.mjs?v=1').then(m=>m.mountAdminAppActivity(root,n=>{appKpi.v.textContent=String(n.androidFirstOpens+n.pwaFirstOpens)})).catch(()=>{});
 const grid=el('div',undefined,'zip-dashboard-grid');
 const activity=append(el('article',undefined,'zip-card'),el('h3','Recent Activity')),list=el('div',undefined,'zip-activity-list'),activityLink=go('audit','View all activity ›');activityLink.className='zip-text-link';activity.append(list,activityLink);
 const att=append(el('article',undefined,'zip-card'),el('h3','Attendance Overview (This Month)')),attTitle=att.children[0],donut=el('div',undefined,'zip-donut'),num=el('b','—'),legend=el('div',undefined,'zip-legend'),legendNumbers=[];
 donut.append(append(el('span'),num,el('small','Average')));
 for(let i=0;i<STATUS.length;i++){const dot=el('i');dot.setAttribute('style','background:'+COLORS[i]);const n=el('b','—');legendNumbers.push(n);legend.append(append(el('p'),dot,el('span',STATUS[i][0].toUpperCase()+STATUS[i].slice(1)),n))}
 const trend=el('div',undefined,'zip-trend'),trendContent=el('div'),attendanceNote=el('small',undefined,'zip-data-note');trend.append(el('strong','Attendance Trend'),trendContent,attendanceNote);
 att.append(append(el('div',undefined,'zip-donut-wrap'),donut,legend),trend);
 const upcoming=el('article',undefined,'zip-card'),all=go('events','View all');all.className='zip-text-link';upcoming.append(append(el('div',undefined,'zip-card-head'),el('h3','Upcoming Events'),all));
 const eventList=el('div',undefined,'zip-event-list');for(const e of events.slice(0,4))eventList.append(append(el('div',undefined,'zip-event-row'),append(el('div',undefined,'zip-event-date'),el('b',e.date.slice(8)),el('small',prettyDate(e.date).split(' ')[1])),append(el('div'),el('strong',e.title),el('small',[prettyDate(e.date),e.venue].filter(Boolean).join(' · ')))));
 if(!events.length)eventList.append(el('p',eventAvailable?'No upcoming dated events.':'Event records unavailable.','zip-empty'));
 const calendar=go('events','View full calendar');calendar.className='zip-wide-link';upcoming.append(eventList,calendar);
 const shortcuts=append(el('article',undefined,'zip-card zip-shortcuts'),el('h3','Quick Shortcuts'));
 const shortcutDefs=[['members','♙','Add New Member'],['attendance','✓','Mark Attendance'],['announcements','▣','Create Announcement'],['events','▣','Add New Event'],['music','♫','Upload New Song'],['reports','▤','Generate Report']];
 for(const [s,i,l] of shortcutDefs){const b=go(s,'');b.append(el('span',i),el('span',l),el('span','›'));shortcuts.append(b)}
 activity.classList.add('portal-activity');att.classList.add('portal-attendance');upcoming.classList.add('portal-upcoming');
 shortcuts.classList.add('portal-quick-actions');
 root.append(shortcuts);
 const comms=append(el('article',undefined,'zip-card portal-communications'),el('h3','Community & communications'));
 const inboxRows=el('div',undefined,'portal-inbox-rows');
 for(const [section,title,desc] of [['notifications','Contact inquiries & notifications','Review incoming messages and available notification tools'],['reviews','App reviews','Read feedback and ratings'],['applications','Join applications','Review application tools'],['bookings','Bookings','Access booking management']]){
  const b=go(section,'');b.className='portal-inbox-row';b.append(append(el('span'),el('strong',title),el('small',desc)),el('span','›'));inboxRows.append(b);
 }
 comms.append(inboxRows);
 const notification=append(el('article',undefined,'zip-card portal-notifications'),el('h3','Notification centre'),el('p','Scheduled song, lyric and video reminders; new releases and urgent notices are separate.','zip-empty'),append(el('div',undefined,'portal-notification-plan'),el('strong','12 reminders / day'),el('small','Every 2 hours · planned schedule')),el('p','Delivery status is not verified here.','zip-empty'),go('notifications','Open notification tools'));
 const commGrid=el('div',undefined,'portal-comms-grid');commGrid.append(comms,notification);root.append(commGrid);
 grid.append(att,upcoming,activity);root.append(grid);
 const social=el('article',undefined,'zip-card zip-social'),report=go('social','Full Social Media Report →');
 social.append(append(el('div',undefined,'zip-card-head'),append(el('div'),el('h3','Social Media Performance'),el('p','Direct YouTube & TikTok analytics')),report));
 const socialGrid=el('div',undefined,'zip-social-grid');
 for(const [name,icon,metrics] of [['YouTube','▶',['Subscribers','Views','Videos']],['TikTok','♪',['Followers','Likes','Videos']]]){
  const p=append(el('div',undefined,'zip-social-platform'),append(el('div',undefined,'zip-platform-name'),el('b',icon),el('strong',name),el('small','Not connected')));
  const stats=el('div',undefined,'zip-social-stats');for(const m of metrics)stats.append(append(el('div'),el('small',m),el('strong','—')));p.append(stats);socialGrid.append(p)
 }
 social.append(socialGrid);root.append(social,election,el('h3','Manage & Control','zip-manage-heading'));
 const manage=el('div',undefined,'zip-manage-grid');
 for(const [s,i,l,d] of [
 ['members','♣','Members','Add, edit and manage choir members'],['applications','✦','Join Applications','Review public choir applications'],['attendance','✓','Attendance','Manage attendance and reports'],['events','▣','Schedule & Events','Create and manage events'],['music','♫','Music & Albums','Manage songs, albums and tracks'],['lyrics','▤','Lyrics','Add and manage song lyrics'],['media','▧','Media Gallery','Manage photos and videos'],['bookings','♩','Bookings','Manage choir booking requests'],['donations','♡','Donations','Track donations and supporters'],['announcements','▣','Announcements','Create and manage announcements'],['notifications','♧','Notifications','Open notification and inquiry tools'],['content','▯','App Content','Manage public app content'],['roles','♙','Users & Roles','Manage admins and permissions'],['faqknowledge','?','FAQ & AI Knowledge','Support knowledge'],['auditions','♫','Audition Applications','Review audition applications'],['admissions','▤','BRICOSS Admissions','School applications'],['rehearsals','♫','Rehearsals','Rehearsal schedules'],['uniforms','◇','Uniforms','Member uniform records'],['resources','▤','Resources','Member resources'],['elections','✓','Choir Elections','Election control'],['reviews','★','App Reviews','Feedback & ratings'],['leadership','◌','Leadership Chat','Leadership tools'],['website','▧','Website Editor','Published pages'],['reports','▥','Reports & Analytics','Available reports'],['social','↗','Social Media Analytics','Social reports'],['settings','⚙','Settings','Portal settings'],['audit','≡','Audit Logs','Activity records']
 ]){const b=go(s,'');b.append(el('b',i),append(el('span'),el('strong',l),el('small',d)),el('span','›'));manage.append(b)}
 root.append(manage);
 function draw(){
  const a=start.value,b=end.value;
  if(!dateOnly(a)||!dateOnly(b)||a>b){rangeNote.textContent='Choose a valid date range.';return}
  rangeNote.textContent='Attendance and recent activity';
  const month=a===initialStart&&b===initialEnd;
  attTitle.textContent='Attendance Overview ('+(month?'This Month':'Selected Range')+')';
  attendanceKpi.n.textContent=month?'This month':'Selected range';
  if(attendance===null){
   attendanceKpi.v.textContent=num.textContent='—';legendNumbers.forEach(n=>n.textContent='—');donut.style.background='#e6ece8';trendContent.replaceChildren(el('p','Attendance records unavailable.','zip-empty'));attendanceNote.textContent=''; 
  }else{
   const s=attendanceSummary(attendance,a,b),pct=s.percent===null?'—':s.percent+'%';
   attendanceKpi.v.textContent=num.textContent=pct;legendNumbers.forEach((n,i)=>n.textContent=s.counts[i]);
   let at=0;donut.style.background=s.total?'conic-gradient('+s.counts.map((n,i)=>{const from=at;at+=n/s.total*100;return COLORS[i]+' '+from+'% '+at+'%'}).join(',')+')':'#e6ece8';
   trendContent.replaceChildren();
   if(s.trend.length){const bars=el('div',undefined,'zip-trend-bars');for(const entry of s.trend){const bar=el('div');bar.setAttribute('style','height:'+Math.max(2,entry.percent)+'%');bar.title=prettyDate(entry.date)+': '+entry.percent+'%';bars.append(bar)}trendContent.append(bars)}
   else trendContent.append(el('p','No attendance records for this range.','zip-empty'));
   attendanceNote.textContent=s.total?'Present + late ÷ recorded, excluding excused.':'';
  }
  const logs=[];
  for(const [docs,kind,icon] of [[ann,'Announcement','▣'],[reh,'Rehearsal','♫'],[eventDocs,'Event','▣']])for(const snap of docs||[]){const d=snap.data(),date=d.updatedAt?.seconds?kampalaDay(new Date(d.updatedAt.seconds*1000)):d.date;if(dateOnly(date)&&date>=a&&date<=b)logs.push({date,title:d.title,kind,icon})}
  logs.sort((a,b)=>b.date.localeCompare(a.date));list.replaceChildren();
  for(const item of logs.slice(0,5)) list.append(append(el('div',undefined,'zip-activity-row'),el('b',item.icon),append(el('div'),el('strong',item.title||item.kind),el('small',item.kind+' · '+prettyDate(item.date)))));
  if(!logs.length)list.append(el('p',ann===null&&reh===null&&eventDocs===null?'Activity records unavailable.':'No recent portal activity in this range.','zip-empty'));
 }
 start.addEventListener('change',draw);end.addEventListener('change',draw);draw();container.append(root);
}
