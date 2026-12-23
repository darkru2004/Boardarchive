import * as engine from '../games/the-resistance/rules.js';
import {makeRng} from '../sdk/core/rng.js';
function runChecks(engine,makeRng){
 const {newGame,currentSeat,isOver,legalMoves,applyMove,viewFor,result}=engine;
 function assert(ok,msg){if(!ok)throw Error(msg);}
 function setup(n,seed){return newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng:makeRng(seed)});}
 function move(s,m){applyMove(s,m);}
 function propose(s){move(s,legalMoves(s)[0]);}
 function voteAll(s,v){while(s.phase==='vote')move(s,{type:'vote',approve:v});}
 function missionAll(s,f){while(s.phase==='mission')move(s,legalMoves(s).find(x=>x.fail===f)||legalMoves(s)[0]);}
 let games=0,steps=0,spy=0,resistance=0;
 for(let n=5;n<=10;n++){
  let s=setup(n,42);assert(JSON.stringify(s)===JSON.stringify(setup(n,42)),'seed');
  assert(s.roles.filter(r=>r==='spy').length===[2,2,3,3,3,4][n-5],'role count');
  for(let i=0;i<n;i++){let v=viewFor(s,i);assert(!('roles'in v)&&!('pending'in v)&&v.revealedRoles===null,'private state');assert(v.knownSpies.length===(v.role==='spy'?s.roles.filter(r=>r==='spy').length:0),'known spies');}
  for(let i=0;i<5;i++){propose(s);voteAll(s,false);}assert(s.winner==='spy'&&s.endReason==='five-rejections','five rejects');
  s=setup(n,7);for(let i=0;i<3;i++){propose(s);voteAll(s,true);missionAll(s,false);}assert(s.winner==='resistance','3 success');
  s=setup(n,11);for(let i=0;i<3;i++){move(s,legalMoves(s).find(x=>x.team.some(i=>s.roles[i]==='spy')));voteAll(s,true);missionAll(s,true);}assert(s.winner==='spy','3 fail');
  s=setup(n,12);propose(s);const first=currentSeat(s);const before=JSON.stringify(s);try{move(s,{type:'vote',approve:1});throw Error('accepted invalid');}catch(e){assert(e.message==='illegal move','invalid accepted');}assert(JSON.stringify(s)===before,'invalid mutation');move(s,{type:'vote',approve:true});const other=(first+1)%n;let v=viewFor(s,other);assert(!('pending'in v)&&!v.history.length,'early ballot leak');
  const alt=JSON.parse(JSON.stringify(s));alt.pending[first]=false;assert(JSON.stringify(v)===JSON.stringify(viewFor(alt,other)),'ballot inference leak');
  if(n%2===0){s=setup(n,9);propose(s);for(let i=0;i<n;i++)move(s,{type:'vote',approve:i<n/2});assert(s.rejections===1&&s.phase==='team','tie');}
  if(n>=7){for(const failCount of [1,2]){s=setup(n,23);for(let j=0;j<3;j++){move(s,legalMoves(s).find(x=>x.team.some(i=>s.roles[i]==='spy')));voteAll(s,true);missionAll(s,j===0);}assert(s.round===3,'round 4 reach');move(s,legalMoves(s).find(x=>x.team.filter(i=>s.roles[i]==='spy').length>=2));voteAll(s,true);let remaining=failCount;while(s.phase==='mission'){const canFail=legalMoves(s).some(x=>x.fail===true);const fail=canFail&&remaining>0;if(fail)remaining--;move(s,{type:'mission',fail});}assert(s.missions[3].success===(failCount===1),'4th threshold');}}
  for(let seed=1;seed<=200;seed++){s=setup(n,seed);const rng=makeRng(seed+10000);let count=0;while(!isOver(s)){assert(++count<500,'termination');let m=legalMoves(s);assert(m.length>0,'no legal moves');s=JSON.parse(JSON.stringify(s));move(s,rng.pick(m));}assert(result(s).ranking.filter(x=>x.rank===1).length===s.roles.filter(r=>r===s.winner).length,'ranking');games++;steps+=count;if(s.winner==='spy')spy++;else resistance++;}
 }
 return {games,steps,spy,resistance};
}
console.log('The Resistance rules:',runChecks(engine,makeRng));
