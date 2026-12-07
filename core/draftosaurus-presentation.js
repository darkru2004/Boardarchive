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
 // Animate actual newly revealed local pieces on both deal and exchange.
 // Opponent hands remain private; no inferred source identity or duplicate IDs.
 if(after.phase==='draft'){const fresh=[...now.values()].filter(t=>anchor(t).startsWith('hand:')&&!old.has(t.id));for(const b of fresh.slice(0,after.round>before.round?2:3))gain(b)}
 return out.slice(0,8);
}

/** Explain the current authoritative legal-list decision. Presentation only. */
export function placementReason(view,seat,id,area,slot=null){
 if(!id)return '먼저 공룡을 선택하세요.';
 const park=view?.parks?.[seat],t=core.sp(id);
 if(!park||!t)return '선택한 공룡을 확인하세요.';
 if(view.choices.some(x=>x.id===id&&x.area===area&&(x.slot??null)===(slot??null)))return '';
 if(area.startsWith('marine:'))return '수장룡은 강에 배치하고, 조건에 맞는 공룡을 놓아 다리를 건너요.';
 if(area==='river')return '지금은 이 공룡을 강에 놓을 수 없어요.';
 if(area.startsWith('m:')){
  if(t!=='pterodactyl')return '산악에는 익룡만 놓을 수 있어요.';
  if(park.mountains[area])return '이미 익룡이 있는 자리예요.';
  const req=core.aviaryPrereq[view.mode.aerialSide]?.[area];
  if(req?.length&&!req.some(k=>park.mountains[k]))return '아래 단계의 연결된 둥지부터 채우세요.';
  return '이 둥지의 추가 행동 조건을 확인하세요.';
 }
 const def=core.pens(view).find(x=>x[0]===area),a=park.areas[area]||[];
 if(!def)return '공룡을 놓는 구역이 아니에요.';
 if(!core.species.includes(t))return t==='plesiosaur'?'수장룡은 강에 놓아야 해요.':'익룡은 산악 둥지에 놓아야 해요.';
 if(a.filter(Boolean).length>=def[4])return '이 우리는 가득 찼어요.';
 if(view.phase!=='quarantine'&&view.roller!==seat&&!park.free){
  if(['wood','grass'].includes(view.die)&&def[2]!==view.die)return core.faceNames[core.faces.indexOf(view.die)]+' 구역에만 놓을 수 있어요.';
  if(['left','right'].includes(view.die)&&def[3]!==view.die)return core.faceNames[core.faces.indexOf(view.die)]+' 구역에만 놓을 수 있어요.';
  if(view.die==='empty'&&a.some(Boolean))return '이번 턴에는 비어 있는 우리에만 놓을 수 있어요.';
  if(view.die==='no-trex'&&a.some(x=>core.sp(x)==='trex'))return '이미 티라노가 있는 우리는 이번 턴에 금지예요.';
 }
 if(area==='same'&&a.length&&core.sp(a[0])!==t)return '같은 종류의 공룡만 모을 수 있어요.';
 if(area==='different'&&a.some(x=>core.sp(x)===t))return '이미 같은 종류의 공룡이 있어요.';
 if(area==='alternate'&&a.length&&(a.length===1?core.sp(a[0])===t:core.sp(a[a.length-2])!==t))return '두 종류를 번갈아 배치해야 해요.';
 if(area==='pyramid'){
  if(slot==null)return '피라미드의 빛나는 칸을 직접 선택하세요.';
  if(a[slot])return '이미 공룡이 있는 칸이에요.';
  const row=[[0,1,2],[3,4],[5]].find(r=>r.some(i=>!a[i]));
  if(!row?.includes(slot))return '아래층을 먼저 채워야 해요.';
  const adj=[[1,3],[0,2,3,4],[1,4],[0,1,4,5],[1,2,3,5],[3,4]];
  if(adj[slot]?.some(i=>a[i]&&core.sp(a[i])===t))return '인접한 칸에 같은 종류를 놓을 수 없어요.';
 }
 if(view.phase==='quarantine'&&area==='quarantine')return '격리 공룡을 다른 우리로 이동하세요.';
 return '현재 배치 또는 추가 행동 조건을 충족하지 못했어요.';
}
