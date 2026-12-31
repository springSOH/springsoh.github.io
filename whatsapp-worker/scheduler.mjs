import { mkdir, open } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

export const PUBLIC = Object.freeze(['devotional','song','inspiration','app','auditions','release','publicEvent']);
export const INTERNAL = Object.freeze(['rehearsal','performance','uniform','attendance','admin']);
export const DEFAULT = Object.freeze({
  fans: { enabled: true, morning: '06:00', afternoon: '13:00', evening: '18:00', categories: PUBLIC },
  members: { enabled: true, morning: '07:00', afternoon: '15:00', evening: '19:00', categories: [...PUBLIC,...INTERNAL] }
});
const SLOTS = { morning:'devotional', afternoon:'song', evening:'inspiration' };
const timePattern = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const clock = new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Kampala',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function eat(now) {
  const parts=Object.fromEntries(clock.formatToParts(now).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
  return {date:`${parts.year}-${parts.month}-${parts.day}`,time:`${parts.hour}:${parts.minute}`};
}
export function validatePlan(plan){
  if (!plan || Object.keys(plan).sort().join(',')!=='fans,members') throw new Error('invalid audiences');
  for (const [audience,p] of Object.entries(plan)) {
    const allowed=audience==='fans'?PUBLIC:[...PUBLIC,...INTERNAL];
    if (!p || typeof p.enabled!=='boolean' || !Object.keys(SLOTS).every(s=>typeof p[s]==='string'&&timePattern.test(p[s])) || !Array.isArray(p.categories) || p.categories.some(c=>!allowed.includes(c))) throw new Error('invalid audience plan');
  }
  return plan;
}
export function dueSlots(plan,now){
  validatePlan(plan); const {date,time}=eat(now); const due=[];
  for(const [audience,p] of Object.entries(plan)) if(p.enabled) for(const [slot,category] of Object.entries(SLOTS)) {
    if(time===p[slot]&&p.categories.includes(category)) due.push({id:`${date}_${audience}_${slot}`,audience,category,slot,date,time});
  }
  return due;
}
export function routeDraft(d,plan){
  validatePlan(plan);
  if (!d || d.status!=='approved' || typeof d.body!=='string' || !d.body.trim() || d.body.length>4000) return [];
  if(![...PUBLIC,...INTERNAL].includes(d.category) || !['fans','members','both'].includes(d.audience)) return [];
  if(INTERNAL.includes(d.category)&&d.audience!=='members') return [];
  return (d.audience==='both'?['fans','members']:[d.audience]).filter(a=>plan[a].enabled&&plan[a].categories.includes(d.category));
}
// Atomic claim before emitting a dry-run event; no transport, secrets or private data.
export async function claim(directory,id){
  if(!/^[0-9]{4}-[0-9]{2}-[0-9]{2}_(fans|members)_(morning|afternoon|evening)$/.test(id)) throw new Error('invalid claim key');
  await mkdir(directory,{recursive:true,mode:0o700});
  let f; try{f=await open(join(directory,id),'wx',0o600)}catch(e){if(e.code==='EEXIST')return false;throw e}
  try{await f.writeFile(new Date().toISOString());await f.sync()}finally{await f.close()}; return true;
}
export async function tick({now=new Date(),plan=DEFAULT,directory,log=console.log}={}){
  const events=[];
  for(const event of dueSlots(plan,now)) if(await claim(directory,event.id)) {
    const record={...event,status:'dry-run',sent:false};events.push(record);log(JSON.stringify(record));
  }
  return events;
}
async function main(){
  // An intentional hard interlock: this version cannot send WhatsApp messages.
  if(process.env.DELIVERY_MODE&&process.env.DELIVERY_MODE!=='dry-run') throw new Error('Live delivery is not implemented');
  const directory=process.env.STATE_DIR||'/tmp/soh-scheduler-state';
  const plan=process.env.PLAN_JSON?validatePlan(JSON.parse(process.env.PLAN_JSON)):DEFAULT;
  const port=Number(process.env.PORT||8080); let lastTick=null; let busy=false; let ok=true;
  async function run(){if(busy)return;busy=true;try{await tick({plan,directory});lastTick=new Date().toISOString();ok=true}catch{ok=false;console.error('scheduler tick failed')}finally{busy=false}}
  await run();const timer=setInterval(run,10000);
  const server=createServer((req,res)=>{ if(req.method==='GET'&&req.url==='/healthz'){res.writeHead(ok?200:503,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify({service:'soh-scheduler',mode:'dry-run',senderConnected:false,lastTick,ok}))}else{res.writeHead(404);res.end()} });
  server.listen(port,'0.0.0.0');
  const shutdown=()=>{clearInterval(timer);server.close(()=>process.exit(0))};process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) main().catch(()=>{console.error('scheduler startup failed');process.exit(1)});
