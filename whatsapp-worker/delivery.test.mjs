import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT } from './scheduler.mjs';
import { GROUP_NAMES, validateTargets, prepareDeliveries, dispatchApproved } from './delivery.mjs';
const targets = {fans:'12345@g.us',members:'67890@g.us'};
const now = new Date('2027-01-01T03:00:00Z');
const draft = {id:'test-1',category:'devotional',audience:'both',body:'Test message',status:'approved',scheduledAt:now.toISOString()};
const makeSocket = () => { const calls=[];return {calls,groupMetadata:async id=>({id,subject:id===targets.fans?GROUP_NAMES.fans:GROUP_NAMES.members}),sendMessage:async(id,message)=>{calls.push({id,message});}}; };
test('destinations must be two distinct group identifiers',()=>{
 assert.throws(()=>validateTargets({...targets,members:'12345@s.whatsapp.net'}));
 assert.throws(()=>validateTargets({...targets,members:targets.fans}));
});
test('unapproved, future, expired or misrouted private messages are rejected',()=>{
 for (const change of [{status:'draft'},{scheduledAt:'2027-01-02T00:00:00Z'},{scheduledAt:'2026-12-31T00:00:00Z'},{category:'performance'},{category:'nonsense'}])
   assert.deepEqual(prepareDeliveries({...draft,...change},DEFAULT,targets,now),[]);
 assert.deepEqual(prepareDeliveries({...draft,category:'performance',audience:'members'},DEFAULT,targets,now).map(x=>x.audience),['members']);
});
test('dry run never uses socket or writes a claim',async()=>{
 const sock=makeSocket();
 const result=await dispatchApproved({draft,targets,now,socket:sock});
 assert.equal(result.length,2);assert.equal(sock.calls.length,0);assert.ok(result.every(x=>x.sent===false));
});
test('concurrent live requests only send once per verified group',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'soh-delivery-'));
 try {
  const socket=makeSocket(), args={draft,targets,directory,socket,live:true,now};
  await Promise.all([dispatchApproved(args),dispatchApproved(args),dispatchApproved(args)]);
  assert.equal(socket.calls.length,2);assert.deepEqual(new Set(socket.calls.map(x=>x.id)),new Set(Object.values(targets)));
 }finally{await rm(directory,{recursive:true,force:true});}
});
test('incorrect group title blocks delivery',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'soh-delivery-'));
 try {
  const socket=makeSocket();socket.groupMetadata=async id=>({id,subject:'Other group'});
  const result=await dispatchApproved({draft,targets,directory,socket,live:true,now});
  assert.equal(socket.calls.length,0);assert.ok(result.every(x=>x.status==='group-mismatch'));
 }finally{await rm(directory,{recursive:true,force:true});}
});
test('uncertain network outcome never retries automatically',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'soh-delivery-'));
 try {
  const socket=makeSocket();socket.sendMessage=async id=>{socket.calls.push(id);throw Error('Timeout');};
  const args={draft:{...draft,audience:'fans'},targets,directory,socket,live:true,now};
  assert.equal((await dispatchApproved(args))[0].status,'uncertain-no-retry');
  assert.equal((await dispatchApproved(args))[0].status,'already-reserved');
  assert.equal(socket.calls.length,1);
 }finally{await rm(directory,{recursive:true,force:true});}
});
