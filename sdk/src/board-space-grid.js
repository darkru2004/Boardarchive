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
// Shared viewport for boards with their own artwork/geometry (rectangles, roads, overlapping cards).
// The game supplies its rendered SVG and world-space minimap cells; camera/input stay in the SDK.
function mountSvgBoard(container,{maxZoom=8,gestureEnabled=()=>true,onCamera=()=>{},onTap=()=>{}}={}){
 const stage=document.createElement('div');stage.className='bs-stage';container.append(stage);
 const surface=document.createElement('div');surface.className='bs-main';surface.tabIndex=0;surface.setAttribute('role','region');surface.setAttribute('aria-label','게임판. 이동, 핀치 확대, 방향키, 전체 보기');stage.append(surface);
 const mini=svg('svg',{class:'bs-mini',role:'button',tabindex:0,'aria-label':'미니맵'},stage),cells=svg('g',{},mini),view=svg('rect',{fill:'#f6e3a2','fill-opacity':.16,stroke:'#ffe3a2','stroke-width':2,'vector-effect':'non-scaling-stroke','pointer-events':'none'},mini);mini.style.display='none';
 const camera=S.createCamera({width:1,height:1,viewportWidth:1,viewportHeight:1,maxZoom,padding:0});
 const ab=new AbortController(),listen=(el,n,f,o={})=>el.addEventListener(n,f,{...o,signal:ab.signal});
 let board=null,dead=false,frame=0;
 const attr=(el,a)=>{for(const [k,v] of Object.entries(a))el.setAttribute(k,String(v));};
 function measure(){const r=surface.getBoundingClientRect(),c=camera.snapshot();if(r.width>0&&r.height>0&&(Math.abs(r.width-c.viewportWidth)>.01||Math.abs(r.height-c.viewportHeight)>.01))camera.resize(r.width,r.height);return r;}
 function paint(){if(dead||!board)return;measure();const c=camera.snapshot(),b=c.bounds,v=camera.visible(),x=Math.max(b.x,v.x1),y=Math.max(b.y,v.y1);attr(board,{viewBox:`${v.x1} ${v.y1} ${v.x2-v.x1} ${v.y2-v.y1}`});attr(view,{x,y,width:Math.max(0,Math.min(b.x+b.width,v.x2)-x),height:Math.max(0,Math.min(b.y+b.height,v.y2)-y)});mini.style.display=c.zoom<1.05?'none':'';onCamera(c);}
 function invalidate(){if(!frame&&!dead)frame=requestAnimationFrame(()=>{frame=0;paint();});}
 const enabled=()=>!dead&&!!board&&gestureEnabled();
 const inBounds=p=>{const b=camera.snapshot().bounds;return p.x>=b.x&&p.y>=b.y&&p.x<=b.x+b.width&&p.y<=b.y+b.height;};
 const hit=(p,r)=>p.x>=r.left&&p.x<=r.right&&p.y>=r.top&&p.y<=r.bottom;
 const gestures=S.bindGestures(surface,camera,{enabled,onChange:paint,onTap:p=>{const q=camera.screenToWorld(p.x,p.y);if(inBounds(q))onTap(q);}});
 function setBoard(next,bounds,items=[]){if(dead)return;const fit=!board||camera.snapshot().zoom<1.05;board=next;surface.replaceChildren(board);measure();camera.setBounds(bounds,{preserveScale:!fit});if(fit)camera.reset();attr(mini,{viewBox:`${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`});cells.replaceChildren();for(const p of items)svg('rect',{x:p.x,y:p.y,width:p.width,height:p.height,fill:p.color||'#729783',stroke:'#263b30','stroke-width':.7},cells);paint();}
 function setZoom(z){if(!enabled())return;measure();if(z<=1)camera.reset();else camera.zoomAt(z);paint();}
 function clientToWorld(p){if(!board||dead)return null;const r=measure();if(!hit(p,r)||mini.style.display!=='none'&&hit(p,mini.getBoundingClientRect()))return null;const q=camera.screenToWorld(p.x-r.left,p.y-r.top);return inBounds(q)?q:null;}
 function edgePan(p,dt){if(!board||dead||camera.snapshot().zoom<1.05)return;const r=measure();if(!hit(p,r)||mini.style.display!=='none'&&hit(p,mini.getBoundingClientRect()))return;const v=S.edgeVelocity({x:p.x-r.left,y:p.y-r.top},r.width,r.height);if(v.x||v.y){camera.pan(v.x*dt,v.y*dt);paint();}}
 listen(mini,'pointerdown',e=>{if(!enabled()||e.button>0)return;const m=mini.getScreenCTM();if(!m)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());camera.focus(p.x,p.y);paint();e.preventDefault();});
 listen(mini,'keydown',e=>{if(enabled()&&(e.key==='Enter'||e.key===' ')){e.preventDefault();setZoom(1);}});
 listen(surface,'keydown',e=>{if(!enabled())return;const keys={ArrowLeft:[45,0],ArrowRight:[-45,0],ArrowUp:[0,45],ArrowDown:[0,-45]};if(keys[e.key]){camera.pan(...keys[e.key]);paint();}else if(e.key==='+'||e.key==='=')setZoom(camera.snapshot().zoom*1.35);else if(e.key==='-')setZoom(camera.snapshot().zoom/1.35);else if(e.key==='Home')setZoom(1);else return;e.preventDefault();});
 const ro=new ResizeObserver(invalidate);ro.observe(surface);
 return {stage,surface,mini,camera,setBoard,setZoom,clientToWorld,edgePan,cancelGesture:gestures.cancel,destroy(){if(dead)return;dead=true;ab.abort();gestures.destroy();ro.disconnect();if(frame)cancelAnimationFrame(frame);stage.remove();}};
}

export {mountGrid,mountSvgBoard};
