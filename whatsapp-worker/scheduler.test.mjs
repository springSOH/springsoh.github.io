import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT, dueSlots, eat, routeDraft, tick, validatePlan } from './scheduler.mjs';
test('Kampala daily schedule is staggered',()=>{
 const times=['03:00','04:00','10:00','12:00','15:00','16:00'];
 const expected=['fans','members','fans','members','fans','members'];
 times.forEach((t,i)=>assert.equal(dueSlots(DEFAULT,new Date(`2027-01-01T${t}:00Z`))[0].audience,expected[i]));
 assert.deepEqual(eat(new Date('2026-12-31T21:00:00Z')),{date:'2027-01-01',time:'00:00'});
 assert.equal(dueSlots(DEFAULT,new Date('2027-01-01T03:01:00Z')).length,0);
});
test('internal notices never route to fans; drafts never deliver',()=>{
 const d={category:'performance',audience:'both',body:'Rehearsal at noon',status:'approved'};
 assert.deepEqual(routeDraft(d,DEFAULT),[]);
 assert.deepEqual(routeDraft({...d,audience:'members'},DEFAULT),['members']);
 assert.deepEqual(routeDraft({...d,audience:'members',status:'draft'},DEFAULT),[]);
 assert.deepEqual(routeDraft({...d,category:'app'},DEFAULT),['fans','members']);
 assert.throws(()=>validatePlan({...DEFAULT,fans:{...DEFAULT.fans,categories:['admin']}}));
});
test('disabled schedule and category are respected',()=>{
 const p={...DEFAULT,fans:{...DEFAULT.fans,enabled:false}};
 assert.deepEqual(dueSlots(p,new Date('2027-01-01T03:00:00Z')),[]);
 const q={...DEFAULT,fans:{...DEFAULT.fans,categories:[]}};
 assert.deepEqual(dueSlots(q,new Date('2027-01-01T03:00:00Z')),[]);
});
test('concurrent and repeated ticks produce one dry-run record',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'soh-test-'));
 try{const opts={directory,now:new Date('2027-01-01T03:00:00Z'),log:()=>{}};const results=await Promise.all([tick(opts),tick(opts),tick(opts)]); assert.equal(results.flat().length,1);assert.equal(results.flat()[0].sent,false);assert.equal((await tick(opts)).length,0)}finally{await rm(directory,{recursive:true,force:true})}
});
