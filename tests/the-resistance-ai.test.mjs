import * as engine from '../games/the-resistance/rules.js';
import * as ai from '../games/the-resistance/ai.js';
import {makeRng} from '../sdk/core/rng.js';
function checks(engine,ai,makeRng){
 const {newGame,currentSeat,isOver,legalMoves,applyMove,viewFor}=engine;
 const {botChoose,chooseFromView,observe}=ai;
 const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
 const setup=(n,seed)=>newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng:makeRng(seed)});
 const stats=[];
 for(let n=5;n<=10;n++){
  const stat={n,games:0,spy:0,resistance:0,steps:0};
  for(let i=0;i<60;i++){
   const s=setup(n,7000+n*100+i),rng=makeRng(i+9000);
   const traits=Array.from({length:n},(_,j)=>({skill:2+(i+j)%9,risk:5,bluff:5,patience:5,aggression:5}));
   let steps=0;
   while(!isOver(s)){
    assert(++steps<500,'termination');
    const seat=currentSeat(s),v=viewFor(s,seat),t=traits[seat];
    const before=JSON.stringify(s),c=botChoose(s,t,rng);
    assert(JSON.stringify(s)===before,'bot mutated rules');
    assert(legalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(c?.move)),'illegal AI move');
    if(i===0){
     const a=chooseFromView(v,t,makeRng(99));
     const b=botChoose(s,t,makeRng(99));
     assert(JSON.stringify(a)===JSON.stringify(b),'projection mismatch');
     const injected=chooseFromView(v,t,makeRng(99),{psychology:{choose:({view})=>{assert(!('roles'in view)&&!('pending'in view),'raw host state exposed');view.team.length=0;return {move:{type:'illegal'}};}}});
     assert(JSON.stringify(a)===JSON.stringify(injected),'adapter fallback');
     const legal=chooseFromView(v,t,makeRng(99),{psychology:{choose:({view})=>({move:view.legalMoves[0]})}});
     assert(legal.reason==='psychology','adapter legal override');
     const obs=observe(v,t);
     assert(obs.suspicion.length===n&&obs.suspicion.every(x=>Number.isFinite(x)&&x>=0&&x<=1+1e-9),'bad suspicion');
    }
    applyMove(s,c.move);
   }
   stat.games++;stat[s.winner]++;stat.steps+=steps;
  }
  stats.push(stat);
 }
 return stats;
}
console.log('Resistance AI:',checks(engine,ai,makeRng));
