import assert from 'node:assert/strict';
import {BoardSpace as S} from '../sdk/core/board-space.js';
import {BoardSlide as L} from '../sdk/core/board-slide.js';
import {BoardDrag as D} from '../sdk/src/board-drag.js';
import {hitCandidates} from '../sdk/src/board-space-map.js';
import {mountGrid} from '../sdk/src/board-space-grid.js';
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++},ok=x=>{assert.ok(x);n++},near=(a,b)=>ok(Math.abs(a-b)<1e-8);
for(const [w,h] of [[360,410],[390,480],[1280,800],[1920,1080],[3840,2160]]){
 const c=S.createCamera({bounds:{x:-480,y:-480,width:960,height:960},viewportWidth:w,viewportHeight:h,maxZoom:16});
 for(const z of [1,2,4,8]){c.focus(0,0,z);let p=c.worldToScreen(-15,25),q=c.screenToWorld(p.x,p.y);near(q.x,-15);near(q.y,25)}
 c.focus(0,0,4);let p=c.screenToWorld(w/2+5,h/2+10);c.zoomAt(5,w/2+15,h/2+20,w/2+5,h/2+10);let q=c.screenToWorld(w/2+15,h/2+20);near(p.x,q.x);near(p.y,q.y);let old=c.snapshot();
 c.setBounds({x:-960,y:-960,width:1920,height:1920});near(c.snapshot().scale,old.scale);near(c.snapshot().x,old.x);near(c.snapshot().y,old.y);c.pan(1e6,1e6);ok(c.visible().x1>=-960-1e-8);c.reset();near(c.snapshot().zoom,1);
}
eq(S.cellAt({x:-.01,y:-48},{size:48}),{x:-1,y:-1});eq(S.cellAt({x:47.99,y:48},{size:48}),{x:0,y:1});eq(S.cellAt({x:11,y:21},{size:10,originX:10,originY:20}),{x:0,y:0});
const shape=[{x:0,y:0,label:'a'},{x:0,y:1,label:'b'},{x:1,y:1,label:'c'}];eq(S.transformCells(shape,4),shape);eq(S.transformCells(S.transformCells(shape,0,true),0,true),shape);eq(S.transformCells(shape,1),[{x:1,y:0,label:'a'},{x:0,y:0,label:'b'},{x:0,y:1,label:'c'}]);eq(S.cellBounds([{x:-2,y:3},{x:5,y:1}],2),{x:-4,y:-1,width:12,height:7});eq(S.edgeVelocity({x:50,y:50},100,100),{x:0,y:0});ok(S.edgeVelocity({x:1,y:99},100,100).x>0);ok(S.edgeVelocity({x:1,y:99},100,100).y<0);
let commits=0,allow=true,accepted=true;const p=S.createPlacement({validate:v=>allow&&v.cells.every(c=>c.x>=0),commit:()=>{commits++;return accepted}});p.select({id:'test',cells:shape,canFlip:false},{x:0,y:0});eq(p.flip().flip,false);p.move(-1,0);eq(p.confirm(),false);eq(commits,0);p.move(1,0);allow=false;eq(p.confirm(),false);eq(commits,0);allow=true;accepted=false;eq(p.confirm(),false);eq(commits,1);ok(p.preview()!=null);accepted=true;eq(p.confirm(),true);eq(p.preview(),null);eq(p.confirm(),false);eq(commits,2);p.select({id:'test',cells:shape,canFlip:true},{x:0,y:0});eq(p.flip().flip,true);p.cancel();eq(p.preview(),null);
const r={left:0,top:0,right:100,bottom:100};eq(D.inside({x:0,y:100},r),true);eq(D.inside({x:-1,y:10},r),false);eq(D.edge({x:50,y:50},r),{x:0,y:0});eq(D.edge({x:0,y:100},r),{x:-480,y:480});eq(D.edge({x:-1,y:50},r),{x:0,y:0});eq(D.nearest({x:0,y:0},[],3),null);eq(D.nearest({x:0,y:0},[{x:5,y:0}],3),null);eq(D.nearest({x:0,y:0},[{x:3,y:0,id:1},{x:2,y:0,id:2}],3).id,2);eq(D.nearest({x:0,y:0},[{x:3,y:0,id:1},{x:0,y:3,id:2}],3).id,1);
for(const [w,h] of [[7,7],[3,5],[1,1]]){
 const b=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>x+':'+y));const before=JSON.stringify(b);
 for(const e of L.entries(b)){
  const q=L.geometry(b,e),first=q.at(0),last=q.at(q.n-1),p=L.plan({board:b,spare:'new',entry:e,pieces:[{id:'x',...last},{id:'y',...first}]});
  ok(p.ok);eq(p.board[first.y][first.x],'new');eq(p.spare,b[last.y][last.x]);eq(p.pieces[0],{id:'x',...first});eq(p.moves.length,q.n+1);eq(p.reverse,L.opposite(e));eq(JSON.stringify(b),before);
  for(let i=1;i<q.n;i++){const a=q.at(i),z=q.at(i-1);eq(p.board[a.y][a.x],b[z.y][z.x]);}
  const undo=L.plan({board:p.board,spare:p.spare,entry:p.reverse,pieces:p.pieces});eq(undo.board,b);eq(undo.spare,'new');eq(undo.pieces,[{id:'x',...last},{id:'y',...first}]);const c=L.plan({board:b,entry:e,mode:'cycle'});eq(c.board[first.y][first.x],b[last.y][last.x]);eq(c.spare,undefined);
  eq(L.plan({board:b,spare:'new',entry:e,pieces:[{id:'x',...last}],piecePolicy:'block'}).ok,false);eq(L.plan({board:b,spare:'new',entry:e,pieces:[{id:'x',...last}],piecePolicy:'eject'}).pieces,[]);
 }
}
for(let m=0;m<16;m++){eq(L.rotateMask(m,4),m);eq(L.rotateMask(L.rotateMask(m),-1),m);}
eq(L.reachable([[{mask:2},{mask:8}]],{x:0,y:0}),[{x:0,y:0},{x:1,y:0}]);eq(L.reachable([[{mask:2},{mask:2}]],{x:0,y:0}),[{x:0,y:0}]);assert.throws(()=>L.plan({board:[[0]],spare:1,entry:{side:'left',index:1}}));n++;assert.throws(()=>L.plan({board:[[0],[0,1]],spare:1,entry:{side:'left',index:0}}));n++;
let progress=[],done=0;L.animate({reduced:true,draw:t=>progress.push(t),done:()=>done++});eq(progress,[1]);eq(done,1);let callbacks=new Map(),id=0;const win={requestAnimationFrame(fn){callbacks.set(++id,fn);return id},cancelAnimationFrame(i){callbacks.delete(i)}};let a=L.animate({win,draw:t=>progress.push(t),done:()=>done++});a.cancel();eq(callbacks.size,0);eq(done,1);
eq(hitCandidates([{id:'a',points:[{x:0,y:0},{x:10,y:0}]},{id:'b',x:5,y:0,disabled:true}],{x:5,y:1},2,4).map(x=>x.id),['a']);eq(typeof mountGrid,'function');

 // The optional pointer enhancement must not break click-only / detached documents.
 {
  let sideEffects=0;
  const adapter={source:()=>{sideEffects++;},target:()=>{sideEffects++;},validate:()=>{sideEffects++;},commit:()=>{sideEffects++;}};
  for(const root of [{},{ownerDocument:{defaultView:null}}]){
   const h=D.mount(root,adapter);
   eq(h.active,false);eq(h.dragging,false);eq(h.pending,false);eq(h.needsSync,false);
   eq(h.transform('r'),false);h.cancel();h.refresh();h.reconcile();h.destroy();h.destroy();
   eq(sideEffects,0);
  }
  assert.throws(()=>D.mount({},{}),/Missing drag adapter/);n++;
 }
 // Deterministic DOM/RAF harness; not a physical touch test.
 function dragHarness({autoPan=false,reduced=false,commit=()=>true}={}){
  const callbacks=new Map(),events=[],moves=[],hits=[];let frame=0,now=1000;
  class Node {
   constructor(){this.listeners=new Map();this.style={};this.classList={add(){},remove(){}};this.isConnected=true;this.children=[];}
   addEventListener(k,fn){const a=this.listeners.get(k)||[];a.push(fn);this.listeners.set(k,a);}
   emit(k,e={}){const ev={target:this,button:0,pointerId:1,isPrimary:true,pointerType:'mouse',clientX:0,clientY:0,detail:1,cancelable:true,preventDefault(){},stopImmediatePropagation(){},...e};for(const fn of this.listeners.get(k)||[])fn(ev);}
   setAttribute(){} removeAttribute(){} getAttribute(){return null} focus(){} setPointerCapture(){} releasePointerCapture(){} hasPointerCapture(){return false}
   getBoundingClientRect(){return {left:0,top:0,right:40,bottom:40,width:40,height:40}}
   append(n){this.children.push(n);n.isConnected=true;} remove(){this.isConnected=false;} contains(n){return n===this||this.children.includes(n);}
   closest(s){return s==='[data-drag]'&&this.dragSource?this:s==='[data-rotate]'&&this.control?this:null}
   cloneNode(){return new Node();} querySelectorAll(){return [];}
  }
  const win=new Node(),doc=new Node(),root=new Node(),source=new Node(),rotate=new Node();
  source.dragSource=true;rotate.control=true;root.append(source);root.append(rotate);root.ownerDocument=doc;doc.defaultView=win;doc.body=new Node();doc.createElement=()=>new Node();doc.hidden=false;
  win.performance={now:()=>now};win.matchMedia=()=>({matches:reduced});win.requestAnimationFrame=fn=>{callbacks.set(++frame,fn);return frame};win.cancelAnimationFrame=id=>callbacks.delete(id);
  win.setTimeout=setTimeout;win.clearTimeout=clearTimeout;
  let revision=0;
  const drag=D.mount(root,{selector:'[data-drag]',controlSelector:'[data-rotate]',revision:()=>revision,source:()=>({id:1,rot:0}),target:p=>{hits.push(p);return {id:p.x>=20?1:0}},validate:(s,t)=>t.id===1,targets:()=>[{id:1}],ghost:()=>new Node(),touchLift:10,
   hitPoint:p=>({x:p.x+5,y:p.y+3}),presentation:()=>({scale:1.1,tilt:4}),transform:s=>{s.rot++;},feedback:(type)=>events.push(type),
   commit:(s,t)=>{moves.push([s.rot,t.id]);return commit(s,t)},autoPan:autoPan?()=>{}:undefined});
  const step=()=>{now+=16;const batch=[...callbacks];callbacks.clear();for(const [,fn] of batch)fn(now);};
  const down=(type='mouse')=>root.emit('pointerdown',{target:source,pointerType:type,clientX:4,clientY:4});
  const move=(x=30,y=30)=>win.emit('pointermove',{target:source,clientX:x,clientY:y});
  const up=(x=30,y=30)=>win.emit('pointerup',{target:source,clientX:x,clientY:y});
  return {drag,root,source,rotate,win,doc,events,moves,hits,callbacks,step,down,move,up,rev:()=>++revision};
 }
 {
  const h=dragHarness();h.down('touch');h.move();eq(h.callbacks.size,1);h.step();eq(h.callbacks.size,0);eq(h.hits.at(-1),{x:35,y:23});
  h.win.emit('pointerdown',{target:h.rotate,pointerId:2,isPrimary:false});ok(h.drag.dragging);eq(h.drag.transform('r'),true);eq(h.drag.transform('x'),false);
  const ghost=h.doc.body.children.at(-1);ok(ghost.style.transform.includes('rotate(4deg)'));h.move(32,40);eq(h.callbacks.size,1);h.step();h.up();h.up();
  eq(h.moves,[[1,1]]);eq(h.events,['pickup','transform','accepted']);eq(h.callbacks.size,0);h.drag.destroy();
 }
 {
  const h=dragHarness({autoPan:true,reduced:true});h.down();h.move();h.step();eq(h.callbacks.size,1);ok(!h.doc.body.children.at(-1).style.transform.includes('rotate'));
  h.rev();h.drag.refresh();eq(h.drag.dragging,false);eq(h.callbacks.size,0);eq(h.moves,[]);h.drag.destroy();
 }
 {
  const h=dragHarness({reduced:true});h.down();h.move();h.win.emit('pointerdown',{target:h.source,pointerId:2});eq(h.drag.dragging,false);eq(h.moves,[]);eq(h.events,['pickup','cancel']);h.drag.destroy();
 }
 {
  const h=dragHarness({reduced:true});h.root.emit('keydown',{target:h.source,key:' '});ok(h.drag.dragging);h.root.emit('keydown',{target:h.source,key:'r'});h.root.emit('keydown',{target:h.source,key:'Enter'});eq(h.moves,[[1,1]]);h.drag.destroy();
 }
 {
  let resolve;const h=dragHarness({reduced:true,commit:()=>new Promise(r=>{resolve=r})});h.down();h.move();h.up();ok(h.drag.pending);h.down();h.move();h.up();eq(h.moves.length,1);resolve(true);await Promise.resolve();eq(h.drag.pending,false);eq(h.events,['pickup','accepted']);h.drag.destroy();
 }

