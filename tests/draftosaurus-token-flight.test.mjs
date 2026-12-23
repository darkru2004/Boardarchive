import test from 'node:test';
import assert from 'node:assert/strict';
import core from '../games/draftosaurus/draftosaurus-rules.js';
import {tokenSnapshot,draftTokenEvents} from '../games/draftosaurus/draftosaurus-presentation.js';
import {tokenModel,planTokenEvents} from '../sdk/core/token-model.js';
const defs=tokenModel.definitions(core.types.map(type=>({type,kind:'miniature'})));
const snap=(v,rev,shown=0)=>tokenSnapshot(v,0,shown,rev,true);
test('confirmed placement flies exactly the selected public token, no replay',()=>{
 const s=core.newGame({count:2,seed:17}),before=core.viewFor(s,0),a=snap(before,1),move=core.choices(s,0).find(a=>a.area==='river');
 assert.ok(core.submit(s,0,move,s.turn));assert.ok(core.submit(s,1,core.choices(s,1).find(a=>a.area==='river'),s.turn));
 const after=core.viewFor(s,0),b=snap(after,2),opts={before,after,seat:0,previousSeat:0,shown:0};
 const events=draftTokenEvents(a,b,opts);
 const placed=events.filter(e=>e.kind==='move');
 assert.equal(placed.length,1);assert.equal(placed[0].from,move.id);assert.equal(placed[0].to,move.id);
 const fresh=events.filter(e=>e.kind==='gain');
 assert.ok(fresh.length<=8-placed.length);assert.equal(new Set(events.map(e=>e.id)).size,events.length);
 for(const e of fresh){assert.ok(!a.tokens.some(t=>t.id===e.to));assert.ok(b.tokens.some(t=>t.id===e.to&&t.location.anchorId.startsWith('hand:')&&t.visibility==='public'))}
 assert.equal(planTokenEvents(tokenModel.normalize(a,defs),tokenModel.normalize(b,defs),events).length,events.length);
 assert.deepEqual(draftTokenEvents(a,b,{...opts,previousSeat:1}),[]);
 assert.deepEqual(draftTokenEvents(a,b,{...opts,shown:1}),[]);
 assert.deepEqual(draftTokenEvents(a,b,{...opts,before:after}),[]);
});
test('real expansion games emit valid, bounded events without private opponent hands',()=>{
 let counts={move:0,gain:0,marine:0,hatch:0},rounds=0;
 for(let seed=1;seed<=30;seed++)for(const side of ['summer','winter']){
  const s=core.newGame({count:3,seed,side,marina:true,aerial:true});let rev=0;
  while(s.phase!=='done'){
   const before=core.viewFor(s,0),a=snap(before,++rev),turn=s.turn;
   for(let i=0;i<s.n&&s.turn===turn;i++){if(s.pending[i])continue;const opts=core.choices(s,i);assert.ok(core.submit(s,i,opts[(seed+turn+i*7)%opts.length],turn))}
   const after=core.viewFor(s,0),b=snap(after,rev+1),events=draftTokenEvents(a,b,{before,after,seat:0,previousSeat:0,shown:0});
   const plan=planTokenEvents(tokenModel.normalize(a,defs),tokenModel.normalize(b,defs),events);
   assert.equal(plan.length,events.length);assert.ok(plan.length<=8);assert.equal(new Set(events.map(e=>e.id)).size,events.length);
   for(const e of events){counts[e.kind]++;const target=b.tokens.find(t=>t.id===e.to);assert.equal(target.visibility,'public');if(e.kind==='move'&&target.location.anchorId.startsWith('marine:'))counts.marine++;if(e.kind==='gain'&&!target.location.anchorId.startsWith('hand:'))counts.hatch++}
   rounds++;assert.ok(s.turn<=15);
  }
 }
 assert.ok(counts.move>500);assert.ok(counts.gain>0);assert.ok(counts.marine>0);assert.ok(counts.hatch>0);console.log('Flight event coverage',counts,rounds);
});
