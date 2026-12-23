export function planCardIntents(snapshot,raw,allowDrop=()=>false){
 if(!snapshot||!raw||raw.revision!==snapshot.revision||!['select','activate','reorder','drop'].includes(raw.type)||!Array.isArray(raw.cardIds)||!raw.cardIds.length||new Set(raw.cardIds).size!==raw.cardIds.length)return null;
 const z=snapshot.zones.find(z=>z.id===raw.zoneId);if(!z||raw.cardIds.some(id=>!z.cards.some(c=>c.id===id&&c.selectable)))return null;
 const limit=z.selection==='none'?0:z.selection==='single'?Math.min(1,z.maxSelection??1):z.maxSelection??Infinity;
 if(raw.cardIds.length>limit)return null;
 const out={type:raw.type,zoneId:z.id,cardIds:Object.freeze(raw.cardIds.slice()),revision:snapshot.revision};
 if(raw.type==='reorder'){if(z.order!=='intent'||raw.cardIds.some(id=>z.cards.find(c=>c.id===id).face!=='front')||!Number.isSafeInteger(raw.targetSlot)||raw.targetSlot<0||raw.targetSlot>=z.cards.length)return null;out.targetSlot=raw.targetSlot;}
 if(raw.type==='drop'){const target=snapshot.zones.find(z=>z.id===raw.targetZoneId);if(!target)return null;out.targetZoneId=target.id;if(raw.targetSlot!==undefined){if(!Number.isSafeInteger(raw.targetSlot)||raw.targetSlot<0||raw.targetSlot>target.cards.length)return null;out.targetSlot=raw.targetSlot;}}
 const intent=Object.freeze(out);
 if(raw.type==='drop'||raw.type==='reorder'){try{if(allowDrop(intent,snapshot)!==true)return null;}catch{return null;}}
 return intent;
}

export function planCardFX(previous,next,max=8){
 if(!previous||!next?.animate||!Number.isSafeInteger(max)||max<1)return [];
 const old=new Map(previous.zones.map(z=>[z.id,z])),now=new Map(next.zones.map(z=>[z.id,z]));const out=[];
 for(const e of next.events){
  if(out.length>=max)break;
  const from=old.get(e.fromZone),to=now.get(e.toZone),ids=e.cardIds??[];
  const add=(id,source,target)=>{if(out.length<max)out.push(Object.freeze({type:e.type,eventId:e.id,id,fromZone:source,toZone:target,power:e.power??1}));};
  if(e.type==='shuffle'){const z=to||from;if(z)add(null,z.id,z.id);continue;}
  if(e.type==='reveal'||e.type==='reorder'){const z=to||from;if(z)for(const id of ids)if(z.cards.some(c=>c.id===id)&&(e.type!=='reveal'||z.cards.some(c=>c.id===id&&c.face==='front')))add(id,z.id,z.id);continue;}
  if(!from||(!to&&!['discard','remove'].includes(e.type)))continue;
  for(const id of ids){
   const a=from.cards.find(c=>c.id===id),b=to?.cards.find(c=>c.id===id);
   if((a||['deal','draw'].includes(e.type)&&b)&&(!to||b||['play','discard','transfer'].includes(e.type)&&to.layout.mode==='stack'))add(id,from.id,to?.id??null);
  }
  if(!ids.length&&e.publicCount>0&&to)add(null,from.id,to.id);
 }
 return out;
}
