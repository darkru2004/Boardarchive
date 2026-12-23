// Presentation-only data validation; no authoritative game state.
export function createTokenModel(){
 const kinds=new Set(['miniature','chip','resource','pawn','marker','vehicle']);
 const states=new Set(['active','selected','disabled','locked','exhausted','injured','target','protected']);
 const modes=new Set(['single','vertical','fan','grid','slots','compact','masked']);
 const layers={marker:10,resource:20,chip:20,pawn:30,miniature:30,vehicle:40};
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const id=v=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=160;
 const integer=v=>Number.isSafeInteger(v)&&v>=0;
 const finite=v=>typeof v==='number'&&Number.isFinite(v);
 const fail=code=>{throw new Error(code)};
 const optText=(v,max=160)=>typeof v==='string'?v.slice(0,max):'';
 const color=v=>typeof v==='string'&&/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)?v:'#888888';
 function definitions(raw){
  if(!Array.isArray(raw))fail('DEFINITIONS');
  const out=new Map();
  for(const d of raw){
   if(!object(d)||!id(d.type)||d.type==='unknown'||out.has(d.type)||!kinds.has(d.kind))fail('DEFINITION');
   const f=d.fallback||{};
   out.set(d.type,Object.freeze({type:d.type,kind:d.kind,label:optText(d.label)||d.type,artKey:id(d.artKey)?d.artKey:null,
    size:Math.max(12,Math.min(160,finite(d.size)?d.size:40)),rotation:finite(d.rotation)?d.rotation:0,
    material:['wood','plastic','metal','paper'].includes(d.material)?d.material:'plastic',
    stack:modes.has(d.stack)?d.stack:'single',
    tint:['owner','resource'].includes(d.tint)?d.tint:'none',base:['round','square','hex'].includes(d.base)?d.base:null,
    fallback:Object.freeze({shape:['circle','square','hex','pawn'].includes(f.shape)?f.shape:'circle',color:color(f.color),glyph:optText(f.glyph,8)||'•'})}));
  }
  return out;
 }
 const unknown=Object.freeze({type:'unknown',kind:'marker',label:'비공개 토큰',artKey:null,size:40,rotation:0,material:'plastic',stack:'masked',fallback:Object.freeze({shape:'circle',color:'#777777',glyph:'?'})});
 function normalize(raw,defs){
  if(!object(raw)||!integer(raw.revision)||!Array.isArray(raw.tokens)||!Array.isArray(raw.zones))fail('SNAPSHOT');
  const zoneIds=new Set(), ids=new Set();
  const zones=raw.zones.map(z=>{
   if(!object(z)||!id(z.id)||zoneIds.has(z.id)||!modes.has(z.layout||'single')||(z.capacity!==undefined&&!integer(z.capacity))||(z.anchor!==undefined&&!id(z.anchor)))fail('ZONE');
   zoneIds.add(z.id);return Object.freeze({id:z.id,layout:z.layout||'single',capacity:z.capacity??null,anchor:z.anchor??z.id,showEmpty:z.showEmpty===true,tray:['round','rect','slot'].includes(z.tray)?z.tray:null});
  });
  function location(l){
   if(!object(l))fail('LOCATION');
   if(l.zoneId!==undefined){
    if(!zoneIds.has(l.zoneId)||!integer(l.slot??0)||['boardId','anchorId','x','y'].some(k=>k in l))fail('ZONE_LOCATION');
    return Object.freeze({zoneId:l.zoneId,slot:l.slot??0});
   }
   if(!id(l.boardId)||('slot' in l)||(!id(l.anchorId)&&!(finite(l.x)&&finite(l.y)))||(('x' in l||'y' in l)&&!(finite(l.x)&&finite(l.y))))fail('BOARD_LOCATION');
   return Object.freeze({boardId:l.boardId,anchorId:id(l.anchorId)?l.anchorId:null,x:finite(l.x)?l.x:null,y:finite(l.y)?l.y:null});
  }
  const tokens=raw.tokens.map(t=>{
   if(!object(t)||!id(t.id)||ids.has(t.id)||!['public','masked'].includes(t.visibility))fail('TOKEN');
   ids.add(t.id);const loc=location(t.location);
   if(t.visibility==='masked'){
    // Only explicitly public neutral ID/location may survive. Never accept a secret definition.
    if(Object.keys(t).some(k=>!['id','type','quantity','location','visibility'].includes(k))||t.quantity!==null||(t.type!==undefined&&t.type!=='unknown')||Object.keys(t.location).some(k=>!['zoneId','slot','boardId','anchorId','x','y'].includes(k)))fail('MASKED_FIELDS');
    return Object.freeze({id:t.id,type:'unknown',quantity:null,owner:null,location:loc,visibility:'masked',states:Object.freeze([]),interactive:false,rotation:0,layer:10,order:0});
   }
   if(!defs.has(t.type)||!integer(t.quantity)||(t.owner!==undefined&&t.owner!==null&&!integer(t.owner))||(t.rotation!==undefined&&!finite(t.rotation))||(t.interactive!==undefined&&typeof t.interactive!=='boolean')||(t.layer!==undefined&&!finite(t.layer))||(t.order!==undefined&&!finite(t.order)))fail('PUBLIC_FIELDS');
   const st=t.states??[];
   if(!Array.isArray(st)||st.some(s=>!states.has(s)))fail('STATES');
   return Object.freeze({id:t.id,type:t.type,quantity:t.quantity,owner:t.owner??null,location:loc,visibility:'public',states:Object.freeze([...new Set(st)].sort()),interactive:t.interactive===true,rotation:t.rotation??0,layer:t.layer??layers[defs.get(t.type).kind],order:t.order??0});
  });
  tokens.sort((a,b)=>a.layer-b.layer||a.order-b.order||a.id.localeCompare(b.id));
  return Object.freeze({revision:raw.revision,zones:Object.freeze(zones),tokens:Object.freeze(tokens)});
 }
 const canInteract=t=>t.visibility==='public'&&t.quantity>0&&t.interactive&&!t.states.includes('disabled')&&!t.states.includes('locked');
 const visible=(t,z)=>t.quantity!==0||!!z?.showEmpty;
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 return Object.freeze({definitions,normalize,unknown,canInteract,visible,same});
}
export const tokenModel=createTokenModel();

