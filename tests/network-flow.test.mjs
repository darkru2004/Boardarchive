import assert from 'node:assert/strict';
import {createGridRouting,createRouter} from '../sdk/core/network-routing.js';
import {createNetwork} from '../sdk/core/network-engine.js';
import {validateFlow} from '../sdk/core/network-flow.js';
function runFlowTests(create,validate,assert){
 let count=0;const t=(n,f)=>{try{f();count++}catch(e){throw Error(n+': '+e.message)}};
 const g=(links,nodes=[])=>{const a=create();for(const id of new Set([...nodes,...links.flatMap(l=>[l[1],l[2]])]))a.addNode({id});for(const [id,from,to,resource='r',capacity=100,directed=true] of links){a.addPort({id:id+':a',node:from,direction:directed?'out':'both',resource,capacity});a.addPort({id:id+':b',node:to,direction:directed?'in':'both',resource,capacity});a.connect({id,from:id+':a',to:id+':b',resource,capacity,directed})}return a};
 const s=(node,amount,resource='r',kind='tank',mustUse=false)=>({node,amount,resource,kind,mustUse});
 const d=(node,amount,resource='r')=>({node,amount,resource});
 const f=(edge,amount)=>({edge,amount});
 const has=(r,code)=>r.issues.some(i=>i.code===code);
 const check=(a,p,o)=>validate(a.snapshot(),p,o);
 t('supply demand',()=>{let r=check(g([['ab','a','b']]),{sources:[s('a',5)],sinks:[d('b',3)],flows:[f('ab',3)]});assert(r.ok&&r.channels.find(c=>c.node==='a').unusedSupply===2&&r.edges[0].origins[0].node==='a')});
 t('shortage upstream',()=>assert(has(check(g([['ab','a','b']]),{sources:[s('a',2)],sinks:[d('b',3)],flows:[f('ab',3)]}),'SHORTAGE')));
 t('shortage downstream',()=>assert(has(check(g([['ab','a','b']]),{sources:[s('a',5)],sinks:[d('b',4)],flows:[f('ab',3)]}),'SHORTAGE')));
 t('surplus',()=>{const a=g([['ab','a','b']]),p={sources:[s('a',3)],sinks:[d('b',2)],flows:[f('ab',3)]};assert(has(check(a,p),'SURPLUS'));assert(check(a,p,{allowSpill:true}).ok)});
 t('mandatory output',()=>{const a=g([],['a']);assert(has(check(a,{sources:[s('a',3,'r','machine',true)]}),'SURPLUS'))});
 t('edge capacity',()=>assert(has(check(g([['ab','a','b','r',2]]),{sources:[s('a',3)],sinks:[d('b',3)],flows:[f('ab',3)]}),'EDGE_CAPACITY')));
 t('aggregate output capacity',()=>{const a=create();for(const id of ['a','b','c'])a.addNode({id});a.addPort({id:'out',node:'a',resource:'r',direction:'out',capacity:4});for(const id of ['b','c']){a.addPort({id,node:id,resource:'r',direction:'in'});a.connect({id,from:'out',to:id,capacity:4})}assert(has(check(a,{sources:[s('a',6)],sinks:[d('b',3),d('c',3)],flows:[f('b',3),f('c',3)]}),'PORT_CAPACITY_TOTAL'))});
 t('aggregate input capacity',()=>{const a=create();for(const id of ['a','b','c'])a.addNode({id});a.addPort({id:'in',node:'c',resource:'r',direction:'in',capacity:4});for(const id of ['a','b']){a.addPort({id,node:id,resource:'r',direction:'out'});a.connect({id,from:id,to:'in',capacity:4})}assert(has(check(a,{sources:[s('a',3),s('b',3)],sinks:[d('c',6)],flows:[f('a',3),f('b',3)]}),'PORT_CAPACITY_TOTAL'))});
 t('split conservation',()=>{const a=g([['ab','a','b'],['ac','a','c']]),p={sources:[s('a',5)],sinks:[d('b',2),d('c',3)],flows:[f('ab',2),f('ac',3)]};assert(check(a,p).ok&&has(check(a,p,{allowSplit:false}),'SPLIT_FORBIDDEN'))});
 t('merge provenance',()=>{const a=g([['ac','a','c'],['bc','b','c'],['cd','c','d']]),p={sources:[s('a',2),s('b',3)],sinks:[d('d',5)],flows:[f('ac',2),f('bc',3),f('cd',5)]};const r=check(a,p);assert(r.ok&&r.edges.find(e=>e.edge==='cd').origins.length===2);assert(has(check(a,p,{allowMerge:false}),'MERGE_FORBIDDEN'))});
 t('source class mixing',()=>{const a=g([['ac','a','c'],['bc','b','c']]),p={sources:[s('a',2),s('b',2,'r','machine')],sinks:[d('c',4)],flows:[f('ac',2),f('bc',2)]};assert(has(check(a,p,{forbiddenMix:[['tank','machine']]}),'SOURCE_MIX_FORBIDDEN'));assert(check(a,p).ok)});
 t('same kind policy',()=>{const a=g([['ac','a','c'],['bc','b','c']]),p={sources:[s('a',1),s('b',1)],sinks:[d('c',2)],flows:[f('ac',1),f('bc',1)]};assert(has(check(a,p,{forbiddenMix:[['tank','tank']]}),'SOURCE_MIX_FORBIDDEN'))});
 t('conversion',()=>{const a=g([['am','a','m','r'],['mb','m','b','g']]),p={sources:[s('a',4)],recipes:[{node:'m',runs:2,inputs:[{resource:'r',amount:2}],outputs:[{resource:'g',amount:3}]}],sinks:[d('b',6,'g')],flows:[f('am',4),f('mb',6)]};const r=check(a,p);assert(r.ok&&r.edges.find(e=>e.edge==='mb').origins[0].kind==='machine');p.flows[0].amount=3;assert(!check(a,p).ok)});
 t('multi-input output',()=>{const a=g([['am','a','m','r'],['bm','b','m','b'],['mc','m','c','g'],['md','m','d','y']]);assert(check(a,{sources:[s('a',2),s('b',1,'b')],recipes:[{node:'m',inputs:[{resource:'r',amount:2},{resource:'b',amount:1}],outputs:[{resource:'g',amount:3},{resource:'y',amount:1}]}],sinks:[d('c',3,'g'),d('d',1,'y')],flows:[f('am',2),f('bm',1),f('mc',3),f('md',1)]}).ok)});
 t('idle recipe',()=>{const a=g([],['m']);assert(check(a,{recipes:[{node:'m',runs:0,inputs:[{resource:'r',amount:2}],outputs:[{resource:'g',amount:3}]}]}).ok)});
 t('passive cycle ungrounded',()=>{const a=g([['ab','a','b'],['ba','b','a']]),p={flows:[f('ab',2),f('ba',2)]};assert(has(check(a,p),'ACTIVE_CYCLE'));assert(has(check(a,p,{cyclePolicy:'steady-state'}),'UNGROUNDED_FLOW'))});
 t('grounded circulation',()=>{const a=g([['ab','a','b'],['ba','b','a']]),p={sources:[s('a',1)],sinks:[d('b',1)],flows:[f('ab',3),f('ba',2)]};assert(has(check(a,p),'ACTIVE_CYCLE'));assert(check(a,p,{cyclePolicy:'steady-state'}).ok)});
 t('recipe dependency cycle',()=>{const a=g([['ab','a','b','r'],['ba','b','a','g']]),p={recipes:[{node:'a',inputs:[{resource:'g',amount:1}],outputs:[{resource:'r',amount:1}]},{node:'b',inputs:[{resource:'r',amount:1}],outputs:[{resource:'g',amount:1}]}],flows:[f('ab',1),f('ba',1)]};assert(has(check(a,p),'ACTIVE_CYCLE'))});
 t('inactive cycle',()=>{const a=g([['ab','a','b'],['ba','b','a']]);assert(check(a,{}).ok)});
 t('undirected flow',()=>assert(has(check(g([['ab','a','b','r',100,false]]),{flows:[f('ab',1)]}),'UNDIRECTED_FLOW')));
 t('untyped flow',()=>{const a=create();for(const id of ['a','b']){a.addNode({id});a.addPort({id,node:id})}a.connect({id:'ab',from:'a',to:'b'});assert(has(check(a,{flows:[f('ab',1)]}),'UNTYPED_FLOW'))});
 t('independent resource channels',()=>{const a=g([['am','a','m','r'],['mb','m','b','r'],['cm','c','m','g'],['md','m','d','g']]);const p={sources:[s('a',1),s('c',2,'g','machine')],sinks:[d('b',1),d('d',2,'g')],flows:[f('am',1),f('mb',1),f('cm',2),f('md',2)]};assert(check(a,p,{forbiddenMix:[['tank','machine']]}).ok)});
 t('invalid quantity and duplicate',()=>{const a=g([['ab','a','b']]);for(const p of [{flows:[f('ab',-1)]},{flows:[f('ab',1.5)]},{flows:[f('ab',1),f('ab',1)]},{flows:[f('missing',1)]}]){let threw=false;try{check(a,p)}catch{threw=true}assert(threw)}});
 t('overflow protection',()=>{const a=g([],['m']);let threw=false;try{check(a,{recipes:[{node:'m',runs:2,inputs:[{resource:'r',amount:Number.MAX_SAFE_INTEGER}],outputs:[{resource:'g',amount:1}]}]})}catch{threw=true}assert(threw)});
 t('detached deterministic report',()=>{const a=g([['ab','a','b']]),p={sources:[s('a',2)],sinks:[d('b',2)],flows:[f('ab',2)]},before=JSON.stringify([a.snapshot(),p]),r=check(a,p),same=check(a,p);assert(JSON.stringify(r)===JSON.stringify(same)&&JSON.stringify([a.snapshot(),p])===before);r.edges[0].origins[0].kind='changed';assert(check(a,p).edges[0].origins[0].kind==='tank')});
 return count;
}
console.log('network-flow: '+runFlowTests(createNetwork,validateFlow,assert)+' tests passed');

