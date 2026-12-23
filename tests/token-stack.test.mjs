import assert from 'node:assert/strict';
import {tokenModel,planStacks,stackLayout} from '../sdk/core/token-model.js';
function runStackTests(model,planStacks,stackLayout,check){
 const defs=model.definitions([{type:'ruby',kind:'chip',size:40,stack:'vertical'},{type:'mint',kind:'resource',size:40}]);
 const token=(id,quantity,zoneId,slot=0)=>({id,type:'ruby',visibility:'public',quantity,location:{zoneId,slot}});
 const test=(tokens,zones,budget)=>planStacks(model.normalize({revision:0,tokens,zones},defs),defs,budget);
 for(const mode of ['single','vertical','fan','grid','compact']){
  const a=test([token('a',1000,'z')],[{id:'z',layout:mode}]).plans.get('a');
  check(mode+' bounded',a.pieces.length===(mode==='vertical'||mode==='fan'?5:mode==='grid'?24:1)&&a.count===1000);
 }
 let a=test([token('a',1,'z')],[{id:'z',layout:'vertical'}]).plans.get('a'),b=test([token('a',7,'z')],[{id:'z',layout:'vertical'}]).plans.get('a');
 check('fixed footprint',a.width===b.width&&a.height===b.height);
 let x=test([token('a',2,'z',0),{...token('b',1,'z',3),type:'mint'}],[{id:'z',layout:'slots',capacity:5}]);
 check('shared capacity',x.slots.get('z').occupied.size===3&&x.slots.get('z').display===5);
 check('explicit gaps',!x.slots.get('z').occupied.has(2)&&!x.slots.get('z').occupied.has(4));
 check('different resource placement',x.plans.get('b').slotBase===3);
 x=test([token('a',10,'z',2),token('b',1,'z',20)],[{id:'z',layout:'slots',capacity:4}]);
 check('overflow preserved',x.plans.get('a').count===10&&x.plans.get('b').overflow&&x.slots.get('z').overflow===9);
 x=test([token('a',2,'z'),token('b',2,'z',1)],[{id:'z',layout:'slots',capacity:4}]);
 check('collision tracked',x.slots.get('z').conflict&&x.slots.get('z').occupied.size===3&&x.slots.get('z').overflow===1);
 x=test([token('a',100,'z',30),token('b',10,'z',50)],[{id:'z',layout:'slots',capacity:200}]);
 check('offscreen conflict',x.slots.get('z').conflict&&x.slots.get('z').overflow===10);
 x=test([token('a',0,'z')],[{id:'z',layout:'slots',capacity:4,showEmpty:true}]);check('empty shared slots only',!x.plans.has('a')&&x.slots.get('z').display===4);
 x=test([{id:'m',visibility:'masked',quantity:null,location:{zoneId:'z',slot:0}}],[{id:'z',layout:'slots',capacity:4}]);
 check('mask neutral single',x.plans.get('m').mode==='masked'&&x.plans.get('m').count===null&&x.slots.get('z').masked);
 x=test(Array.from({length:100},(_,i)=>token('a'+i,1000,'z')),[{id:'z',layout:'grid'}],240);
 check('global piece budget',[...x.plans.values()].reduce((a,p)=>a+p.pieces.length,0)===240&&x.plans.size===100);
 x=test(Array.from({length:250},(_,i)=>token('a'+i,1000,'z')),[{id:'z',layout:'grid'}],240);
 check('never drop logical group',x.plans.size===250&&[...x.plans.values()].every(p=>p.pieces.length===1));
 x=test([token('a',0,'z')],[{id:'z',layout:'vertical',showEmpty:true}]);
 check('zero placeholder',x.plans.get('a').pieces.length===0&&x.plans.get('a').count===0);
 x=test([token('a',1000,'z')],[{id:'z',layout:'slots',capacity:1000}]);
 check('capacity bounded',x.slots.get('z').display===24&&x.plans.get('a').count===1000&&x.slots.get('z').overflow===0&&x.slots.get('z').compressed===976);
}
runStackTests(tokenModel,planStacks,stackLayout,(n,v)=>assert.ok(v,n));
console.log('token stack tests passed');
