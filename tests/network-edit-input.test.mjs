import assert from 'node:assert/strict';
import {createNetwork} from '../sdk/core/network-engine.js';
import {createGridRouting} from '../sdk/core/network-routing.js';
import {createNetworkEditor} from '../sdk/core/network-editor.js';
import {createNetworkEditController,mountNetworkEditInput} from '../sdk/src/network-edit-input.js';
function runEditInputTests(create,grid,editor,controller,mount,assert){
 let count=0;const t=(n,f)=>{try{f();count++}catch(e){throw Error(n+': '+e.message)}};
 const fixture=()=>{const a=grid({width:5,height:5}),g=create();for(const [id,cell] of [['a','0,0'],['b','4,0'],['c','4,4']]){g.addNode({id,cell});g.addPort({id,node:id})}const e=editor({adapter:a,snapshot:g.snapshot()}),events=[];
 const ctl=controller({editor:e,makeCommands:(from,to)=>[{type:'connect',edge:{id:'line',from,to}}],onPreview:p=>events.push(['preview',p]),onCommit:r=>events.push(['commit',r]),onCancel:r=>events.push(['cancel',r])});return {e,ctl,events}};
 t('drag preview then commit',()=>{const {e,ctl,events}=fixture();ctl.begin('a');assert(ctl.update('b').ok&&e.revision===0);assert(ctl.drop().ok&&e.revision===1&&!ctl.active&&events.at(-1)[0]==='commit')});
 t('invalid target clears prior preview',()=>{const {e,ctl}=fixture();ctl.begin('a');ctl.update('b');ctl.update(null);assert(!ctl.drop().ok&&e.revision===0)});
 t('stale drag',()=>{const {e,ctl}=fixture();ctl.begin('a');ctl.update('b');e.commit([{type:'add-node',node:{id:'z'}}]);assert(ctl.drop().reason==='STALE_REVISION'&&e.snapshot().edges.length===0)});
 t('cancel and teardown',()=>{const {e,ctl}=fixture();ctl.begin('a');ctl.update('b');ctl.cancel();assert(!ctl.drop().ok);ctl.destroy();assert(!ctl.begin('a').ok&&e.revision===0)});
 t('drop revalidates current target',()=>{const {e,ctl}=fixture();ctl.begin('a');ctl.update('b');assert(ctl.drop('c').ok&&e.snapshot().edges[0].to==='c')});
 function fake(){
   const listeners=new Map(),keys=new Map(),captured=new Set(),doc={addEventListener:(k,f)=>keys.set(k,f),removeEventListener:k=>keys.delete(k)};
   const el={ownerDocument:doc,addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k),setPointerCapture:id=>captured.add(id),hasPointerCapture:id=>captured.has(id),releasePointerCapture:id=>captured.delete(id)};
   const emit=(type,x,y,extra={})=>listeners.get(type)?.({pointerId:1,button:0,isPrimary:true,clientX:x,clientY:y,preventDefault(){},...extra});
   return {el,emit,listeners,keys,captured};
 }
 const bind=(d,ctl)=>mount(d.el,{controller:ctl,screenToWorld:(x,y)=>({x:x/2,y:y/2}),hitTest:(p,phase)=>phase==='source'?(p.x<5?'a':null):(p.x>30?'b':null)});
 t('mouse touch threshold and projection',()=>{const {e,ctl}=fixture(),d=fake(),m=bind(d,ctl);d.emit('pointerdown',0,0);d.emit('pointermove',3,0);d.emit('pointerup',3,0);assert(e.revision===0);d.emit('pointerdown',0,0,{pointerType:'touch'});d.emit('pointermove',80,0);d.emit('pointerup',80,0);assert(e.revision===1&&d.captured.size===0);m.destroy()});
 t('cancel lost capture and escape',()=>{const {e,ctl}=fixture(),d=fake(),m=bind(d,ctl);for(const type of ['pointercancel','lostpointercapture']){d.emit('pointerdown',0,0);d.emit('pointermove',80,0);d.emit(type,80,0);assert(!ctl.active&&e.revision===0)}d.emit('pointerdown',0,0);d.keys.get('keydown')({key:'Escape'});assert(!ctl.active);m.destroy();assert(d.listeners.size===0&&d.keys.size===0)});
 t('secondary pointer ignored',()=>{const {e,ctl}=fixture(),d=fake(),m=bind(d,ctl);d.emit('pointerdown',0,0,{isPrimary:false});assert(!ctl.active);d.emit('pointerdown',0,0);d.emit('pointerup',80,0,{pointerId:2});assert(ctl.active&&e.revision===0);d.emit('pointerup',80,0);assert(e.revision===1);m.destroy()});
 t('same target avoids repeated preview',()=>{const {ctl,events}=fixture();ctl.begin('a');ctl.update('b');const n=events.length;ctl.update('b');assert(events.length===n);ctl.drop('b');assert(events.length>n)});
 return count;
}
console.log('network-edit-input: '+runEditInputTests(createNetwork,createGridRouting,createNetworkEditor,createNetworkEditController,mountNetworkEditInput,assert)+' tests passed');
