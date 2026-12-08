import layouts from '../data/layouts.mjs';

// The rules adapter owns RNG state; no Math.random and no hidden identity in views.
export function shuffle(input, random) {
  if(typeof random !== 'function') throw Error('RNG_REQUIRED');
  const out=[...input];
  for(let i=out.length-1;i>0;i--){const r=random();if(!Number.isFinite(r)||r<0||r>=1)throw Error('INVALID_RNG');const j=Math.floor(r*(i+1));[out[i],out[j]]=[out[j],out[i]];}
  return out;
}
export function dealStage({game, cards, stage, random}) {
  if(![1,2,3].includes(stage)||!['seven','middle'].includes(game))throw Error('INVALID_STAGE');
  const normal=cards.filter(c=>c.stage===stage&&!c.guild).map(c=>c.id);
  if(normal.length!==(game==='seven'&&stage===3?20:23)||new Set(normal).size!==normal.length)throw Error('INVALID_DECK');
  const order=shuffle(normal,random), omitted=order.splice(0,3);
  let guildsOmitted=[];
  if(game==='seven'&&stage===3){const guilds=cards.filter(c=>c.stage===3&&c.guild).map(c=>c.id);if(guilds.length!==7||new Set(guilds).size!==7)throw Error('INVALID_GUILDS');const g=shuffle(guilds,random);order.push(...g.splice(0,3));guildsOmitted=g;}
  return {draft:createDraft(stage,shuffle(order,random)), omitted:[...omitted,...guildsOmitted], omittedDestination:game==='middle'?'discard':'out_of_game'};
}
const agoraRows=[[3,4,5,6,7],[7,6,5,4,3],[2,3,4,5,4,3,2]];
export const agoraLayouts=agoraRows.map(rows=>rows.flatMap((n,row)=>Array.from({length:n},(_,i)=>{
 const x=2*i-(n-1),next=rows[row+1]??0;
 return {id:'r'+row+'x'+x,row,x,initialFaceUp:row%2===0,coveredBy:Array.from({length:next},(_,j)=>2*j-(next-1)).filter(v=>Math.abs(v-x)===1).map(v=>'r'+(row+1)+'x'+v)};
})));
export function createAgoraDraft(stage,ids){
 const layout=agoraLayouts[stage-1];if(!layout||!Array.isArray(ids)||ids.length!==layout.length||new Set(ids).size!==ids.length||ids.some(x=>typeof x!=='string'||!x))throw Error('INVALID_AGORA_DRAFT');
 return {stage,layout:'agora',slots:layout.map((s,i)=>({id:s.id,cardId:ids[i],faceUp:s.initialFaceUp}))};
}
export function createDraft(stage, ids){
  if(![1,2,3].includes(stage)||!Array.isArray(ids)||ids.length!==20||new Set(ids).size!==20||ids.some(x=>typeof x!=='string'||!x))throw Error('INVALID_DRAFT');
  const slots=layouts[stage-1].map((s,i)=>({id:s.id,cardId:ids[i],faceUp:s.initialFaceUp}));
  return {stage,slots};
}
function shape(draft){
  const layout=(draft?.layout==='agora'?agoraLayouts:layouts)[draft?.stage-1];if(!layout||!Array.isArray(draft.slots)||draft.slots.length!==layout.length)throw Error('INVALID_DRAFT_STATE');
  const byId=new Map(draft.slots.map(s=>[s.id,s]));if(byId.size!==layout.length||layout.some(s=>!byId.has(s.id)))throw Error('INVALID_SLOT');
  const live=draft.slots.filter(s=>s.cardId!==null);if(live.some(s=>typeof s.cardId!=='string'||!s.cardId||typeof s.faceUp!=='boolean')||new Set(live.map(s=>s.cardId)).size!==live.length)throw Error('INVALID_CARD_STATE');
  return {layout,byId};
}
export function availableSlots(draft){const {layout,byId}=shape(draft);return layout.filter(s=>byId.get(s.id).cardId!==null&&s.coveredBy.every(id=>byId.get(id).cardId===null)).map(s=>s.id);}
export function takeCard(draft,slotId){
  const {layout,byId}=shape(draft);if(!availableSlots(draft).includes(slotId))throw Error('CARD_NOT_AVAILABLE');
  const chosen=byId.get(slotId);if(!chosen.faceUp)throw Error('AVAILABLE_CARD_NOT_REVEALED');
  const next={stage:draft.stage,...(draft.layout?{layout:draft.layout}:{}),slots:draft.slots.map(s=>s.id===slotId?{id:s.id,cardId:null,faceUp:false}:{...s})};
  const open=new Set(availableSlots(next)), revealed=[];
  for(const s of next.slots)if(open.has(s.id)&&!s.faceUp){s.faceUp=true;revealed.push({slotId:s.id,cardId:s.cardId});}
  return {draft:next,taken:{slotId,cardId:chosen.cardId},revealed,empty:next.slots.every(s=>s.cardId===null)};
}
export function draftView(draft,{selectable=true}={}){
  const {layout,byId}=shape(draft),open=new Set(availableSlots(draft));
  return layout.map(s=>{const v=byId.get(s.id),base={id:`age${draft.stage}:${s.id}`,slotId:s.id,row:s.row,x:s.x};if(v.cardId===null)return {...base,face:'empty'};if(!v.faceUp)return {...base,face:'back',backKey:draft.layout==='agora'&&/^(politician-|conspirator-)/.test(v.cardId)?'agora-senator':`age-${draft.stage}`,selectable:false};return {...base,face:'front',definitionId:v.cardId,selectable:selectable&&open.has(s.id)};});
}
// Card SDK receives only these explicit public fields, not draft state or private identifiers.
export function cardViews(draft,options){return draftView(draft,options).filter(v=>v.face!=='empty').map(v=>v.face==='front'?{id:v.id,face:'front',definitionId:v.definitionId,selectable:v.selectable}:{id:v.id,face:'back',backKey:v.backKey,selectable:false});}

