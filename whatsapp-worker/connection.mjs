// UNOFFICIAL transport. This module will not contact WhatsApp unless explicitly enabled.
// Do not deploy with a registered session until the owner has approved the host's access.
import { mkdir, chmod } from 'node:fs/promises';
import { resolve } from 'node:path';

export async function createLinkedSocket({enable = false, sessionDirectory, loader = () => import('@whiskeysockets/baileys')} = {}) {
  if (!enable) throw Error('WhatsApp connection is disabled');
  if (!sessionDirectory || typeof sessionDirectory !== 'string') throw Error('Private session directory required');
  const path = resolve(sessionDirectory);
  await mkdir(path,{recursive:true,mode:0o700});
  await chmod(path,0o700);
  const lib = await loader();
  const makeWASocket = lib.default ?? lib.makeWASocket;
  const {state,saveCreds} = await lib.useMultiFileAuthState(path);
  // Pairing is intentionally outside this runtime module. No QR or pairing code in logs.
  if (!state.creds.registered) throw Error('No authorized linked session exists');
  const cached = new Map();
  const silent = {level:'silent',child(){return this;},trace(){},debug(){},info(){},warn(){},error(){},fatal(){}};
  const socket = makeWASocket({
    auth:state,
    logger:silent,
    syncFullHistory:false,
    shouldSyncHistoryMessage:()=>false,
    markOnlineOnConnect:false,
    emitOwnEvents:false,
    autoImportGroupHistory:false,
    getMessage:async()=>undefined,
    cachedGroupMetadata:async jid=>cached.get(jid),
    // No inbound message handler, chat history store, or contact export.
  });
  let ready = false;
  let disconnected = false;
  socket.ev.on('creds.update',saveCreds);
  socket.ev.on('connection.update',({connection})=>{
    if(connection==='open'){ready=true;disconnected=false;}
    if(connection==='close'){ready=false;disconnected=true;cached.clear();}
  });
  socket.ev.on('groups.update', updates => { for(const {id} of updates) cached.delete(id); });
  socket.ev.on('group-participants.update', ({id})=>cached.delete(id));
  return {
    get ready(){return ready&&!disconnected;},
    async groupMetadata(jid) {
      if(!ready || disconnected)throw Error('Connection is unavailable');
      if(!/^[0-9]+(?:-[0-9]+)?@g\.us$/.test(jid))throw Error('Groups only');
      const meta=await socket.groupMetadata(jid);
      cached.set(jid,meta);
      return {id:meta.id,subject:meta.subject};
    },
    async sendMessage(jid,message) {
      if(!ready||disconnected||!cached.has(jid))throw Error('Target not verified on active connection');
      if(!/^[0-9]+(?:-[0-9]+)?@g\.us$/.test(jid) || typeof message?.text!=='string')throw Error('Only text to verified groups');
      return socket.sendMessage(jid,{text:message.text});
    },
    close(){ready=false;cached.clear();socket.end();}
  };
}
