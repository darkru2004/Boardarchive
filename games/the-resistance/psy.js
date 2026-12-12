import {exchanges} from './inquiry.js';
// Resistance-specific PSY prototype. Public structured claims are opinions, not facts.
// The core rules remain unchanged; this ledger contains only public discussion.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const validSeat=(n,i)=>Number.isInteger(i)&&i>=0&&i<n;
export const proposalKey=v=>v.round+':'+(v.rejections+1);
export function publicClaims(s){
 return (Array.isArray(s.psy?.claims)?s.psy.claims:[]).filter(c=>c&&validSeat(s.n,c.speaker)&&validSeat(s.n,c.target)&&c.speaker!==c.target&&['suspect','defend'].includes(c.kind)&&Number.isInteger(c.round)&&c.round>=0&&c.round<5&&Number.isInteger(c.attempt)&&c.attempt>=1&&c.attempt<=5).map(c=>({speaker:c.speaker,target:c.target,kind:c.kind,round:c.round,attempt:c.attempt,...(c.kind==='suspect'&&validSeat(s.n,c.partner)&&c.partner!==c.speaker&&c.partner!==c.target?{partner:c.partner}:{}),...(validSeat(s.n,c.replyTo)&&c.replyTo!==c.speaker?{replyTo:c.replyTo}:{})}));
}
export function discussionOpen(s){return s.phase==='vote'&&s.cursor===0&&s.psy?.closed!==proposalKey(s);}
export function recordClaim(s,speaker,target,kind,extra={}){
 if(!discussionOpen(s)||!validSeat(s.n,speaker)||!validSeat(s.n,target)||speaker===target||!['suspect','defend'].includes(kind))return null;
 const claims=publicClaims(s),attempt=s.rejections+1;
 const current=claims.filter(c=>c.round===s.round&&c.attempt===attempt);
 const reply=extra.replyTo!==undefined, pair=extra.partner!==undefined;
 if(pair&&(kind!=='suspect'||!validSeat(s.n,extra.partner)||extra.partner===speaker||extra.partner===target))return null;
 if(reply&&(!validSeat(s.n,extra.replyTo)||extra.replyTo===speaker||!current.some(c=>c.speaker===extra.replyTo&&c.replyTo===undefined)))return null;
 if(current.some(c=>c.speaker===speaker&&(reply?c.replyTo!==undefined:c.replyTo===undefined)))return null;
 const claim={speaker,target,kind,round:s.round,attempt,...(pair?{partner:extra.partner}:{}),...(reply?{replyTo:extra.replyTo}:{})};
 s.psy={...s.psy,closed:s.psy?.closed??null,claims:[...claims,claim]};return claim;
}
export function closeDiscussion(s){if(!discussionOpen(s))return false;s.psy={...s.psy,closed:proposalKey(s),claims:publicClaims(s)};return true;}
export function discussionView(s,v){return {...v,claims:publicClaims(s),exchanges:exchanges(s)};}
function actualClaims(v){return (v.claims||[]).filter(c=>c.round<v.round||c.round===v.round&&c.attempt<=v.rejections+1||v.history.some(h=>h.round===c.round&&h.attempt===c.attempt));}
export function socialSignals(v,probabilities,level,traits={}){
 const all=actualClaims(v),current=all.filter(c=>c.round===v.round&&c.attempt===v.rejections+1&&v.phase==='vote');
 const credibility=Array(v.n).fill(1),heat=Array(v.n).fill(0),adjustment=Array(v.n).fill(0);
 // Compare claims to later public votes, not to actual concealed roles. Contradiction
 // is weak evidence: team rejection can have many other causes.
 for(const c of all){
  const h=v.history.find(h=>h.round===c.round&&h.attempt===c.attempt);
  if(!h||![c.target,c.partner].some(i=>h.team.includes(i)))continue;
  const conflict=(c.kind==='suspect'&&h.votes[c.speaker])||(c.kind==='defend'&&!h.votes[c.speaker]);
  if(conflict)credibility[c.speaker]=Math.max(.35,credibility[c.speaker]-.14);
 }
 // A reasoned prediction earns trust only after public evidence appears.
 const answers=(v.exchanges||[]).filter(q=>q.answer);
 for(const q of answers){
  const m=v.missions.find(m=>m.round===q.round && m.team.includes(q.target));
  const h=v.history.find(h=>h.round===q.round && h.attempt===q.attempt);
  if(!h || !h.team.includes(q.target))continue;
  if(q.answer==='trust'||q.answer==='doubt'){
   const supports=q.answer==='trust';
   credibility[q.player]=clamp(credibility[q.player]+(h.votes[q.player]===supports?.08:-.16),.35,1.22);
   if(m && h.approved)credibility[q.player]=clamp(credibility[q.player]+(supports===m.success?.05:-.05),.35,1.22);
  }
 }
 const recent=all.filter(c=>v.round-c.round<=1);
 const echoes=new Map();
 for(const c of recent){
  const sign=c.kind==='suspect'?1:-1;
  const decay=current.includes(c)?1:.35;
  const targets=c.partner===undefined?[c.target]:[c.target,c.partner],weight=c.replyTo===undefined?1:.85;
  for(const i of targets)heat[i]+=sign*decay*weight;
  if(c.speaker===v.seat)continue;
  const reliability=credibility[c.speaker]*(1-.65*(probabilities[c.speaker]??.5));
  for(const i of targets){
   const key=[c.round,c.attempt,i,sign].join('/');
   const repetitions=echoes.get(key)||0;echoes.set(key,repetitions+1);
   const independence=.65+(traits.patience??5)*.07;
   const discount=1/(1+repetitions*independence);
   const suspicion=probabilities[i];
   const bias=1+clamp((suspicion-.5)*sign*((traits.aggression??5)-5)*.07,-.13,.13);
   adjustment[i]+=sign*reliability*decay*weight*discount*bias/(targets.length===2?1.35:1);
  }
 }
 for(const q of answers){
  if(q.player===v.seat || v.round-q.round>1)continue;
  const sign=q.answer==='trust'?-1:q.answer==='doubt'?1:0;
  const fresh=q.round===v.round && q.attempt===v.rejections+1;
  adjustment[q.target]+=sign*credibility[q.player]*(1-.65*probabilities[q.player])*(fresh?.62:.24);
 }
 const strength=level<=2?.16:level<=4?.34:level<=6?.58:level<=8?.78:.95;
 return {credibility,heat:heat.map(x=>clamp(x,-3,3)),adjustment:adjustment.map(x=>clamp(x*strength,-1.15,1.15))};
}
export function socialModel(v,model,level,traits={}){
 if(!v.claims?.length&&!v.exchanges?.some(q=>q.answer))return model;
 const signal=socialSignals(v,model.probabilities,level,traits);
 if(v.role==='spy')return {...model,social:signal};
 // Preserve impossible worlds and certain roles. Speech is bounded soft evidence.
 if(model.worlds){
  const opinions=actualClaims(v);
  // Overdefending someone after two independent public warnings is weak
  // evidence of a link. Attacking a heavily exposed seat is cheap for either side.
  const links=[];
  if(level>=7)for(const [index,c] of opinions.entries()){
   if(c.kind!=='defend'||v.round-c.round>1||c.speaker===v.seat||c.target===v.seat)continue;
   const witnesses=new Set(opinions.slice(0,index).filter(p=>p.kind==='suspect'&&p.speaker!==c.speaker&&p.round===c.round&&p.attempt===c.attempt&&[p.target,p.partner].includes(c.target)).map(p=>p.speaker));
   if(witnesses.size>=2)links.push((1<<c.speaker)|(1<<c.target));
  }
  const pairs=opinions.filter(c=>c.kind==='suspect'&&c.partner!==undefined&&c.speaker!==v.seat&&v.round-c.round<=1);
  const worlds=model.worlds.map(x=>{let delta=0;for(let i=0;i<v.n;i++)if(x.mask&(1<<i))delta+=signal.adjustment[i];
   let pair=0;for(const c of pairs)if((x.mask&(1<<c.target))&&(x.mask&(1<<c.partner)))pair+=signal.credibility[c.speaker]*(1-.65*model.probabilities[c.speaker])*(c.round===v.round?.35:.12);
   return {mask:x.mask,w:x.w*Math.exp(delta+Math.min(.65,pair)+Math.min(.21,links.filter(mask=>(mask&x.mask)===mask).length*.07))};});
  const sum=worlds.reduce((a,x)=>a+x.w,0),p=Array(v.n).fill(0);
  if(sum>0){for(const x of worlds){x.w/=sum;for(let i=0;i<v.n;i++)if(x.mask&(1<<i))p[i]+=x.w;}return {worlds,probabilities:p,social:signal};}
 }
 const probabilities=model.probabilities.map((p,i)=>p<=0||p>=1?p:1/(1+Math.exp(-Math.log(p/(1-p))-signal.adjustment[i])));
 return {...model,probabilities,social:signal};
}
export function planClaim(v,traits,observation,rng){
 if(v.phase!=='vote')return null;
 const current=(v.claims||[]).filter(c=>c.round===v.round&&c.attempt===v.rejections+1);
 if(current.some(c=>c.speaker===v.seat&&c.replyTo===undefined))return null;
 const p=observation.suspicion,others=Array.from({length:v.n},(_,i)=>i).filter(i=>i!==v.seat);
 const l=observation.level,bluff=Number(traits?.bluff??5),risk=Number(traits?.risk??5),aggression=Number(traits?.aggression??5);
 const known=i=>v.knownSpies.includes(i);
 const signal=socialSignals(v,p,l);
 const incoming=current.filter(c=>[c.target,c.partner].includes(v.seat)&&c.kind==='suspect').at(-1);
 // Respond to a real accusation without disclosing one's actual role.
 if(incoming&&rng.chance(.35+aggression*.035))return {target:incoming.speaker,kind:'suspect'};
 const trail=(v.claims||[]).filter(c=>c.speaker===v.seat && c.replyTo===undefined);
 const values=others.map(i=>{
  let suspect,defend;
  if(v.role==='spy'){
   suspect=(known(i)?-.2:.7)+(v.team.includes(i)?.15:0)+signal.heat[i]*.08;
   defend=(known(i)?.55:.35)+(v.team.includes(i)?.22:0);
   // A spy can sustain a public cover story across proposals; a failed mission
   // involving its subject gives a credible occasion to abandon it.
   const last=trail.findLast(c=>c.target===i || c.partner===i);
   const intervening=last && v.missions.some(m=>m.round>=last.round && m.team.includes(i) && m.fails);
   if(l>=6 && last && !intervening){
    if(last.kind==='suspect')suspect+=.10+bluff*.012;
    else defend+=.10+(traits?.patience??5)*.012;
   }
   if(known(i)&&signal.heat[i]>=1.5&&l>=7)suspect=.85+bluff*.025; // distance from exposed ally
  }else{
   suspect=p[i]+(v.team.includes(i)?.12:0);
   defend=1-p[i]+(v.team.includes(i)?.1:0);
  }
  return [{target:i,kind:'suspect',score:suspect+(aggression-5)*.035+(rng.next()-.5)*.22},{target:i,kind:'defend',score:defend+(risk-5)*.02+(rng.next()-.5)*.22}];
 }).flat().sort((a,b)=>b.score-a.score);
 return values[0]?{target:values[0].target,kind:values[0].kind}:null;
}
export function claimText(c,name,claims=[],missions=[]){
 const target=name(c.target),at=claims.findIndex(x=>x.round===c.round&&x.attempt===c.attempt&&x.speaker===c.speaker&&x.replyTo===c.replyTo),prior=claims.slice(0,at<0?claims.length:at).find(x=>x.round===c.round&&x.attempt===c.attempt&&x.speaker===c.target&&[x.target,x.partner].includes(c.speaker)&&x.kind==='suspect');
 const priorMission=missions.filter(m=>m.round<c.round&&m.team.includes(c.target)).at(-1);
 if(c.kind==='suspect'){if(prior)return target+'의 의심에는 동의 못 해. 오히려 그쪽을 확인해야겠어.';if(priorMission&&!priorMission.success)return target+'도 실패한 임무에 있었어. 아직 의심스러워.';return target+' 쪽이 의심스러워. 이번 원정대는 신중하게 보자.';}
 if(priorMission?.success)return target+'은 성공한 임무에 있었지. 지금은 믿어볼 만해.';
 return target+' 쪽은 지금은 믿어볼 만해. 너무 몰아가지 말자.';
}

 // A public theory is an opinion about two seats, never a private role revelation.
