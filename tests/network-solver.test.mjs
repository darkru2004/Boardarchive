import assert from 'node:assert/strict';
import {validateFlow} from '../sdk/core/network-flow.js';
import {createNetwork} from '../sdk/core/network-engine.js';
import {createGridRouting,createFreeRouting} from '../sdk/core/network-routing.js';
import {createNetworkEditor} from '../sdk/core/network-editor.js';
import {solveNetworkFlow,findNetworkRouteCandidates,rankNetworkEdits} from '../sdk/core/network-solver.js';
function runSolverTests(create,grid,free,editor,solve,paths,rank,assert){
 let n=0;const t=(name,f)=>{try{f();n++}catch(e){throw Error(name+': '+e.message)}};
 const make=(links,nodes=[])=>{const g=create();for(const id of new Set([...nodes,...links.flatMap(l=>[l[1],l[2]])]))g.addNode({id});for(const [id,a,b,cap=5,cost=1,res='r'] of links){g.addPort({id:id+'o',node:a,resource:res,direction:'out',capacity:cap});g.addPort({id:id+'i',node:b,resource:res,direction:'in',capacity:cap});g.connect({id,from:id+'o',to:id+'i',cost})}return g};
 const src=(node,amount,resource='r',kind='tank',mustUse=false)=>({node,amount,resource,kind,mustUse}),sink=(node,amount,resource='r')=>({node,amount,resource});
 const run=(g,p,o)=>solve(g.snapshot(),p,o);
 t('minimum cost parallel',()=>{const g=make([['cheap','a','b',2,1],['expensive','a','b',5,4]]);const r=run(g,{sources:[src('a',5)],sinks:[sink('b',3)]});assert(r.status==='optimal'&&r.best.cost===6&&r.best.flows.find(f=>f.edge==='cheap').amount===2)});
 t('no route',()=>assert(run(make([],['a','b']),{sources:[src('a',5)],sinks:[sink('b',3)]}).status==='infeasible'));
 t('split',()=>{const r=run(make([['ab','a','b'],['ac','a','c']]),{sources:[src('a',5)],sinks:[sink('b',2),sink('c',3)]});assert(r.best.report.ok&&r.best.flows.length===2)});
 t('mandatory excess',()=>{const g=make([],['a']);assert(run(g,{sources:[src('a',2,'r','machine',true)]}).status==='infeasible');assert(run(g,{sources:[src('a',2,'r','machine',true)]},{policy:{allowSpill:true}}).best.report.ok)});
 t('merge policy',()=>{const g=make([['ac','a','c'],['bc','b','c']]);const p={sources:[src('a',2),src('b',2,'r','machine')],sinks:[sink('c',3)]};assert(run(g,p).best.report.ok&&run(g,p,{policy:{forbiddenMix:[['tank','machine']]}}).status==='infeasible')});
 t('alternate source policy',()=>{const g=make([['ac','a','c',5,1],['bc','b','c',5,2]]);const r=run(g,{sources:[src('a',1),src('b',4,'r','machine')],sinks:[sink('c',3)]},{policy:{forbiddenMix:[['tank','machine']]}});assert(r.best.cost===6&&r.best.flows.length===1)});
 t('production recipe',()=>{const g=make([['am','a','m',5,1,'r'],['mb','m','b',5,1,'g']]);const r=run(g,{sources:[src('a',2)],sinks:[sink('b',3,'g')],recipes:[{node:'m',inputs:[{resource:'r',amount:2}],outputs:[{resource:'g',amount:3}]}]});assert(r.best.report.ok&&r.best.cost===5)});
 t('port shared bound',()=>{const g=create();for(const id of ['a','b','c'])g.addNode({id});g.addPort({id:'o',node:'a',direction:'out',resource:'r',capacity:3});for(const id of ['b','c']){g.addPort({id,node:id,direction:'in',resource:'r'});g.connect({id,from:'o',to:id})}assert(run(g,{sources:[src('a',5)],sinks:[sink('b',2),sink('c',2)]}).status==='infeasible')});
 t('zero cost and cycles',()=>{const g=make([['ab','a','b',4,0],['ba','b','a',4,0]]);const r=run(g,{sources:[src('a',2)],sinks:[sink('b',2)]});assert(r.best.report.ok&&r.best.cost===0&&!r.best.report.hasCycle)});
 t('limit vs impossible',()=>{const g=make([['ab','a','b']]);const r=run(g,{sources:[src('a',2)],sinks:[sink('b',2)]},{maxStates:1});assert(r.status==='limit'&&!r.optimal)});
 t('cancel',()=>assert(run(make([],['a']),{},{shouldCancel:()=>true}).status==='cancelled'));
 t('deterministic and detached',()=>{const g=make([['ab','a','b']]);const p={sources:[src('a',2)],sinks:[sink('b',2)]},before=JSON.stringify([g.snapshot(),p]);assert(JSON.stringify(run(g,p))===JSON.stringify(run(g,p))&&JSON.stringify([g.snapshot(),p])===before)});
 t('route candidates sorted',()=>{const a=grid({width:3,height:3});const r=paths(a,'0,0','2,0',{count:3});assert(r.status==='found'&&r.routes[0].cost===2&&r.routes[1].cost===4&&r.routes[2].cost===4)});
 t('route slots and obstacles',()=>{const a=grid({width:3,height:3});const p=paths(a,'0,0','2,0',{count:1}).routes[0];const r=paths(a,'0,0','2,0',{routeOptions:{occupied:p.slots,blocked:['1,1']},count:1});assert(r.routes[0].cost===6)});
 t('direction and transition',()=>{const a=grid({width:3,height:3});const r=paths(a,'0,0','2,2',{count:1,routeOptions:{startDirection:1,endDirection:2,transition:(p,e)=>!p||p.direction!==e.direction}});assert(r.routes[0].steps[0].direction===1&&r.routes[0].cost===4)});
 t('parallel links',()=>{const a=free({nodes:[{id:'a',x:0,y:0},{id:'b',x:1,y:0}],links:[{id:'one',from:'a',to:'b',cost:1},{id:'two',from:'a',to:'b',cost:2}]});const r=paths(a,'a','b',{count:3});assert(r.status==='exhausted'&&r.routes.length===2&&r.routes[1].cost===2)});
 t('route limit and cancel',()=>{const a=grid({width:3,height:3});assert(paths(a,'0,0','2,2',{maxExpanded:1}).status==='limit');assert(paths(a,'0,0','2,2',{shouldCancel:()=>true}).status==='cancelled')});
 const edit=()=>{const a=grid({width:5,height:5}),g=create();for(const [id,cell] of [['a','0,0'],['b','2,0'],['c','4,4']]){g.addNode({id,cell});g.addPort({id,node:id})}return editor({adapter:a,snapshot:g.snapshot()})};
 const cmd=(to)=>[{type:'connect',edge:{id:'line',from:'a',to}}];
 t('rank edits',()=>{const e=edit(),r=rank(e,[cmd('c'),cmd('missing'),cmd('b')]);assert(r.ranked[0].commands[0].edge.to==='b'&&r.rejected===1&&e.revision===0);assert(e.commit(r.ranked[0].commands,{expectedRevision:r.revision}).ok)});
 t('rank scoring',()=>{const e=edit(),r=rank(e,[cmd('b'),cmd('c')],{score:x=>x.diff.costDelta,top:1});assert(r.ranked.length===1&&r.ranked[0].commands[0].edge.to==='c')});
 t('rank budget',()=>{const e=edit(),r=rank(e,[cmd('b'),cmd('c')],{maxCandidates:1});assert(r.status==='limit'&&r.evaluated===1&&r.ranked.length===1)});
 t('rank stale',()=>{const e=edit(),r=rank(e,[cmd('b')],{score:()=>{e.commit([{type:'add-node',node:{id:'z'}}]);return 1}});assert(r.status==='stale'&&r.ranked.length===0)});
 t('route frontier bound',()=>{const a=grid({width:3,height:3});assert(paths(a,'1,1','2,2',{maxFrontier:1}).reason==='FRONTIER_LIMIT')});
 return n;
}
console.log('network-solver: '+runSolverTests(createNetwork,createGridRouting,createFreeRouting,createNetworkEditor,solveNetworkFlow,findNetworkRouteCandidates,rankNetworkEdits,assert)+' tests passed');

