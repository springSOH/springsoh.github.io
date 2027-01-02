/* Presentation only. No authentication, storage, or network changes. */
const sectionNames={profile:'My Profile',members:'Members',auditions:'Audition Applications',applications:'Join Applications',admissions:'BRICOSS Admissions',attendance:'Attendance',rehearsals:'Rehearsals',events:'Schedule & Events',elections:'Choir Elections',uniforms:'Uniforms',music:'Music & Albums',lyrics:'Lyrics',media:'Media Gallery',resources:'Resources',content:'App Content',website:'Website Editor',bookings:'Bookings',donations:'Donations',announcements:'Announcements',notifications:'Notifications',reviews:'App Reviews',leadership:'Leadership Chat',reports:'Reports & Analytics',social:'Social Media Analytics',roles:'Users & Roles',faqknowledge:'FAQ & AI Knowledge',settings:'Settings',audit:'Audit Logs'};
const disconnected=new Set(['applications','admissions','elections','media','bookings','donations','leadership','social','audit']);
const partial=new Set(['attendance','rehearsals','events','uniforms','resources','content','website','announcements','notifications','reports','settings']);
function node(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;}
function directTitle(el){return [...el.children].find(n=>/^H[1-6]$/.test(n.tagName));}
function notificationTabs(pane){
 const root=pane.querySelector('#panel-notifications'),feed=root?.querySelector('#v74NotificationsFeed'),center=root?.querySelector('#adminNotificationCentre'),recovery=root?.querySelector('#v74RecoveryRequests')?.closest('.card');
 if(!root||!feed||!center||!recovery||root.querySelector('.soh-admin-notice-tabs'))return;
 const wa=[...center.children].find(n=>directTitle(n)?.textContent.trim()==='WhatsApp group notifications');
 if(!wa)return; // Keep existing layout intact if the source section changes.
 const composer=[...center.children].filter(n=>n!==wa);
 const tabList=node('div','soh-admin-notice-tabs');tabList.setAttribute('role','tablist');tabList.setAttribute('aria-label','Notification tools');
 const panels=node('div','soh-admin-notice-panels');
 const defs=[['inbox','Contact inquiries',[feed]],['whatsapp','WhatsApp & reminders',[wa]],['push','App notifications',composer],['recovery','Account recovery',[recovery]]];
 const buttons=[],sections=[];
 for(const [key,label,contents] of defs){
  const btn=node('button','soh-admin-notice-tab',label);btn.type='button';btn.id='soh-admin-tab-'+key;btn.setAttribute('role','tab');btn.setAttribute('aria-controls','soh-admin-pane-'+key);
  const panel=node('section','soh-admin-notice-pane');panel.id='soh-admin-pane-'+key;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',btn.id);
  panel.append(...contents);buttons.push(btn);sections.push(panel);tabList.append(btn);panels.append(panel);
 }
 center.replaceChildren(tabList,panels);
 function select(i,focus=false){buttons.forEach((btn,j)=>{btn.setAttribute('aria-selected',String(i===j));btn.tabIndex=i===j?0:-1;sections[j].hidden=i!==j;});if(focus)buttons[i].focus();}
 buttons.forEach((btn,i)=>{btn.addEventListener('click',()=>select(i));btn.addEventListener('keydown',ev=>{let next;if(ev.key==='ArrowRight')next=(i+1)%buttons.length;else if(ev.key==='ArrowLeft')next=(i+buttons.length-1)%buttons.length;else if(ev.key==='Home')next=0;else if(ev.key==='End')next=buttons.length-1;else return;ev.preventDefault();select(next,true);});});
 select(0);
 for(const card of [...wa.children].filter(n=>n.classList.contains('card'))){
  const title=directTitle(card)?.textContent.trim()||'';
  if(title.startsWith('Today’s WhatsApp queue'))card.classList.add('soh-admin-wa-queue');
  if(title.startsWith('Daily group schedules'))card.classList.add('soh-admin-wa-schedule');
  if(title.startsWith('Offline reminders'))card.classList.add('soh-admin-wa-reminders');
 }
}
export function polishAdminPane(pane,section){
 if(!pane||section==='dashboard')return;
 pane.classList.add('soh-admin-workspace');pane.dataset.adminSection=section;
 const intro=pane.querySelector('.section-intro'),mode=intro?.querySelector('.mode');
 if(mode){const status=disconnected.has(section)?'reconnect':partial.has(section)?'partial':'available';mode.dataset.connection=status;mode.textContent=status==='reconnect'?'Reconnection required':status==='partial'?'Partially connected':'Available tools';}
 // Remove only duplicate page titles, keeping the document heading available to assistive technology.
 const title=sectionNames[section];
 if(title)for(const head of pane.querySelectorAll('.legacy-module .portal-section-head h1,.legacy-module .section-head h2,.mm-title h1')){
  if(head.textContent.trim().replace(/\s+/g,' ').toLowerCase()===title.toLowerCase())head.classList.add('soh-admin-repeat-title');
 }
 if(section==='notifications')notificationTabs(pane);
 if(section==='media'){
  const host=pane.querySelector('#v46MediaManager');if(host)host.classList.add('soh-admin-media-grid');
 }
 // Add visual labels without creating fake data or enabling disabled controls.
 for(const card of pane.querySelectorAll('.legacy-module .v46-donation-card,.legacy-module .portal-stat,.legacy-module .att-card,.legacy-module .rehearsal-stat,.mm-metrics>div,.metric-grid>.metric')){
  card.classList.add('soh-admin-stat');
 }
}
