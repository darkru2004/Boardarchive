import {CITIES,POSTS,hasModule} from './expansion-data.js';
export const COLORS=[0,1,2,3,4];
export const sum=a=>a.reduce((x,y)=>x+y,0);
export const countCards=p=>p.owned.length;
export function coloredCounts(p){const a=[0,0,0,0,0];for(const c of p.owned)if(c.col!=null)a[c.col]++;return a;}
export function bonuses(p){const a=[0,0,0,0,0];for(const c of p.owned)if(c.col!=null)a[c.col]+=c.units;return a;}
export const prestige=(p,reg)=>sum(p.owned.map(x=>reg.get(x.id).pts))+3*p.nobles.length+(p.posts.includes('post-prestige')?p.posts.length:0);
export function cityMet(p,city,reg){
  const counts=coloredCounts(p);
  return prestige(p,reg)>=city.pts&&city.req.every((x,i)=>counts[i]>=x)&&(!city.other||COLORS.some(i=>city.req[i]===0&&counts[i]>=city.other));
}
export const eligibleCities=(s,p,reg)=>s.cities.filter(id=>cityMet(p,CITIES.find(c=>c.id===id),reg));
export const postChoices=p=>POSTS.filter(x=>!p.posts.includes(x.id)&&x.req.every((n,i)=>coloredCounts(p)[i]>=n)).map(x=>x.id);
export const nobleChoices=(s,p,nobles)=>s.nobles.filter(k=>nobles[k].every((n,i)=>coloredCounts(p)[i]>=n));
export const hasPost=(p,id)=>p.posts.includes(id);
export const holdsOn=(s,id)=>s.holds.filter(h=>h.id===id);
export const accessible=(s,id,seat)=>holdsOn(s,id).every(h=>h.seat===seat);
export const ownHolds=(s,seat,id)=>s.holds.filter(h=>h.seat===seat&&(id===undefined||h.id===id)).length;
export function releaseHolds(s,id){s.holds=s.holds.filter(h=>h.id!==id);}
export const publicCards=s=>s.market.flatMap(row=>row.filter(id=>id!=null));
export function holdChoices(s,seat){
  if(!hasModule(s.mask,'stronghold'))return [];
  const out=[], own=s.holds.filter(h=>h.seat===seat);
  const reserve=3-own.length;
  for(const id of publicCards(s)){
    const h=holdsOn(s,id);
    if(h.length&&h[0].seat!==seat){
      if(h.length===1)out.push({t:'hold-remove',id});
      continue;
    }
    if(reserve>0)out.push({t:'hold-place',id,from:null});
    for(const from of new Set(own.map(x=>x.id)))if(from!==id)out.push({t:'hold-place',id,from});
  }
  return out;
}
export function applyHold(s,seat,m){
  if(!holdChoices(s,seat).some(x=>JSON.stringify(x)===JSON.stringify(m)))throw Error('illegal stronghold');
  if(m.t==='hold-remove')releaseHolds(s,m.id);
  else{
    if(m.from!==null)s.holds.splice(s.holds.findIndex(x=>x.seat===seat&&x.id===m.from),1);
    s.holds.push({seat,id:m.id});
  }
}
export const conquestTargets=(s,seat)=>hasModule(s.mask,'stronghold')?publicCards(s).filter(id=>ownHolds(s,seat,id)===3):[];
export function copyChoices(p){return p.owned.filter(x=>x.col!=null&&x.units>0).map(x=>x.id);}
export function makeOwned(card,source){
  if(card.effect==='copy'||card.effect==='copyThenFree1'){
    if(!source||source.col==null||source.units<1)throw Error('copy target required');
    return {id:card.id,col:source.col,units:source.units,copiedFromId:source.id,virtual:false};
  }
  return {id:card.id,col:card.col,units:card.units,copiedFromId:null,virtual:card.effect==='virtualGold2'};
}
function combinations(a,k){
  if(!k)return [[]];
  return a.flatMap((x,i)=>combinations(a.slice(i+1),k-1).map(t=>[x,...t]));
}
export function sacrificeChoices(p,card){
  if(!card.sacrifice)return [];
  const a=p.owned.filter(x=>x.col===card.sacrifice.color);
  const copied=a.filter(x=>x.copiedFromId!=null),normal=a.filter(x=>x.copiedFromId==null);
  const k=card.sacrifice.count;
  return combinations(copied,Math.min(k,copied.length)).flatMap(c=>combinations(normal,k-c.length).map(n=>[...c,...n].map(x=>x.id)));
}
// One plan per feasible quantity of virtual-gold cards. Normal colored tokens
// paid first; remaining gold units are allocated to one color at a time.
// Explicit alternative physical-gold payments are a later UI/FAQ gate.
export function paymentPlans(p,card){
  if(card.sacrifice)return sacrificeChoices(p,card).map(ids=>({sacrifice:ids,paid:[0,0,0,0,0,0],virtual:[]}));
  if((card.effect==='copy'||card.effect==='copyThenFree1')&&!copyChoices(p).length)return [];
  const b=bonuses(p),paid=COLORS.map(i=>Math.min(p.tok[i],Math.max(0,card.cost[i]-b[i])));
  const factor=hasPost(p,'gold-double')?2:1;
  const gold=sum(COLORS.map(i=>Math.ceil(Math.max(0,card.cost[i]-b[i]-paid[i])/factor)));
  const virtual=p.owned.filter(x=>x.virtual).map(x=>x.id);
  const plans=[];
  for(let n=0;n<=Math.min(virtual.length,Math.ceil(gold/2));n++){
    const physical=Math.max(0,gold-2*n);
    if(physical>p.tok[5])continue;
    for(const ids of combinations(virtual,n))plans.push({paid:[...paid,physical],virtual:ids,sacrifice:[]});
  }
  return plans;
}
export function applyPayment(s,seat,card,plan){
  const p=s.players[seat];
  if(!paymentPlans(p,card).some(x=>JSON.stringify(x)===JSON.stringify(plan)))throw Error('illegal payment');
  const removed=[...plan.virtual,...plan.sacrifice];
  p.owned=p.owned.filter(x=>!removed.includes(x.id));s.retired.push(...removed);
  plan.paid.forEach((n,i)=>{p.tok[i]-=n;s.supply[i]+=n;});
}
export function rankExpansion(s,reg){
  const city=hasModule(s.mask,'city');
  const a=s.players.map((p,seat)=>({seat,score:prestige(p,reg),cards:p.owned.length,qualifies:!city||eligibleCities(s,p,reg).length>0}));
  a.sort((x,y)=>Number(y.qualifies)-Number(x.qualifies)||y.score-x.score||x.cards-y.cards||x.seat-y.seat);
  return a.map((x,i)=>({seat:x.seat,score:x.score,rank:!i?1:(x.qualifies===a[i-1].qualifies&&x.score===a[i-1].score&&x.cards===a[i-1].cards?a.slice(0,i).findIndex(y=>y.qualifies===x.qualifies&&y.score===x.score&&y.cards===x.cards)+1:i+1)}));
}
