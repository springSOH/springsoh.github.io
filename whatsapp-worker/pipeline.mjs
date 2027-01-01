// Shared orchestration for a separately authorized queue and transport.
// No Firebase credentials, group IDs, or WhatsApp session are embedded.
import { dueSlots, validatePlan } from './scheduler.mjs';
import { approvedQueueDraft } from './queue.mjs';
import { dispatchApproved, validateTargets } from './delivery.mjs';

const validId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,150}$/.test(id);
const isoAt = slot => new Date(slot.date+'T'+slot.time+':00+03:00').toISOString();
export function makePipeline({source, targets, directory, socket, live=false, clock=()=>new Date()}={}) {
  if(!source || typeof source.loadPlan!=='function' || typeof source.readApprovedContent!=='function' || typeof source.listApprovedAnnouncements!=='function') throw Error('Queue source required');
  validateTargets(targets);
  if(live && (!socket || !directory || typeof source.reportOutcome!=='function')) throw Error('Live pipeline requires a transport, ledger and outcome sink');
  let busy=false;
  async function run() {
    if(busy)return {status:'busy',outcomes:[]};
    busy=true;
    try {
      const now=clock(), plan=validatePlan(await source.loadPlan());
      if(live && socket.ready!==true)return {status:'sender-offline',outcomes:[]};
      const drafts=[];
      for(const slot of dueSlots(plan,now)){
        const data=await source.readApprovedContent(slot);
        // A missing song or message is skipped, not fabricated.
        if(data?.status!=='approved' || data.category!==slot.category || typeof data.body!=='string')continue;
        drafts.push({id:'routine_'+slot.id,audience:slot.audience,category:slot.category,body:data.body,status:'approved',scheduledAt:isoAt(slot)});
      }
      const records=await source.listApprovedAnnouncements(now);
      if(!Array.isArray(records))throw Error('Invalid announcement queue');
      for(const row of records){
        if(!validId(row?.id))continue;
        const draft=approvedQueueDraft('announcement_'+row.id,row.data);
        if(draft)drafts.push(draft);
      }
      const outcomes=[];
      for(const draft of drafts){
        const results=await dispatchApproved({draft,plan,targets,directory,socket,live,now});
        for(const result of results){
          const record={id:draft.id,audience:result.audience,status:result.status,sent:result.sent};
          outcomes.push(record);
          // Dry-run previews never update production records.
          if(live && result.status!=='already-reserved') await source.reportOutcome(record);
        }
      }
      return {status:live?'active':'dry-run',outcomes};
    } finally {busy=false;}
  }
  return {run};
}
