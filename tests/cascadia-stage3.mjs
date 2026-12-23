import {rules} from '../games/cascadia/cascadia-rules.mjs';
import {challenges} from '../games/cascadia/cascadia-challenges.mjs';
import {data} from '../games/cascadia/cascadia-data.mjs';
function testStage3(rules,challenges,data){
 const assert=(v,m)=>{if(!v)throw Error(m)},rngFor=seed=>({next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}});
 let games=0,turns=0,checks=0;const test=(v,m)=>{assert(v,m);checks++};
 test(challenges.scenarios.length===15,"15 definitions");test(challenges.scenarios.filter(c=>c.available).length===15,"15 active");
 for(const c of challenges.scenarios){
 if(!c.available){let rejected=false;try{rules.newGame({players:[{seat:0}],rng:rngFor(1),options:{scenario:c.id}})}catch{rejected=true}test(rejected,"reject blocked");continue;}
 for(let seed=1;seed<=30;seed++){const rng=rngFor(seed),s=rules.newGame({players:[{seat:0}],rng,options:{scenario:c.id}});test(JSON.stringify(s.mode)===JSON.stringify(c.cards),"locked cards");test(!challenges.evaluate(s,0,rules).passed,"not passed early");
 while(!s.over){const i=Math.floor(rng.next()*4),front=rules.frontier(s.boards[0]),pos=front[Math.floor(rng.next()*front.length)],ms=rules.placements(s,i,i,pos,Math.floor(rng.next()*6));const m=ms[ms.length-1];assert(rules.validate(s,m),"valid scenario turn");rules.applyMove(s,m,rng);turns++;}
 const p=rules.result(s).detail[0],e=p.challenge;test(e.id===c.id&&e.passed===e.goals.every(g=>g.met),"result objective consistency");test(e.goals[0].value===p.score,"total");games++;}}
 const rng=rngFor(99);for(const options of [{restriction:3},{restriction:4},{restriction:8},{restriction:9},{scenario:"landmarks-01"},{mode:"E"},{quick:true}]){let rejected=false;try{rules.newGame({players:[{seat:0}],rng,options})}catch{rejected=true}test(rejected,"reject unavailable mode");}
 for(let n=2;n<=4;n++)for(const c of challenges.scenarios){const rr=rngFor(n*100+c.minimum),g=rules.newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng:rr,options:{scenario:c.id}});while(!g.over){const i=Math.floor(rr.next()*4),ps=rules.frontier(g.boards[g.active]),m=rules.placements(g,i,i,ps[Math.floor(rr.next()*ps.length)],Math.floor(rr.next()*6)).at(-1);rules.applyMove(g,m,rr);turns++;}test(rules.result(g).detail.every(p=>p.challenge?.id===c.id),"multiplayer scenario results");games++;}
 const st=rules.newGame({players:[{seat:0}],rng,options:{scenario:"base-13"}});test(!challenges.evaluate(st,0,rules).passed,"terminal guard");
 const a=challenges.progress(["base-01","base-01","landmarks-01","bogus"]);test(a.base===1&&a.expansion===0,"unique progress");
 const tile=data.tiles.find(t=>t.habitats.length===1&&t.habitats[0]==="mountain").id,b=Object.fromEntries([0,1,2,5,6,7].map(q=>[`${q},0`,{id:tile,rotation:0,animal:null}]));test(rules.habitatScore(b,3).mountain===6,"exact three corridors");test(rules.habitatScore(b,4).mountain===0,"minimum 5");
 return{games,turns,checks,active:15,blocked:0};
}
console.log(JSON.stringify(testStage3(rules,challenges,data)));
