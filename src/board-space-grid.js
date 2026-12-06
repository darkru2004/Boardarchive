/* Board Interaction v0.5 — shared grid renderer, explicit commit. */
import {BoardSpace as S} from '../core/board-space.js';
import {BoardDrag} from './board-drag.js';
const NS='http://www.w3.org/2000/svg';let serial=0;
function svg(tag,a={},p){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))n.setAttribute(k,String(v));p?.append(n);return n;}

function mountGrid(container,{bounds,cellSize=48,adapter,onPreview=()=>{},onCamera=()=>{},minCellPixels=44,autoFocus=true,gestureEnabled=()=>true}){
 const id='bs-grid-'+(++serial),stage=document.createElement('div');stage.className='bs-stage';container.append(stage);
 const main=svg('svg',{class:'bs-main',tabindex:0,role:'region','aria-label':'게임판. 드래그 이동, 핀치 확대, 방향키로 선택 타일 이동'},stage);
 const world=svg('g',{},main),defs=svg('defs',{},world),pat=svg('pattern',{id,width:cellSize,height:cellSize,patternUnits:'userSpaceOnUse'},defs);
 svg('rect',{width:cellSize,height:cellSize,fill:'#303c36'},pat);svg('path',{d:`M${cellSize} 0H0V${cellSize}`,stroke:'#68776b','stroke-width':1,fill:'none'},pat);
 const bg=svg('rect',{fill:`url(#${id})`},world),tiles=svg('g',{},world),legalLayer=svg('g',{'pointer-events':'none','aria-hidden':'true'},world),ghost=svg('g',{'pointer-events':'none'},world);
 const mini=svg('svg',{class:'bs-mini',role:'button',tabindex:0,'aria-label':'미니맵'},stage),miniTiles=svg('g',{},mini),miniView=svg('rect',{fill:'#f6e3a2','fill-opacity':.16,stroke:'#ffe3a2','stroke-width':2,'vector-effect':'non-scaling-stroke'},mini);
 const toWorld=b=>({x:b.x*cellSize,y:b.y*cellSize,width:b.width*cellSize,height:b.height*cellSize});let gridBounds={...bounds},w=toWorld(bounds);
 const camera=S.createCamera({bounds:w,viewportWidth:Math.max(1,stage.clientWidth),viewportHeight:Math.max(1,stage.clientHeight),maxZoom:16,padding:12});
 const ab=new AbortController();const listen=(el,n,f,o={})=>el.addEventListener(n,f,{...o,signal:ab.signal});let data=[],frame=0,dead=false,dragMaster=null,dragBefore=null,boardRev=0,legalKey=null;
 const attrs=(el,a)=>{for(const [k,v] of Object.entries(a))el.setAttribute(k,String(v));};
 function renderCamera(){frame=0;if(dead)return;const c=camera.snapshot();attrs(main,{viewBox:`0 0 ${c.viewportWidth} ${c.viewportHeight}`});attrs(world,{transform:`translate(${c.viewportWidth/2-c.x*c.scale} ${c.viewportHeight/2-c.y*c.scale}) scale(${c.scale})`});const v=camera.visible(),x=Math.max(w.x,v.x1),y=Math.max(w.y,v.y1);attrs(miniView,{x,y,width:Math.max(0,Math.min(w.x+w.width,v.x2)-x),height:Math.max(0,Math.min(w.y+w.height,v.y2)-y)});mini.style.display=c.zoom<1.05?'none':'';onCamera(c);}
 function invalidate(){if(!frame&&!dead)frame=requestAnimationFrame(renderCamera);}
 function drawCell(p,parent,preview=false,valid=true){const x=p.x*cellSize,y=p.y*cellSize,s=cellSize;svg('rect',{x:x+1.5,y:y+1.5,width:s-3,height:s-3,rx:4,fill:preview?(p.color||'#76ab80'):(p.color||'#729783'),stroke:preview?(valid?'#aaf8bc':'#ff8980'):'#172720','stroke-width':preview?2.8:1.5,opacity:preview?.72:1,'stroke-dasharray':preview?'6 3':'none'},parent);if(p.label!=null){const t=svg('text',{x:x+s/2,y:y+s/2,'text-anchor':'middle','dominant-baseline':'central','font-size':s*.33,'font-weight':700,fill:'#fff','paint-order':'stroke',stroke:'#28332c','stroke-width':'1.5'},parent);t.textContent=p.label;}if(preview&&!valid)svg('path',{d:`M${x+7} ${y+7}L${x+s-7} ${y+s-7}M${x+s-7} ${y+7}L${x+7} ${y+s-7}`,stroke:'#ffb3a9','stroke-width':2.5,opacity:.8},parent);}
 function renderLegal(p){const key=p?JSON.stringify([boardRev,p.id,p.rotation,p.flip]):null;if(key===legalKey)return;legalKey=key;legalLayer.replaceChildren();if(!p||!adapter.targets)return;const candidates=adapter.targets(p)||[];const frag=document.createDocumentFragment();for(const a of candidates){if(!Number.isInteger(a.x)||!Number.isInteger(a.y))continue;svg('rect',{x:a.x*cellSize+4,y:a.y*cellSize+4,width:cellSize-8,height:cellSize-8,rx:5,fill:'#8ce9a5','fill-opacity':.11,stroke:'#a4e9b6','stroke-width':1.6,'stroke-dasharray':'4 3'},frag);}legalLayer.append(frag);}
 function renderPreview(p){renderLegal(p);ghost.replaceChildren();if(p)for(const c of p.cells)drawCell(c,ghost,true,p.valid);onPreview(p);}
 const placement=S.createPlacement({validate:p=>adapter.validate(p),commit:p=>adapter.commit(p),onChange:renderPreview});
 function setBoard(items,nextBounds=gridBounds,{preserveScale=true}={}){boardRev++;data=items;gridBounds={...nextBounds};w=toWorld(nextBounds);camera.setBounds(w,{preserveScale});attrs(bg,w);attrs(mini,{viewBox:`${w.x} ${w.y} ${w.width} ${w.height}`});tiles.replaceChildren();miniTiles.replaceChildren();for(const p of data){drawCell(p,tiles);svg('rect',{x:p.x*cellSize,y:p.y*cellSize,width:cellSize,height:cellSize,fill:p.color||'#729783',stroke:'#263b30','stroke-width':1},miniTiles);}placement.refresh();invalidate();}
 function select(tile,anchor){knownTiles.set(tile.id,tile);placement.select(tile,anchor);if(autoFocus){const c=camera.snapshot();camera.focusScale((anchor.x+.5)*cellSize,(anchor.y+.5)*cellSize,Math.max(c.scale,minCellPixels/cellSize));invalidate();}}
 function at(p){const q=camera.screenToWorld(p.x,p.y);return S.cellAt(q,{size:cellSize});}
 function local(e){const r=main.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
 function inside(p){const c=camera.snapshot();return p.x>=0&&p.y>=0&&p.x<c.viewportWidth&&p.y<c.viewportHeight;}
 const manualEnabled=()=>!dragMaster?.active&&gestureEnabled();
 const gestures=S.bindGestures(main,camera,{enabled:manualEnabled,onChange:invalidate,onTap:p=>{const q=at(p);if(placement.preview())placement.move(q.x,q.y);else adapter.inspect?.(q);}});
 function zoomBy(f){camera.zoomAt(camera.snapshot().zoom*f);invalidate();}function reset(){camera.reset();invalidate();}
 function focusPlacement(){const p=placement.preview();if(!p)return;const b=S.cellBounds(p.cells,1);camera.focusRect(toWorld(b));invalidate();}
 listen(main,'keydown',e=>{if(!manualEnabled())return;const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},p=placement.preview();if(arrows[e.key]){const [x,y]=arrows[e.key];if(p)placement.move(p.anchor.x+x,p.anchor.y+y);else camera.pan(-x*45,-y*45);invalidate();}else if(e.key==='Enter')placement.confirm();else if(e.key==='Escape')placement.cancel();else if(e.key.toLowerCase()==='r')placement.rotate();else if(e.key.toLowerCase()==='f')placement.flip();else if(e.key==='+'||e.key==='=')zoomBy(1.35);else if(e.key==='-')zoomBy(1/1.35);else if(e.key==='Home')reset();else return;e.preventDefault();});
 listen(mini,'pointerdown',e=>{if(!manualEnabled())return;const m=mini.getScreenCTM();if(!m)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());camera.focus(p.x,p.y);invalidate();});listen(mini,'keydown',e=>{if(!manualEnabled())return;if(e.key==='Enter'||e.key===' '){e.preventDefault();reset();}});
 function bindTray(el,getTile,getAnchor,options={}){
  dragMaster?.destroy();
  dragMaster=BoardDrag.mount(el,{selector:'button[data-id]',enabled:()=>adapter.enabled?.()??true,revision:()=>adapter.revision?.()??boardRev,anchor:'center',touchLift:options.touchLift??34,hitPoint:options.hitPoint,presentation:options.presentation,feedback:options.feedback,controlSelector:options.controlSelector,
   source:(node,e)=>getTile(e),tap:t=>select(t,getAnchor(t)),
   begin(t){dragBefore=placement.preview();select(t,getAnchor(t));return true;},
   ghost(t){const p=placement.preview();if(!p)return null;const b=S.cellBounds(p.cells);const g=svg('svg',{viewBox:`0 0 ${b.width*cellSize} ${b.height*cellSize}`,width:'100%',height:'100%'});for(const c of p.cells)drawCell({...c,x:c.x-b.x,y:c.y-b.y},g);return g;},
   ghostSize(){const p=placement.preview(),c=camera.snapshot();if(!p)return null;const b=S.cellBounds(p.cells);return {width:b.width*cellSize*c.scale,height:b.height*cellSize*c.scale};},
   target(p){const q=local({clientX:p.x,clientY:p.y});if(!inside(q))return null;const w=camera.screenToWorld(q.x,q.y),v=placement.preview();if(!v)return null;const b=S.cellBounds(v.cells);return {id:'cell',x:Math.round(w.x/cellSize-b.width/2),y:Math.round(w.y/cellSize-b.height/2)};},
   transform(t,key){if(key==='r')placement.rotate();else if(key==='f')placement.flip();},
   key:t=>t.x+','+t.y,
   validate(t,a){const p=placement.preview();if(!p)return false;return adapter.validate({...p,anchor:{x:a.x,y:a.y},cells:S.tileAt(t.cells,a,p.rotation,p.flip)});},
   preview(t,a){if(a)placement.move(a.x,a.y);},
   commit(t,a){placement.move(a.x,a.y);return true;},
   autoPan(t,p,dt){const q=local({clientX:p.x,clientY:p.y});if(!inside(q))return;const c=camera.snapshot(),v=S.edgeVelocity(q,c.viewportWidth,c.viewportHeight);if(v.x||v.y){camera.pan(v.x*dt,v.y*dt);invalidate();}},
   end(t,res){if(!res.ok){placement.cancel();if(dragBefore&&res.reason!=='stale'&&res.reason!=='destroy'){const old=dragBefore;const original=old.id===t.id?t:knownTiles.get(old.id);if(original){placement.select(original,old.anchor);for(let i=0;i<old.rotation;i++)placement.rotate();if(old.flip)placement.flip();}}}dragBefore=null;}
  });
 }
 const knownTiles=new Map();
 const ro=new ResizeObserver(()=>{if(stage.clientWidth&&stage.clientHeight){camera.resize(stage.clientWidth,stage.clientHeight);invalidate();}});ro.observe(stage);setBoard([],bounds,{preserveScale:false});
 return{stage,main,placement,camera,setBoard,select,bindTray,transformDrag:key=>dragMaster?.transform(key)??false,zoomBy,reset,focusPlacement,move(dx,dy){const p=placement.preview();if(p)placement.move(p.anchor.x+dx,p.anchor.y+dy);},destroy(){dead=true;ab.abort();gestures.destroy();ro.disconnect();if(frame)cancelAnimationFrame(frame);dragMaster?.destroy();stage.remove();}};
}
export {mountGrid};