export function stackLayout(t,d,z,limit=24){
 const masked=t.visibility==='masked', mode=masked?'masked':z?.layout||d.stack||'single';
 const m=mode==='masked'&&!masked?'compact':mode;
 const n=masked?1:t.quantity, s=d.size;
 const count=Math.min(n,m==='vertical'||m==='fan'?5:m==='grid'||m==='slots'?24:1,Math.max(1,limit));
 const cap=m==='vertical'||m==='fan'?5:m==='grid'?24:1;
 const step=m==='vertical'?s*.18:m==='fan'?s*.28:s+4;
 const cols=6;
 const width=m==='fan'?s+step*(cap-1):m==='grid'?cols*(s+4)-4:s;
 const height=m==='vertical'?s+step*(cap-1):m==='grid'?4*(s+4)-4:s;
 const pieces=Array.from({length:count},(_,i)=>({x:m==='fan'?i*step:m==='grid'?(i%cols)*step:0,y:m==='vertical'?(cap-1-i)*step:m==='grid'?Math.floor(i/cols)*step:0}));
 return {mode:m,pieces,width:Math.max(44,width),height:Math.max(44,height),size:s,count:masked?null:n,omitted:masked?0:n-count};
}
export function planStacks(view,defs,budget=240){
 const zones=new Map(view.zones.map(z=>[z.id,z]));
 const visible=view.tokens.filter(t=>t.quantity!==0||zones.get(t.location.zoneId)?.showEmpty&&zones.get(t.location.zoneId)?.layout!=='slots');
 // One visual minimum for every actual group; budget is soft beyond that.
 let spare=Math.max(0,budget-visible.filter(t=>t.quantity!==0).length);
 const plans=new Map(),slots=new Map();
 for(const z of view.zones)if(z.layout==='slots'){
  const cap=z.capacity??0,display=Math.min(cap,24);
  slots.set(z.id,{cap,display,occupied:new Set(),overflow:0,compressed:0,groups:0,masked:false,conflict:false,intervals:[]});
 }
 // Capacity is a shared zone, never duplicated per resource type.
 // Slots are explicit first index; claims are clipped to bounded display range.
 const ordered=[...visible].sort((a,b)=>(a.location.slot??0)-(b.location.slot??0)||a.id.localeCompare(b.id));
 for(const t of ordered){
  const z=zones.get(t.location.zoneId), d=t.visibility==='masked'?{size:40,stack:'masked'}:defs.get(t.type), inv=slots.get(z?.id);
  if(inv){
   const masked=t.visibility==='masked',n=masked?1:t.quantity,start=t.location.slot;
   if(masked)inv.masked=true;
   const cells=[];
   const end=start>=inv.cap?start:start+Math.min(n,inv.cap-start);
   let overlap=0;
   if(end>start){
    let cursor=start;
    for(const [a,b] of inv.intervals){const lo=Math.max(cursor,a,start),hi=Math.min(end,b);if(hi>lo){overlap+=hi-lo;cursor=hi;}if(cursor>=end)break;}
    if(overlap)inv.conflict=true;
    const merged=[];let a=start,b=end;
    for(const [x,y] of inv.intervals){if(y<a)merged.push([x,y]);else if(x>b){merged.push([a,b]);a=x;b=y;}else{a=Math.min(a,x);b=Math.max(b,y);}}
    merged.push([a,b]);inv.intervals=merged;
   }
   for(let i=start;i<Math.min(inv.display,end);i++){
    if(inv.occupied.has(i)){inv.conflict=true;continue;}
    inv.occupied.add(i);cells.push(i);
   }
   // Never span across another group's hit area. Render the first contiguous run; summarize the remainder.
   let run=0;while(run<cells.length&&(run===0||cells[run]===cells[run-1]+1))run++;
   const max=Math.min(run,1+spare);
   const shown=cells.slice(0,max);
   spare-=Math.max(0,shown.length-1);
   const overflow=shown.length===0&&n>0;
   const base=overflow?inv.display+inv.groups++:shown[0]??Math.min(start,inv.display);
   const unit=40,pitch=48;
   const pieces=overflow?[{x:0,y:0}]:shown.map(i=>({x:(i-base)*pitch,y:0}));
   if(!masked){inv.overflow+=n-(end-start)+overlap;inv.compressed+=Math.max(0,end-start-overlap-shown.length);}
   plans.set(t.id,{mode:masked?'masked':'slots',pieces,width:Math.max(44,(shown.at(-1)??base)*pitch-base*pitch+unit),height:44,size:unit,count:masked?null:n,omitted:masked?0:Math.max(0,n-pieces.length),slotBase:base,pitch,overflow});
  }else{
   const p=stackLayout(t,d,z,1+spare);
   spare-=Math.max(0,p.pieces.length-1);plans.set(t.id,p);
  }
 }
 return {plans,slots};
}

