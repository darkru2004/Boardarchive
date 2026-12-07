import {tileGeometry,tileDefinition,tileZones,safeTileArt,TILE_KIT_VERSION} from '../core/tile-model.js';
export {TILE_KIT_VERSION};
const CSS=`
.ba-tile-v1{--ba-tile-ivory:#f4edda;--ba-tile-back:#216a4c;--ba-tile-ink:#173d2f;display:inline-block;position:relative;flex:0 0 auto;vertical-align:middle;isolation:isolate;box-sizing:border-box;width:var(--ba-tile-width,44px);padding:0;border:0;background:none;color:var(--ba-tile-ink);font:inherit;touch-action:manipulation;overflow:visible}
.ba-tile-v1:focus-visible{outline:2px solid #f4bb55;outline-offset:3px}
.ba-tile-v1:disabled{opacity:1;cursor:default}
.ba-tile-v1__body{display:block;position:absolute;inset:0;transition:transform 130ms ease-out}
.ba-tile-v1[data-selected=true] .ba-tile-v1__body{--ba-tile-lift:-5px}
.ba-tile-v1__shell{position:absolute;inset:0;border-radius:9%;background:linear-gradient(110deg,#d9d0b4,var(--ba-tile-back) 38%,#113d2e);box-shadow:0 2px 3px #0005}
.ba-tile-v1__face{position:absolute;inset:0 0 var(--ba-tile-edge);border:1px solid #d2c7a9;border-radius:9%;background:linear-gradient(135deg,#fffdf4,var(--ba-tile-ivory));box-shadow:inset 0 1px 2px #fff9;display:grid;place-items:center;overflow:hidden}
.ba-tile-v1[data-face=back] .ba-tile-v1__face{background:linear-gradient(140deg,#398667,var(--ba-tile-back) 45%,#164831);border-color:#194a37;box-shadow:inset 0 1px 2px #ffffff38}
.ba-tile-v1__glyph{font-weight:700;font-size:calc(var(--ba-tile-width,44px)*.57);line-height:1;text-align:center;max-width:100%;overflow:hidden}
.ba-tile-v1__face img{position:absolute;width:100%;height:100%;object-fit:contain;pointer-events:none}
@media(prefers-reduced-motion:reduce){.ba-tile-v1__body{transition:none}}
`;
export function createTileKit(root,{definitions=[],geometry,resolveArt,onIntent,onImpact,motion=true,backArt=null}={}){
 if(!root?.ownerDocument||!root.append)throw new TypeError('tile root required');
 const doc=root.ownerDocument,g=tileGeometry(geometry),defs=new Map(),nodes=new Map(),animations=new Map(),seenEvents=new Set();
 for(const raw of definitions){const d=tileDefinition(raw);if(defs.has(d.id))throw new TypeError('duplicate tile definition');defs.set(d.id,d);}
 const style=doc.createElement('style');style.textContent=CSS;root.append(style);
 let dead=false,revision=-1,enabled=motion!==false;
 const animateOK=()=>enabled&&!doc.hidden&&!doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 function cancel(id){const a=animations.get(id);if(a){animations.delete(id);a.cancel();}}
 function cancelAll(){for(const id of [...animations.keys()])cancel(id);}
 const onVisibility=()=>{if(doc.hidden)cancelAll();};doc.addEventListener('visibilitychange',onVisibility);
 function animate(id,node,frames){if(!animateOK()||typeof node.animate!=='function')return;cancel(id);const a=node.animate(frames,{duration:180,easing:'cubic-bezier(.2,.75,.3,1)'});animations.set(id,a);a.onfinish=a.oncancel=()=>{if(animations.get(id)===a)animations.delete(id);};}
 function make(id){const el=doc.createElement('button');el.type='button';el.className='ba-tile-v1';const body=doc.createElement('span');body.className='ba-tile-v1__body';const shell=doc.createElement('span');shell.className='ba-tile-v1__shell';const face=doc.createElement('span');face.className='ba-tile-v1__face';body.append(shell,face);el.append(body);const e={el,body,face,v:null,key:null};e.click=()=>{if(!dead&&e.v?.selectable)onIntent?.({tileId:id,revision});};el.addEventListener('click',e.click);return e;}
 function remove(id,e){cancel(id);e.el.removeEventListener('click',e.click);e.el.remove();nodes.delete(id);}
 function paint(e,v){
  e.v=v;const d=v.face==='front'?defs.get(v.definitionId):null;
  const key=JSON.stringify(v);if(e.key===key)return;e.key=key;
  const el=e.el;el.dataset.face=v.face;el.dataset.pose=v.pose;el.dataset.selected=String(v.selected);
  el.disabled=!v.selectable;el.setAttribute('aria-label',d?.label??'비공개 패');
  if(v.selectable)el.setAttribute('aria-pressed',String(v.selected));else el.removeAttribute('aria-pressed');
  const edge=g.depth/g.width*(v.pose==='flat'?.28:v.pose==='stacked'?.70:.13);
  el.style.setProperty('--ba-tile-edge',(100*edge/(1/g.aspect+edge))+'%');
  const rotated=v.rotation===90||v.rotation===270;
  const aspect=g.aspect/(1+edge*g.aspect);
  el.style.aspectRatio=String(rotated?1/aspect:aspect);
  const orient=e.body;
  orient.style.width=rotated?(aspect*100)+'%':'100%';
  orient.style.height=rotated?(100/aspect)+'%':'100%';
  orient.style.left='50%';orient.style.top='50%';orient.style.right='auto';orient.style.bottom='auto';
  orient.style.transform='translate(-50%,calc(-50% + var(--ba-tile-lift,0px))) rotate('+v.rotation+'deg)';
  e.face.style.transform='none';
  e.face.replaceChildren();
  if(d){const glyph=doc.createElement('span');glyph.className='ba-tile-v1__glyph';glyph.textContent=d.glyph;e.face.append(glyph);}
  const artKey=d?d.art:backArt;
  if(artKey){let url=null;try{url=safeTileArt(resolveArt?.(artKey),doc.baseURI);}catch{}if(url){const img=doc.createElement('img');img.alt='';img.draggable=false;img.addEventListener('error',()=>img.remove(),{once:true});img.src=url;e.face.append(img);}}
 }
 function setView(view,{anchors,event=null,animate:doAnimate=true,presentedTileIds=[],presentedEventIds=[]}={}){
  if(dead)return false;
  if(!Number.isSafeInteger(view?.revision)||view.revision<0)throw new TypeError('invalid tile revision');
  if(view.revision<revision)return false;
  const zones=tileZones(view.zones,defs),targets=new Map();
  for(const z of zones){const anchor=anchors instanceof Map?anchors.get(z.id):Object.hasOwn(anchors??{},z.id)?anchors[z.id]:null;if(!anchor||anchor.ownerDocument!==doc||!root.contains(anchor)||anchor===root||anchor===style||[...nodes.values()].some(e=>e.el.contains(anchor)))throw new TypeError('invalid tile anchor');if([...targets.values()].includes(anchor))throw new TypeError('duplicate tile anchor');targets.set(z.id,anchor);}
  const previous=revision,forward=previous>=0&&view.revision===previous+1,canMove=forward&&doAnimate&&animateOK(),before=new Map(),presented=new Set(presentedTileIds),excluded=new Set(presentedEventIds);if(!forward&&view.revision>previous)cancelAll();
  if(canMove)for(const [id,e] of nodes){cancel(id);before.set(id,e.el.getBoundingClientRect());}
  const live=new Set(zones.flatMap(z=>z.tiles.map(v=>v.id)));
  for(const [id,e] of nodes)if(!live.has(id))remove(id,e);
  for(const z of zones){const anchor=targets.get(z.id);let last=null;for(const v of z.tiles){let e=nodes.get(v.id);if(!e){e=make(v.id);nodes.set(v.id,e);}paint(e,v);if(last){if(last.nextElementSibling!==e.el)last.after(e.el);}else if(anchor.firstElementChild!==e.el)anchor.prepend(e.el);last=e.el;}}
  revision=view.revision;
  if(canMove)for(const [id,e] of nodes){if(presented.has(id)||event?.tileId===id&&excluded.has(event.id))continue;const a=before.get(id),b=e.el.getBoundingClientRect();if(a){const dx=a.left-b.left,dy=a.top-b.top;if(Math.abs(dx)+Math.abs(dy)>1)animate(id,e.el,[{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}]);}else if(event?.tileId===id&&event.kind==='draw')animate(id,e.el,[{opacity:0,transform:'translateY(-12px)'},{opacity:1,transform:'none'}]);}
  if(forward&&event&&typeof event.id==='string'&&event.id.length<=160&&['draw','discard','reveal','shuffle','place'].includes(event.kind)&&!seenEvents.has(event.id)){
   seenEvents.add(event.id);if(seenEvents.size>256)seenEvents.delete(seenEvents.values().next().value);
   if(event.kind==='shuffle'&&canMove){let i=0;for(const e of nodes.values())if(e.v.face==='back'&&i++<24)animate(e.v.id,e.el,[{transform:'translateX(0)'},{transform:'translateX('+((i%2?1:-1)*5)+'px)'},{transform:'none'}]);}
   if(doAnimate&&!doc.hidden&&!excluded.has(event.id))onImpact?.({id:event.id,kind:event.kind,tileId:typeof event.tileId==='string'&&live.has(event.tileId)?event.tileId:null});
  }
  return true;
 }
 return Object.freeze({setView,setMotion(value){enabled=value!==false;if(!enabled)cancelAll();},destroy(){if(dead)return;dead=true;cancelAll();doc.removeEventListener('visibilitychange',onVisibility);for(const [id,e] of nodes)remove(id,e);style.remove();seenEvents.clear();},stats:()=>({tiles:nodes.size,animations:animations.size,revision,closed:dead})});
}
