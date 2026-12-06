// SDK data adapter: pure public view in, presentation snapshots out.
import core from './draftosaurus-rules.js';
export function tokenSnapshot(view,seat,shown,revision,interactive){
 const p=view.parks[shown],tokens=[],add=(id,anchor,click=false)=>{if(id)tokens.push({id,type:core.sp(id),quantity:1,location:{boardId:'park',anchorId:anchor},visibility:'public',states:[],interactive:click});};
 const moving=shown===seat&&view.phase==='quarantine'&&!view.ready[seat];
 for(const [key,ids] of Object.entries(p.areas))ids.forEach((id,i)=>{if(!(moving&&key==='quarantine'))add(id,key==='pyramid'?key+':'+i:key)});
 for(const [key,id] of Object.entries(p.mountains))add(id,key);
 for(const [id,pos] of Object.entries(p.marine))add(id,pos===0?'river':'marine:'+pos);
 if(shown===seat){
  const ids=view.phase==='quarantine'?(moving?p.areas.quarantine:[]):view.hand;
  ids.forEach((id,i)=>add(id,'hand:'+i,!!interactive&&!view.ready[seat]&&view.phase!=='done'));
 }
 return {revision,zones:[],tokens};
}
export const faceLabels=['숲','초원','좌','우','빈','T×'];
export function diceSpec(view){const i=core.faces.indexOf(view.die);if(i<0)return [];return [{id:'placement',type:'d6',labels:faceLabels.slice(),faceIndex:i,result:faceLabels[i],style:'number',color:'#f0e4c7',ink:'#234033'}];}

// Explicit public token events for the shared token engine. No movement is
// inferred from opponent hands, board switches, selection, or a resume.
export function draftTokenEvents(previous,next,{before,after,seat,previousSeat,shown}={}){
 if(!previous||!next||!before||!after||shown!==seat||previousSeat!==shown||before.mode.side!==after.mode.side||after.turn!==before.turn+1)return [];
 const event=after.events.find(e=>e.seat===seat);if(!event)return [];
 const old=new Map(previous.tokens.map(t=>[t.id,t])),now=new Map(next.tokens.map(t=>[t.id,t])),out=[];
 const anchor=t=>t?.location.anchorId||'';
 const publicToken=t=>t?.visibility==='public'&&t.quantity===1;
 const moving=(a,b)=>publicToken(a)&&publicToken(b)&&a.type===b.type&&anchor(a)!==anchor(b);
 const prefix='draft:'+after.mode.side+':'+after.turn+':'+seat+':';
 function move(id){const a=old.get(id),b=now.get(id);if(!moving(a,b)||out.some(e=>e.from===id))return;out.push({id:prefix+'move:'+id,kind:'move',type:b.type,quantity:1,from:id,to:id})}
 function gain(t){if(!publicToken(t)||old.has(t.id))return;out.push({id:prefix+'gain:'+t.id,kind:'gain',type:t.type,quantity:1,to:t.id})}
 // The selected piece moves even if the rest of the hand is drafted away.
 move(event.id);
 // Marine moves are real same-identity moves, not inferred from a score.
 for(const [id,b] of now){const a=old.get(id);if(b.type==='plesiosaur'&&['river','marine:'].some(k=>anchor(a).startsWith(k))&&anchor(b).startsWith('marine:'))move(id)}
 // A hatched token was absent from the prior public board. Reveal only its
 // now-public ID, and only if it really left an egg in the player's park.
 if(event.hatch){const eggs=before.parks[seat].eggs;for(const b of now.values())if(!anchor(b).startsWith('hand:')&&eggs.includes(b.id))gain(b)}
 // A fresh round deals actual newly revealed pieces to the local hand.
 // Bound this secondary animation so it never starves the placed piece.
 if(after.phase==='draft'&&after.round>before.round){for(const b of [...now.values()].filter(t=>anchor(t).startsWith('hand:')&&!old.has(t.id)).slice(0,2))gain(b)}
 return out.slice(0,8);
}
