import {classifyViewport,measureAvailableRect,makeViewportSnapshot} from '../core/layout-geometry.js';
import {createViewport} from '../src/layout-viewport.js';
function runLayoutTests({classifyViewport,measureAvailableRect,makeViewportSnapshot,createViewport}){
  let count=0;
  const eq=(a,b,label)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+": "+JSON.stringify(a)+" != "+JSON.stringify(b));count++};
  for(const [w,h,p,mode] of [[360,640,"coarse","compact-portrait"],[379,640,"coarse","compact-portrait"],[380,640,"coarse","portrait"],[390,844,"coarse","portrait"],[767,900,"coarse","portrait"],[768,900,"coarse","tablet-portrait"],[800,1280,"coarse","tablet-portrait"],[640,360,"coarse","compact-landscape"],[844,390,"coarse","compact-landscape"],[699,560,"fine","compact-landscape"],[700,559,"fine","compact-landscape"],[700,560,"fine","tablet-landscape"],[1023,700,"fine","tablet-landscape"],[1024,699,"fine","tablet-landscape"],[1024,700,"fine","desktop"],[1280,800,"coarse","tablet-landscape"],[1439,800,"coarse","tablet-landscape"],[1440,800,"coarse","desktop"],[1919,1080,"fine","desktop"],[1920,1080,"fine","desktop-wide"],[2560,1440,"fine","desktop-wide"],[3840,2160,"fine","desktop-wide"],[3840,390,"fine","compact-landscape"],[800,800,"fine","tablet-portrait"]])eq(classifyViewport(w,h,p).mode,mode,`${w}x${h}/${p}`);
  for(const [w,h] of [[0,100],[100,0],[-1,100],[NaN,100],[Infinity,100]])eq(classifyViewport(w,h),null,"invalid");
  const box=(left,top,right,bottom)=>({left,top,right,bottom});
  eq(measureAvailableRect(box(10,20,800,1500),box(0,0,844,390),box(0,0,844,390)),{left:10,top:20,right:800,bottom:390,width:790,height:370},"long root clipped");
  eq(measureAvailableRect(box(20,10,800,390),box(0,0,844,390),box(20,10,824,380)),{left:20,top:10,right:800,bottom:380,width:780,height:370},"safe area once");
  eq(measureAvailableRect(box(0,0,844,1000),box(50,60,450,260),box(0,0,844,390),box(20,40,430,350)),{left:50,top:60,right:430,bottom:260,width:380,height:200},"visual and host");
  eq(measureAvailableRect(box(0,500,100,600),box(0,0,844,390)),null,"outside");
  const rect=measureAvailableRect(box(0,0,844,390),box(0,0,844,390));
  const a=makeViewportSnapshot(null,{rect,pointer:"coarse"}),b=makeViewportSnapshot(a,{rect,pointer:"coarse"});
  eq(a===b,true,"same identity");eq(a.revision,1,"initial revision");eq(Object.isFrozen(a)&&Object.isFrozen(a.rect)&&Object.isFrozen(a.safeArea),true,"immutable");
  eq(makeViewportSnapshot(a,null)===a,true,"zero retains");eq(makeViewportSnapshot(a,{rect,pointer:"fine"}).revision,2,"input change");
  class Target{constructor(){this.events=new Map()}addEventListener(t,f){if(!this.events.has(t))this.events.set(t,new Set());this.events.get(t).add(f)}removeEventListener(t,f){this.events.get(t)?.delete(f)}emit(t){for(const f of [...(this.events.get(t)??[])])f()}size(){return [...this.events.values()].reduce((n,s)=>n+s.size,0)}}
  const win=new Target(),doc=new Target(),vv=new Target();let rootRect=box(0,0,844,1200),hidden=false,rafId=0,callbacks=new Map(),disconnected=0,observeCallback;
  Object.assign(vv,{width:844,height:390,offsetLeft:0,offsetTop:0});
  const mq=new Map();
  Object.assign(win,{innerWidth:844,innerHeight:390,visualViewport:vv,matchMedia(q){const m=new Target();m.matches=q.includes("coarse");mq.set(q,m);return m},requestAnimationFrame(f){callbacks.set(++rafId,f);return rafId},cancelAnimationFrame(id){callbacks.delete(id)},getComputedStyle(){return {display:hidden?"none":"block"}},ResizeObserver:class{constructor(fn){observeCallback=fn}observe(){}disconnect(){disconnected++}}});
  const root={getBoundingClientRect:()=>rootRect,ownerDocument:doc,isConnected:true,getClientRects:()=>hidden?[]:[rootRect]};
  const flush=()=>{const c=[...callbacks.values()];callbacks.clear();for(const f of c)f()};
  const errors=[];const viewport=createViewport({root,win,doc,getSafeArea:()=>({left:20}),onError:e=>errors.push(e)});
  eq(viewport.getSnapshot().width,824,"initial root");eq(viewport.getSnapshot().height,390,"long root");
  let calls=0;const off=viewport.subscribe(()=>calls++);viewport.subscribe(()=>{throw Error("listener")});
  vv.height=240;vv.emit("resize");win.emit("resize");observeCallback();eq(callbacks.size,1,"coalesced");flush();eq(calls,1,"one event");eq(errors.length,1,"isolated");eq(viewport.getSnapshot().height,240,"keyboard/visual");
  win.emit("resize");flush();eq(calls,1,"dedupe");
  hidden=true;win.emit("resize");flush();eq(calls,1,"hidden retain");hidden=false;
  rootRect=box(0,0,390,844);win.innerWidth=390;win.innerHeight=844;vv.width=390;vv.height=844;win.emit("orientationchange");flush();eq(viewport.getSnapshot().mode,"compact-portrait","rotation");
  doc.fullscreenElement=root;doc.emit("fullscreenchange");flush();eq(viewport.getSnapshot().fullscreen,true,"fullscreen");
  mq.get("(pointer: coarse)").matches=false;mq.get("(pointer: fine)").matches=true;mq.get("(pointer: fine)").emit("change");flush();eq(viewport.getSnapshot().pointer,"fine","pointer");
  off();const saved=calls;win.emit("resize");viewport.dispose();viewport.dispose();eq(callbacks.size,0,"cancel frame");eq(disconnected,1,"observer disconnected");eq(win.size()+doc.size()+vv.size()+[...mq.values()].reduce((n,m)=>n+m.size(),0),0,"listeners removed");eq(calls,saved,"no later callbacks");
  return count;
}
console.log('LAYOUT VIEWPORT PASS:',runLayoutTests({classifyViewport,measureAvailableRect,makeViewportSnapshot,createViewport}),'assertions');
