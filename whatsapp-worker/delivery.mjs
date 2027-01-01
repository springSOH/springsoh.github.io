import { mkdir, open, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { DEFAULT, routeDraft, validatePlan } from './scheduler.mjs';

export const GROUP_NAMES = Object.freeze({
  fans: 'Spring Of Hope Choir Fans Family',
  members: 'Spring Of Hope Choir Members'
});
const GROUP_JID = /^[0-9]+(?:-[0-9]+)?@g\.us$/;
const keyFor = (id, audience) => createHash('sha256').update(id + ':' + audience).digest('hex');
export function validateTargets(targets) {
  if (!targets || Object.keys(targets).sort().join(',') !== 'fans,members') throw Error('Two explicit group IDs are required');
  for (const audience of Object.keys(GROUP_NAMES)) {
    if (typeof targets[audience] !== 'string' || !GROUP_JID.test(targets[audience])) throw Error('Invalid group target');
  }
  if (targets.fans === targets.members) throw Error('Group targets must be distinct');
  return { fans: targets.fans, members: targets.members };
}

export function prepareDeliveries(draft, plan, targets, now = new Date()) {
  validatePlan(plan);
  const groups = validateTargets(targets);
  if (!draft || typeof draft.id !== 'string' || !/^[A-Za-z0-9_-]{1,150}$/.test(draft.id)) return [];
  if (typeof draft.scheduledAt !== 'string') return [];
  const due = Date.parse(draft.scheduledAt);
  const age = now.getTime() - due;
  if (!Number.isFinite(due) || age < 0 || age > 10 * 60_000) return [];
  return routeDraft(draft, plan).map(audience => ({
    key: keyFor(draft.id, audience), audience, target: groups[audience], body: draft.body.trim()
  }));
}

// Durable at-most-once claim. An ambiguous network failure is not retried automatically.
async function reserve(directory, key) {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  let fh;
  try { fh = await open(join(directory, key), 'wx', 0o600); }
  catch (e) { if (e.code === 'EEXIST') return false; throw e; }
  try { await fh.writeFile('reserved\n'); await fh.sync(); } finally { await fh.close(); }
  return true;
}
async function record(directory, key, status) {
  const fh = await open(join(directory,key), 'a', 0o600);
  try { await fh.writeFile(status + '\n'); await fh.sync(); } finally { await fh.close(); }
}

export async function dispatchApproved({draft, plan = DEFAULT, targets, directory, socket, live = false, now = new Date()}) {
  const deliveries = prepareDeliveries(draft, plan, targets, now);
  if (!live) return deliveries.map(({audience,key}) => ({audience,key,status:'dry-run',sent:false}));
  if (!directory || !socket || typeof socket.groupMetadata !== 'function' || typeof socket.sendMessage !== 'function') throw Error('Live transport not initialized');
  const results = [];
  for (const d of deliveries) {
    const {audience,key,target,body} = d;
    // Only allow explicitly configured existing groups; do not discover or enumerate chats.
    let metadata;
    try { metadata = await socket.groupMetadata(target); }
    catch { results.push({audience,key,status:'group-unavailable',sent:false}); continue; }
    if (metadata?.id !== target || metadata?.subject !== GROUP_NAMES[audience]) {
      results.push({audience,key,status:'group-mismatch',sent:false}); continue;
    }
    if (!await reserve(directory,key)) {
      results.push({audience,key,status:'already-reserved',sent:false}); continue;
    }
    try {
      await socket.sendMessage(target,{text:body});
      await record(directory,key,'accepted');
      results.push({audience,key,status:'accepted',sent:true});
    } catch {
      try { await record(directory,key,'uncertain'); } catch {}
      results.push({audience,key,status:'uncertain-no-retry',sent:false});
    }
  }
  return results;
}

export async function readDeliveryStatus(directory,key) {
  if (!/^[a-f0-9]{64}$/.test(key)) throw Error('Invalid delivery key');
  try { return (await readFile(join(directory,key),'utf8')).trim().split('\n').at(-1); }
  catch(e) { if(e.code==='ENOENT') return null; throw e; }
}
