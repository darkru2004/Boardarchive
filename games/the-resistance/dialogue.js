// Public-only dialogue routing for Resistance. No AI decisions, RNG or hidden roles.
const earlier=(x,c)=>x.round<c.round||x.round===c.round&&x.attempt<c.attempt;
const sameProposal=(x,c)=>x.round===c.round&&x.attempt===c.attempt;
const targets=c=>c.partner===undefined?[c.target]:[c.target,c.partner];
export function theoryDialogue(c,missions,history,name){
 const a=name(c.target),b=name(c.partner),both=a+'·'+b;
 const old=missions.filter(m=>m.round<c.round);
 const shared=old.filter(m=>m.fails>0&&m.team.includes(c.target)&&m.team.includes(c.partner)).at(-1);
 if(shared)return {key:'theory.shared_failure',prefix:'두 사람 의심 가설 · '+(shared.round+1)+'차 임무: 실패 카드 '+shared.fails+'장, '+both+' 모두 참가.'};
 const x=old.filter(m=>m.fails>0&&m.team.includes(c.target)).at(-1),y=old.filter(m=>m.fails>0&&m.team.includes(c.partner)).at(-1);
 if(x&&y)return {key:'theory.separate_failure',prefix:'두 사람 의심 가설 · '+a+': '+(x.round+1)+'차 실패 카드 '+x.fails+'장 / '+b+': '+(y.round+1)+'차 실패 카드 '+y.fails+'장 (각각 참가).'};
 const h=history.filter(h=>earlier(h,c)&&h.votes[c.target]&&h.votes[c.partner]).at(-1);
 if(h)return {key:'theory.shared_vote',prefix:'두 사람 의심 가설 · '+(h.round+1)+'차 '+h.attempt+'번째 제안: '+both+' 모두 찬성.'};
 return {key:'theory.initial',prefix:'의심 가설: '+both+'.'};
}
export function replyDialogue(c,claims,name){
 const prior=claims.find(x=>sameProposal(x,c)&&x.speaker===c.replyTo&&x.replyTo===undefined);
 if(!prior)return {key:c.kind==='suspect'?'claim.suspect':'claim.defend',type:'unlinked',prefix:'대상: '+name(c.target)+'.'};
 const accused=prior.kind==='suspect'&&targets(prior).includes(c.speaker);
 const shares=targets(prior).includes(c.target);
 if(accused&&c.target===prior.speaker&&c.kind==='suspect')return {key:'claim.counter',type:'counter',prefix:'반론 및 역의심 · '+name(c.target)+'.'};
 if(c.kind==='suspect'&&prior.kind==='suspect'&&prior.partner!==undefined&&shares)return {key:'reply.partial',type:'partial',prefix:'부분 동의 · '+name(c.target)+'.'};
 if(c.kind==='suspect')return {key:'claim.suspect',type:shares&&prior.kind==='suspect'?'suspect_agree':'suspect_new',prefix:(shares&&prior.kind==='suspect'?'의심 동의':'의심 의견')+' · '+name(c.target)+'.'};
 return {key:'claim.defend',type:shares&&prior.kind==='defend'?'defend_agree':'defend_disagree',prefix:(shares&&prior.kind==='defend'?'옹호 동의':'옹호 의견')+' · '+name(c.target)+'.'};
}
export function singleClaimDialogue(c,claims,missions){
 const at=claims.findIndex(x=>sameProposal(x,c)&&x.speaker===c.speaker&&x.replyTo===c.replyTo);
 const prior=claims.slice(0,at<0?claims.length:at);
 const counter=prior.some(x=>sameProposal(x,c)&&x.speaker===c.target&&targets(x).includes(c.speaker)&&x.kind==='suspect');
 const m=missions.filter(x=>x.round<c.round&&x.team.includes(c.target)).at(-1);
 const accusers=new Set(prior.filter(x=>sameProposal(x,c)&&x.kind==='suspect'&&targets(x).includes(c.target)).map(x=>x.speaker));
 if(c.kind==='suspect')return counter?'claim.counter':m&&!m.success?'claim.failed_member':'claim.suspect';
 return accusers.size>=2?'psy.defend_accused':m?.success?'claim.success_member':'claim.defend';
}
export function claimReaction(c,claims){
 const at=claims.findIndex(x=>sameProposal(x,c)&&x.speaker===c.speaker&&x.replyTo===c.replyTo);
 const prior=claims.slice(0,at<0?claims.length:at);
 if(c.partner!==undefined||c.replyTo!==undefined)return null;
 const previous=prior.filter(x=>earlier(x,c)&&x.speaker===c.speaker&&x.partner===undefined&&x.target===c.target).at(-1);
 if(previous&&previous.kind!==c.kind)return {key:'psy.switch_opinion',subject:c.speaker};
 if(previous&&c.kind==='suspect'&&previous.kind==='suspect')return {key:'psy.repeated_accusation',subject:c.speaker};
 if(c.kind==='suspect'){
  const accusers=new Set(prior.filter(x=>sameProposal(x,c)&&x.kind==='suspect'&&targets(x).includes(c.target)).map(x=>x.speaker));
  accusers.add(c.speaker);
  if(accusers.size>=2)return {key:'psy.warn_bandwagon',subject:c.speaker,accused:c.target,count:accusers.size};
 }
 return null;
}
export function mutualDispute(claims){
 return claims.some(x=>x.kind==='suspect'&&claims.some(y=>y.kind==='suspect'&&y.speaker!==x.speaker&&targets(x).includes(y.speaker)&&targets(y).includes(x.speaker)));
}
