// Baseline AI. Only the acting seat's projected view may enter the policy.
// No private host state, pending ballots, opponent roles, or runtime LLM.
// A future PSY KIT adapter can replace suspicion or choose a legal move.
import {currentSeat,viewFor} from './rules.js';
import {socialModel,discussionView} from './psy.js';

const spyCounts={5:2,6:2,7:3,8:3,9:3,10:4};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const trait=(t,k)=>Number.isFinite(t?.[k])?clamp(t[k],0,10):5;
const level=t=>Math.max(2,Math.round(trait(t,'skill')));
const has=(mask,i)=>(mask&(1<<i))!==0;
const count=mask=>{let n=0;for(;mask;mask&=mask-1)n++;return n;};
const maskOf=seats=>seats.reduce((m,i)=>m|(1<<i),0);
const copy=x=>JSON.parse(JSON.stringify(x));

function assignments(v){
 const out=[];
 for(let mask=0;mask<(1<<v.n);mask++){
  if(has(mask,v.seat)||count(mask)!==spyCounts[v.n])continue;
  if(v.missions.some(m=>count(mask&maskOf(m.team))<m.fails))continue;
  out.push(mask);
 }
 return out;
}
function binomial(n,k,p){
 if(k>n)return 0;
 let c=1;for(let i=1;i<=k;i++)c=c*(n-i+1)/i;
 return c*p**k*(1-p)**(n-k);
}
function heuristic(v,l){
 const prior=spyCounts[v.n]/(v.n-1), p=Array(v.n).fill(prior);p[v.seat]=0;
 const missions=l===2?v.missions.slice(-1):v.missions;
 for(const m of missions){
  const others=m.team.filter(i=>i!==v.seat);
  for(const i of others)p[i]=clamp(p[i]+(m.fails?0.32*m.fails/Math.max(1,others.length):-0.08),0.01,0.99);
 }
 if(l>=3){for(const h of v.history){
  const m=v.missions.find(x=>x.round===h.round&&h.approved);
  if(!m)continue;
  for(let i=0;i<v.n;i++)if(i!==v.seat&&h.votes[i]&&!m.success)p[i]=clamp(p[i]+0.025,0.01,0.99);
 }}
 if(l>=4){for(const m of v.missions)if(m.fails===m.team.filter(i=>i!==v.seat).length&&m.fails>0)
  for(const i of m.team)if(i!==v.seat)p[i]=1;}
 return p;
}
function infer(v,l){
 if(v.role==='spy')return {probabilities:Array.from({length:v.n},(_,i)=>v.knownSpies.includes(i)?1:0),worlds:null};
 if(l<5)return {probabilities:heuristic(v,l),worlds:null};
 const worlds=assignments(v).map(mask=>{
  let w=1;
  for(const m of v.missions){
   const k=count(mask&maskOf(m.team));
   // Successful missions are not proof of innocence: spies can submit success.
   const p=l>=7?(m.round===3&&v.n>=7?0.65:0.72):0.65;
   w*=Math.max(1e-12,binomial(k,m.fails,p));
  }
  if(l>=6)for(const h of v.history){
   const spies=count(mask&maskOf(h.team)),danger=spies>=(v.n>=7&&h.round===3?2:1);
   // Weak evidence only. Do not treat a vote as a revelation of role.
   const scale=l>=9?0.10:0.06;
   const a=has(mask,h.leader);w*=a?(danger?1+scale:1-scale):1;
   for(let i=0;i<v.n;i++)if(i!==v.seat&&has(mask,i))w*=h.votes[i]===danger?1+scale:1-scale;
  }
  return {mask,w};
 });
 const sum=worlds.reduce((a,x)=>a+x.w,0);
 if(!sum)return {probabilities:heuristic(v,l),worlds:null};
 const probabilities=Array(v.n).fill(0);
 for(const x of worlds){x.w/=sum;for(let i=0;i<v.n;i++)if(has(x.mask,i))probabilities[i]+=x.w;}
 return {probabilities,worlds};
}
export function observe(v,traits={}){
 const l=level(traits),model=socialModel(v,infer(v,l),l,traits);
 const pairs=Array.from({length:v.n},()=>Array(v.n).fill(0));
 if(model.worlds)for(const {mask,w} of model.worlds){
  const seats=Array.from({length:v.n},(_,i)=>i).filter(i=>has(mask,i));
  for(const i of seats)for(const j of seats)if(i!==j)pairs[i][j]+=w;
 }
 return {seat:v.seat,role:v.role,level:l,suspicion:model.probabilities,pairs:model.worlds?pairs:null,publicHistory:copy(v.history),missions:copy(v.missions)};
}
function teamRisk(team,threshold,model,l){
 const mask=maskOf(team);
 if(l>=5&&model.worlds)return model.worlds.reduce((a,x)=>a+(count(x.mask&mask)>=threshold?x.w:0),0);
 // Independent approximation for introductory levels.
 let d=[1];for(const i of team){const p=model.probabilities[i],next=Array(d.length+1).fill(0);d.forEach((x,k)=>{next[k]+=x*(1-p);next[k+1]+=x*p;});d=next;}
 return d.slice(threshold).reduce((a,b)=>a+b,0);
}
function chooseBaseline(v,traits,rng,model){
 const l=level(traits),spy=v.role==='spy',moves=v.legalMoves;
 const risk=trait(traits,'risk'),bluff=trait(traits,'bluff'),patience=trait(traits,'patience'),aggression=trait(traits,'aggression');
 const successes=v.missions.filter(m=>m.success).length,failures=v.missions.length-successes;
 const threshold=v.failThreshold;
 const noise=(11-l)*0.012;
 const known=team=>team.filter(i=>v.knownSpies.includes(i)).length;
 // Expected information from testing ONE member of a competing pair.
 // Repeating a lineup provides less ability to distinguish those hypotheses.
 const previous=v.history.at(-1);
 const hypotheses=(v.claims||[]).filter(c=>c.partner!==undefined && v.round-c.round<=1);
 const hypothesis=hypotheses.filter(c=>c.speaker===v.seat).at(-1) || hypotheses.at(-1);
 function probe(team){
  if(l<3 || successes===2 || failures===2)return 0;
  const split=hypothesis && team.includes(hypothesis.target)!==team.includes(hypothesis.partner);
  const fresh=team.filter(i=>i!==v.seat&&!v.missions.some(m=>m.team.includes(i))).length/team.length;
  const repeat=previous&&!previous.approved&&previous.team.every(i=>team.includes(i))&&previous.team.length===team.length;
  const request=(v.exchanges||[]).findLast(q=>q.answer==='test' && v.round-q.round<=1);
  return ((split&&l>=5?.13:0)+fresh*.045-(repeat?.09:0)+(request&&team.includes(request.target)?.045:0))*(.55+risk*.09);
 }
 const cover=spy && l>=6 && successes<2 && failures<2;
 const publicHeat=i=>v.missions.reduce((n,m)=>n+(m.team.includes(i)?m.fails/m.team.length:0),0)+(model.social?.heat[i]||0)*.2;
 const teamScore=team=>{
  if(spy){
   const k=known(team);
   let score=k>=threshold?1:0;
   if(l>=4)score-=Math.max(0,k-threshold)*(0.06+bluff*0.008);
   if(l>=7&&k<threshold&&successes===2)score-=0.4;
   if(l>=8&&successes<2&&failures<2)score+=team.includes(v.seat)?0.03:0;
   if(l>=5&&model.social)score-=team.reduce((a,i)=>a+Math.max(0,model.social.heat[i]),0)*(.025+bluff*.004);
   if(cover){
    const exposed=team.filter(i=>v.knownSpies.includes(i)).reduce((n,i)=>n+publicHeat(i),0);
    score-=exposed*(.08+bluff*.015);
   }
   return score;
  }
  let score=-teamRisk(team,threshold,model,l)+probe(team);
  if(l>=4)score+=team.includes(v.seat)?0.08:0;
  if(l>=8&&successes===2)score-=0.25*teamRisk(team,threshold,model,l);
  if(l>=10)score-=0.035*team.reduce((a,i)=>a+model.probabilities[i],0);
  return score;
 };
 if(v.phase==='team'){
  let best=null,bestScore=-Infinity;
  for(const m of moves){const s=teamScore(m.team)+(rng.next()-.5)*noise;if(s>bestScore){best=m;bestScore=s;}}
  return {move:best,reason:spy?'spy-team':'risk-ranked-team'};
 }
 if(v.phase==='vote'){
  let approve;
  if(v.rejections===4)approve=!spy;
  else if(spy){
   const k=known(v.team);
   approve=k>=threshold;
   // Vary visible voting, especially when no immediate victory is at stake.
   if(cover && !approve && !v.missions.length)approve=rng.chance(.28+patience*.035);
   else if(cover && rng.chance((bluff+patience)*.009))approve=!approve;
   if(l>=6&&model.social&&v.rejections<3&&successes<2&&failures<2&&k>=threshold&&model.social.heat[v.seat]>=1.5&&rng.chance(bluff*.035))approve=false;
  }else{
   const danger=teamRisk(v.team,threshold,model,l);
   let tolerance=clamp((l>=5?.33:.48)+(risk-5)*0.035+(v.rejections*0.085)-(l>=7&&successes===2?0.10:0),0.2,0.93);
   // Compare the opening lineup with an unknown lineup of the same size.
   // Team contamination by itself is commonplace, especially at seven seats.
   if(!v.missions.length){
    let clean=1;for(let j=0;j<v.team.length;j++)clean*=(v.n-spyCounts[v.n]-j)/(v.n-j);
    const contrast=!v.team.includes(v.seat)&&patience>=7?.045:0;
    tolerance=clamp(1-clean+.055+(risk-5)*.035+v.rejections*.045-contrast,.44,.94);
   }
   tolerance+=probe(v.team);
   // A public argument can change both belief and willingness to take the risk.
   // The speaker's own declared stance creates soft commitment, not a forced vote.
   const claims=(v.claims||[]).filter(c=>c.round===v.round&&c.attempt===v.rejections+1&&c.speaker===v.seat&&[c.target,c.partner].some(i=>v.team.includes(i)));
   const commitment=claims.reduce((n,c)=>n+(c.kind==='suspect'?1:-1),0);
   const pressure=model.social?clamp(v.team.reduce((n,i)=>n+model.social.adjustment[i],0)*.10,-.18,.18):0;
   const stance=clamp(commitment*(l>=5?.13:.07),-.20,.20);
   approve=danger+pressure+stance+(rng.next()-.5)*noise<=tolerance;
   if(v.leader===v.seat&&(!model.social||l<5||danger+pressure+stance<tolerance+.08))approve=true;
  }
  return {move:moves.find(m=>m.approve===approve),reason:approve?'approve':'reject'};
 }
 if(v.phase==='mission'){
  if(!spy)return {move:moves[0],reason:'loyal-success'};
  const teammates=v.team.filter(i=>v.knownSpies.includes(i));
  const k=teammates.length;
  // Common public rotation lets spies avoid redundant failures without reading secret ballots.
  const rotation=(v.round+v.leader)%Math.max(1,k);
  const order=teammates.slice(rotation).concat(teammates.slice(0,rotation));
  let fail;
  if(l<=3)fail=k>=threshold||rng.chance(0.5);
  else if(k<threshold)fail=false;
  else if(l===4)fail=true;
  else {
   fail=order.slice(0,threshold).includes(v.seat);
   if(fail && cover && threshold===1 && k===1 && l>=7){
    const vouched=(v.claims||[]).some(c=>c.kind==='defend' && c.target===v.seat && c.speaker!==v.seat);
    const chance=clamp(.09+bluff*.032+patience*.018-aggression*.012+(vouched?.08:0)-v.round*.12,0,.55);
    fail=!rng.chance(chance);
   }
  }
  return {move:moves.find(m=>m.fail===fail),reason:fail?'sabotage':'cover-or-success'};
 }
 return null;
}
// Adapter is synchronous and optional. Only detached projected data and legal moves
// are supplied; malformed output falls back to the baseline. No persistent engine
// state or public speech is added to the base rules in this stage.
export function chooseFromView(v,traits,rng,{psychology}={}){
 if(!v||v.currentSeat!==v.seat||!v.legalMoves?.length)throw Error('no acting seat');
 if(traits?.random)return {move:rng.pick(v.legalMoves),reason:'random'};
 const l=level(traits),model=socialModel(v,infer(v,l),l,traits);
 if(typeof psychology?.choose==='function'){
  try{
   const choice=psychology.choose({view:copy(v),traits:copy(traits||{}),observation:{seat:v.seat,role:v.role,level:l,suspicion:model.probabilities.slice()},rng});
   const legal=v.legalMoves.find(m=>JSON.stringify(m)===JSON.stringify(choice?.move));
   if(legal)return {move:legal,reason:'psychology'};
  }catch{/* optional adapter must not interrupt a legal turn */}
 }
 return chooseBaseline(v,traits,rng,model);
}
export function botChoose(state,traits,rng,options={}){
 return chooseFromView(discussionView(state,viewFor(state,currentSeat(state))),traits,rng,options);
}