// Guest transport success is not a confirmed action; require matching authority evidence.
function netHarness(){const listeners=new Map();let rev=7,syncs=0;const net={role:'guest',get rev(){return rev;},sync(){syncs++;return true;},on(kind,fn){let set=listeners.get(kind);if(!set)listeners.set(kind,set=new Set());set.add(fn);return ()=>set.delete(fn);}};return{net,emit(kind,...args){if(kind==='view')rev=args[1];for(const fn of [...(listeners.get(kind)||[])])fn(...args);},count:()=>[...listeners.values()].reduce((n,s)=>n+s.size,0),syncs:()=>syncs};}
{
 const h=netHarness(),abort=new AbortController();let settled=false,sends=0;
 const p=D.confirmView(h.net,()=>{sends++;return true;},v=>v.id===4,abort.signal).then(v=>{settled=true;return v;});
 h.emit('view',{id:4},7);h.emit('view',{id:5},8);await Promise.resolve();eq(settled,false);eq(sends,1);
 h.emit('view',{id:4},9);eq(await p,true);eq(h.count(),0);
}
for(const event of ['reject','lost','abort','send-failure']){
 const h=netHarness(),abort=new AbortController(),p=D.confirmView(h.net,()=>event!=='send-failure',()=>true,abort.signal);
 if(event==='abort')abort.abort();else if(event!=='send-failure')h.emit(event);
 eq(await p,false);eq(h.count(),0);
}
{
 const h=netHarness(),abort=new AbortController(),p=D.confirmView(h.net,()=>true,()=>true,abort.signal);
 h.emit('end');let failed=false;try{await p}catch{failed=true;}eq(failed,true);eq(h.count(),0);
}
{
 const h=netHarness(),drag={needsSync:true,reconcile(){this.needsSync=false;}},off=D.watchRecovery(h.net,drag);
 D.recoveryOptions(h.net).onPending(true,{needsSync:true});eq(h.syncs(),0);
 D.recoveryOptions(h.net).onPending(false,{needsSync:true});eq(h.syncs(),1);
 h.emit('view',{},7);eq(drag.needsSync,false);off();eq(h.count(),0);
}

