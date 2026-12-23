import test from 'node:test';
import assert from 'node:assert/strict';
import core from '../games/draftosaurus/draftosaurus-rules.js';
import {draftEffects,playDraftEffects} from '../games/draftosaurus/draftosaurus-effects.js';
const snapshot=(s)=>core.viewFor(s,0);
test('resolved river placement only, no duplicate on same turn or season change',()=>{
 const s=core.newGame({count:2,seed:13});const before=snapshot(s);
 for(let i=0;i<s.n;i++)assert.ok(core.submit(s,i,core.choices(s,i).find(a=>a.area==='river'),s.turn));
 const after=snapshot(s),e=draftEffects(before,after,0);assert.equal(e.water,true);assert.equal(e.anchor,'river');assert.equal(e.delta,1);assert.equal(draftEffects(after,after,0),null);
 const calls=[];const fx={on:true,level:3,...Object.fromEntries(['sfx','ring','burst','dust','float','glow','buzz','play'].map(k=>[k,(...a)=>calls.push([k,...a])]))};
 playDraftEffects(fx,e,k=>k,'score');assert.ok(calls.some(x=>x[0]==='play'&&x[1]==='nature'&&x[2].el==='river'&&x[2].kind==='splash'));assert.ok(calls.some(x=>x[0]==='float'&&x[2]==='+1'));
});
test('all special effects bounded and honor FX off',()=>{
 const e={anchor:'m:1:0',type:'pterodactyl',water:false,aerial:true,pair:true,hatch:true,hatchAnchor:'trio',marine:[1,2,3,4,5].map(to=>({to})),complete:true,delta:9,roundEnd:true,round:2};
 const calls=[],fx={on:true,level:3,...Object.fromEntries(['sfx','ring','burst','dust','float','glow','buzz','play'].map(k=>[k,(...a)=>calls.push([k,...a])]))};
 playDraftEffects(fx,e,k=>k,'score',{eventId:'test'});assert.ok(calls.some(x=>x[0]==='float'&&x[2]==='부화!'));assert.ok(calls.some(x=>x[0]==='float'&&x[2]==='우리 완성!'));assert.equal(calls.filter(x=>x[0]==='play'&&x[1]==='nature'&&x[2].kind==='ripple'&&String(x[2].el).startsWith('marine:')).length,3);assert.ok(calls.some(x=>x[0]==='play'&&x[1]==='roundEnd'));
 calls.length=0;fx.on=false;playDraftEffects(fx,e,k=>k,'score');assert.deepEqual(calls.map(x=>x[0]),['sfx']);
});
test('real engine derives effects for varied completed games, without state mutation',()=>{
 let count=0;for(const side of ['summer','winter'])for(let seed=1;seed<=12;seed++){const s=core.newGame({count:3,seed,side,marina:true,aerial:true});while(s.phase!=='done'){const before=snapshot(s),turn=s.turn;for(let i=0;i<s.n&&s.turn===turn;i++){if(s.pending[i])continue;const opts=core.choices(s,i);assert.ok(opts.length);assert.ok(core.submit(s,i,opts[(seed+turn+i*7)%opts.length],turn))}const after=snapshot(s),raw=JSON.stringify(after);const e=draftEffects(before,after,0);if(e){count++;assert.ok(Number.isFinite(e.delta));assert.ok(e.marine.every(x=>x.to>x.from))}assert.equal(JSON.stringify(after),raw);assert.ok(s.turn<=15)}}assert.ok(count>250);
});