// AI-only sample from a seat's knowledge. The caller must supply the public taken
// IDs for this stage (including sold/foundation cards), plus ONLY known omissions.
// Does not accept authoritative draft, shuffle seed or actual hidden deck.
export function sampleDraft({game,cards,stage,view,takenIds=[],knownOmittedIds=[],random}){
  if(!['seven','middle'].includes(game)||![1,2,3].includes(stage)||!Array.isArray(view)||!Array.isArray(takenIds)||!Array.isArray(knownOmittedIds))throw Error('INVALID_OBSERVATION');
  const layout=layouts[stage-1], bySlot=new Map(view.map(v=>[v.slotId,v]));
  if(view.length!==20||bySlot.size!==20||layout.some(s=>!bySlot.has(s.id))||view.some(v=>!['front','back','empty'].includes(v.face)||v.face!=='front'&&('definitionId'in v||'cardId'in v)))throw Error('INVALID_OBSERVATION');
  const pool=cards.filter(c=>c.stage===stage), byId=new Map(pool.map(c=>[c.id,c]));
  const known= [...view.filter(v=>v.face==='front').map(v=>v.definitionId),...takenIds], excluded=[...known,...knownOmittedIds];
  if(takenIds.length!==view.filter(v=>v.face==='empty').length||new Set(excluded).size!==excluded.length||excluded.some(id=>!byId.has(id)))throw Error('INCONSISTENT_KNOWLEDGE');
  const unknown=pool.filter(c=>!excluded.includes(c.id));
  let fill, omitted;
  const hidden=view.filter(v=>v.face==='back').length;
  if(game==='seven'&&stage===3){const needGuild=3-known.filter(id=>byId.get(id).guild).length, needNormal=hidden-needGuild;const g=shuffle(unknown.filter(c=>c.guild).map(c=>c.id),random),n=shuffle(unknown.filter(c=>!c.guild).map(c=>c.id),random);if(needGuild<0||needNormal<0||needGuild>g.length||needNormal>n.length)throw Error('INCONSISTENT_GUILD_KNOWLEDGE');fill=shuffle([...g.splice(0,needGuild),...n.splice(0,needNormal)],random);omitted=[...g,...n];}
  else{const order=shuffle(unknown.map(c=>c.id),random);fill=order.splice(0,hidden);omitted=order;}
  if(fill.length!==hidden||omitted.length+knownOmittedIds.length!==(game==='seven'&&stage===3?7:3))throw Error('INCONSISTENT_DECK_KNOWLEDGE');
  let i=0;const draft={stage,slots:layout.map(s=>{const v=bySlot.get(s.id);return {id:s.id,cardId:v.face==='empty'?null:v.face==='front'?v.definitionId:fill[i++],faceUp:v.face==='front'};})};
  if(availableSlots(draft).some(id=>!draft.slots.find(s=>s.id===id).faceUp))throw Error('UNREVEALED_AVAILABLE_CARD');
  return {draft,omitted:[...knownOmittedIds,...omitted],omittedDestination:game==='middle'?'discard':'out_of_game'};
}
