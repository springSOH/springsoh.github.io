(()=>{'use strict';
 const q=new URLSearchParams(location.search),screen=q.get('screen')||'home',valid=['signin','create','track','dashboard'].includes(screen)?screen:'home';
 const $=id=>document.getElementById(id);
 $('membersHome').hidden=valid!=='home';$('membersAuth').hidden=!['signin','create'].includes(valid);$('membersTrack').hidden=valid!=='track';$('membersBack').hidden=valid==='home';$('membersDashboard').hidden=valid!=='dashboard';if(valid==='dashboard'){document.body.classList.add('member-frame-mode');$('memberPortalFrame').src=(q.get('role')==='admin'?'/admin-dashboard.html':'/member-dashboard.html')+'?from=app&embedded=1&portalrev=20261231-1';}
 document.title=({signin:'Sign In',create:'Create Account',track:'Track Application',dashboard:'Dashboard',home:'Members'})[valid]+' | Spring of Hope Choir BRICOSS';
 function script(src,module=false){const s=document.createElement('script');if(module)s.type='module';s.src=src;document.body.append(s);return s}
 if(['signin','create'].includes(valid)){window.SOH_MEMBER_APP=true;window.SOH_MEMBER_REGISTER=valid==='create';script('/original-design/member-auth-v2.js?v=4',true)}
 if(valid==='track'){const s=script('/original-design/recruitment-forms-v2.js?v=10');s.onload=()=>script('/app-restored/member-tracking-v2.js?v=1')}
})();
