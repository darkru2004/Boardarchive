import {createCamera,hitCandidates} from '../core/board-map-camera.js';
const NS='http://www.w3.org/2000/svg';
const el=(tag,attrs={},parent)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));parent?.append(n);return n;};
const html=(tag,cls,parent,text)=>{const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;parent?.append(n);return n;};
const pathOf=pts=>pts.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');
const finite=p=>Number.isFinite(p.x)&&Number.isFinite(p.y);
const colors={route:'#68776e',node:'#e8e4d2',token:'#b05c40',detail:'#e8c46b'};
export function mountBoardMap(container, options){
  const {width,height,maxZoom=5,onSelect=()=>{},onCamera=()=>{},autoFocus=true,background=null}=options;
  if(!container||!(width>0&&height>0&&Number.isFinite(width)&&Number.isFinite(height)))throw new TypeError('Invalid board map');
  const root=html('section','ba-map',container);
  const style=html('style','',root);
  style.textContent='.ba-map{position:relative;display:flex;flex-direction:column;isolation:isolate;min-width:0;height:100%;min-height:160px;font-family:var(--fk, sans-serif);color:var(--text,#e6e4dc)}.ba-map .ba-map-stage{position:relative;flex:1;min-height:0;overflow:hidden;background:#242d2b;border-radius:10px;touch-action:none;overscroll-behavior:contain}.ba-map .ba-map-main{display:block;width:100%;height:100%;touch-action:none;user-select:none;outline-offset:-3px}.ba-map .ba-map-controls{position:absolute;right:8px;bottom:8px;display:grid;gap:5px}.ba-map button{font:inherit;color:inherit;background:#27332f;border:1px solid #849088;border-radius:7px;min-width:44px;min-height:44px;cursor:pointer;touch-action:manipulation}.ba-map button:focus-visible{outline:2px solid #e8c46b}.ba-map .ba-map-mini{position:absolute;right:8px;top:8px;width:112px;height:76px;background:#e2dfca;border:1px solid #718076;border-radius:6px;touch-action:none;cursor:pointer}.ba-map .ba-map-mini[hidden]{display:none}.ba-map .ba-map-status{font-size:12px;padding:4px 6px;min-height:18px}.ba-map .ba-map-choices{position:absolute;left:8px;right:62px;bottom:8px;display:flex;flex-wrap:wrap;gap:5px;padding:6px;background:#27332f;border-radius:8px;max-height:45%;overflow:auto}.ba-map .ba-map-choices[hidden]{display:none}.ba-map .ba-map-choices button{padding:5px 10px}.ba-map .ba-map-label{paint-order:stroke;stroke:#f4efd9;stroke-width:3px;stroke-linejoin:round;fill:#222;pointer-events:none}.ba-map svg{font-family:inherit}';
  const stage=html('div','ba-map-stage',root);
  const svg=el('svg',{class:'ba-map-main',tabindex:0,role:'region','aria-label':'게임판: 드래그 이동, 두 손가락 확대, + - 키 확대 축소, Home 전체 보기'},stage);
  const world=el('g',{},svg);
  el('rect',{width,height,fill:'#c9cfb3',rx:4},world);
  if(background)el('image',{href:background,width,height,preserveAspectRatio:'none'},world);
  const routeLayer=el('g',{},world),markerLayer=el('g',{},world),labelLayer=el('g',{},world);
  const mini=el('svg',{class:'ba-map-mini',viewBox:'0 0 '+width+' '+height,role:'img','aria-label':'미니맵'},stage);
  el('rect',{width,height,fill:'#e2dfca'},mini);
  const miniContent=el('g',{},mini),miniView=el('rect',{fill:'#fff','fill-opacity':.16,stroke:'#9c422b','stroke-width':2,'vector-effect':'non-scaling-stroke','pointer-events':'none'},mini);
  const controls=html('div','ba-map-controls',stage),choices=html('div','ba-map-choices',stage);
  choices.hidden=true;
  const status=html('div','ba-map-status',root);status.setAttribute('aria-live','polite');
  const camera=createCamera({width,height,viewportWidth:Math.max(1,stage.clientWidth),viewportHeight:Math.max(1,stage.clientHeight),maxZoom});
  let data=[],entries=[],selected=null,filter=()=>true,destroyed=false,frame=0,animation=0,lastStatus='',gesture=null,followId=null;
  const pointers=new Map(),abort=new AbortController();
  const listen=(target,type,fn,opts={})=>target.addEventListener(type,fn,{...opts,signal:abort.signal});
  const allowed=d=>!d.hidden&&filter(d);
  function update(){
    frame=0;if(destroyed)return;
    const s=camera.snapshot(),k=s.scale;
    svg.setAttribute('viewBox','0 0 '+s.viewportWidth+' '+s.viewportHeight);
    world.setAttribute('transform','translate('+(s.viewportWidth/2-s.x*k)+' '+(s.viewportHeight/2-s.y*k)+') scale('+k+')');
    const occupied=[];
    for(const e of entries){
      const d=e.data,visible=allowed(d)&&s.level>=(d.minLevel??0);
      e.shape.style.display=visible?'':'none';if(e.mini)e.mini.style.display=allowed(d)?'':'none';
      if(e.marker)e.shape.setAttribute('transform','translate('+d.x+' '+d.y+') scale('+(1/k)+')');
      e.highlight?.setAttribute('opacity',d.id===selected?'1':'0');
      if(e.label){
        const p=camera.worldToScreen(e.labelX,e.labelY);
        const show=visible&&(d.id===selected||s.level>=(d.labelLevel??1));
        const box={x:p.x-((d.label?.length??0)*7+12)/2,y:p.y-19,w:(d.label?.length??0)*7+12,h:15};
        const overlap=occupied.some(b=>box.x<b.x+b.w&&box.x+box.w>b.x&&box.y<b.y+b.h&&box.y+box.h>b.y);
        const within=box.x>=0&&box.y>=0&&box.x+box.w<=s.viewportWidth&&box.y+box.h<=s.viewportHeight;
        const draw=show&&within&&(!overlap||d.id===selected);
        e.label.style.display=draw?'':'none';if(draw)occupied.push(box);
        e.label.setAttribute('transform','translate('+e.labelX+' '+e.labelY+') scale('+(1/k)+')');
      }
    }
    const v=camera.visible(),x=Math.max(0,v.x1),y=Math.max(0,v.y1);
    for(const [key,value] of Object.entries({x,y,width:Math.max(0,Math.min(width,v.x2)-x),height:Math.max(0,Math.min(height,v.y2)-y)}))miniView.setAttribute(key,value);
    mini.style.display=s.zoom>1.05?'':'none';
    const msg=['전체 보기','지역 확대','정밀 조작'][s.level]+' · '+Math.round(s.zoom*100)+'%';
    if(msg!==lastStatus){status.textContent=msg;lastStatus=msg;}
    onCamera(s);
  }
  function invalidate(){if(!frame&&!destroyed)frame=requestAnimationFrame(update);}
  function cancelMotion(){if(animation)cancelAnimationFrame(animation);animation=0;}
  function manual(){cancelMotion();followId=null;choices.hidden=true;}
  function focus(x,y,zoom=2.7,animate=true){
    cancelMotion();
    const start=camera.snapshot(),reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if(!animate||reduce){camera.focus(x,y,zoom);invalidate();return;}
    const t0=performance.now();
    function step(t){if(destroyed)return;const f=Math.min(1,(t-t0)/220),a=1-Math.pow(1-f,3);
      camera.focus(start.x+(x-start.x)*a,start.y+(y-start.y)*a,start.zoom+(zoom-start.zoom)*a);invalidate();
      animation=f<1?requestAnimationFrame(step):0;}
    animation=requestAnimationFrame(step);
  }
  function anchor(d){if(d.points?.length){const p=d.points;const a=p[Math.floor((p.length-1)/2)],b=p[Math.ceil((p.length-1)/2)];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};}return d;}
  function choose(d,{zoom=autoFocus,notify=true}={}){
    if(!d||!allowed(d)||d.disabled)return false;
    selected=d.id;choices.hidden=true;invalidate();
    if(zoom){const p=anchor(d);focus(p.x,p.y,Math.max(camera.snapshot().zoom,2.3));}
    if(notify)onSelect(d.id,d);return true;
  }
  function setData(items){
    if(!Array.isArray(items))throw new TypeError('Map items must be an array');
    const ids=new Set();
    for(const d of items){if(!d||typeof d.id!=='string'||!d.id||ids.has(d.id)||(!finite(d)&&!(d.points?.length>=2&&d.points.every(finite))))throw new TypeError('Invalid or duplicate map item');ids.add(d.id);}
    data=items.map(d=>({...d,points:d.points?.map(p=>({...p}))}));
    if(!ids.has(selected))selected=null;if(!ids.has(followId))followId=null;
    routeLayer.replaceChildren();markerLayer.replaceChildren();labelLayer.replaceChildren();miniContent.replaceChildren();choices.hidden=true;entries=[];
    for(const d of data){
      const color=d.color||colors[d.kind]||colors.node;
      let shape,highlight,marker=false,miniShape;
      const p=anchor(d);
      if(d.points?.length>=2){
        shape=el('g',{},routeLayer);const path=pathOf(d.points);
        highlight=el('path',{d:path,fill:'none',stroke:'#fff2a6','stroke-width':(d.strokeWidth??5)+6,'stroke-linecap':'round','vector-effect':'non-scaling-stroke',opacity:0},shape);
        el('path',{d:path,fill:'none',stroke:'#eee8d4','stroke-width':(d.strokeWidth??5)+2,'stroke-linecap':'round','vector-effect':'non-scaling-stroke'},shape);
        el('path',{d:path,fill:'none',stroke:color,'stroke-width':d.strokeWidth??5,'stroke-linecap':'round','stroke-dasharray':d.dash||'none','vector-effect':'non-scaling-stroke'},shape);
        miniShape=el('path',{d:path,stroke:color,fill:'none','stroke-width':1.3,'vector-effect':'non-scaling-stroke'},miniContent);
      }else{
        marker=true;shape=el('g',{},markerLayer);const r=d.radius??(d.kind==='token'?10:6);
        highlight=el('circle',{r:r+4,fill:'#fff2a6',opacity:0},shape);
        el('circle',{r,fill:color,stroke:'#37483e','stroke-width':1.5},shape);
        if(d.glyph){const t=el('text',{'text-anchor':'middle','dominant-baseline':'central','font-size':12,fill:d.glyphColor||'#fff'},shape);t.textContent=d.glyph;}
        miniShape=el('circle',{cx:d.x,cy:d.y,r:Math.max(width,height)/180,fill:color},miniContent);
      }
      let label=null;if(d.label){label=el('g',{},labelLayer);const t=el('text',{class:'ba-map-label',y:-11,'text-anchor':'middle','font-size':12},label);t.textContent=d.label;}
      entries.push({data:d,shape,highlight,marker,mini:miniShape,label,labelX:p.x,labelY:p.y});
    }
    if(followId){const p=anchor(data.find(d=>d.id===followId));camera.focus(p.x,p.y);}
    invalidate();
  }
  const local=e=>{const r=svg.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
  function pair(){const [a,b]=Array.from(pointers.values());return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};}
  function tap(p){
    const s=camera.snapshot(),c=hitCandidates(data.filter(d=>allowed(d)&&s.level>=(d.minLevel??0)),camera.screenToWorld(p.x,p.y),s.scale);
    if(!c.length){selected=null;choices.hidden=true;invalidate();return;}
    if(c.length===1){choose(c[0]);return;}
    choices.replaceChildren();choices.hidden=false;
    for(const d of c){const b=html('button','',choices,d.label||d.id);b.type='button';b.onclick=()=>choose(d);}
    const cancel=html('button','',choices,'취소');cancel.type='button';cancel.onclick=()=>{choices.hidden=true;};
  }
  listen(svg,'pointerdown',e=>{if(e.button!==0||pointers.size>=2)return;manual();const p=local(e);pointers.set(e.pointerId,p);svg.setPointerCapture(e.pointerId);
    if(pointers.size===1)gesture={start:p,moved:false};else gesture={moved:true};});
  listen(svg,'pointermove',e=>{
    if(!pointers.has(e.pointerId))return;const p=local(e),old=pointers.get(e.pointerId);
    if(pointers.size===2){const a=pair();pointers.set(e.pointerId,p);const b=pair();camera.zoomAt(camera.snapshot().zoom*b.d/a.d,b.x,b.y,a.x,a.y);gesture.moved=true;}
    else{pointers.set(e.pointerId,p);if(gesture.moved||Math.hypot(p.x-gesture.start.x,p.y-gesture.start.y)>6){gesture.moved=true;camera.pan(p.x-old.x,p.y-old.y);}}
    invalidate();
  });
  function end(e,cancel=false){if(!pointers.has(e.pointerId))return;const p=local(e);pointers.delete(e.pointerId);
    if(!pointers.size){if(!cancel&&!gesture.moved)tap(p);gesture=null;}
    else gesture={start:Array.from(pointers.values())[0],moved:true};}
  listen(svg,'pointerup',e=>end(e));listen(svg,'pointercancel',e=>end(e,true));listen(svg,'lostpointercapture',e=>end(e,true));
  listen(svg,'wheel',e=>{e.preventDefault();manual();const p=local(e);camera.zoomAt(camera.snapshot().zoom*Math.exp(-e.deltaY*(e.deltaMode===1?.025:.0015)),p.x,p.y);invalidate();},{passive:false});
  function zoomBy(f){manual();camera.zoomAt(camera.snapshot().zoom*f);invalidate();}
  function reset(){manual();camera.reset();selected=null;invalidate();}
  function button(text,label,fn){const b=html('button','',controls,text);b.type='button';b.setAttribute('aria-label',label);listen(b,'click',fn);return b;}
  button('+','확대',()=>zoomBy(1.35));button('−','축소',()=>zoomBy(1/1.35));button('⌂','전체 지도',reset);
  listen(svg,'keydown',e=>{const keys={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]};
    if(keys[e.key]){manual();camera.pan(...keys[e.key]);invalidate();}else if(e.key==='+'||e.key==='=')zoomBy(1.35);else if(e.key==='-')zoomBy(1/1.35);else if(e.key==='Home')reset();else return;e.preventDefault();});
  listen(mini,'pointerdown',e=>{manual();const m=mini.getScreenCTM();if(!m)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());camera.focus(p.x,p.y);invalidate();});
  const ro=new ResizeObserver(()=>{const w=stage.clientWidth,h=stage.clientHeight;if(w&&h){camera.resize(w,h);invalidate();}});ro.observe(stage);
  setData(options.items||[]);
  return {root,setData,reset,focus,select(id,opts){return choose(data.find(d=>d.id===id),opts);},
    setFilter(fn){filter=typeof fn==='function'?fn:()=>true;choices.hidden=true;if(!data.some(d=>d.id===selected&&allowed(d)))selected=null;invalidate();},
    follow(id){const d=data.find(d=>d.id===id);if(!d)return false;followId=id;const p=anchor(d);focus(p.x,p.y,Math.max(2.3,camera.snapshot().zoom));return true;},
    stopFollowing(){followId=null;cancelMotion();},getCamera:camera.snapshot,
    destroy(){destroyed=true;abort.abort();ro.disconnect();cancelMotion();if(frame)cancelAnimationFrame(frame);pointers.clear();root.remove();}
  };
}
