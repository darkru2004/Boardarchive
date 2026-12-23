/* NETWORK ENGINE v0.6: bounded deterministic allocation and candidate search. */
import {restoreNetwork} from './network-engine.js';
import {createRouter} from './network-routing.js';
import {validateFlow} from './network-flow.js';
export function solveNetworkFlow(snapshot,plan={},options={}){
  const {maxStates=30000,shouldCancel=()=>false,policy={},edgeWeight=e=>e.cost}=options;
  if(!Number.isSafeInteger(maxStates)||maxStates<1||typeof shouldCancel!=='function'||typeof edgeWeight!=='function')throw Error('INVALID_SOLVER_OPTIONS');
  if(plan.flows?.length)throw Error('SOLVER_EXPECTS_UNASSIGNED_PLAN');
  const graph=restoreNetwork(snapshot).snapshot();
  const baseline=validateFlow(graph,{...plan,flows:[]},policy);
  const channels=new Map(),ports=new Map(graph.ports.map(p=>[p.id,p]));
  const key=(n,r)=>JSON.stringify([n,r]);
  function ch(n,r){const k=key(n,r);if(!channels.has(k))channels.set(k,{min:0,max:0,balance:0,low:0,high:0});return channels.get(k)}
  const mandatory=new Set();
  for(const s of plan.sources??[])if(s.mustUse)mandatory.add(key(s.node,s.resource));
  for(const r of plan.recipes??[])if(r.mustUseOutputs)for(const o of r.outputs)mandatory.add(key(r.node,o.resource));
  for(const c of baseline.channels){const x=ch(c.node,c.resource);x.min=c.demand-c.supply;x.max=policy.allowSpill?Infinity:c.demand-(mandatory.has(key(c.node,c.resource))?c.supply:0)}
  for(const c of channels.values())if(c.max<c.min)throw Error('INVALID_BALANCE');
  const totalSupply=baseline.channels.reduce((a,c)=>a+c.supply,0);
  if(!Number.isSafeInteger(totalSupply))throw Error('INVALID_TOTAL_SUPPLY');
  const used=new Map(),edges=[];
  for(const e of graph.edges){
    if(!e.directed||typeof e.resource!=='string'||!e.resource.trim())continue;
    const a=ports.get(e.from),b=ports.get(e.to),u=ch(a.node,e.resource),v=ch(b.node,e.resource);
    // Passive circulating flows are never required for satisfying demand.
    // In cycle-reject mode a flow on any edge cannot exceed total external and recipe supply.
    const cap=Math.min(Math.floor(e.capacity),Math.floor(a.capacity),Math.floor(b.capacity),totalSupply);
    const cost=edgeWeight({...e});if(!Number.isFinite(cost)||cost<0)throw Error('INVALID_WEIGHT');
    if(!cap)continue;
    edges.push({id:e.id,a,b,u,v,cap,cost});
    if(u!==v){u.low-=cap;v.high+=cap}
  }
  if([...channels.values()].some(c=>!Number.isSafeInteger(c.low)||!Number.isSafeInteger(c.high)))throw Error('INVALID_CAPACITY_TOTAL');
  // Most constrained edges first, stable tie order.
  edges.sort((a,b)=>a.cap-b.cap||b.cost-a.cost);
  let states=0,halt=null,best=null,bestCost=Infinity;
  const flows=[];
  function feasible(){for(const c of channels.values())if(c.balance+c.high<c.min||c.balance+c.low>c.max)return false;return true}
  function search(i,cost){
    if(shouldCancel()){halt='cancelled';return}
    if(states>=maxStates){halt='limit';return}
    states++;
    if(cost>=bestCost||!feasible())return;
    if(i===edges.length){
      const report=validateFlow(graph,{...plan,flows},policy);
      if(report.ok){bestCost=cost;best={flows:flows.map(x=>({...x})),report,cost}}
      return;
    }
    const e=edges[i],{u,v,a,b}=e;
    if(u!==v){u.low+=e.cap;v.high-=e.cap}
    let lo=0,hi=Math.min(e.cap,Math.floor(a.capacity)-(used.get(a.id)??0),Math.floor(b.capacity)-(used.get(b.id)??0));
    if(u!==v){
      lo=Math.max(lo,u.balance+u.low-u.max,v.min-v.balance-v.high);
      hi=Math.min(hi,u.balance+u.high-u.min,v.max-v.balance-v.low);
    }
    lo=Math.ceil(lo);hi=Math.floor(hi);
    for(let n=lo;n<=hi&&!halt;n++){
      if(n<0)continue;
      const nextCost=cost+n*e.cost;if(!Number.isFinite(nextCost))throw Error('INVALID_TOTAL_COST');
      if(nextCost>=bestCost)break;
      if(n){used.set(a.id,(used.get(a.id)??0)+n);used.set(b.id,(used.get(b.id)??0)+n);u.balance-=n;v.balance+=n;flows.push({edge:e.id,amount:n})}
      search(i+1,nextCost);
      if(n){flows.pop();u.balance+=n;v.balance-=n;used.set(a.id,used.get(a.id)-n);used.set(b.id,used.get(b.id)-n)}
    }
    if(u!==v){u.low-=e.cap;v.high+=e.cap}
  }
  // Keep recursion depth bounded even for imported oversized networks.
  if(edges.length>256)return {status:'limit',reason:'EDGE_LIMIT',states:0,best:null,optimal:false};
  search(0,0);
  const optimal=!halt;
  return {status:halt??(best?'optimal':'infeasible'),states,best,optimal};
}

