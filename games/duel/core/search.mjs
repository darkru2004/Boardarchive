// Observation-only entry point. No real hidden state is accepted here.
// Sampled perfect-information search is a baseline; not full IS-MCTS.
export function chooseBySampling({observation,seat,adapter,random,samples=8,depth=2,maxNodes=4000}){
  for(const k of ['sampleWorld','legalActions','apply','actor','evaluate','terminal'])if(typeof adapter?.[k]!=='function')throw Error('MISSING_SEARCH_'+k);
  if(![0,1].includes(seat)||typeof random!=='function'||![samples,depth,maxNodes].every(x=>Number.isSafeInteger(x)&&x>0)||!Array.isArray(observation?.legalActions))throw Error('INVALID_SEARCH');
  const actions=observation.legalActions;if(!actions.length)return {action:null,nodes:0,samples:0};
  const key=a=>JSON.stringify(a,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
  const sums=actions.map(()=>0);let nodes=0,completed=0;const LIMIT=Symbol('limit');
  function walk(s,d,alpha,beta){if(nodes>=maxNodes)throw LIMIT;nodes++;const terminal=adapter.terminal(s);if(terminal||d<=0){const v=adapter.evaluate(s,seat);if(!Number.isFinite(v))throw Error('INVALID_EVALUATION');return v;}
    const actor=adapter.actor(s);if(actor!==0&&actor!==1)throw Error('INVALID_SEARCH_ACTOR');const moves=adapter.legalActions(s,actor);if(!moves.length)throw Error('SEARCH_DEADLOCK');const max=actor===seat;let best=max?-Infinity:Infinity;
    for(const move of moves){const v=walk(adapter.apply(s,move,actor),d-1,alpha,beta);if(max){best=Math.max(best,v);alpha=Math.max(alpha,best);}else{best=Math.min(best,v);beta=Math.min(beta,best);}if(beta<=alpha)break;}return best;}
  for(let i=0;i<samples;i++){const s=adapter.sampleWorld(JSON.parse(JSON.stringify(observation)),seat,random);const moves=adapter.legalActions(s,seat);const allowed=new Set(moves.map(key));if(adapter.actor(s)!==seat||actions.some(a=>!allowed.has(key(a)))||allowed.size!==actions.length)throw Error('SAMPLED_ROOT_MISMATCH');
    try{const values=actions.map(a=>walk(adapter.apply(s,a,seat),depth-1,-Infinity,Infinity));values.forEach((v,j)=>sums[j]+=v);completed++;}catch(e){if(e!==LIMIT)throw e;break;}}
  let best=0;for(let i=1;i<actions.length;i++)if(sums[i]>sums[best])best=i;
  return {action:JSON.parse(JSON.stringify(actions[best])),nodes,samples:completed,values:completed?sums.map(v=>v/completed):null,fallback:completed===0};
}
