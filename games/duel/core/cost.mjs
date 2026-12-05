// Shared allocation primitive. Game-specific adapters own trade prices and discounts.
const nat=n=>Number.isSafeInteger(n)&&n>=0;
function checkMap(map,keys,label){if(!map||typeof map!=='object'||Array.isArray(map)||Object.entries(map).some(([k,v])=>!keys.includes(k)||!nat(v)))throw Error(`INVALID_${label}`);}
export function quoteCost({keys,required,coins=0,fixed={},choices=[],prices,free=false,budget=Infinity}){
  if(!Array.isArray(keys)||!keys.length||new Set(keys).size!==keys.length||keys.some(k=>typeof k!=='string'||!k)||!nat(coins)||!(nat(budget)||budget===Infinity)||typeof free!=='boolean')throw Error('INVALID_COST');
  checkMap(required,keys,'REQUIRED');checkMap(fixed,keys,'FIXED');checkMap(prices,keys,'PRICES');if(keys.some(k=>!nat(prices[k])))throw Error('MISSING_PRICE');
  if(!Array.isArray(choices)||choices.some(c=>!Array.isArray(c)||!c.length||new Set(c).size!==c.length||c.some(k=>!keys.includes(k))))throw Error('INVALID_CHOICES');
  const start=keys.map(k=>Math.max(0,(required[k]??0)-(fixed[k]??0)));
  if(free)return {coins:0,affordable:true,missing:{},allocation:[],free:true};
  const memo=new Map();
  function visit(i,need){const key=i+':'+need.join(',');if(memo.has(key))return memo.get(key);if(i===choices.length){const v={cost:need.reduce((s,n,j)=>s+n*prices[keys[j]],0),need,allocation:[]};memo.set(key,v);return v;}
    let best=null;for(const k of [null,...choices[i]]){const j=keys.indexOf(k);if(j>=0&&need[j]===0)continue;const next=[...need];if(j>=0)next[j]--;const v=visit(i+1,next);if(!best||v.cost<best.cost)best={...v,allocation:[k,...v.allocation]};}memo.set(key,best);return best;}
  const best=visit(0,start),total=coins+best.cost;if(!nat(total))throw Error('COST_OVERFLOW');return {coins:total,affordable:total<=budget,missing:Object.fromEntries(keys.map((k,i)=>[k,best.need[i]]).filter(([,v])=>v>0)),allocation:best.allocation,free:false};
}
