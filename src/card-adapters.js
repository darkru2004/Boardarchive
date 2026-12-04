import {safeCardArt} from '../core/card-engine.js';
import {planCardFX} from '../core/card-interaction.js';
export function createCardArtPool({resolveArt=()=>null,baseURI,env=globalThis,safe=safeCardArt,onError=()=>{}}={}){
 const entries=new Map();let dead=false;
 function releaseEntry(key,e){if(entries.get(key)!==e)return;entries.delete(key);if(e.owned)try{env.URL.revokeObjectURL(e.url);}catch{}}
 function acquire(ref){
  if(dead)return null;const key=JSON.stringify([ref.group,ref.slot]);let e=entries.get(key);
  if(!e){let src;try{src=safe(resolveArt(ref),baseURI);}catch(err){try{onError(err);}catch{}}if(!src)return null;
   let url=src,owned=false;
   if(/^data:image\//i.test(src)&&typeof env.atob==='function'&&typeof env.Blob==='function'&&typeof env.URL?.createObjectURL==='function'){try{const i=src.indexOf(','),mime=src.slice(5,i).split(';')[0],str=env.atob(src.slice(i+1));const bytes=Uint8Array.from(str,c=>c.charCodeAt(0));url=env.URL.createObjectURL(new env.Blob([bytes],{type:mime}));owned=true;}catch{url=src;}}
   e={url,owned,refs:0};entries.set(key,e);
  }
  e.refs++;let released=false;return {url:e.url,release(){if(released)return;released=true;if(--e.refs===0)releaseEntry(key,e);}};
 }
 return {acquire,dispose(){if(dead)return;dead=true;for(const [k,e] of entries)releaseEntry(k,e);},stats(){return {entries:entries.size,refs:[...entries.values()].reduce((s,e)=>s+e.refs,0)};}};
}

export function createCardFXAdapter({root,fx,getAnchor,onError=()=>{},maxGhosts=8}={}){
 const doc=root?.ownerDocument;let dead=false,host=null,scope=null,active=new Set(),generation=0;
 const report=e=>{try{onError(e);}catch{}};
 // FX scopes share skip() state. Never invoke shared skip; remove only our own ghost nodes.
 function init(){if(scope)return scope;if(!fx||typeof fx.scope!=='function'||!doc||!root.isConnected)return null;host=doc.createElement('div');host.className='ba-card-fx-host';host.setAttribute('aria-hidden','true');root.append(host);scope=fx.scope(host);if(!scope){host.remove();host=null;}return scope;}
 function measure(zone,id){const el=getAnchor(zone,id)||getAnchor(zone,null);const r=el?.getBoundingClientRect?.();if(!r||!el.isConnected||r.width<=0||r.height<=0)return null;return {x:r.left,y:r.top,w:r.width,h:r.height};}
 function capture(previous,next){return planCardFX(previous,next,maxGhosts).map(p=>({...p,from:measure(p.fromZone,p.id)}));}
 function cancel(){generation++;for(const g of active){try{for(const a of g.getAnimations?.()??[])a.cancel();}catch{}g.remove();}active.clear();}
 function play(plans){
  if(dead||!plans?.length)return;const s=init();if(!s)return;const epoch=generation,sounded=new Set();
  for(const p of plans){
   if(active.size>=maxGhosts)break;
   const to=measure(p.toZone,p.id),from=p.from;if(!from&&!to)continue;
   const sound={deal:'card.deal',draw:'card.draw',play:'card.play',discard:'card.slide',shuffle:'card.shuffle',reveal:'card.flip',transfer:'card.slide',reorder:'card.slide',remove:'card.slide'}[p.type];
   try{if(!sounded.has(p.eventId)){sounded.add(p.eventId);s.sfx?.(sound);}
    // Existing FX uses document-level stylesheet. Shadow DOM motion stays off until scoped CSS support.
    if(!s.on||root.getRootNode?.()?.host||typeof s.fly!=='function')continue;
    if(!from||!to&& !['remove','discard'].includes(p.type))continue;
    const a=from,b=to??{x:a.x+16,y:a.y+70,w:a.w,h:a.h};
    const ghost=doc.createElement('div');ghost.setAttribute('aria-hidden','true');ghost.className='ba-card-fx-ghost';
    const scale=Math.min(1,160/a.w,224/a.h),w=a.w*scale,h=a.h*scale;Object.assign(ghost.style,{width:w+'px',height:h+'px',boxSizing:'border-box',background:'#35475c',border:'2px solid #c9b58d',borderRadius:'7%',pointerEvents:'none'});
    // Neutral ghost never clones private DOM, ids, labels, or art. FX owns animation timing.
    if(p.type==='shuffle'||p.type==='reveal'||p.type==='reorder'){
     if(typeof s.anim==='function'){host.append(ghost);Object.assign(ghost.style,{position:'fixed',left:(b.x+(b.w-w)/2)+'px',top:(b.y+(b.h-h)/2)+'px'});active.add(ghost);const frames=p.type==='shuffle'?[{transform:'translateX(-7px)'},{transform:'translateX(7px)'},{transform:'translateX(0)'}]:p.type==='reveal'?[{transform:'scaleX(.1)',opacity:.6},{transform:'scaleX(1)',opacity:0}]:[{opacity:.6},{opacity:0}];Promise.resolve(s.anim(ghost,frames,{duration:260})).catch(report).finally(()=>{ghost.remove();if(epoch===generation)active.delete(ghost);});}
    }else{active.add(ghost);Promise.resolve(s.fly({from:a,to:b,node:ghost,size:{w,h},hide:false,land:false,trail:false,flip:false,fade:!to})).catch(report).finally(()=>{ghost.remove();if(epoch===generation)active.delete(ghost);});}
   }catch(e){report(e);}
  }
 }
 return {capture,play,cancel,dispose(){if(dead)return;dead=true;cancel();host?.remove();host=null;scope=null;},stats:()=>({active:active.size})};
}

export function createCardCountAdapter({numbers,numberMotion,onError=()=>{}}={}){
 const records=new Map();const options={tier:'standard'};const report=e=>{try{onError(e);}catch{}};
 function clear(parent){const r=records.get(parent);if(!r)return;records.delete(parent);try{if(r.node&&numberMotion?.set)numberMotion.set(r.node,r.value,options);}catch(e){report(e);}r.node?.remove();}
 function set(parent,value,animate=false){
  if(value==null){clear(parent);parent.textContent='?';return;}
  let r=records.get(parent);
  if(!r){let node;try{node=numbers?.render?.(value,options);}catch(e){report(e);}if(!node?.nodeType){parent.textContent=String(value);return;}parent.replaceChildren(node);r={node,value};records.set(parent,r);try{numberMotion?.set?.(node,value,options);}catch(e){report(e);}return;}
  if(r.value===value&&!animate){try{numberMotion?.set?numberMotion.set(r.node,value,options):numbers?.update?.(r.node,value,options);}catch(e){report(e);}return;}
  if(r.value===value)return;const prev=r.value;r.value=value;
  try{if(animate&&numberMotion?.count)Promise.resolve(numberMotion.count(r.node,value,{...options,from:prev})).catch(report);else if(numberMotion?.set)numberMotion.set(r.node,value,options);else numbers?.update?.(r.node,value,options);}catch(e){report(e);r.node.textContent=String(value);}
 }
 return {set,clear,finish(){for(const [parent,r] of records){try{if(numberMotion?.set)numberMotion.set(r.node,r.value,options);else numbers?.update?.(r.node,r.value,options);}catch(e){report(e);parent.textContent=String(r.value);}}},dispose(){for(const p of [...records.keys()])clear(p);}};
}
