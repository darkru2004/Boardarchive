import {cardView} from '../core/card-engine.js';
import {layoutOptions,computeCardLayout,handViews,handOrder,reconcileHandSelection} from '../core/card-layout.js';
export function createCardHand(container,{renderer,layout={},order='display',selection='single',maxSelection=Infinity,onActivate=()=>{},onError=()=>{},heightLimit=null,window:win=container?.ownerDocument?.defaultView}={}){
 const doc=container?.ownerDocument;if(!doc||!renderer?.render)throw new TypeError('hand requires container and renderer');
 let opts=layoutOptions(layout),cards=[],selected=[],compare=null,entries=new Map(),dead=false,frame=null,lastLayout=null,lastWidth=-1,lastHeight=-1,lastKey=null,layoutRuns=0,geometryWrites=0;let gesture=null,suppressTap=false;
 handOrder([],order);reconcileHandSelection([],[],selection,maxSelection);
 const report=e=>{try{onError(e);}catch{}};
 const scroll=doc.createElement('div');scroll.className='ba-card-hand';const content=doc.createElement('div');content.className='ba-card-hand-content';scroll.append(content);container.append(scroll);
 const request=win?.requestAnimationFrame?.bind(win)??(f=>setTimeout(f,16)),cancel=win?.cancelAnimationFrame?.bind(win)??clearTimeout;
 const getFocus=()=>container.getRootNode()?.activeElement||doc.activeElement;
 function updateSelection(){const set=new Set(selected);for(const [id,e] of entries){const yes=set.has(id);if(e.node.classList.contains('ba-card-hand-selected')!==yes)e.node.classList.toggle('ba-card-hand-selected',yes);if(e.node.tagName==='BUTTON'&&e.node.getAttribute('aria-pressed')!==String(yes))e.node.setAttribute('aria-pressed',String(yes));}}
 function ordered(){return handOrder(cards,order,compare);}
 function viewportNow(){const width=Math.max(0,scroll.clientWidth||container.clientWidth||0);
  const h=typeof heightLimit==='function'?heightLimit():heightLimit;
  const viewport={width,height:h==null?null:Math.max(0,Number(h))};
  return viewport;
 }
 function prepareLayout(list,viewport,staged=null){
  const items=list.map(v=>({id:v.id,aspect:(staged?.get(v.id)||entries.get(v.id)).handle.aspect,selectable:v.selectable}));
  const key=JSON.stringify([viewport.width,viewport.height,opts,items]);
  if(key===lastKey&&lastLayout)return {key,result:lastLayout};
  layoutRuns++;return {key,result:computeCardLayout(items,viewport,opts)};
 }
 function applyLayout({key,result},viewport){
  if(viewport.height!=null){const h=viewport.height+'px';if(scroll.style.maxHeight!==h)scroll.style.maxHeight=h;}else if(scroll.style.maxHeight)scroll.style.removeProperty('max-height');
  const width=result.width+'px',height=result.height+'px',lift=Math.min(8,opts.lift)+'px';
  if(content.style.width!==width)content.style.width=width;if(content.style.height!==height)content.style.height=height;if(content.dataset.mode!==result.mode)content.dataset.mode=result.mode;if(content.style.getPropertyValue('--ba-card-select-lift')!==lift)content.style.setProperty('--ba-card-select-lift',lift);
  for(const b of result.items){const e=entries.get(b.id),geometry=[b.x,b.y,b.bw,b.bh,b.z,b.w,b.h,b.angle].join('|');if(e.geometry===geometry)continue;Object.assign(e.node.style,{left:b.x+'px',top:b.y+'px',width:b.bw+'px',height:b.bh+'px',zIndex:String(b.z)});Object.assign(e.handle.element.style,{width:b.w+'px',height:b.h+'px',transform:'translate(-50%,-50%) rotate('+b.angle+'deg)'});e.geometry=geometry;geometryWrites++;}
  lastWidth=viewport.width;lastHeight=viewport.height;lastLayout=result;lastKey=key;return result;
 }
 function measure(){if(dead)return null;const viewport=viewportNow();return applyLayout(prepareLayout(ordered(),viewport),viewport);}
 function schedule(){if(dead||frame!==null)return;frame=request(()=>{frame=null;try{const width=scroll.clientWidth||container.clientWidth||0,h=typeof heightLimit==='function'?heightLimit():heightLimit;if(width!==lastWidth||(h==null?null:Math.max(0,Number(h)))!==lastHeight)measure();}catch(e){report(e);}});}
 const observer=win?.ResizeObserver?new win.ResizeObserver(schedule):null;observer?.observe(container);win?.addEventListener?.('resize',schedule);
 function build(v){const handle=renderer.render(v);try{const node=doc.createElement(v.selectable?'button':'div');node.className='ba-card-hand-item';node.dataset.handId=v.id;if(v.selectable){node.type='button';node.setAttribute('aria-label',handle.element.getAttribute('aria-label')||'카드');node.setAttribute('aria-pressed','false');handle.element.setAttribute('aria-hidden','true');}
  node.append(handle.element);return {node,handle,v,signature:JSON.stringify(v)};}catch(e){handle.dispose();throw e;}}
 function remove(e){e.handle.dispose();e.node.remove();}
 function arrange(list){
  const active=getFocus(),id=active?.closest?.('.ba-card-hand-item')?.dataset.handId,owns=active&&content.contains(active);
  let cursor=content.firstChild;for(const v of list){const node=entries.get(v.id).node;if(node!==cursor)content.insertBefore(node,cursor);cursor=node.nextSibling;}
  if(owns&&id&&getFocus()!==active){const node=entries.get(id)?.node;if(node?.tagName==='BUTTON')node.focus({preventScroll:true});}
 }
 function prepareCards(values){
  if(dead)return null;const staged=new Map();let next,list,viewport,result,finished=false;
  try{next=handViews(values,cardView);list=handOrder(next,order,compare);
   for(const v of next){const old=entries.get(v.id);if(!old||old.signature!==JSON.stringify(v))staged.set(v.id,build(v));}
   // Validate geometry before committing replacements.
   viewport=viewportNow();result=prepareLayout(list,viewport,staged);
  }catch(e){for(const x of staged.values())remove(x);report(e);return null;}
  const abort=()=>{if(finished)return;finished=true;for(const e of staged.values())remove(e);};
  const commit=()=>{if(finished)return false;if(dead){abort();return false;}finished=true;
  const keep=new Set(next.map(v=>v.id)),active=getFocus(),focusId=active&&content.contains(active)?active.closest?.('.ba-card-hand-item')?.dataset.handId:null;
  for(const [id,e] of entries){if(!keep.has(id)||staged.has(id)){remove(e);entries.delete(id);}}
  for(const [id,e] of staged)entries.set(id,e);
  cards=next;selected=reconcileHandSelection(cards,selected,selection,maxSelection);arrange(list);updateSelection();applyLayout(result,viewport);
  if(focusId&&getFocus()!==active&&entries.get(focusId)?.node.tagName==='BUTTON')entries.get(focusId).node.focus({preventScroll:true});
  return true;};return {commit,abort};
 }
 function setCards(values){const tx=prepareCards(values);return tx?tx.commit():false;}
 function setSelection(ids){if(dead)return [];selected=reconcileHandSelection(cards,ids,selection,maxSelection);updateSelection();return selected.slice();}
 function setSort(fn){if(dead||order!=='display'||fn!==null&&typeof fn!=='function')return false;let list;try{list=handOrder(cards,order,fn);}catch(e){report(e);return false;}compare=fn;arrange(list);measure();return true;}
 function setLayout(next){if(dead)return false;try{opts=layoutOptions({...opts,...next});measure();return true;}catch(e){report(e);return false;}}
 // Browser scrolling remains native. Suppress only a subsequent pointer click
 // after a moved/cancelled touch or pen gesture; keyboard activation stays legal.
 function pointerDown(ev){if(ev.pointerType!=='touch'&&ev.pointerType!=='pen'){gesture=null;suppressTap=false;return;}if(!ev.isPrimary)return;gesture={id:ev.pointerId,x:ev.clientX,y:ev.clientY};suppressTap=false;}
 function pointerMove(ev){if(gesture?.id===ev.pointerId&&Math.hypot(ev.clientX-gesture.x,ev.clientY-gesture.y)>10)suppressTap=true;}
 function pointerEnd(ev){if(gesture?.id!==ev.pointerId)return;pointerMove(ev);if(ev.type==='pointercancel')suppressTap=true;gesture=null;}
 function click(ev){if(ev.detail>0&&suppressTap){suppressTap=false;ev.stopPropagation();return;}const node=ev.target.closest?.('button.ba-card-hand-item');if(!node||!content.contains(node)||dead)return;const e=entries.get(node.dataset.handId);if(!e?.v.selectable)return;try{onActivate({id:e.v.id,view:e.v});}catch(err){report(err);}}
 function keyboard(ev){if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(ev.key))return;const active=ev.target.closest?.('button.ba-card-hand-item');if(!active)return;const buttons=Array.from(content.querySelectorAll('button.ba-card-hand-item'));const i=buttons.indexOf(active);if(i<0)return;let j=ev.key==='Home'?0:ev.key==='End'?buttons.length-1:Math.max(0,Math.min(buttons.length-1,i+(['ArrowLeft','ArrowUp'].includes(ev.key)?-1:1)));ev.preventDefault();buttons[j]?.focus();buttons[j]?.scrollIntoView({block:'nearest',inline:'nearest'});}
 content.addEventListener('click',click);content.addEventListener('keydown',keyboard);content.addEventListener('pointerdown',pointerDown,{passive:true});content.addEventListener('pointermove',pointerMove,{passive:true});content.addEventListener('pointerup',pointerEnd,{passive:true});content.addEventListener('pointercancel',pointerEnd,{passive:true});
 return {prepareCards,setCards,setSelection,setSort,setLayout,refreshLayout:measure,getAnchor:id=>entries.get(id)?.node||null,getLayout:()=>lastLayout,stats:()=>({layoutRuns,geometryWrites}),getSelection:()=>selected.slice(),getOrder:()=>ordered().map(v=>v.id),dispose(){if(dead)return;dead=true;if(frame!==null)cancel(frame);observer?.disconnect();win?.removeEventListener?.('resize',schedule);content.removeEventListener('click',click);content.removeEventListener('keydown',keyboard);content.removeEventListener('pointerdown',pointerDown);content.removeEventListener('pointermove',pointerMove);content.removeEventListener('pointerup',pointerEnd);content.removeEventListener('pointercancel',pointerEnd);gesture=null;suppressTap=false;for(const e of entries.values())remove(e);entries.clear();cards=[];selected=[];scroll.remove();}};
}