export function planTheory(v,traits,observation,rng){
 if(v.phase!=='vote'||(v.claims||[]).some(c=>c.round===v.round&&c.attempt===v.rejections+1&&c.speaker===v.seat&&c.replyTo===undefined))return null;
 const others=Array.from({length:v.n},(_,i)=>i).filter(i=>i!==v.seat);
 const publicScore=i=>v.missions.reduce((n,m)=>n+(m.team.includes(i)?m.fails?0.7*m.fails/m.team.length:-.12:0),0)+v.history.reduce((n,h)=>n+(h.team.includes(i)&&h.approved?.07:0),0);
 const pairs=[];
 for(let a=0;a<others.length;a++)for(let b=a+1;b<others.length;b++){
  const i=others[a],j=others[b],shared=v.missions.some(m=>m.fails>0&&m.team.includes(i)&&m.team.includes(j));
  let score=publicScore(i)+publicScore(j)+(shared?.25:0);
  if(v.role==='resistance'){
   const joint=observation.pairs?.[i]?.[j];if(joint===0)continue;
   score+=(observation.suspicion[i]+observation.suspicion[j])*.7+(joint??0)*2;
  }
  else {
   for(const seat of [i,j]){
    if(!v.knownSpies.includes(seat))score+=.35;
    else if(observation.level>=7 && publicScore(seat)>.45)score+=.48;
   }
  } // plausible misdirection, not certainty
  score+=(rng.next()-.5)*.25;
  pairs.push({target:i,partner:j,kind:'suspect',score});
 }
 pairs.sort((a,b)=>b.score-a.score);return pairs[0]||null;
}
export function planReply(v,claim,observation){
 if(!claim||claim.speaker===v.seat||v.phase!=='vote'||(v.claims||[]).some(c=>c.round===v.round&&c.attempt===v.rejections+1&&c.speaker===v.seat&&c.replyTo!==undefined))return null;
 const accused=[claim.target,claim.partner].includes(v.seat);
 if(accused&&claim.kind==='suspect')return {target:claim.speaker,kind:'suspect',replyTo:claim.speaker};
 const targets=[claim.target,claim.partner].filter(i=>validSeat(v.n,i)&&i!==v.seat&&i!==claim.speaker);
 if(!targets.length)return {target:claim.speaker,kind:'defend',replyTo:claim.speaker};
 const target=targets.sort((a,b)=>observation.suspicion[b]-observation.suspicion[a])[0];
 const suspect=v.role==='spy'?!v.knownSpies.includes(target):observation.suspicion[target]>=.48;
 return {target,kind:suspect?'suspect':'defend',replyTo:claim.speaker};
}
export function theoryText(c,name,v){
 const a=name(c.target),b=name(c.partner),both=a+'·'+b;
 const old=v.missions.filter(m=>m.round<c.round);
 const shared=old.filter(m=>m.fails>0&&m.team.includes(c.target)&&m.team.includes(c.partner)).at(-1);
 if(shared)return (shared.round+1)+'차에 실패 카드 '+shared.fails+'장, '+both+' 둘 다 참가했어. 나는 이 두 사람의 조합이 수상해. 둘 다 스파이일 가능성도 봐야 해.';
 const x=old.filter(m=>m.fails>0&&m.team.includes(c.target)).at(-1),y=old.filter(m=>m.fails>0&&m.team.includes(c.partner)).at(-1);
 if(x&&y)return a+'은 '+(x.round+1)+'차, '+b+'은 '+(y.round+1)+'차 실패 카드가 나온 임무에 있었어. 둘이 스파이라는 가설을 세워볼게.';
 const h=v.history.filter(h=>h.round<c.round||h.round===c.round&&h.attempt<c.attempt).filter(h=>h.votes[c.target]&&h.votes[c.partner]).at(-1);
 if(h)return (h.round+1)+'차 '+h.attempt+'번째 제안에 '+both+' 둘 다 찬성했지. 우연일 수도 있지만 두 사람을 같이 의심해볼래.';
 return '아직 확실한 근거는 없어. 내 첫 가설은 '+both+'이야. 다음 투표와 임무로 확인하자.';
}
export function replyText(c,name,claims){
 const prior=claims.find(x=>x.speaker===c.replyTo&&x.round===c.round&&x.attempt===c.attempt&&x.replyTo===undefined);
 const target=name(c.target);
 if(!prior)return claimText(c,name,claims);
 if(c.target===c.replyTo&&c.kind==='suspect')return '나를 의심한다고? '+target+'의 판단에도 의문이 있어. 그렇게 판단한 건 납득하기 어려워.';
 if(c.kind==='suspect'&&prior.partner!==undefined&&[prior.target,prior.partner].includes(c.target))return '그 가설 중 '+target+'에 대한 의심에는 동의해. 다른 한 사람은 조금 더 지켜보자.';
 if(c.kind==='suspect')return (prior.kind==='suspect'?'그 의견에 일리가 있어. ':'나는 그 의견에 반대해. ')+target+'도 의심해야 한다고 봐.';
 return (prior.kind==='defend'?'그 의견에 동의해. ':'나는 그 의견과 달라. ')+target+'은 아직 배제할 근거가 부족해.';
}

