// Draftosaurus seat-private adapter. The common transport revision advances
// only after a simultaneous draft has resolved, never after one player's lock.
import core from './draftosaurus-rules.js';
export function onlineView(state,seat){
 if(state?.lobby)return {lobby:true};
 const {choices,...safe}=core.viewFor(state,seat);
 return safe;
}
// The legal list is deterministic from one's own hand/park and public die.
// Rebuild it locally to keep WebSocket snapshots small even with both expansions.
export function hydrateOnlineView(packet,seat){
 if(!packet||packet.lobby||!Number.isInteger(seat)||seat<0||seat>=packet.n||!Array.isArray(packet.ready)||packet.ready.length!==packet.n||!Array.isArray(packet.hand)||!Array.isArray(packet.parks)||packet.parks.length!==packet.n)throw Error('invalid draft view');
 const s={...packet,ready:packet.ready.map(Boolean),pending:packet.ready.map(Boolean),hands:Array.from({length:packet.n},(_,i)=>i===seat?packet.hand.slice():[])};
 s.choices=core.choices(s,seat);return s;
}
export function acceptOnlineMove(state,seat,m){
 if(!state||state.phase==='done'||!m||Object.keys(m).length!==2||m.turn!==state.turn||!Number.isSafeInteger(m.choice)||m.choice<0)return false;
 const legal=core.choices(state,seat),a=legal[m.choice];return !!a&&core.submit(state,seat,a,m.turn);
}
export function createDraftPublisher(net){
 let turn=null,ready='';
 return {
  lobby(){net.publish({lobby:true})},
  update(s){
   const key=s.mode.side+':'+s.turn+':'+s.phase,flags=s.pending.map(Boolean),signature=flags.join(',');
   if(turn!==key){turn=key;ready=signature;net.publish(s)}
   else if(ready!==signature){ready=signature;net.refreshState(s);net.note('draft-ready',{turn:s.turn,ready:flags})}
  }
 };
}
