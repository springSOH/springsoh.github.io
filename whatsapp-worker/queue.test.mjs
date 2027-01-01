import test from 'node:test';
import assert from 'node:assert/strict';
import {approvedQueueDraft} from './queue.mjs';
const draft={category:'performance',audience:'members',body:'Practice by noon',status:'approved',delivery:'scheduled',scheduledAt:'2027-01-02T12:00'};
test('dashboard date-time is interpreted in EAT and not host time',()=>{
 assert.equal(approvedQueueDraft('example',draft).scheduledAt,'2027-01-02T09:00:00.000Z');
 assert.equal(approvedQueueDraft('example',{...draft,scheduledAt:'2027-02-31T12:00'}),null);
});
test('existing drafts and cancelled messages remain unsendable',()=>{
 for (const status of ['draft','cancelled','sent',undefined])assert.equal(approvedQueueDraft('example',{...draft,status}),null);
});
test('immediate approval requires explicit approval timestamp',()=>{
 assert.equal(approvedQueueDraft('example',{...draft,delivery:'now'}),null);
 assert.equal(approvedQueueDraft('example',{...draft,delivery:'now',approvedAt:'2027-01-01T09:00:00.000Z'}).scheduledAt,'2027-01-01T09:00:00.000Z');
});
