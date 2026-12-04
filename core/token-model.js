// Presentation-only data validation; no authoritative game state.
export function createTokenModel(){
 const kinds=new Set(['miniature','chip','resource','pawn','marker','vehicle']);
 const states=new Set(['active','selected','disabled','locked','exhausted','injured','target']);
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
   zoneIds.add(z.id);return Object.freeze({id:z.id,layout:z.layout||'single',capacity:z.capacity??null,anchor:z.anchor??z.id,showEmpty:z.showEmpty===true});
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
