/* NETWORK ENGINE v0.5: atomic edit transactions and revisioned history. */
import {restoreNetwork} from './network-engine.js';
import {createRouter} from './network-routing.js';
export function createNetworkEditor({adapter,snapshot,routeOptions=()=>({}),validate=()=>true,historyLimit=40}={}){
  if(!adapter?.has||!adapter?.neighbors||!Number.isSafeInteger(historyLimit)||historyLimit<0||typeof routeOptions!=='function'||typeof validate!=='function')throw Error('INVALID_EDITOR_CONFIG');
  const router=createRouter(adapter),copy=x=>JSON.parse(JSON.stringify(x));
  let current=restoreNetwork(snapshot??{version:1,nodes:[],ports:[],edges:[]}).snapshot(),revision=0,undoStack=[],redoStack=[];
  const find=(arr,id,code)=>{const a=arr.find(x=>x.id===id);if(!a)throw Error(code);return a};
  const reason=e=>({ok:false,reason:e instanceof Error?e.message:String(e),revision});
  function footprint(n){
    const cells=n.cells??(n.cell===undefined?[]:[n.cell]);
    if(!Array.isArray(cells)||new Set(cells).size!==cells.length||cells.some(c=>!adapter.has(c))||(n.cell!==undefined&&(!adapter.has(n.cell)||!cells.includes(n.cell))))throw Error('INVALID_FOOTPRINT');
    return cells;
  }
  function placement(s){
    const occupied=new Map();
    for(const n of s.nodes)for(const c of footprint(n)){if(occupied.has(c))throw Error('NODE_CELL_OCCUPIED');occupied.set(c,n.id)}
    for(const p of s.ports)if(p.cell!==undefined){const n=find(s.nodes,p.node,'UNKNOWN_NODE');if(!footprint(n).includes(p.cell))throw Error('PORT_OUTSIDE_NODE')}
    return occupied;
  }
  function endpoints(s,e){
    const a=find(s.ports,e.from,'UNKNOWN_PORT'),b=find(s.ports,e.to,'UNKNOWN_PORT'),an=find(s.nodes,a.node,'UNKNOWN_NODE'),bn=find(s.nodes,b.node,'UNKNOWN_NODE');
    const start=a.cell??an.cell,goal=b.cell??bn.cell;if(!adapter.has(start)||!adapter.has(goal)||start===goal)throw Error('INVALID_ROUTE_ENDPOINTS');
    return {a,b,an,bn,start,goal};
  }
  function optionsFor(s,e,ep){
    const opts=routeOptions(copy(s),copy(e))??{};
    if(typeof opts!=='object'||Array.isArray(opts))throw Error('INVALID_ROUTE_OPTIONS');
    // Other physical pieces block traversal even when their graph edges are empty.
    const blocked=new Set(opts.blocked??[]);
    for(const c of placement(s).keys())if(c!==ep.start&&c!==ep.goal)blocked.add(c);
    const occupied=new Set(opts.occupied??[]);
    for(const other of s.edges)if(other.id!==e.id)for(const k of other.slots)occupied.add(k);
    return {...opts,blocked,occupied,startDirection:ep.a.side??opts.startDirection,endDirection:ep.b.side??opts.endDirection};
  }
  function routed(g,edge,steps){
    const s=g.snapshot();if(s.edges.some(e=>e.id===edge.id))throw Error('DUPLICATE_EDGE');
    const ep=endpoints(s,edge),opts=optionsFor(s,edge,ep);
    const result=steps===undefined?router.find(ep.start,ep.goal,opts):router.validate(ep.start,ep.goal,steps,opts);
    if(!result.ok)throw Error(result.reason??('ROUTE_'+String(result.status).toUpperCase()));
    const {route,slots,cost,...metadata}=edge;
    return g.connect({...metadata,slots:result.slots,cost:result.cost,route:{cells:result.cells,steps:result.steps}});
  }
  function checkState(s){
    placement(s);
    for(const e of s.edges){
      if(!e.route)continue; // Non-spatial graph edges remain supported.
      const ep=endpoints(s,e),r=router.validate(ep.start,ep.goal,e.route.steps,optionsFor(s,e,ep));
      if(!r.ok)throw Error('EXISTING_ROUTE_INVALID:'+e.id+':'+r.reason);
      if(JSON.stringify(r.cells)!==JSON.stringify(e.route.cells)||JSON.stringify(r.steps)!==JSON.stringify(e.route.steps)||JSON.stringify(r.slots)!==JSON.stringify(e.slots)||r.cost!==e.cost)throw Error('NONCANONICAL_ROUTE:'+e.id);
    }
    const verdict=validate(copy(s));if(verdict!==true&&verdict?.ok!==true)throw Error(verdict?.reason??'GAME_RULE_REJECTED');
  }
  checkState(current);
  function simulate(commands){
    if(!Array.isArray(commands)||commands.length===0)throw Error('EMPTY_EDIT');
    const g=restoreNetwork(current),results=[];
    for(const input of commands){
      const c=copy(input);if(!c||typeof c.type!=='string')throw Error('INVALID_COMMAND');
      const s=g.snapshot();
      switch(c.type){
        case 'add-node':results.push(g.addNode(c.node));break;
        case 'add-port':results.push(g.addPort(c.port));break;
        case 'remove-node':if(!g.removeNode(c.id))throw Error('UNKNOWN_NODE');break;
        case 'remove-port':if(!g.removePort(c.id))throw Error('UNKNOWN_PORT');break;
        case 'remove-edge':if(!g.disconnect(c.id))throw Error('UNKNOWN_EDGE');break;
        case 'connect':results.push(routed(g,c.edge,c.steps));break;
        case 'reroute':{
          const old=find(s.edges,c.id,'UNKNOWN_EDGE');g.disconnect(c.id);
          results.push(routed(g,old,c.steps));break;
        }
        case 'move-node':{
          const old=find(s.nodes,c.id,'UNKNOWN_NODE'),ports=s.ports.filter(p=>p.node===c.id),ids=new Set(ports.map(p=>p.id));
          const edges=s.edges.filter(e=>ids.has(e.from)||ids.has(e.to));
          const updates=new Map();for(const p of c.ports??[]){if(!ids.has(p.id)||updates.has(p.id))throw Error('INVALID_PORT_UPDATE');updates.set(p.id,p)}
          if(c.cell===undefined)throw Error('MISSING_NODE_CELL');
          if(old.cells!==undefined&&c.cells===undefined)throw Error('MISSING_FOOTPRINT');
          if(c.routes!==undefined&&(!Array.isArray(c.routes)||new Set(c.routes.map(r=>r.id)).size!==c.routes.length||c.routes.some(r=>!edges.some(e=>e.id===r.id&&e.route))))throw Error('INVALID_ROUTE_UPDATE');
          const routes=new Map((c.routes??[]).map(r=>[r.id,r.steps]));
          g.removeNode(c.id);
          const node={...old,cell:c.cell};if(c.cells!==undefined)node.cells=c.cells;
          g.addNode(node);
          for(const p of ports){const update=updates.get(p.id);
            if(p.cell!==undefined&&update?.cell===undefined)throw Error('MISSING_PORT_CELL');
            g.addPort({...p,...(update?.cell!==undefined?{cell:update.cell}:{}),...(update?.side!==undefined?{side:update.side}:{})});
          }
          for(const e of edges){if(e.route)results.push(routed(g,e,routes.get(e.id)));else g.connect(e)}
          break;
        }
        default:throw Error('UNKNOWN_COMMAND');
      }
    }
    const next=g.snapshot();checkState(next);
    const before=new Map(current.edges.map(e=>[e.id,e])),after=new Map(next.edges.map(e=>[e.id,e]));
    const added=next.edges.filter(e=>!before.has(e.id)).map(e=>e.id),removed=current.edges.filter(e=>!after.has(e.id)).map(e=>e.id);
    const changed=next.edges.filter(e=>before.has(e.id)&&JSON.stringify(before.get(e.id))!==JSON.stringify(e)).map(e=>e.id);
    const total=s=>s.edges.reduce((sum,e)=>sum+e.cost,0);
    return {ok:true,revision,snapshot:next,results,diff:{added,removed,changed,costDelta:total(next)-total(current)}};
  }
  function preview(commands){try{return simulate(commands)}catch(e){return reason(e)}}
  function push(stack,state){if(historyLimit){stack.push(state);if(stack.length>historyLimit)stack.shift()}}
  function commit(commands,{expectedRevision=revision}={}){
    if(expectedRevision!==revision)return reason(Error('STALE_REVISION'));
    const result=preview(commands);if(!result.ok)return result;
    if(JSON.stringify(result.snapshot)===JSON.stringify(current))return {...result,changed:false};
    push(undoStack,current);redoStack=[];current=copy(result.snapshot);revision++;
    return {...result,revision,changed:true};
  }
  function travel(from,to){
    if(!from.length)return reason(Error('EMPTY_HISTORY'));
    try{checkState(from.at(-1));push(to,current);current=from.pop();revision++;return {ok:true,revision,snapshot:copy(current)}}catch(e){return reason(e)}
  }
  return {preview,commit,undo:()=>travel(undoStack,redoStack),redo:()=>travel(redoStack,undoStack),
    snapshot:()=>copy(current),get revision(){return revision},get canUndo(){return undoStack.length>0},get canRedo(){return redoStack.length>0}};
}
