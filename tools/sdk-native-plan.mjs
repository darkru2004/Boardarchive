// Deterministic exhaustive partitions. No tests or simulation rounds are dropped.
export const REGISTRY_SHARDS=8;
export const NO_THANKS_SHARDS=6;
export function parseCoreSlice(value){
 if(!value)return {kind:'all'};
 if(value==='base')return {kind:'base'};
 const m=/^(registry|nothanks):([1-9]\d*)$/.exec(value);
 if(!m)throw Error('Invalid core regression slice: '+value);
 const count=m[1]==='registry'?REGISTRY_SHARDS:NO_THANKS_SHARDS,index=Number(m[2])-1;
 if(index>=count)throw Error('Invalid core regression shard: '+value);
 return {kind:m[1],index,count};
}
export const shardOwns=(index,shard)=>index%shard.count===shard.index;
export function coreCase(group,name,ordinal,slice){
 if(slice.kind==='all')return true;
 if(group==='노땡스')return slice.kind==='nothanks'&&shardOwns(ordinal,slice);
 if(group==='게임 모듈 규격'&&name.startsWith('games/index.json의 모든 게임 파일'))return slice.kind==='registry';
 return slice.kind==='base';
}
