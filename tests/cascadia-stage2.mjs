import {scoring,enabledCards} from '../games/cascadia/cascadia-scoring.mjs';
function fixtures(scoring,enabled){
 let checks=0;const assert=(x,m)=>{if(!x)throw Error(m);checks++};
 const defs={1:{habitats:["forest","prairie"]},2:{habitats:["river","mountain"]},3:{habitats:["wetland"]}},edges=(id,r)=>Array.from({length:6},(_,d)=>defs[id].habitats[(d+r)%2]||defs[id].habitats[0]);
 const board=(rows)=>Object.fromEntries(rows.map(([q,r,animal,id=1])=>[`${q},${r}`,{id,rotation:0,animal}]));
 const val=(rows,a,c)=>scoring.score(board(rows),{...Object.fromEntries(Object.keys(enabled).map(a=>[a,"A"])),[a]:c},defs,edges)[a];
 assert(val([[0,0,"bear"],[1,0,"bear"]],"bear","A")===4,"bear A");
 assert(val([[0,0,"bear"],[1,0,"bear"],[2,0,"bear"]],"bear","B")===10,"bear B");
 assert(val([[0,0,"bear"],[3,0,"bear"],[4,0,"bear"],[7,0,"bear"],[8,0,"bear"],[9,0,"bear"]],"bear","C")===18,"bear C");
 assert(val([[0,0,"bear"],[1,0,"bear"],[2,0,"bear"],[3,0,"bear"]],"bear","D")===13,"bear D");
 assert(val(Array.from({length:5},(_,i)=>[i,0,"elk"]),"elk","A")===15,"elk optimal");
 assert(val([[0,0,"elk"],[1,0,"elk"],[0,1,"elk"]],"elk","B")===9,"elk triangle");
 assert(val([[0,0,"elk"],[1,0,"elk"],[0,1,"elk"],[1,1,"elk"]],"elk","B")===13,"elk diamond");
 assert(val([[0,0,"elk"],[1,0,"elk"],[0,1,"elk"]],"elk","C")===7,"elk C");
 assert(val([[1,-1,"elk"],[1,0,"elk"],[0,1,"elk"],[-1,1,"elk"],[-1,0,"elk"],[0,-1,"elk"]],"elk","D")===21,"elk ring");
 assert(val([[1,-1,"elk"],[0,1,"elk"],[-1,0,"elk"]],"elk","D")===8,"elk ring gaps");
 assert(val([[0,0,"salmon"],[1,0,"salmon"]],"salmon","D")===0,"salmon D min");
 assert(val([[0,0,"salmon"],[1,0,"salmon"],[2,0,"salmon"],[1,1,"fox"]],"salmon","D")===4,"salmon unique neighbor");
 assert(val([[0,0,"salmon"],[1,0,"salmon"],[-1,1,"salmon"],[0,-1,"salmon"]],"salmon","A")===6,"only branched hub excluded");
 assert(val([[0,0,"salmon"],[1,0,"salmon"],[0,1,"salmon"]],"salmon","A")===8,"salmon triangle");
 assert(val([[0,0,"salmon"],[1,0,"salmon"],[2,0,"salmon"]],"salmon","B")===9,"salmon B");
 assert(val([[0,0,"hawk"],[2,0,"hawk"],[4,0,"hawk"]],"hawk","C")===6,"hawk blocked ray");
 assert(val([[0,0,"hawk"],[1,0,"hawk"]],"hawk","C")===0,"hawk adjacent");
 assert(val([[0,0,"hawk"],[2,0,"hawk"]],"hawk","B")===5,"hawk B");
 assert(val([[0,0,"hawk"],[1,0,"bear"],[2,0,"hawk"]],"hawk","D")===4,"hawk D");
 assert(val([[0,0,"fox"],[1,0,"bear"],[0,1,"bear"],[-1,1,"elk"],[-1,0,"elk"]],"fox","B")===5,"fox B");
 assert(val([[0,0,"fox"],[1,0,"bear"],[0,1,"bear"]],"fox","C")===2,"fox C");
 assert(val([[0,0,"fox"],[1,0,"fox"],[0,1,"bear"],[1,1,"bear"]],"fox","D")===5,"fox D");
 assert(scoring.pack(["a","b","c","d"],[[["a","b"],5],[["b","c"],9],[["c","d"],5]])===10,"optimal not greedy");
 for(const a of Object.keys(enabled))for(const c of enabled[a])assert(val([],a,c)===0,`${a} ${c} empty`);
 for(const c of ["E","F","G","KS","EC","invalid"]){let rejects=0;try{val([],"salmon",c)}catch{rejects++}assert(rejects===1,"reject unavailable card "+c);}
 let seed=27;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};let evaluations=0;
 for(let i=0;i<400;i++){const rows=[];for(let q=-2;q<=2;q++)for(let r=-2;r<=2;r++)if(Math.abs(q+r)<=2&&rnd()<.9)rows.push([q,r,rnd()<.85?Object.keys(enabled)[Math.floor(rnd()*5)]:null,1+Math.floor(rnd()*3)]);
 const b=board(rows);for(const a of Object.keys(enabled))for(const c of enabled[a]){const m=Object.fromEntries(Object.keys(enabled).map(x=>[x,x===a?c:"A"]));const v=scoring.score(b,m,defs,edges)[a];assert(Number.isInteger(v)&&v>=0,"invalid score");evaluations++;}}
 return {checks,evaluations,cards:Object.values(enabled).flat().length,blocked:0};
}
console.log(JSON.stringify(fixtures(scoring,enabledCards)));
