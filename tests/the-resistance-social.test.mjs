import * as rules from '../games/the-resistance/rules.js';
import * as ai from '../games/the-resistance/ai.js';
import * as psy from '../games/the-resistance/psy.js';
import {makeRng} from '../sdk/core/rng.js';
function exercise(rules,ai,psy,makeRng,old=null){
 const assert=(b,m)=>{if(!b)throw Error(m)};
 const stats={games:0,actions:0,theories:0,replies:0,votes:0,changedVotes:0,priorChangedVotes:0,teams:0,changedTeams:0,priorChangedTeams:0,replySensitiveVotes:0,replyVotes:0,wins:{resistance:0,spy:0}};
 for(let n=5;n<=10;n++)for(let seed=1;seed<=40;seed++){
  let s=rules.newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng:makeRng(seed+n*1000)}),turn=0;
  const traits=i=>({skill:2+(i+seed)%9,bluff:5,aggression:5,risk:5,patience:5}),sr=makeRng(seed+7000);
  while(!rules.isOver(s)){
   assert(++turn<500,"nontermination");
   if(psy.discussionOpen(s)){
    const others=Array.from({length:n-1},(_,i)=>i+1);
    const human=psy.recordClaim(s,0,others[0],seed%2?'suspect':'defend',seed%2?{partner:others[1]}:{});
    assert(human,"human claim");if(human.partner!==undefined)stats.theories++;
    const responder=human.target,v=psy.discussionView(s,rules.viewFor(s,responder)),reply=psy.planReply(v,human,ai.observe(v,traits(responder)));
    assert(reply&&psy.recordClaim(s,responder,reply.target,reply.kind,reply),"response rejected");
    assert(!psy.recordClaim(s,responder,reply.target,reply.kind,reply),"duplicate reply");stats.replies++;
    for(const seat of others.slice(0,Math.min(6,Math.max(4,Math.ceil((n-1)*.65))))){
     const v=psy.discussionView(s,rules.viewFor(s,seat)),ob=ai.observe(v,traits(seat)),c=seat%2?psy.planTheory(v,traits(seat),ob,sr):psy.planClaim(v,traits(seat),ob,sr);
     assert(c&&psy.recordClaim(s,seat,c.target,c.kind,c.partner===undefined?{}:{partner:c.partner}),"bot claim rejected");
     if(c.partner!==undefined){stats.theories++;assert(c.target!==c.partner&&c.target!==seat&&c.partner!==seat,"invalid pair");assert(psy.theoryText({...c,speaker:seat,round:s.round,attempt:s.rejections+1},i=>'P'+i,v).includes('P'+c.partner),"pair text");}
    }
    assert(psy.closeDiscussion(s),"close");
    assert(!psy.recordClaim(s,1,0,'suspect'),"late claim");
   }
   const seat=rules.currentSeat(s),v=rules.viewFor(s,seat),p=traits(seat),projection=psy.discussionView(s,v),ds=seed*1000+turn;
   assert(!('roles'in projection)&&!('pending'in projection),"private leak");
   const actual=ai.chooseFromView(projection,p,makeRng(ds)),baseline=ai.chooseFromView(v,p,makeRng(ds));
   assert(rules.legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(actual.move)),"illegal");
   const diff=(a,b)=>JSON.stringify(a.move)!==JSON.stringify(b.move);
   if((s.phase==='vote'||s.phase==='team')&&projection.claims.length){
    const vote=s.phase==='vote',k=vote?'Votes':'Teams';stats[vote?'votes':'teams']++;stats['changed'+k]+=Number(diff(actual,baseline));
    if(old){const ov={...v,claims:projection.claims.filter(c=>c.replyTo===undefined).map(({speaker,target,kind,round,attempt})=>({speaker,target,kind,round,attempt}))};stats['priorChanged'+k]+=Number(diff(old.chooseFromView(ov,p,makeRng(ds)),old.chooseFromView(v,p,makeRng(ds))));}
    if(vote){stats.replyVotes++;const without={...projection,claims:projection.claims.filter(c=>c.replyTo===undefined)};stats.replySensitiveVotes+=Number(diff(actual,ai.chooseFromView(without,p,makeRng(ds))));}
   }
   rules.applyMove(s,actual.move);s=JSON.parse(JSON.stringify(s));
  }
  stats.games++;stats.actions+=turn;stats.wins[s.winner]++;
 }
 assert(stats.theories>0&&stats.replies>0&&stats.changedVotes>0&&stats.replySensitiveVotes>0,"no social effect");
 return stats;
}
console.log('Resistance social v3:',exercise(rules,ai,psy,makeRng));
