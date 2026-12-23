import {rules} from '../games/cascadia/cascadia-rules.mjs';
import {data} from '../games/cascadia/cascadia-data.mjs';
function runTests(rules,data){
 const assert=(x,m)=>{if(!x)throw Error(m)},rngFor=seed=>({next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}});
 assert(data.tiles.length===85&&data.starters.length===5&&data.tiles.filter(t=>t.keystone).length===25,"counts");
 for(const h of data.habitats)assert(data.tiles.filter(t=>t.habitats.includes(h)).length===29,"habitat balance");
 for(const a of data.animals)assert(data.tiles.filter(t=>t.wildlife.includes(a)).length===32,"wildlife balance");
 for(let d=0;d<6;d++)assert(rules.neighbor(rules.neighbor("0,0",d),(d+3)%6)==="0,0","opposite");
 const id=data.tiles.find(t=>t.habitats.length===2).id;for(let d=0;d<6;d++)assert(rules.edges(id,1)[(d+1)%6]===rules.edges(id,0)[d],"rotation");
 const pure=data.tiles.find(t=>t.habitats[0]==="mountain"&&t.keystone).id,tile=(id,rotation=0,animal=null)=>({id,rotation,animal});
 assert(rules.habitatScore({"0,0":tile(pure),"1,0":tile(pure)}).mountain===2,"matching corridor");
 assert(rules.habitatScore({"0,0":tile(pure),"2,0":tile(pure)}).mountain===1,"disconnected corridor");
 const elk=Object.fromEntries(Array.from({length:5},(_,i)=>[`${i},0`,tile(pure,0,"elk")]));assert(rules.wildlifeScore(elk).elk===15,"elk optimal 4+1");
 assert(rules.wildlifeScore({"0,0":tile(pure,0,"bear"),"1,0":tile(pure,0,"bear")}).bear===4,"bear pair");
 let games=0,turns=0,wipes=0,paid=0;
 for(let n=1;n<=4;n++)for(let seed=1;seed<=200;seed++){const rng=rngFor(seed+1000*n),s=rules.newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng,options:{mode:seed%2?"A":"family"}});while(!s.over){const i=s.active,b=s.boards[i];const a=s.marketWildlife.find(x=>s.marketWildlife.filter(y=>y===x).length===3);if(a&&rng.next()<.5){const m={t:"wipe",free:true,indices:[0,1,2,3].filter(j=>s.marketWildlife[j]===a)};if(rules.validate(s,m)){rules.applyMove(s,m,rng);wipes++;}}
 if(s.nature[i]&&rng.next()<.1){rules.applyMove(s,{t:"wipe",indices:[0,2]},rng);paid++;}
 const t=Math.floor(rng.next()*4),w=s.nature[i]&&rng.next()<.4?Math.floor(rng.next()*4):t,ps=rules.frontier(b),p=ps[Math.floor(rng.next()*ps.length)],rot=Math.floor(rng.next()*6);const ms=rules.placements(s,t,w,p,rot);assert(ms.length>0,"no moves");const m=ms.length>1?ms[1+Math.floor(rng.next()*(ms.length-1))]:ms[0];assert(rules.validate(s,m),"invalid generated");rules.applyMove(s,m,rng);turns++;
 const boardTokens=s.boards.flatMap(b=>Object.values(b).map(t=>t.animal).filter(Boolean));assert(s.bag.length+s.marketWildlife.filter(Boolean).length+s.discardWildlife.length+boardTokens.length===100,"wildlife conservation");assert(s.nature.every(x=>Number.isInteger(x)&&x>=0),"nature nonnegative");assert(s.boards.every(b=>Object.keys(b).length<=23),"board overflow");assert(JSON.stringify(JSON.parse(JSON.stringify(s)))===JSON.stringify(s),"serialization");const used=[...s.deck,...s.marketTiles.filter(Boolean),...s.discardTiles,...s.boards.flatMap(b=>Object.values(b).map(t=>t.id).filter(id=>id>=16))];assert(used.length===20*Math.max(2,n)+3&&new Set(used).size===used.length,"tile conservation");}
 assert(s.turn===20*n&&s.boards.every(b=>Object.keys(b).length===23),"terminal turns");assert(rules.result(s).ranking.length===n,"result");games++;}
 return {games,turns,wipes,paid};
}
console.log(JSON.stringify(runTests(rules,data)));