function solverOracleTest(create,solve,validate,assert){
  let seed=8137;const rng=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n};
  let cases=0;
  for(let trial=0;trial<120;trial++){
    const g=create();for(const id of ['a','b','c','d'])g.addNode({id});
    const links=[['a','c'],['a','d'],['b','c'],['b','d'],['c','d']];
    for(let i=0;i<links.length;i++){
      const [a,b]=links[i],id='e'+i,cap=1+rng(3);
      g.addPort({id:id+'o',node:a,direction:'out',resource:'r',capacity:cap});g.addPort({id:id+'i',node:b,direction:'in',resource:'r',capacity:cap});
      g.connect({id,from:id+'o',to:id+'i',cost:rng(4)});
    }
    const p={sources:[{node:'a',resource:'r',kind:'tank',amount:rng(4),mustUse:rng(2)===0},{node:'b',resource:'r',kind:'machine',amount:rng(4)}],sinks:[{node:'c',resource:'r',amount:rng(3)},{node:'d',resource:'r',amount:rng(4)}]};
    const policy={allowSpill:trial%3===0,allowSplit:trial%5!==0,allowMerge:trial%7!==0,forbiddenMix:trial%2?[['tank','machine']]:[]};
    const s=g.snapshot(),flows=[];let cost=Infinity;
    function brute(i,v){
      if(i===s.edges.length){if(validate(s,{...p,flows},policy).ok)cost=Math.min(cost,v);return}
      const e=s.edges[i];for(let q=0;q<=e.capacity;q++){if(q)flows.push({edge:e.id,amount:q});brute(i+1,v+q*e.cost);if(q)flows.pop()}
    }
    brute(0,0);const r=solve(s,p,{policy,maxStates:100000});assert(r.optimal&&((r.best?.cost??Infinity)===cost));cases++;
  }
  return cases;
}
console.log('network-solver oracle: '+solverOracleTest(createNetwork,solveNetworkFlow,validateFlow,assert)+' generated cases passed');

