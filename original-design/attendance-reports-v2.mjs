import {downloadBytes} from './member-files-v1.mjs?v=1';
const key={P:'Present',L:'Late',E:'Excused',A:'Absent',U:'Not marked'};
const codes=Object.keys(key), code=s=>codes.find(c=>key[c].toLowerCase()===String(s||'').toLowerCase())||'U';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const add=(n,...v)=>(n.append(...v),n);
const dayShift=(d,n)=>{const date=new Date(d+'T00:00:00Z');date.setUTCDate(date.getUTCDate()+n);return date.toISOString().slice(0,10)};
const monday=d=>dayShift(d,-(new Date(d+'T00:00:00Z').getUTCDay()+6)%7);
const sorted=groups=>[...groups.values()].filter(g=>g.records.size&&g.date).sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title));
export function buildReport(lists,activities){
 const rows=lists.map(l=>{const m=l.member;const cells=activities.map(g=>{const snap=g.records.get(m.claimedBy);return {code:code(snap?.data().status),remarks:String(snap?.data().body||'').split('\n\n').slice(1).join('\n\n')}});return {name:m.name||m.fullName||m.email,id:m.memberId||'',cells}});
 const counts=Object.fromEntries(codes.map(c=>[c,rows.reduce((sum,r)=>sum+r.cells.filter(x=>x.code===c).length,0)]));
 return {rows,activities,counts,rate:counts.P+counts.L+counts.E+counts.A?Math.round((counts.P+counts.L)/(counts.P+counts.L+counts.E+counts.A)*100)+'%':'—'};
}
const enc=new TextEncoder();
const pdfText=s=>String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7e]/g,'?').replace(/[\\()]/g,'\\$&');
const chunk=(arr,n)=>Array.from({length:Math.max(1,Math.ceil(arr.length/n))},(_,i)=>arr.slice(i*n,(i+1)*n));
export function makeAttendancePdf(report,title,period){
 const pages=[],weekly=title.startsWith('Weekly'),W=weekly?842:595,H=weekly?595:842,activities=chunk(report.activities,weekly?6:1),rowChunks=chunk(report.rows,weekly?13:25);
 const colors={P:'0.84 0.95 0.87',L:'1 0.94 0.72',E:'0.88 0.92 1',A:'0.99 0.86 0.86',U:'0.92 0.92 0.94'};
 for(const acts of activities)for(const rows of rowChunks){
  const draw=[],rect=(x,y,w,h,c)=>draw.push(c+' rg',x+' '+y+' '+w+' '+h+' re f'),t=(v,x,y,size=10,bold=false,c='0.06 0.20 0.15')=>draw.push(c+' rg','BT /'+(bold?'F2':'F1')+' '+size+' Tf '+x+' '+y+' Td ('+pdfText(v)+') Tj ET');
  rect(0,H-92,W,92,'0.04 0.23 0.18');rect(32,H-91,W-64,3,'0.91 0.73 0.30');t('SPRING OF HOPE CHOIR BRICOSS',32,H-32,17,true,'1 1 1');t('Ready to Serve  |  Private attendance report',32,H-53,10,false,'1 1 1');t(title,32,H-78,16,true,'0.99 0.85 0.48');
  t(period+'   |   '+report.activities.length+' activity(s)   |   '+report.rows.length+' registered members',32,H-114,10);
  const labels=[...codes,'Rate'],cw=(W-64)/6;
  labels.forEach((c,i)=>{let x=32+i*cw;rect(x,H-171,cw-5,43,c==='Rate'?'0.90 0.95 0.91':colors[c]);t(c==='Rate'?'Attendance rate':key[c],x+7,H-143,8);t(c==='Rate'?report.rate:report.counts[c],x+7,H-161,15,true)});
  const headerY=H-205;rect(32,headerY-8,W-64,28,'0.90 0.95 0.92');t('No.',37,headerY+2,9,true);t('Member',66,headerY+2,9,true);t('Member ID',weekly?245:260,headerY+2,9,true);
  const sx=weekly?390:400,cellW=weekly?(W-sx-32)/Math.max(1,acts.length):45;
  acts.forEach((g,i)=>{const x=sx+i*cellW;t('Activity '+(report.activities.indexOf(g)+1),x+3,headerY+5,8,true);t(g.date,x+3,headerY-4,7)});
  if(!weekly)t('Remarks',451,headerY+2,8,true);
  rows.forEach((r,j)=>{const y=headerY-24-j*18;if(j%2===0)rect(32,y-5,W-64,17,'0.95 0.97 0.96');t(report.rows.indexOf(r)+1,37,y,8);t(String(r.name).slice(0,weekly?34:34),66,y,8);t(String(r.id).slice(0,24),weekly?245:260,y,7);acts.forEach((g,i)=>{const c=r.cells[report.activities.indexOf(g)]?.code||'U',x=sx+i*cellW;rect(x,y-4,25,13,colors[c]);t(c,x+9,y,8,true)});if(!weekly)t(String(r.cells[0]?.remarks||'').slice(0,23),451,y,7)});
  if(!rows.length)t('No registered members to include.',40,headerY-25,10);
  const listY=weekly?104:124;
  acts.forEach((g,i)=>t('Activity '+(report.activities.indexOf(g)+1)+': '+String(g.title).slice(0,weekly?66:80),32+(weekly&&i>=3?400:0),listY-(i%3)*12,8));
  t('KEY:  P Present  |  L Late  |  E Excused  |  A Absent  |  U Not marked',32,61,9,true);t('Attendance rate = (Present + Late) / marked records. Unmarked records excluded.',32,46,8);t('Prepared by: ____________________    Signature: ____________________',32,29,8);t('PRIVATE  |  Page '+(pages.length+1),W-153,29,8);
  pages.push(draw.join('\n'));
 }
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(5+i*2)+' 0 R').join(' ')+'] >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'];
 pages.forEach((s,i)=>objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(6+i*2)+' 0 R >>','<< /Length '+enc.encode(s).length+' >>\nstream\n'+s+'\nendstream'));
 let pdf='%PDF-1.4\n',offsets=[0];objs.forEach((o,i)=>{offsets.push(enc.encode(pdf).length);pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});const x=enc.encode(pdf).length;pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF\n';return enc.encode(pdf);
}
export function mountAttendanceReports(root,lists,groups,today){
 const weekly=root.querySelector('[data-att-pane="weekly"]'),old=root.querySelector('#weeklyPaper'),weeklyTab=root.querySelector('[data-att-tab="weekly"]');
 const dailyTab=el('button','Daily Report','attendance-tab');dailyTab.type='button';dailyTab.dataset.attTab='daily';weeklyTab.before(dailyTab);
 const daily=el('div',undefined,'attendance-pane');daily.dataset.attPane='daily';weekly.before(daily);
 const oldButton=root.querySelector('#printWeekly');if(oldButton){const toolbar=oldButton.closest('.att-toolbar');if(toolbar)toolbar.hidden=true;else oldButton.hidden=true;}old.replaceChildren();
 function mount(host,weeklyMode){
  const title=weeklyMode?'Weekly Attendance Report':'Daily Attendance Report',wrap=el('section',undefined,'management-report'),tools=el('div',undefined,'management-report-tools'),date=el('input'),select=el('select'),content=el('div'),exportBtn=el('button','Download PDF','primary-btn'),feedback=el('p');
  date.type='date';date.value=weeklyMode?monday(today):today;exportBtn.type='button';feedback.setAttribute('role','status');
  tools.append(add(el('label',weeklyMode?'Week of':'Date'),date));if(!weeklyMode)tools.append(add(el('label','Activity'),select));tools.append(exportBtn);wrap.append(el('h3',title),tools,feedback,content);host.append(wrap);
  let report,period;
  function render(){
   const current=date.value||today, start=weeklyMode?monday(current):current,end=weeklyMode?dayShift(start,6):start;
   let acts=sorted(groups).filter(g=>g.date>=start&&g.date<=end);
   if(!weeklyMode){const prev=select.value;select.replaceChildren();acts.forEach((g,i)=>{const o=el('option',g.title);o.value=String(i);select.append(o)});if([...select.options].some(o=>o.value===prev))select.value=prev;acts=acts.length?[acts[Number(select.value)||0]]:[]}
   period=weeklyMode?start+' to '+end:start;report=buildReport(lists,acts);exportBtn.disabled=!acts.length;
   content.replaceChildren(el('p',period+' · '+acts.length+' activity(s) · '+report.rows.length+' registered members'));
   const metrics=el('div',undefined,'report-stat-grid');for(const c of codes)metrics.append(add(el('div',undefined,'report-stat'),el('span',key[c]),el('strong',report.counts[c])));metrics.append(add(el('div',undefined,'report-stat'),el('span','Attendance rate'),el('strong',report.rate)));content.append(metrics);
   const legend=el('div',undefined,'report-key');for(const c of codes){const x=el('span',c+' – '+key[c],'report-code');x.dataset.code=c;legend.append(x)}content.append(legend);
   if(!acts.length){content.append(el('p','No saved attendance activities for this period.'));return}
   const headers=['No.','Member','Member ID',...acts.map(g=>g.date+' · '+g.title),...(weeklyMode?codes:['Remarks'])],table=el('table'),tr=el('tr');headers.forEach(h=>tr.append(el('th',h)));table.append(add(el('thead'),tr));const tbody=el('tbody');
   report.rows.forEach((r,i)=>{const tr=el('tr');[i+1,r.name,r.id].forEach(v=>tr.append(el('td',v)));r.cells.forEach(c=>{const x=el('span',c.code,'report-code');x.dataset.code=c.code;x.title=key[c.code];tr.append(add(el('td'),x))});if(weeklyMode)codes.forEach(c=>tr.append(el('td',r.cells.filter(x=>x.code===c).length)));else tr.append(el('td',r.cells[0]?.remarks||'—'));tbody.append(tr)});table.append(tbody);content.append(add(el('div',undefined,'report-table-wrap'),table),el('p','Attendance rate counts Present and Late divided by marked records. Unmarked records are excluded.'));
  }
  date.onchange=render;select.onchange=render;exportBtn.onclick=()=>{try{downloadBytes(makeAttendancePdf(report,title,period),'SOH_'+(weeklyMode?'Weekly':'Daily')+'_Attendance_'+period.replaceAll(' ','_')+'.pdf','application/pdf');feedback.textContent='PDF prepared.'}catch(e){feedback.textContent=e.message}};render();
 }
 mount(daily,false);mount(old,true);
}