// Stage 06: opt-in bridge for native card markup. Only pass the authorized,
// currently visible projection, never full state, a secret deck or hidden IDs.
// The game owns face construction, interaction, layout and FX. Keys live only
// in a weak map, and removed cards are never cached or recycled across zones.
const visibleKeys=new WeakMap(),emptyNodes=new WeakSet();
export function reconcileVisibleCardNodes(parent,values,{key,create,update=()=>{},empty}={}){
 if(!parent?.ownerDocument||!Array.isArray(values)||typeof key!=='function'||typeof create!=='function')throw TypeError('visible card projection required');
 const keys=values.map(v=>String(key(v)));if(new Set(keys).size!==keys.length)throw TypeError('duplicate visible card key');
 const existing=new Map();for(const node of parent.children){const k=visibleKeys.get(node);if(k!==undefined)existing.set(k,node);}
 const next=values.map((v,i)=>{const k=keys[i];let node=existing.get(k);if(!node){node=create(v,i);if(node?.nodeType!==1||node.parentNode||node.ownerDocument!==parent.ownerDocument)throw TypeError('fresh native card element required');visibleKeys.set(node,k);}update(node,v,i);return node;});
 if(!next.length&&empty){let node=[...parent.children].find(n=>emptyNodes.has(n));if(!node){node=empty();if(node?.nodeType!==1||node.parentNode||node.ownerDocument!==parent.ownerDocument)throw TypeError('fresh empty element required');emptyNodes.add(node);}next.push(node);}
 const keep=new Set(next),active=parent.ownerDocument.activeElement,focus=active&&parent.contains(active)?active:null;
 for(const node of [...parent.childNodes])if(!keep.has(node))node.remove();
 let cursor=parent.firstChild;for(const node of next){if(node!==cursor)parent.insertBefore(node,cursor);cursor=node.nextSibling;}
 if(focus?.isConnected&&parent.contains(focus)&&parent.ownerDocument.activeElement!==focus)focus.focus?.({preventScroll:true});
 return next;
}