function flowIntegrationTests(create,grid,router,validate,assert){
  const a=grid({kind:'hex',width:7,height:7,namespace:'factory-fixture'}),r=router(a),g=create();
  const cells={tank:'0,3',machine:'3,3',storage:'6,3',blueTank:'2,0',blueSink:'2,6'};
  for(const id of Object.keys(cells))g.addNode({id});
  const add=(id,node,direction,resource,capacity)=>g.addPort({id,node,direction,resource,capacity});
  add('tank-out','tank','out','red',4);add('machine-in','machine','in','red',4);
  add('machine-out','machine','out','green',6);add('storage-in','storage','in','green',6);
  add('blue-out','blueTank','out','blue',2);add('blue-in','blueSink','in','blue',2);
  const place=(id,from,to,a,b)=>{const occupied=g.snapshot().edges.flatMap(e=>e.slots),route=r.find(cells[a],cells[b],{occupied,blocked:Object.entries(cells).filter(([k])=>k!==a&&k!==b).map(([,v])=>v)});
    assert(route.status==='found');g.connect({id,from,to,slots:route.slots,cost:route.cost});return route};
  place('red-line','tank-out','machine-in','tank','machine');
  place('green-line','machine-out','storage-in','machine','storage');
  const crossing=place('blue-line','blue-out','blue-in','blueTank','blueSink');
  assert(crossing.cells.includes('2,3')&&g.components().length===2);
  const plan={sources:[{node:'tank',resource:'red',amount:4,kind:'tank'},{node:'blueTank',resource:'blue',amount:2,kind:'tank'}],recipes:[{node:'machine',runs:2,inputs:[{resource:'red',amount:2}],outputs:[{resource:'green',amount:3}],mustUseOutputs:true}],sinks:[{node:'storage',resource:'green',amount:6},{node:'blueSink',resource:'blue',amount:2}],flows:[{edge:'red-line',amount:4},{edge:'green-line',amount:6},{edge:'blue-line',amount:2}]};
  const report=validate(g.snapshot(),plan,{forbiddenMix:[['tank','machine']]});assert(report.ok&&report.edges.length===3);
  assert(report.edges.find(e=>e.edge==='green-line').origins[0].kind==='machine'&&report.edges.find(e=>e.edge==='blue-line').origins[0].node==='blueTank');
  g.disconnect('red-line');let stale=false;try{validate(g.snapshot(),plan)}catch{stale=true}assert(stale);
  plan.flows=plan.flows.filter(e=>e.edge!=='red-line');const broken=validate(g.snapshot(),plan);assert(!broken.ok&&broken.issues.some(i=>i.code==='SHORTAGE'&&i.node==='machine'));
  return 1;
}
function recipeCyclePolicyTest(create,validate,assert){
  const g=create();for(const id of ['a','b'])g.addNode({id});
  for(const [id,from,to,resource] of [['red','a','b','r'],['green','b','a','g']]){
    g.addPort({id:id+'-out',node:from,direction:'out',resource});
    g.addPort({id:id+'-in',node:to,direction:'in',resource});
    g.connect({id,from:id+'-out',to:id+'-in'});
  }
  const plan={recipes:[{node:'a',inputs:[{resource:'g',amount:1}],outputs:[{resource:'r',amount:1}]},{node:'b',inputs:[{resource:'r',amount:1}],outputs:[{resource:'g',amount:1}]}],flows:[{edge:'red',amount:1},{edge:'green',amount:1}]};
  const report=validate(g.snapshot(),plan,{cyclePolicy:'steady-state'});assert(!report.ok&&report.issues.filter(x=>x.code==='RECIPE_CYCLE_UNSUPPORTED').length===2);
  return 1;
}
console.log('network-flow integration: '+flowIntegrationTests(createNetwork,createGridRouting,createRouter,validateFlow,assert)+' tests passed');
console.log('network-flow recipe cycle policy: '+recipeCyclePolicyTest(createNetwork,validateFlow,assert)+' tests passed');
