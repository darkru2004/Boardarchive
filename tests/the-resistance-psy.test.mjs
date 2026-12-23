import * as rules from '../games/the-resistance/rules.js';
import * as ai from '../games/the-resistance/ai.js';
import * as psy from '../games/the-resistance/psy.js';
import {makeRng} from '../sdk/core/rng.js';
function check(rules,ai,psy,makeRng){
 const {newGame,applyMove,currentSeat,legalMoves,isOver,viewFor}=rules;
 const {botChoose,chooseFromView,observe}=ai;
 const {recordClaim,closeDiscussion,discussionOpen,discussionView,planClaim,publicClaims}=psy;
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 const setup=(n,seed)=>newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng:makeRng(seed)});
 const stats={games:0,steps:0,claims:0,changed:0,eligible:0,teamChanged:0,teamEligible:0,voteChanged:0,voteEligible:0,spy:0,resistance:0,counterfactualChanged:0,counterfactualEligible:0};
 for(let n=5;n<=10;n++)for(let seed=1;seed<=60;seed++){
  let s=setup(n,n*1000+seed),turn=0;const traits=Array.from({length:n},(_,i)=>({skill:2+(i+seed)%9,aggression:5,bluff:5,risk:5,patience:5}));const speechRng=makeRng(seed+5000);
  while(!isOver(s)){
   assert(++turn<500,'nontermination');
   if(discussionOpen(s)){
    const speakers=Array.from({length:n},(_,i)=>(s.leader+i)%n).slice(0,3);
    for(const speaker of speakers){const v=discussionView(s,viewFor(s,speaker)),p=traits[speaker],c=planClaim(v,p,observe(v,p),speechRng);assert(!!c,'no claim');assert(!!recordClaim(s,speaker,c.target,c.kind),'claim rejected');assert(!recordClaim(s,speaker,c.target,c.kind),'repeat accepted');stats.claims++;}
    assert(closeDiscussion(s),'close');assert(!recordClaim(s,0,1,'suspect'),'late claim');assert(!discussionOpen(s),'reopened');
   }
   const seat=currentSeat(s),v=viewFor(s,seat),p=traits[seat],decisionSeed=seed*1000+turn;
   const actual=botChoose(s,p,makeRng(decisionSeed)),baseline=chooseFromView(v,p,makeRng(decisionSeed));
   assert(legalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(actual.move)),'illegal');
   if(publicClaims(s).length&&(s.phase==='team'||s.phase==='vote')){
    const changed=JSON.stringify(actual.move)!==JSON.stringify(baseline.move);
    stats.eligible++;stats.changed+=Number(changed);stats[s.phase+'Eligible']++;stats[s.phase+'Changed']+=Number(changed);
    if(v.role==='resistance'&&s.phase==='vote'){
     const social=discussionView(s,v),reverse={...social,claims:social.claims.map(c=>({...c,kind:c.kind==='suspect'?'defend':'suspect'}))};
     const a=chooseFromView(social,p,makeRng(decisionSeed)),b=chooseFromView(reverse,p,makeRng(decisionSeed));stats.counterfactualEligible++;stats.counterfactualChanged+=Number(JSON.stringify(a.move)!==JSON.stringify(b.move));
    }
   }
   const projected=discussionView(s,v);assert(!('roles'in projected)&&!('pending'in projected)&&projected.claims.every(c=>Object.keys(c).length===5),'private leakage');
   applyMove(s,actual.move);s=JSON.parse(JSON.stringify(s));
  }
  stats.games++;stats.steps+=turn;stats[s.winner]++;
 }
 assert(stats.changed>0&&stats.counterfactualChanged>0,'speech has no behavioral effect');
 return stats;
}
console.log('Resistance psychology:',check(rules,ai,psy,makeRng));