export function planTokenEvents(previous,next,events,limit=8){
 if(!previous||next.revision!==previous.revision+1||!Array.isArray(events))return [];
 const old=new Map(previous.tokens.map(t=>[t.id,t])),now=new Map(next.tokens.map(t=>[t.id,t]));
 const seen=new Set(),spent=new Map(),received=new Map(),moves=new Set(),out=[];
 const pub=t=>t?.visibility==='public', q=t=>pub(t)?t.quantity:0;
 const locEq=(a,b)=>a&&b&&(a.zoneId!==undefined?b.zoneId===a.zoneId&&(a.slot??0)===(b.slot??0):b.boardId===a.boardId&&(a.anchorId??null)===(b.anchorId??null)&&(a.x??null)===(b.x??null)&&(a.y??null)===(b.y??null));
 function endpoint(ref,table,type){
  if(typeof ref==='string')return table.get(ref);
  if(!ref||typeof ref!=='object')return null;
  if(typeof ref.tokenId==='string')return table.get(ref.tokenId);
  const matches=[...table.values()].filter(t=>pub(t)&&t.type===type&&t.quantity>0&&locEq(t.location,ref));
  return matches.length===1?matches[0]:null;
 }
 const remaining=(map,id,max)=>Math.max(0,max-(map.get(id)||0));
 let budget=Math.max(0,Math.min(8,Number.isSafeInteger(limit)?limit:8));
 for(const e of events.slice(0,128)){
  if(!budget)break;
  if(!e||typeof e.id!=='string'||!e.id||e.id.length>160||seen.has(e.id)||!['move','transfer','gain','consume'].includes(e.kind)||typeof e.type!=='string'||!Number.isSafeInteger(e.quantity)||e.quantity<1)continue;
  seen.add(e.id);
  const a=endpoint(e.from,old,e.type),b=endpoint(e.to,now,e.type),n=e.quantity;
  if((a&&(!pub(a)||a.type!==e.type))||(b&&(!pub(b)||b.type!==e.type)))continue;
  // Never animate a transition involving an identity that is masked in either view.
  if((a&&now.has(a.id)&&!pub(now.get(a.id)))||(b&&old.has(b.id)&&!pub(old.get(b.id))))continue;
  if((a&&now.has(a.id)&&now.get(a.id).type!==a.type)||(b&&old.has(b.id)&&old.get(b.id).type!==b.type))continue;
  if(e.kind==='move'){
   if(!a||!b||a.id!==b.id||moves.has(a.id)||locEq(a.location,b.location)||a.quantity!==b.quantity||n!==a.quantity)continue;
   moves.add(a.id);
  }else{
   if(e.kind==='gain'&&(a||e.from!=null||!b)||e.kind==='consume'&&(b||e.to!=null||!a)||e.kind==='transfer'&&(!a||!b||a.id===b.id))continue;
   if(a&&n>remaining(spent,a.id,q(a)-q(now.get(a.id))))continue;
   if(b&&n>remaining(received,b.id,q(b)-q(old.get(b.id))))continue;
   if(a)spent.set(a.id,(spent.get(a.id)||0)+n);
   if(b)received.set(b.id,(received.get(b.id)||0)+n);
  }
  const samples=Math.min(n,e.kind==='move'?1:6,budget);
  budget-=samples;
  out.push({id:e.id,kind:e.kind,type:e.type,quantity:n,samples,fromId:a?.id??null,toId:b?.id??null});
 }
 return out;
}
