import {safeCardArt} from '../core/card-engine.js';
import {planCardFX} from '../core/card-interaction.js';
import {projectZone} from '../core/card-zones.js';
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

// Only the committed, visible projection can provide front art. A draw/deal
// travels face down; never recreate a former front after it becomes hidden.
export function cardMotionView(previous,next,p){
 const from=previous?.zones.find(z=>z.id===p.fromZone),to=next?.zones.find(z=>z.id===p.toZone);
 const visible=(z,id)=>id==null||!z?null:projectZone(z).cards.find(c=>c.id===id);
 const target=visible(to,p.id);
 const back=z=>({id:'__motion__',face:'back',backKey:z?.backKey??'common',...(z?.aspect?{aspect:z.aspect}:{})});
 if(['deal','draw','shuffle'].includes(p.type))return back(from??to);
 if(target)return {...target,id:'__motion__',selectable:false};
 return back(to??from);
}

export function createCardFXAdapter({root,fx,getAnchor,renderVisual,onError=()=>{},maxGhosts=8}={}){
 const doc=root?.ownerDocument;let dead=false,host=null,scope=null,dropPortal=null,active=new Map(),generation=0;
 const report=e=>{try{onError(e);}catch{}};
 // FX scopes share skip() state. Never invoke shared skip or dispose.
 function init(){if(dead||!fx||typeof fx.scope!=='function'||!doc||!root.isConnected)return null;const parent=doc.fullscreenElement||doc.body;if(!parent)return null;if(scope){if(host.parentNode!==parent)parent.append(host);return scope;}host=doc.createElement('div');host.className='ba-card-fx-host';host.setAttribute('aria-hidden','true');host.inert=true;host.style.cssText='position:fixed!important;inset:0!important;width:0!important;height:0!important;pointer-events:none!important;overflow:visible!important;z-index:9001!important;';parent.append(host);dropPortal=fx.ownPortal?.(host);scope=fx.scope(host);if(!scope){dropPortal?.();dropPortal=null;host.remove();host=null;}return scope;}
 function measure(zone,id){const el=getAnchor(zone,id)||getAnchor(zone,null);const r=el?.getBoundingClientRect?.();if(!r||!el.isConnected||![r.left,r.top,r.width,r.height].every(Number.isFinite)||r.width<=0||r.height<=0)return null;const win=doc.defaultView;let x=r.left,y=r.top,x2=x+r.width,y2=y+r.height;if(win&&Number.isFinite(win.innerWidth)&&Number.isFinite(win.innerHeight)){x=Math.max(0,x);y=Math.max(0,y);x2=Math.min(win.innerWidth,x2);y2=Math.min(win.innerHeight,y2);for(let p=el.parentElement;p&&p!==doc.body;p=p.parentElement){const c=win.getComputedStyle(p),b=p.getBoundingClientRect();if(/hidden|clip|scroll|auto/.test(c.overflowX)){x=Math.max(x,b.left);x2=Math.min(x2,b.right);}if(/hidden|clip|scroll|auto/.test(c.overflowY)){y=Math.max(y,b.top);y2=Math.min(y2,b.bottom);}}}return x2-x>=2&&y2-y>=2?{x,y,w:x2-x,h:y2-y}:null;}
 function capture(previous,next,{presentedCardIds=[],presentedEventIds=[]}={}){const cards=new Set(presentedCardIds),events=new Set(presentedEventIds);return planCardFX(previous,next,maxGhosts).filter(p=>!events.has(p.eventId)&&!(cards.has(p.id)&&['play','transfer','discard','remove','reorder'].includes(p.type))).map(p=>({...p,from:measure(p.fromZone,p.id),visual:cardMotionView(previous,next,p)}));}
 function release(g){if(!active.has(g))return;const handle=active.get(g);active.delete(g);try{for(const a of g.getAnimations?.()??[])a.cancel();}catch{}g.remove();try{handle?.dispose();}catch(e){report(e);}}
 function cancel(){generation++;if(scope&&scope!==fx)scope.cancelFlights?.();for(const g of [...active.keys()])release(g);}
 function play(plans){
  if(dead||!plans?.length)return;const s=init();if(!s)return;const epoch=generation,sounded=new Set();
  for(const p of plans){
   if(active.size>=maxGhosts)break;
   const to=measure(p.toZone,p.id),from=p.from;if(!from&&!to)continue;
   const sound={deal:'card.deal',draw:'card.draw',play:'card.play',discard:'card.slide',shuffle:'card.shuffle',reveal:'card.flip',transfer:'card.slide',reorder:'card.slide',remove:'card.slide'}[p.type];
   const soundOnce=()=>{if(dead||epoch!==generation||sounded.has(p.eventId))return;sounded.add(p.eventId);try{s.sfx?.(sound,{eventId:p.eventId,subject:'card'});}catch(e){report(e);}};
   if(!s.on||root.getRootNode?.()?.host||typeof s.fly!=='function'){soundOnce();continue;}
   const stationary=['shuffle','reveal','reorder'].includes(p.type);
   if((!from||!to&&!['remove','discard'].includes(p.type))&&!stationary){soundOnce();continue;}
   if(s.claimMotion&&!s.claimMotion(p.eventId,'card:'+(p.id??p.toZone??p.fromZone)))continue;
   const a=from??to,b=to??{x:a.x+16,y:a.y+70,w:a.w,h:a.h};
   let ghost=null,handle=null;
   try{
    ghost=doc.createElement('div');ghost.setAttribute('aria-hidden','true');ghost.className='ba-card-fx-ghost';ghost.inert=true;
    // Fresh renderer output holds its own art lease. Never clone game DOM,
    // hidden IDs, old front art, or custom factories into a flying ghost.
    handle=renderVisual?.(p.visual)??null;
    const ratio=handle?.aspect??a.w/a.h;
    const h=Math.min(224,a.h,a.w/ratio,160/ratio),w=h*ratio;
    Object.assign(ghost.style,{width:w+'px',height:h+'px',boxSizing:'border-box',pointerEvents:'none',borderRadius:'7%',overflow:'hidden'});
    if(handle){const el=handle.element;el.removeAttribute('data-card-id');el.removeAttribute('role');el.removeAttribute('aria-label');ghost.append(el);}
    else Object.assign(ghost.style,{background:'repeating-linear-gradient(135deg,#30445b 0 5px,#394f67 5px 10px)',border:'2px solid #c9b58d',boxShadow:'inset 0 0 0 3px #26364b,0 2px 4px #0005'});
    active.set(ghost,handle);
    let run;
    if(stationary){
     if(typeof s.anim!=='function'){release(ghost);soundOnce();continue;}
     host.append(ghost);Object.assign(ghost.style,{position:'fixed',left:(b.x+(b.w-w)/2)+'px',top:(b.y+(b.h-h)/2)+'px',zIndex:'2'});
     const frames=p.type==='shuffle'?[{transform:'translate(-4px,0) rotate(-3deg)'},{transform:'translate(-16px,-10px) rotate(-13deg)',offset:.32},{transform:'translate(14px,-7px) rotate(10deg)',offset:.64},{transform:'translate(0,0) rotate(0deg)',opacity:0}]:p.type==='reveal'?[{transform:'perspective(600px) rotateY(90deg)',opacity:1},{transform:'perspective(600px) translateY(-7px) rotateY(-12deg)',offset:.62},{transform:'perspective(600px) rotateY(0deg)',opacity:0}]:[{transform:'translateY(-5px) rotate(-3deg)'},{transform:'translateY(0) rotate(0deg)',opacity:0}];
     soundOnce();run=s.anim(ghost,frames,{duration:p.type==='shuffle'?420:300,composite:'replace',easing:'ease-out'});
    }else{
     const draw=p.type==='draw'||p.type==='deal', scale=Math.min(3,b.w/w,b.h/h),fromScale=Math.min(3,a.w/w,a.h/h);
     if(draw)soundOnce();
     run=s.fly({from:a,to:b,node:ghost,size:{w,h},dur:draw?300:360,arc:draw?.12:.18,spin:0,fromScale,scale,hide:false,land:false,trail:false,flip:false,fade:!to});
    }
    Promise.resolve(run).catch(report).finally(()=>{release(ghost);soundOnce();});
   }catch(e){if(ghost&&active.has(ghost))release(ghost);else{ghost?.remove();try{handle?.dispose();}catch(err){report(err);}}report(e);soundOnce();}
  }
 }
 return {capture,play,cancel,dispose(){if(dead)return;dead=true;cancel();if(scope&&scope!==fx)scope.releaseScope?.();dropPortal?.();dropPortal=null;host?.remove();host=null;scope=null;},stats:()=>({active:active.size})};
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