// Pick a volunteer from an actor's public stake in this discussion. Silence
// remains available once there is no new disagreement, question or evidence.
export function discussionPriority(v,traits,ob){
 const current=v.claims.filter(c=>c.round===v.round && c.attempt===v.rejections+1);
 if(current.some(c=>c.speaker===v.seat && c.replyTo===undefined))return -Infinity;
 const aggression=traits?.aggression??5, patience=traits?.patience??5;
 const last=current.at(-1),targeted=last && [last.target,last.partner].includes(v.seat);
 const prior=v.claims.findLast(c=>c.speaker===v.seat && c.partner!==undefined && c.round<v.round);
 const changed=prior && ob.pairs && ob.pairs[prior.target][prior.partner]<.09;
 const disagreement=last && !targeted && last.speaker!==v.seat && (last.kind==='suspect'?ob.suspicion[last.target]<.28:ob.suspicion[last.target]>.7);
 return .42+(aggression-5)*.055+(5-patience)*.025+(v.leader===v.seat?.15:0)
  +(targeted?.65:0)+(changed?.45:0)+(disagreement?.4:0)-current.length*.22;
}
export function revisionPrefix(c,claims,missions,name){
 const previous=claims.filter(p=>p.speaker===c.speaker && p.kind==='suspect' && p.partner!==undefined && p.round<c.round).at(-1);
 if(!previous || c.partner===undefined || [c.target,c.partner].every(i=>[previous.target,previous.partner].includes(i)))return '';
 const intervening=missions.filter(m=>m.round>=previous.round && m.round<c.round).at(-1);
 if(!intervening)return '';
 return '전에는 '+name(previous.target)+'·'+name(previous.partner)+'을 같이 봤어. '+(intervening.round+1)+'차 결과까지 보니 내 가설을 바꿔야겠어. ';
}
