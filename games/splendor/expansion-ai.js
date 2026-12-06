// Public-information character AI for the refreshed expansion engine.
// No deck order or opponents' private reservations are inspected.
import {CITIES,POSTS,hasModule} from './expansion-data.js';
import {COLORS,sum,bonuses,coloredCounts,prestige,accessible,publicCards,paymentPlans,hasPost,ownHolds,makeOwned,eligibleCities} from './expansion-rules.js';
const cap=(n,a,b)=>Math.max(a,Math.min(b,n));
const trait=(t,key,fallback)=>cap(Number.isFinite(t?.[key])?t[key]:fallback,0,10);
function cityDistance(p,s,reg){
  const b=coloredCounts(p),pts=prestige(p,reg);
  if(!s.cities.length)return Math.max(0,15-pts);
  return Math.min(...s.cities.map(id=>{
    const g=CITIES.find(c=>c.id===id);
    const need=sum(g.req.map((v,i)=>Math.max(0,v-b[i])));
    const other=g.other?Math.min(...COLORS.filter(i=>g.req[i]===0).map(i=>Math.max(0,g.other-b[i]))):0;
    return Math.max(0,g.pts-pts)+2.3*(need+other);
  }));
}
const distance=(req,counts)=>sum(req.map((x,i)=>Math.max(0,x-counts[i])));
function goals(s,p,reg,nobles){
  const b=coloredCounts(p);
  let v=0;
  for(const k of s.nobles)v+=1/(1+distance(nobles[k],b));
  if(hasModule(s.mask,'post'))for(const x of POSTS)if(!p.posts.includes(x.id))v+=1/(1+distance(x.req,b));
  return v;
}
function project(p,c,m,reg){
  const removed=[...(m.plan?.virtual||[]),...(m.plan?.sacrifice||[])];
  const source=m.copy==null?null:p.owned.find(x=>x.id===m.copy);
  return {...p,owned:[...p.owned.filter(x=>!removed.includes(x.id)),makeOwned(c,source)]};
}
function nearFinish(s,p,reg){return s.cities.length?eligibleCities(s,p,reg).length>0:prestige(p,reg)>=15;}
function cardNeed(p,c){
  if(!c.cost)return null;
  const b=bonuses(p),factor=hasPost(p,'gold-double')?2:1;
  const need=c.cost.map((v,i)=>Math.max(0,v-b[i]-p.tok[i]));
  const gold=p.tok[5]+p.owned.filter(x=>x.virtual).length*2;
  return {need,short:Math.max(0,sum(need.map(v=>Math.ceil(v/factor)))-gold)};
}
function threat(s,id,seat,reg,traits,info){
  if(id==null)return 0;
  const c=reg.get(id);
  const allies=new Set((info?.allySeats||[]).map(x=>typeof x==='object'?x.seat:x));
  let others=s.players.map((_,i)=>i).filter(i=>i!==seat&&!allies.has(i));
  const mode=traits?.targetMode;
  if(mode==='human'&&others.includes(info?.humanSeat))others=[info.humanSeat];
  if(mode==='rival'&&others.some(i=>(info?.rivalSeats||[]).includes(i)))others=others.filter(i=>(info.rivalSeats||[]).includes(i));
  if(mode==='leader'&&others.length){const best=Math.max(...others.map(i=>prestige(s.players[i],reg)));others=others.filter(i=>prestige(s.players[i],reg)===best);}
  let value=0;
  for(const i of others){
    if(!accessible(s,id,i))continue;
    const p=s.players[i];
    // Only visible owned cards, visible tokens and public market cards.
    const plans=paymentPlans(p,c);
    if(!plans.length)continue;
    const choices=c.effect==='copy'||c.effect==='copyThenFree1'?p.owned.filter(x=>x.col!=null).map(x=>x.id):[null];
    let wins=false;
    for(const plan of plans.slice(0,8))for(const copy of choices){
      const projected=project(p,c,{plan,copy},reg);
      if(nearFinish(s,projected,reg))wins=true;
    }
    value=Math.max(value,wins?22:c.pts*1.15+(c.units||0)*.35+(c.effect==='free2'||c.effect==='copyThenFree1'?1.4:0));
  }
  return value;
}
export function chooseExpansionMove(s,legal,traits,rng,reg,nobles,info={}){
  if(!legal.length)return null;
  if(legal.length===1)return legal[0];
  const seat=s.turn,p=s.players[seat],b=bonuses(p),pts=prestige(p,reg);
  const skill=trait(traits,'skill',5),agg=trait(traits,'aggression',5),risk=trait(traits,'risk',5),patience=trait(traits,'patience',5);
  const noise=(10-skill)*.38,late=Math.min(...s.players.map(x=>cityDistance(x,s,reg)))<=4;
  const ownDistance=cityDistance(p,s,reg),ownGoals=goals(s,p,reg,nobles);
  const market=publicCards(s).filter(id=>accessible(s,id,seat));
  const targets=[...market,...p.res.map(r=>r.id)].map(id=>reg.get(id))
    .filter(c=>c?.cost&&(!(c.effect==='copy'||c.effect==='copyThenFree1')||p.owned.some(x=>x.col!=null)))
    .map(c=>{const d=cardNeed(p,c);return {c,...d,value:(2+c.pts*(late?3:1.3)+(c.units||1)*.7)/(1+d.short+.12*sum(d.need))};})
    .sort((a,b)=>b.value-a.value||a.short-b.short);
  const target=targets[0],want=COLORS.map(i=>sum(targets.slice(0,5).map((x,j)=>x.need[i]*x.value/(j+1))));
  const threatCache=new Map(),getThreat=id=>{if(!threatCache.has(id))threatCache.set(id,threat(s,id,seat,reg,traits,info));return threatCache.get(id);};
  const scores=[];
  for(const m of legal){
    const c=m.id!=null?reg.get(m.id):null;let v=0;
    if(['buy','buy-reserved','conquest','free'].includes(m.t)){
      const q=project(p,c,m,reg),gain=prestige(q,reg)-pts,discount=sum(bonuses(q))-sum(b);
      v=9+gain*(late?5:2.1+agg*.14)+discount*(late?.8:1.5+patience*.16);
      v+=(ownDistance-cityDistance(q,s,reg))*(1.1+skill*.09)+(goals(s,q,reg,nobles)-ownGoals)*(2+patience*.5);
      v+=(c.effect==='virtualGold2'?2.3:c.effect==='copyThenFree1'?4:c.effect==='free2'?5:0);
      if(m.plan)v-=sum(m.plan.paid)*.16+m.plan.paid[5]*.28+m.plan.virtual.length*.45+m.plan.sacrifice.length*.55;
      if(m.t==='buy-reserved')v+=.6;
      if(m.t==='buy'||m.t==='conquest')v+=Math.min(5,getThreat(m.id))*.08*agg;
      if(nearFinish(s,q,reg))v+=skill>=4?100:25;
    }else if(m.t==='take'||m.t==='take2'){
      const cs=m.g||[m.c,m.c],qty=COLORS.map(i=>cs.filter(x=>x===i).length);
      v=2+sum(cs.map(i=>Math.max(.15,2.2-p.tok[i]*.55-b[i]*.22)+Math.min(2,want[i]*.08)));
      if(target)v+=sum(COLORS.map(i=>Math.min(target.need[i],qty[i])))*(1.8+skill*.10);
      v-=Math.max(0,sum(p.tok)+cs.length-10)*1.5;
      if(m.t==='take2'&&hasPost(p,'take-two-extra'))v+=1.1;
    }else if(m.t==='reserve'||m.t==='reserve-deck'){
      v=(s.supply[5]>0?1.7:0)+risk*.13-p.res.length*.7;
      if(c){v+=c.pts*.22;if(target?.c.id===c.id)v+=risk*.23;v+=getThreat(c.id)*agg*.17;}
      else v-=.4;
    }else if(m.t==='discard'){
      v=(m.c===5?-9:p.tok[m.c]-want[m.c]*.09)-(target&&m.c<5&&p.tok[m.c]<=Math.max(0,target.c.cost[m.c]-b[m.c])?6:0);
    }else if(m.t==='effect-gem')v=2-p.tok[m.c]*.35+(target?.need[m.c]||0)*.7+want[m.c]*.06;
    else if(m.t==='reserve-pick')v=c.pts*(late?2:1)+1.5*(c.units||0)-sum(c.cost||[])*.12;
    else if(m.t==='hold-place'){
      const n=ownHolds(s,seat,m.id);
      v=1.2+n*(1.2+patience*.18)+(c.pts||0)*.35;
      if(target?.c.id===m.id)v+=2;
      if(n===2&&paymentPlans(p,c).length)v+=5;
      v+=Math.min(8,getThreat(m.id))*agg*.11;
      if(m.from!=null)v-=.8+ownHolds(s,seat,m.from)*.75;
    }else if(m.t==='hold-remove'){
      v=.5+agg*.23+(target?.c.id===m.id?3:0);
      if(paymentPlans(p,c).length)v+=2;
    }else if(m.t==='skip-conquest')v=-2;
    else if(m.t==='post')v=({'gold-double':4.5,'buy-gem':4,'take-two-extra':2.5,'reserve-choice':1.8,'post-prestige':1.5+p.posts.length*1.2})[m.id]||1;
    else if(m.t==='noble'){
      v=2;for(const op of s.players)if(op!==p)v+=1/(1+distance(nobles[m.k],coloredCounts(op)));
    }
    // Weak characters occasionally make a plausible, not omniscient, choice.
    v+=(rng.next()-.5)*noise*2;
    scores.push({m,v});
  }
  scores.sort((a,b)=>b.v-a.v);
  const first=scores[0];
  if(first.v>=75&&skill>=4)return first.m;
  const slips=traits?.random?.45:Math.max(0,5-skill)*.035;
  if(slips&&rng.chance(slips)){
    const plausible=scores.filter(x=>x.v>=first.v-(traits?.random?12:6)).slice(0,6);
    return rng.pick(plausible).m;
  }
  return first.m;
}
