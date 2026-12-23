import {makeRng} from '../sdk/core/rng.js';
import * as rules from '../games/the-resistance/rules.js';
import * as newAI from '../games/the-resistance/ai.js';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as newP from '../games/the-resistance/psy.js';

import * as inquiry from '../games/the-resistance/inquiry.js';
import assert from 'node:assert/strict';
const name=i=>'P'+(i+1),sample=Number(process.argv[2]||50);
// node tools/measure-resistance-discussion.mjs 40 /path/to/v0.3.1-checkout
const versions=[];
if(process.argv[3]){
 const moduleAt=file=>import(pathToFileURL(resolve(process.argv[3],'games/the-resistance',file)));
 versions.push(['old',await moduleAt('ai.js'),await moduleAt('psy.js')]);
}
versions.push(['new',newAI,newP]);
for(const [version,ai,psy] of versions){
 const byN=[],behavior={vote:[0,0],team:[0,0],answer:[0,0],personality:[0,0],cover:[0,0],revision:0,privacy:0};
 let example, revisions;
 const levels=Object.fromEntries([2,3,4,5,6,7,8,9,10].map(l=>[l,[0,0]]));
 for(let n=5;n<=10;n++){
  const st={n,win:0,five:0,openYes:0,openVotes:0,streak:0,proposals:0,openPass:0};
  for(let seed=1;seed<=sample;seed++){
   const s=rules.newGame({players:Array.from({length:n},(_,seat)=>({seat})),rng:makeRng(n*1000+seed)});
   const tr=i=>({skill:2+(seed+i)%9,patience:2+(seed+3*i)%9,aggression:2+(seed*3+i)%9,risk:2+(seed*2+i)%9,bluff:2+(seed+5*i)%9});
   let turn=0;
   while(!rules.isOver(s)){

    if(psy.discussionOpen(s)){
     const asker=(s.leader+1)%n||1;
     if(version==='new'){
      const v=psy.discussionView(s,rules.viewFor(s,asker));
      const q=inquiry.planQuestion(v,0,tr(asker));
      if(q){inquiry.recordExchange(s,q);inquiry.recordExchange(s,null,seed%2?'trust':'doubt');}
     }
     // Same scheduled opportunities and policy RNG in each version; no UI timers.
     for(let j=0;j<Math.min(n,3);j++){
      const i=(s.leader+j)%n,v=psy.discussionView(s,rules.viewFor(s,i)),ob=ai.observe(v,tr(i)),rng=makeRng(173*turn+j+seed);
      const c=(j===1 && v.missions.length?psy.planTheory(v,tr(i),ob,rng):null)||psy.planClaim(v,tr(i),ob,rng);
      if(!c)continue;
      const row=psy.recordClaim(s,i,c.target,c.kind,c);if(!row)continue;
      if(c.partner!==undefined){
       const prev=v.claims.findLast(x=>x.speaker===i && x.partner!==undefined && x.round<v.round);
       if(prev && ![row.target,row.partner].every(x=>[prev.target,prev.partner].includes(x))){
        behavior.revision++;
        if(!revisions)revisions={game:[n,seed],text:psy.theoryText(row,name,v),round:v.round+1,old:[prev.target,prev.partner].map(name),speaker:name(i)};
       }
       const responder=c.target,rv=psy.discussionView(s,rules.viewFor(s,responder)),r=psy.planReply(rv,row,ai.observe(rv,tr(responder)));
       if(r)psy.recordClaim(s,responder,r.target,r.kind,r);
      }
     }
     psy.closeDiscussion(s);
    }
    const i=rules.currentSeat(s),v=psy.discussionView(s,rules.viewFor(s,i)),t=tr(i),ds=seed*100000+turn++;
    const decide=(projection=v,traits=t)=>ai.chooseFromView(projection,traits,makeRng(ds)).move;
    const move=decide(),diff=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);
    if((s.phase==='team'||s.phase==='vote') && v.claims?.length){
     const a=behavior[s.phase];a[1]++;if(diff(move,decide({...v,claims:[],exchanges:[]})))a[0]++;
     if(i!==0 && s.phase==='vote' && version==='new'){
      const q=v.exchanges.findLast(q=>q.round===v.round&&q.attempt===v.rejections+1);
      if(q){const alt=k=>({...v,exchanges:v.exchanges.map(x=>x===q?{...x,answer:k}:x)});
       const yes=decide(alt('trust')),no=decide(alt('doubt'));behavior.answer[1]++;
       if(diff(yes,no)){behavior.answer[0]++;if(!example && q.reason==='vote' && v.role==='resistance' && yes.approve && !no.approve)example={n,seed,round:v.round+1,attempt:q.attempt,asker:name(q.asker),target:name(q.target),voter:name(i),team:v.team.map(name),question:inquiry.questionText(q,name,v.claims),prior:v.claims.find(c=>c.round===q.refRound&&c.attempt===q.refAttempt&&c.speaker===0&&c.target===q.target),answers:inquiry.answers(q,name),votes:[yes,no]};}
      }
     }
     if(v.role==='resistance' && s.phase==='vote'){
      if(turn%3===0){behavior.personality[1]++;behavior.personality[0]+=+diff(decide(v,{...t,aggression:2,patience:9,risk:2}),decide(v,{...t,aggression:9,patience:2,risk:9}));}
      if(turn%7===0){
       const other=structuredClone(s);const spy=other.roles.findIndex((r,j)=>j!==i&&r==='spy'),loyal=other.roles.findIndex((r,j)=>j!==i&&r==='resistance');
       [other.roles[spy],other.roles[loyal]]=[other.roles[loyal],other.roles[spy]];other.pending=other.pending.map(x=>x===null?null:!x);
       assert.deepEqual(ai.botChoose(other,t,makeRng(ds)).move,move);behavior.privacy++;
      }
     }
    }
    if(s.phase==='mission' && v.role==='spy' && !s.round && v.team.filter(i=>v.knownSpies.includes(i)).length===1 && t.skill>=7){behavior.cover[1]++;behavior.cover[0]+=+!move.fail;}
    if(s.phase==='team'&&v.role==='resistance'&&s.round>=1 && turn%3===0){
      for(const l of [2,3,4,5,6,7,8,9,10]){
       const proposed=decide(v,{...t,skill:l}).team;
       levels[l][1]++;levels[l][0]+=+(proposed.filter(i=>s.roles[i]==='spy').length<v.failThreshold);
      }
    }
    rules.applyMove(s,move);assert.ok(turn<500);
   }
   const first=s.history[0];st.openYes+=first.votes.filter(Boolean).length;st.openVotes+=n;st.openPass+=+first.approved;
   st.win+=+(s.winner==='resistance');st.five+=+(s.endReason==='five-rejections');
   st.streak+=s.history.filter(h=>h.attempt>=2&&!h.approved).length;st.proposals+=s.history.length;
  }
  byN.push(st);
 }
 console.log(JSON.stringify({version,sample,byN,behavior,levels,example,revisions}));
}