// Camera arbitration: a secondary finger alone cannot create a board tap;
// disabling an active gesture releases captures without moving or selecting.
{
 const listeners=new Map(),captured=new Set();let enabled=true,taps=0,changes=0;
 const el={addEventListener(k,fn){listeners.set(k,fn);},getBoundingClientRect(){return{left:0,top:0,width:300,height:300};},setPointerCapture(id){captured.add(id);},releasePointerCapture(id){captured.delete(id);}};
 const cam=S.createCamera({width:1000,height:1000,viewportWidth:300,viewportHeight:300});
 const g=S.bindGestures(el,cam,{enabled:()=>enabled,onTap:()=>taps++,onChange:()=>changes++});
 const emit=(kind,e={})=>listeners.get(kind)?.({button:0,pointerId:1,isPrimary:true,clientX:150,clientY:150,preventDefault(){},...e});
 emit('pointerdown',{pointerId:2,isPrimary:false});emit('pointerup',{pointerId:2,isPrimary:false});eq(taps,0);eq(captured.size,0);
 emit('pointerdown');emit('pointerdown',{pointerId:2,isPrimary:false,clientX:190});eq(captured.size,2);
 emit('pointermove',{pointerId:2,isPrimary:false,clientX:240});ok(cam.snapshot().zoom>1);eq(changes,1);
 emit('pointerup',{pointerId:2,isPrimary:false});emit('pointerup');eq(taps,0);
 captured.clear();emit('pointerdown');const old=cam.snapshot();enabled=false;emit('pointermove',{clientX:200});emit('pointerup');eq(captured.size,0);eq(cam.snapshot(),old);eq(taps,0);
 enabled=true;emit('pointerdown');emit('pointerup');eq(taps,1);
 emit('pointerdown');g.cancel();eq(captured.size,0);emit('pointerup');eq(taps,1);g.destroy();
}
eq(hitCandidates([{id:'left',points:[{x:0,y:0},{x:100,y:0}]},{id:'right',points:[{x:0,y:4},{x:100,y:4}]},{id:'hidden',x:50,y:2,hidden:true}],{x:50,y:2},2,22).map(x=>x.id),['left','right']);

console.log('Board Interaction SDK assertions:',n);
