// Converts the existing dashboard's EAT schedule format into an explicit UTC timestamp.
// Only approved messages may enter delivery; a saved draft is never approval.
const EAT_LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
export function approvedQueueDraft(id,data) {
  if (!data || data.status !== 'approved' || typeof id !== 'string') return null;
  if (data.delivery !== 'scheduled' && data.delivery !== 'now') return null;
  let at;
  if (data.delivery === 'scheduled') {
    if (typeof data.scheduledAt !== 'string' || !EAT_LOCAL.test(data.scheduledAt)) return null;
    at=new Date(data.scheduledAt+'+03:00');
    if(!Number.isFinite(at.getTime()))return null;
    const local=new Date(at.getTime()+3*60*60*1000).toISOString().slice(0,16);
    if(local!==data.scheduledAt)return null;
  } else {
    // A "now" message is due only when the administrator explicitly approves it.
    const approvedAt=data.approvedAt;
    if(typeof approvedAt?.toDate === 'function')at=approvedAt.toDate();
    else if(typeof approvedAt === 'string' && /Z$/.test(approvedAt))at=new Date(approvedAt);
    else return null;
    if(!(at instanceof Date)||!Number.isFinite(at.getTime()))return null;
  }
  return {id,category:data.category,audience:data.audience,body:data.body,status:'approved',scheduledAt:at.toISOString()};
}
