/* Board Interaction v0.5 — camera, geometry and placement API. */
const BoardSpace = (function spaceFactory(){'use strict';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const finite=(...a)=>a.every(Number.isFinite);
function checkedBounds(b){if(!b||!finite(b.x,b.y,b.width,b.height)||b.width<=0||b.height<=0)throw RangeError('Invalid bounds');return {...b};}
function createCamera({width,height,bounds,viewportWidth,viewportHeight,maxZoom=8,padding=12,alignTop=()=>false}){
 let b=checkedBounds(bounds||{x:0,y:0,width,height}),vw=viewportWidth,vh=viewportHeight;
 if(!finite(vw,vh,maxZoom,padding)||vw<=0||vh<=0||maxZoom<1||padding<0)throw RangeError('Invalid viewport');
 let x=b.x+b.width/2,y=b.y+b.height/2,k=fit();
 function fit(){return Math.min(Math.max(1,vw-2*padding)/b.width,Math.max(1,vh-2*padding)/b.height);}
 function limit(){const sx=vw/(2*k),sy=vh/(2*k);x=sx>=b.width/2?b.x+b.width/2:clamp(x,b.x+sx,b.x+b.width-sx);y=sy>=b.height/2?(alignTop()?b.y+sy-padding/k:b.y+b.height/2):clamp(y,b.y+sy,b.y+b.height-sy);}
 function snap(){const z=k/fit();return {x,y,scale:k,zoom:z,level:z<1.55?0:z<2.6?1:2,viewportWidth:vw,viewportHeight:vh,bounds:{...b}};}
 function screenToWorld(px,py){return{x:x+(px-vw/2)/k,y:y+(py-vh/2)/k};}
 function worldToScreen(wx,wy){return{x:vw/2+(wx-x)*k,y:vh/2+(wy-y)*k};}
 function setScale(scale){k=clamp(scale,fit(),fit()*maxZoom);}
 function focus(wx,wy,z=k/fit()){if(!finite(wx,wy,z))return snap();x=wx;y=wy;setScale(z*fit());limit();return snap();}
 function zoomAt(z,px=vw/2,py=vh/2,fromX=px,fromY=py){if(!finite(z,px,py,fromX,fromY))return snap();let a=screenToWorld(fromX,fromY);setScale(z*fit());x=a.x-(px-vw/2)/k;y=a.y-(py-vh/2)/k;limit();return snap();}
 limit();
 return {snapshot:snap,screenToWorld,worldToScreen,focus,zoomAt,
 focusScale(wx,wy,scale){return focus(wx,wy,scale/fit());},
 pan(dx,dy){if(finite(dx,dy)){x-=dx/k;y-=dy/k;limit();}return snap();},
 reset(){return focus(b.x+b.width/2,b.y+b.height/2,1);},
 resize(w,h){if(finite(w,h)&&w>0&&h>0){const z=k/fit();vw=w;vh=h;setScale(fit()*z);limit();}return snap();},
 setBounds(next,{preserveScale=true}={}){const z=k/fit();b=checkedBounds(next);setScale(preserveScale?k:fit()*z);limit();return snap();},
 visible(){const a=screenToWorld(0,0),q=screenToWorld(vw,vh);return{x1:a.x,y1:a.y,x2:q.x,y2:q.y};},
 focusRect(r,pad=28){const q=checkedBounds(r),scale=Math.min(Math.max(1,vw-2*pad)/q.width,Math.max(1,vh-2*pad)/q.height);return focus(q.x+q.width/2,q.y+q.height/2,scale/fit());}
 };
}
function cellAt(p,{size=1,originX=0,originY=0}={}){if(!finite(p.x,p.y,size,originX,originY)||size<=0)throw RangeError('Invalid grid');return{x:Math.floor((p.x-originX)/size),y:Math.floor((p.y-originY)/size)};}
function transformCells(cells,rotation=0,flip=false){if(!Array.isArray(cells)||!cells.length||!Number.isInteger(rotation)||cells.some(c=>!Number.isInteger(c.x)||!Number.isInteger(c.y)))throw TypeError('Invalid tile');const r=((rotation%4)+4)%4;const out=cells.map(c=>{let x=flip?-c.x:c.x,y=c.y;for(let i=0;i<r;i++)[x,y]=[-y,x];return{...c,x,y};});const minX=Math.min(...out.map(c=>c.x)),minY=Math.min(...out.map(c=>c.y));return out.map(c=>({...c,x:c.x-minX,y:c.y-minY}));}
function tileAt(cells,anchor,rotation=0,flip=false){return transformCells(cells,rotation,flip).map(c=>({...c,x:c.x+anchor.x,y:c.y+anchor.y}));}
function cellBounds(cells,margin=0){if(!cells.length)return{x:-margin,y:-margin,width:1+2*margin,height:1+2*margin};const xs=cells.map(c=>c.x),ys=cells.map(c=>c.y),x=Math.min(...xs)-margin,y=Math.min(...ys)-margin;return{x,y,width:Math.max(...xs)-x+1+margin,height:Math.max(...ys)-y+1+margin};}
function edgeVelocity(p,w,h,margin=36,speed=380){const v=(n,m)=>n<margin?speed*clamp((margin-n)/margin,0,1):n>m-margin?-speed*clamp((n-m+margin)/margin,0,1):0;return{x:v(p.x,w),y:v(p.y,h)};}
function bindGestures(el,camera,{onChange=()=>{},onTap=()=>{},onManual=()=>{},enabled=()=>true,localPoint=null}={}){
 const ab=new AbortController(),ps=new Map();let gesture=null;const listen=(t,n,f,o={})=>t.addEventListener(n,f,{...o,signal:ab.signal});
 const local=e=>{if(localPoint)return localPoint(e);const r=el.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};};
 function pair(){const [a,b]=ps.values();return{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};}
 listen(el,'pointerdown',e=>{if(e.button!==0||ps.size>=2||!enabled()||(!ps.size&&e.isPrimary===false))return;onManual();const p=local(e);ps.set(e.pointerId,p);try{el.setPointerCapture(e.pointerId);}catch{}gesture=ps.size===1?{start:p,moved:false}:{moved:true};});
 function cancelGesture(){const ids=[...ps.keys()];ps.clear();gesture=null;for(const id of ids)try{el.releasePointerCapture(id);}catch{}}
 listen(el,'pointermove',e=>{if(!ps.has(e.pointerId))return;if(!enabled()){cancelGesture();return;}const p=local(e),old=ps.get(e.pointerId);if(ps.size===2){const a=pair();ps.set(e.pointerId,p);const b=pair();camera.zoomAt(camera.snapshot().zoom*b.d/a.d,b.x,b.y,a.x,a.y);gesture.moved=true;}else{ps.set(e.pointerId,p);if(gesture.moved||Math.hypot(p.x-gesture.start.x,p.y-gesture.start.y)>6){gesture.moved=true;camera.pan(p.x-old.x,p.y-old.y);}}onChange();});
 function end(e,cancel=false){if(!ps.has(e.pointerId))return;const p=local(e);ps.delete(e.pointerId);if(!ps.size){const tap=!cancel&&enabled()&&!gesture.moved;gesture=null;if(tap)onTap(p);}else gesture={start:[...ps.values()][0],moved:true};}
 listen(el,'pointerup',e=>end(e));listen(el,'pointercancel',e=>end(e,true));listen(el,'lostpointercapture',e=>end(e,true));
 listen(el,'wheel',e=>{if(!enabled())return;e.preventDefault();onManual();let p=local(e);camera.zoomAt(camera.snapshot().zoom*Math.exp(-e.deltaY*(e.deltaMode===1?.025:.0015)),p.x,p.y);onChange();},{passive:false});
 return {cancel:cancelGesture,destroy(){ab.abort();cancelGesture();}};
}
function createPlacement({validate,commit,onChange=()=>{}}){if(typeof validate!=='function'||typeof commit!=='function')throw TypeError('Missing adapter');let p=null,busy=false;
 function preview(){if(!p)return null;const proposal={id:p.id,anchor:{...p.anchor},rotation:p.rotation,flip:p.flip,cells:tileAt(p.cells,p.anchor,p.rotation,p.flip)};const v=validate(proposal);return{...proposal,valid:v===true||v?.ok===true,reason:typeof v==='object'&&v?.reason||''};}
 function notify(){const v=preview();onChange(v);return v;}
 return {preview,select(tile,anchor){if(busy)return null;if(!Number.isInteger(anchor?.x)||!Number.isInteger(anchor?.y))throw TypeError('Invalid anchor');transformCells(tile.cells);p={id:tile.id,cells:tile.cells.map(c=>({...c})),anchor:{...anchor},rotation:0,flip:false,canFlip:!!tile.canFlip};return notify();},move(x,y){if(p&&!busy&&Number.isInteger(x)&&Number.isInteger(y)){p.anchor={x,y};return notify();}return preview();},rotate(){if(p&&!busy){p.rotation=(p.rotation+1)%4;return notify();}return preview();},flip(){if(p?.canFlip&&!busy){p.flip=!p.flip;return notify();}return preview();},cancel(){if(!busy){p=null;notify();}},confirm(){if(busy||!p)return false;const v=preview();if(!v.valid){notify();return false;}busy=true;try{const accepted=commit(v);if(accepted!==true){notify();return false;}p=null;notify();return true;}finally{busy=false;}},refresh:notify};
}
return {createCamera,cellAt,transformCells,tileAt,cellBounds,edgeVelocity,bindGestures,createPlacement};
})();
export {BoardSpace};
export default BoardSpace;