function solverIntegrationTest(create,grid,editor,solve,rank,assert){
 const a=grid({kind:'hex',width:6,height:6}),g=create();
 for(const [id,cell,direction] of [['tank','0,2','out'],['sink','5,2','in'],['backup','0,0','out']]){
   g.addNode({id,cell});g.addPort({id,node:id,direction,resource:'r',capacity:4});
 }
 const e=editor({adapter:a,snapshot:g.snapshot()});
 const plan={sources:[{node:'tank',resource:'r',amount:4,kind:'tank'},{node:'backup',resource:'r',amount:4,kind:'tank'}],sinks:[{node:'sink',resource:'r',amount:4}]};
 const batch=from=>[{type:'connect',edge:{id:'line',from,to:'sink'}}];
 const ranked=rank(e,[batch('backup'),batch('tank')],{score:r=>{const f=solve(r.snapshot,plan);return f.best?-f.best.cost:-1e9}});
 assert(ranked.ranked[0].commands[0].edge.from==='tank');
 assert(e.commit(ranked.ranked[0].commands,{expectedRevision:ranked.revision}).ok);
 const result=solve(e.snapshot(),plan);assert(result.best.report.ok&&result.best.cost===20&&result.best.flows[0].amount===4);
 return 1;
}
console.log('network-solver integration: '+solverIntegrationTest(createNetwork,createGridRouting,createNetworkEditor,solveNetworkFlow,rankNetworkEdits,assert)+' tests passed');
