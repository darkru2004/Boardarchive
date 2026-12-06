import {rules} from '../games/cascadia-rules.mjs';
import {challenges} from '../games/cascadia-challenges.mjs';
import {data} from '../games/cascadia-data.mjs';
function testStage3(rules,challenges,data){
 const assert=(v,m)=>{if(!v)throw Error(m)},rngFor=seed=>({next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}});
 let games=0,turns=0,checks=0;const test=(v,m)=>{assert(v,m);checks++};
 test(challenges.scenarios.length===25,"25 definitions");test(challenges.scenarios.filter(c=>c.available).length===25,"25 active");
 for(const c of challenges.scenarios){
 if(!c.available){let rejected=false;try{rules.newGame({players:[{seat:0}],rng:rngFor(1),options:{scenario:c.id}})}catch{rejected=true}test(rejected,"reject blocked");continue;}
 for(let seed=1;seed<=30;seed++){const rng=rngFor(seed),s=rules.newGame({players:[{seat:0}],rng,options:{scenario:c.id}});test(JSON.stringify(s.mode)===JSON.stringify(c.cards),"locked cards");test(!challenges.evaluate(s,0,rules).passed,"not passed early");
 while(!s.over){const i=Math.floor(rng.next()*4),front=rules.frontier(s.boards[0]),pos=front[Math.floor(rng.next()*front.length)],ms=rules.placements(s,i,i,pos,Math.floor(rng.next()*6));const m=ms[ms.length-1];assert(rules.validate(s,m),"valid scenario turn");rules.applyMove(s,m,rng);turns++;}
 const p=rules.result(s).detail[0],e=p.challenge;test(e.id===c.id&&e.passed===e.goals.every(g=>g.met),"result objective consistency");test(e.goals[0].value===p.score,"total");games++;}}
 for(const r of [3,4,8,9])for(let n=2;n<=4;n++)for(let seed=1;seed<=30;seed++){const rng=rngFor(seed+100*n),s=rules.newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng,options:{restriction:r}});while(!s.over){const i=Math.floor(rng.next()*4),b=s.boards[s.active],front=rules.frontier(b),pos=front[Math.floor(rng.next()*front.length)],ms=rules.placements(s,i,i,pos,Math.floor(rng.next()*6));const m=ms[ms.length-1];if(r===9)assert(m.target!==m.pos,"forbidden target");rules.applyMove(s,m,rng);turns++;}test(rules.result(s).detail.some(x=>x.restrictionAchievement===`restriction-0${r}`),"restriction winner");games++;}
 const rng=rngFor(99),s=rules.newGame({players:[{seat:0},{seat:1}],rng,options:{restriction:8}});s.nature[s.active]=1;test(!rules.validate(s,{t:"wipe",indices:[0]}),"cost two");s.nature[s.active]=2;rules.applyMove(s,{t:"wipe",indices:[0]},rng);test(s.nature[s.active]===0,"paid two");
 const st=rules.newGame({players:[{seat:0}],rng,options:{scenario:"base-13"}});test(!challenges.evaluate(st,0,rules).passed,"terminal guard");
 const a=challenges.progress(["base-01","base-01","landmarks-01","bogus"]);test(a.base===1&&a.expansion===1,"unique progress");
 const tile=data.tiles.find(t=>t.habitats.length===1&&t.habitats[0]==="mountain").id,b=Object.fromEntries([0,1,2,5,6,7].map(q=>[`${q},0`,{id:tile,rotation:0,animal:null}]));test(rules.habitatScore(b,3).mountain===6,"exact three corridors");test(rules.habitatScore(b,4).mountain===0,"minimum 5");
 return{games,turns,checks,active:25,blocked:0};
}
console.log(JSON.stringify(testStage3(rules,challenges,data)));
