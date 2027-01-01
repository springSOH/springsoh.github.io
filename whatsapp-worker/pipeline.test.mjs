import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makePipeline } from './pipeline.mjs';
import { DEFAULT } from './scheduler.mjs';
import { GROUP_NAMES } from './delivery.mjs';
const targets={fans:'12345@g.us',members:'67890@g.us'};
const clock=()=>new Date('2027-01-01T03:00:05Z');
const content={status:'approved',category:'devotional',body:'A synthetic devotional fixture.'};
const notice={id:'fixture',data:{status:'approved',category:'performance',audience:'members',body:'Synthetic members-only fixture.',delivery:'scheduled',scheduledAt:'2027-01-01T06:00'}};
function fixture(){
 const calls=[],reports=[];
 const source={loadPlan:async()=>DEFAULT,readApprovedContent:async()=>content,listApprovedAnnouncements:async()=>[notice],reportOutcome:async o=>reports.push(o)};
 const socket={ready:true,groupMetadata:async id=>({id,subject:id===targets.fans?GROUP_NAMES.fans:GROUP_NAMES.members}),sendMessage:async(id,msg)=>calls.push({id,msg})};
 return {source,socket,calls,reports};
}
test('dry run joins approved daily content and private notices with no side effects',async()=>{
 const f=fixture();const p=makePipeline({...f,clock,targets});const out=await p.run();
 assert.equal(out.status,'dry-run');assert.deepEqual(out.outcomes.map(x=>x.audience),['fans','members']);assert.equal(f.calls.length,0);assert.equal(f.reports.length,0);
});
test('missing, draft, or wrong-category routine content is not generated',async()=>{
 for(const value of [null,{...content,status:'draft'},{...content,category:'song'}]){
  const f=fixture();f.source.readApprovedContent=async()=>value;f.source.listApprovedAnnouncements=async()=>[];
  assert.deepEqual((await makePipeline({...f,clock,targets}).run()).outcomes,[]);
 }
});
test('internal announcement cannot be routed to fans even if queue is incorrect',async()=>{
 const f=fixture();f.source.listApprovedAnnouncements=async()=>[{...notice,data:{...notice.data,audience:'both'}}];
 const out=await makePipeline({...f,clock,targets}).run();assert.deepEqual(out.outcomes.map(x=>x.audience),['fans']);
});
test('live requires explicit transport and outcome sink',()=>{
 const f=fixture();assert.throws(()=>makePipeline({source:f.source,targets,live:true}));
});
test('mock live orchestration routes private message only to members and does not duplicate',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'soh-pipe-'));
 try {
  const f=fixture(),p=makePipeline({...f,targets,clock,directory,live:true});
  await p.run();await p.run();
  assert.equal(f.calls.length,2);
  assert.equal(f.calls.find(x=>x.msg.text.includes('members-only')).id,targets.members);
  assert.equal(f.reports.length,2);assert.ok(f.reports.every(x=>!('body' in x)));
 }finally{await rm(directory,{recursive:true,force:true});}
});
test('offline sender does not read queue or send',async()=>{
 const f=fixture();f.socket.ready=false;f.source.listApprovedAnnouncements=async()=>{throw Error('must not read')};
 const p=makePipeline({...f,clock,targets,directory:'/unused',live:true});
 assert.equal((await p.run()).status,'sender-offline');assert.equal(f.calls.length,0);
});
test('overlapping ticks do not process concurrently',async()=>{
 const f=fixture();let resolve;f.source.loadPlan=()=>new Promise(r=>resolve=r);
 const p=makePipeline({...f,clock,targets});const pending=p.run();assert.equal((await p.run()).status,'busy');
 resolve(DEFAULT);await pending;
});
