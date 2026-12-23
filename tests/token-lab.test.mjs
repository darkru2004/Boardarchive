import assert from 'node:assert/strict';
import {labModel} from '../labs/token/lab-model.js';
import {tokenModel,planStacks,planTokenEvents} from '../sdk/core/token-model.js';
function runLabTests(lab,tokenModel,planStacks,planTokenEvents,check){
 const defs=tokenModel.definitions(lab.definitions),norm=s=>tokenModel.normalize(lab.snapshot(s),defs);
 let s=lab.reset(),v=norm(s);
 check('6 kinds',new Set(lab.definitions.map(x=>x.kind)).size===6);
 check('all initial zones valid',v.zones.length===7&&v.tokens.length===16);
 const m=v.tokens.find(t=>t.id==='private-display');check('masked input neutral',m.type==='unknown'&&m.quantity===null&&!m.interactive);
 for(const mode of lab.modes){const r=lab.action(s,{kind:'layout',value:mode});const p=planStacks(norm(r.state),defs).plans.get('stack');check('layout '+mode,p.mode===mode);}
 for(const kind of ['take','return','gain','consume']){const r=lab.action(s,{kind,value:3});check(kind+' validated event',planTokenEvents(norm(s),norm(r.state),r.events).length===1);}
 let r=lab.action(s,{kind:'take',value:3});check('transfer conservation',r.state.bank+r.state.player===s.bank+s.player&&r.state.bank===5);
 r=lab.action(s,{kind:'move',tokenId:'truck-map',cell:9});check('move validated event',r.state.truckCell===9&&planTokenEvents(norm(s),norm(r.state),r.events).length===1);
 r=lab.action(s,{kind:'gap'});check('gap ignored',r.state.revision===2&&planTokenEvents(norm(s),norm(r.state),r.events).length===0);
 r=lab.action(s,{kind:'stress',value:300});let p=planStacks(norm(r.state),defs);check('stress keeps groups',p.plans.size===v.tokens.length+300);
 r=lab.action(s,{kind:'capacity',value:0});check('overflow retained',planStacks(norm(r.state),defs).slots.get('cargo').overflow===5);
 r=lab.action(s,{kind:'masked',value:false});check('explicit reveal',norm(r.state).tokens.find(t=>t.id==='private-display').quantity===4);
 r=lab.action(s,{kind:'qty',value:10000});check('range bounded',r.state.qty===1000);
 check('no input mutation',s.revision===0&&s.bank===8&&s.qty===12);
 check('lab demonstrates both tint modes',defs.get('ruby').tint==='resource'&&defs.get('worker').tint==='owner');
 check('lab demonstrates all base shapes',new Set([...defs.values()].map(d=>d.base).filter(Boolean)).size===3);
 check('lab demonstrates all tray shapes',new Set(v.zones.map(z=>z.tray).filter(Boolean)).size===3);
 const protectedView=norm(lab.action(s,{kind:'state',value:'protected'}).state);check('lab protected state',protectedView.tokens.find(t=>t.id==='sample-crew').states.includes('protected'));
 check('no-op stable',lab.action(s,{kind:'qty',value:12}).state===s);
}
runLabTests(labModel,tokenModel,planStacks,planTokenEvents,(n,v)=>assert.ok(v,n));
