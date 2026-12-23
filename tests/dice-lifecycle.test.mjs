import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DiceCanvas} from '../sdk/src/dice.js';
import {topFace} from '../sdk/core/dice.js';
import {planDiceV4} from '../sdk/core/dice-v4-lab.js';

const specs=Array.from({length:5},(_,id)=>({id,type:'d6',result:id+1}));
const values=r=>r.world.dice.map(d=>d.labels[topFace(d)]);
test('P0 dice renderer lifecycle and worker fallback',async()=>{
 const originals={document:globalThis.document,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};
 const doc=new EventTarget();doc.hidden=false;globalThis.document=doc;
 let frames=new Map(),serial=0,listeners=0;
 const add=doc.addEventListener.bind(doc),remove=doc.removeEventListener.bind(doc);
 doc.addEventListener=(...a)=>{listeners++;add(...a)};
 doc.removeEventListener=(...a)=>{listeners--;remove(...a)};
 globalThis.requestAnimationFrame=fn=>{frames.set(++serial,fn);return serial};
 globalThis.cancelAnimationFrame=id=>frames.delete(id);
 const make=()=>Object.assign(Object.create(DiceCanvas.prototype),{canvas:{dataset:{}},draw(){},active:null,world:null,frame:0,disposed:false,diceSpeed:1,fps:60,surface:'felt',worker:null,planRequest:null});
 const check=(r,out)=>{assert.equal(out.status,'settled');assert.deepEqual(values(r),[1,2,3,4,5]);assert.equal(r.active,null);assert.equal(frames.size,0);assert.equal(listeners,0)};
 try{
  let r=make();r.prepareV4=()=>Promise.reject(Error('worker failed'));
  check(r,await r.roll(specs,{engine:'v4'}));assert.equal(r.canvas.dataset.diceFallback,'worker-error');
  r=make();r.prepareV4=()=>Promise.resolve(null);
  check(r,await r.roll(specs,{engine:'v4'}));assert.equal(r.canvas.dataset.diceFallback,'worker-unavailable');
  r=make();r.prepareV4=()=>new Promise(()=>{});
  const pending=r.roll(specs,{engine:'v4'});doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));
  check(r,await pending);assert.equal(r.canvas.dataset.diceFallback,'hidden');doc.hidden=false;
  r=make();const legacy=r.roll(specs);doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));check(r,await legacy);doc.hidden=false;
  r=make();r.show(specs);const held=r.world.dice[0],pose=[...held.p,...held.q];r.prepareV4=()=>Promise.resolve(null);
  check(r,await r.roll(specs,{engine:'v4',held:[held]}));assert.deepEqual([...r.world.dice[0].p,...r.world.dice[0].q],pose);
  r=make();let resolvePlan;r.prepareV4=()=>new Promise(resolve=>{resolvePlan=resolve});const cancelled=r.roll(specs,{engine:'v4'});r.cancel();assert.equal((await cancelled).status,'cancelled');resolvePlan(planDiceV4(specs));await Promise.resolve();assert.equal(r.active,null);assert.equal(frames.size,0);assert.equal(listeners,0);
  r=make();r.prepareV4=()=>Promise.resolve(planDiceV4(specs));const normal=r.roll(specs,{engine:'v4'});await Promise.resolve();
  for(let t=0;frames.size&&t<3000;t+=16){const [id,fn]=frames.entries().next().value;frames.delete(id);fn(t)}
  check(r,await normal);assert.equal(r.canvas.dataset.dicePlanner,'worker');
  r=make();r.diceSpeed=2;const stalled=r.roll(specs,{duration:1});check(r,await stalled);assert.equal(r.canvas.dataset.diceFallback,'watchdog');
  r=make();r.prepareV4=()=>new Promise(()=>{});const disposed=r.roll(specs,{engine:'v4'});r.dispose();assert.equal((await disposed).status,'cancelled');assert.equal(listeners,0);assert.equal(frames.size,0);
 }finally{Object.assign(globalThis,originals)}
});
