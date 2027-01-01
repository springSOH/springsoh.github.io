import test from 'node:test';
import assert from 'node:assert/strict';
import { createLinkedSocket } from './connection.mjs';
import { mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EventEmitter } from 'node:events';
test('disabled connection cannot load the unofficial dependency',async()=>{
 let called=false;
 await assert.rejects(createLinkedSocket({loader:async()=>{called=true;}}), /disabled/);
 assert.equal(called,false);
});
test('runtime rejects unregistered sessions without opening socket',async()=>{
 const sessionDirectory=await mkdtemp(join(tmpdir(),'soh-connection-'));
 try{
  let opened=false;
  await assert.rejects(createLinkedSocket({enable:true,sessionDirectory,loader:async()=>({default:()=>{opened=true;},useMultiFileAuthState:async()=>({state:{creds:{registered:false}},saveCreds(){}})})}),/No authorized/);
  assert.equal(opened,false);
 }finally{await rm(sessionDirectory,{recursive:true,force:true});}
});
test('only active verified group IDs can reach the socket',async()=>{
 const sessionDirectory=await mkdtemp(join(tmpdir(),'soh-connection-'));
 try{
  const ev=new EventEmitter(), calls=[];
  const loader=async()=>({default:opts=>{assert.equal(opts.syncFullHistory,false);assert.equal(opts.shouldSyncHistoryMessage(),false);return {ev,groupMetadata:async id=>({id,subject:'Test'}),sendMessage:async(id,msg)=>calls.push([id,msg]),end(){}};},useMultiFileAuthState:async()=>({state:{creds:{registered:true}},saveCreds(){}})});
  const conn=await createLinkedSocket({enable:true,sessionDirectory,loader});
  await assert.rejects(conn.groupMetadata('123@g.us'));
  ev.emit('connection.update',{connection:'open'});
  await assert.rejects(conn.sendMessage('123@g.us',{text:'Not checked'}));
  await assert.rejects(conn.groupMetadata('123@s.whatsapp.net'));
  await conn.groupMetadata('123@g.us');
  await conn.sendMessage('123@g.us',{text:'Test'});
  assert.equal(calls.length,1);
  ev.emit('group-participants.update',{id:'123@g.us'});
  await assert.rejects(conn.sendMessage('123@g.us',{text:'Stale check'}));
  conn.close();
 }finally{await rm(sessionDirectory,{recursive:true,force:true});}
});