export function findNetworkRouteCandidates(adapter,start,goal,{count=3,maxExpanded=10000,maxFrontier=30000,shouldCancel=()=>false,routeOptions={}}={}){
  if(!Number.isSafeInteger(count)||count<1||count>30||!Number.isSafeInteger(maxExpanded)||maxExpanded<1||!Number.isSafeInteger(maxFrontier)||maxFrontier<1||typeof shouldCancel!=='function')throw Error('INVALID_SEARCH_OPTIONS');
  const router=createRouter(adapter);
  if(!adapter.has(start)||!adapter.has(goal))return {status:'invalid-endpoint',routes:[],expanded:0};
  const occupied=new Set(routeOptions.occupied??[]),blocked=new Set(routeOptions.blocked??[]),maxCost=routeOptions.maxCost??Infinity;
  if(typeof maxCost!=='number'||Number.isNaN(maxCost)||maxCost<0)throw Error('INVALID_COST_LIMIT');
  if(blocked.has(start)||blocked.has(goal))return {status:'invalid-endpoint',routes:[],expanded:0};
  let serial=0,expanded=0;const heap=[],routes=[];
  const less=(a,b)=>a.cost<b.cost||(a.cost===b.cost&&a.serial<b.serial);
  function push(p){p.serial=serial++;let i=heap.length;heap.push(p);while(i){const j=(i-1)>>1;if(!less(heap[i],heap[j]))break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j}}
  function pop(){const a=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;while(true){let j=i*2+1;if(j>=heap.length)break;if(j+1<heap.length&&less(heap[j+1],heap[j]))j++;if(!less(heap[j],heap[i]))break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j}}return a}
  push({at:start,cost:0,steps:[],seen:new Set([start]),slots:new Set()});
  while(heap.length){
    if(shouldCancel())return {status:'cancelled',routes,expanded};
    if(expanded>=maxExpanded)return {status:'limit',routes,expanded};
    const p=pop();expanded++;
    if(p.at===goal){const r=router.validate(start,goal,p.steps,routeOptions);if(r.ok){routes.push(r);if(routes.length===count)return {status:'found',routes,expanded}}continue}
    const prev=p.steps.at(-1)??null;
    for(const e of adapter.neighbors(p.at)){
      if(p.seen.has(e.to)||blocked.has(e.to)||e.via.some(k=>blocked.has(k)))continue;
      if(p.at===start&&routeOptions.startDirection!==undefined&&e.direction!==routeOptions.startDirection)continue;
      if(e.to===goal&&routeOptions.endDirection!==undefined&&e.entryDirection!==routeOptions.endDirection)continue;
      if(routeOptions.transition&&!routeOptions.transition(prev,e))continue;
      const slots=e.slots.slice();if(routeOptions.reserveInterior&&e.to!==goal)slots.push(adapter.cellSlot(e.to));
      if(slots.some(k=>occupied.has(k)||p.slots.has(k)))continue;
      const w=routeOptions.weight?routeOptions.weight(e,prev):e.cost;
      if(!Number.isFinite(w)||w<0)throw Error('INVALID_WEIGHT');
      const cost=p.cost+w;if(cost>maxCost||!Number.isFinite(cost))continue;
      if(heap.length>=maxFrontier)return {status:'limit',reason:'FRONTIER_LIMIT',routes,expanded};
      push({at:e.to,cost,steps:[...p.steps,e],seen:new Set([...p.seen,e.to]),slots:new Set([...p.slots,...slots])});
    }
  }
  return {status:routes.length?'exhausted':'unreachable',routes,expanded};
}

export function rankNetworkEdits(editor,candidates,{maxCandidates=100,top=5,shouldCancel=()=>false,score=r=>-r.diff.costDelta}={}){
  if(!editor?.preview||!candidates?.[Symbol.iterator]||!Number.isSafeInteger(maxCandidates)||maxCandidates<1||!Number.isSafeInteger(top)||top<1||typeof score!=='function'||typeof shouldCancel!=='function')throw Error('INVALID_RANK_OPTIONS');
  const revision=editor.revision,ranked=[];let evaluated=0,rejected=0,status='exhausted';
  const iter=candidates[Symbol.iterator]();
  while(true){
    if(shouldCancel()){status='cancelled';break}
    if(editor.revision!==revision){status='stale';break}
    if(evaluated>=maxCandidates){status='limit';break}
    const next=iter.next();if(next.done)break;
    const commands=JSON.parse(JSON.stringify(next.value)),r=editor.preview(commands),index=evaluated++;
    if(editor.revision!==revision){status='stale';break}
    if(!r.ok){rejected++;continue}
    const value=score(r,commands);if(!Number.isFinite(value))throw Error('INVALID_SCORE');
    if(editor.revision!==revision){status='stale';break}
    ranked.push({commands,score:value,index,revision,diff:r.diff});ranked.sort((a,b)=>b.score-a.score||a.index-b.index);if(ranked.length>top)ranked.pop();
  }
  if(status==='stale')ranked.length=0;
  if(status!=='exhausted')iter.return?.();
  return {status,revision,evaluated,rejected,ranked};
}
