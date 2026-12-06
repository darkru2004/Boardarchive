// Standalone expansion engine; not yet mounted in the archive UI or network protocol.
// Rule/data gates in stage 02 still apply; classic engine remains untouched.
import {CARDS,NOBLES} from '../splendor.js';
import {ORIENT,CITIES,POSTS,checkMask,hasModule,makeRegistry,chooseCities} from './expansion-data.js';
import {COLORS,sum,bonuses,coloredCounts,prestige,eligibleCities,postChoices,nobleChoices,hasPost,accessible,releaseHolds,publicCards,holdChoices,applyHold,conquestTargets,copyChoices,makeOwned,paymentPlans,applyPayment,rankExpansion} from './expansion-rules.js';
// Lazy construction avoids a module initialization cycle with the classic mount.
let registry;
const registryOf=()=>registry||(registry=makeRegistry(CARDS));
const REG={get:id=>registryOf().get(id),has:id=>registryOf().has(id),values:()=>registryOf().values()};
const NAMES=['흰색','파랑','초록','빨강','검정'];
const card=id=>REG.get(id);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const player=s=>s.players[s.turn];
const canCopy=(p,c)=>c.effect==='copy'||c.effect==='copyThenFree1';
function combos(a,k){return k===0?[[]]:a.flatMap((x,i)=>combos(a.slice(i+1),k-1).map(b=>[x,...b]));}
export function newExpansionGame({players,rng,mask}){
  checkMask(mask);const n=players.length;if(n<2||n>4)throw Error('2–4 players required');
  const sets=hasModule(mask,'orient')?['base','orient']:['base'];
  const decks=sets.flatMap(set=>[1,2,3].map(lv=>rng.shuffle([...REG.values()].filter(c=>c.deck===set&&c.lv===lv).map(c=>c.id))));
  const market=decks.map((d,i)=>d.splice(0,i<3?4:2));
  const g={2:4,3:5,4:7}[n];
  return {v:2,mask,n,turn:0,round:1,phase:'act',ending:false,over:false,moves:0,
    supply:[g,g,g,g,g,5],decks,market,
    nobles:hasModule(mask,'city')?[]:rng.shuffle(NOBLES.map((_,i)=>i)).slice(0,n+1),
    cities:hasModule(mask,'city')?chooseCities(rng):[],
    players:players.map(()=>({tok:[0,0,0,0,0,0],owned:[],res:[],nobles:[],posts:[]})),
    retired:[],holds:[],effects:[],refills:[],conquestDone:false,reservePending:null,last:null};
}
function findMarket(s,id){for(let d=0;d<s.market.length;d++){const i=s.market[d].indexOf(id);if(i>=0)return {d,i};}return null;}
function removeMarket(s,id,delay=true){
  const loc=findMarket(s,id);if(!loc)throw Error('missing public card');
  const {d,i}=loc;releaseHolds(s,id);
  s.market[d][i]=delay?null:s.decks[d].shift()??null;
  if(delay)s.refills.push(loc);
}
function refill(s){for(const {d,i} of s.refills)s.market[d][i]=s.decks[d].shift()??null;s.refills=[];}
function copies(p,c){return canCopy(p,c)?copyChoices(p):[null];}
function buyMoves(s,id,t){
  const p=player(s),c=card(id);
  if(!c)return [];
  return paymentPlans(p,c).flatMap(plan=>copies(p,c).map(copy=>({t,id,plan,copy})));
}
function freeMoves(s,lv,e){
  return publicCards(s).filter(id=>card(id).lv===lv&&accessible(s,id,s.turn))
    .flatMap(id=>copies(player(s),card(id)).map(copy=>({t:'free',e,id,copy})));
}
function effectMoves(s,e,index){
  if(e.kind==='gem')return COLORS.filter(c=>s.supply[c]>0&&c!==e.exclude).map(c=>({t:'effect-gem',e:index,c}));
  if(e.kind==='hold')return holdChoices(s,s.turn).map(m=>({...m,e:index}));
  if(e.kind==='free')return freeMoves(s,e.lv,index);
  throw Error('unknown effect '+e.kind);
}
function enqueueAcquisition(s,id,copy,paid){
  const p=player(s),c=card(id),source=copy==null?null:p.owned.find(x=>x.id===copy);
  p.owned.push(makeOwned(c,source));
  if(c.effect==='copyThenFree1')s.effects.push({kind:'free',lv:1});
  if(c.effect==='free2')s.effects.push({kind:'free',lv:2});
  if(paid){
    if(hasPost(p,'buy-gem'))s.effects.push({kind:'gem',exclude:null});
    if(hasModule(s.mask,'stronghold'))s.effects.push({kind:'hold'});
  }
}
function payBuy(s,m){
  const p=player(s),c=card(m.id);
  applyPayment(s,s.turn,c,m.plan);
  if(m.t==='buy-reserved')p.res.splice(p.res.findIndex(x=>x.id===m.id),1);
  else removeMarket(s,m.id,true);
  enqueueAcquisition(s,m.id,m.copy,true);
}
function actMoves(s){
  const p=player(s),out=[],available=COLORS.filter(c=>s.supply[c]>0);
  if(available.length)out.push(...combos(available,Math.min(3,available.length)).map(g=>({t:'take',g})));
  for(const c of COLORS)if(s.supply[c]>=4)out.push({t:'take2',c});
  for(const id of publicCards(s))if(accessible(s,id,s.turn)){
    out.push(...buyMoves(s,id,'buy'));
    if(p.res.length<3)out.push({t:'reserve',id});
  }
  for(const r of p.res)out.push(...buyMoves(s,r.id,'buy-reserved'));
  if(p.res.length<3)s.decks.forEach((d,i)=>{if(d.length)out.push({t:'reserve-deck',d:i});});
  return out.length?out:[{t:'pass'}];
}
export function expansionLegalMoves(s){
  if(s.over)return [];
  const p=player(s);
  switch(s.phase){
    case 'act':return actMoves(s);
    case 'effects':return s.effects.flatMap((e,i)=>effectMoves(s,e,i));
    case 'conquest':return [{t:'skip-conquest'},...conquestTargets(s,s.turn).flatMap(id=>buyMoves(s,id,'conquest'))];
    case 'reserve-choice':return s.reservePending.ids.map(id=>({t:'reserve-pick',id}));
    case 'discard':return p.tok.flatMap((v,c)=>v?[{t:'discard',c}]:[]);
    case 'noble':return nobleChoices(s,p,NOBLES).map(k=>({t:'noble',k}));
    case 'post':return postChoices(p).map(id=>({t:'post',id}));
    default:throw Error('bad expansion phase '+s.phase);
  }
}
function reserve(s,id,open){
  const p=player(s);p.res.push({id,open});
  if(s.supply[5]>0){s.supply[5]--;p.tok[5]++;}
}
function endTurn(s){
  const p=player(s);
  if(hasModule(s.mask,'city')?eligibleCities(s,p,REG).length>0:prestige(p,REG)>=15)s.ending=true;
  s.phase='act';s.conquestDone=false;
  if(s.turn===s.n-1){if(s.ending){s.over=true;return;}s.round++;s.turn=0;}else s.turn++;
}
function afterNoble(s){
  if(hasModule(s.mask,'post')&&postChoices(player(s)).length){s.phase='post';return;}
  endTurn(s);
}
function afterDiscard(s){
  const n=nobleChoices(s,player(s),NOBLES);
  if(n.length>1){s.phase='noble';return;}
  if(n.length===1)giveNoble(s,n[0]);
  afterNoble(s);
}
function giveNoble(s,k){s.nobles.splice(s.nobles.indexOf(k),1);player(s).nobles.push(k);}
function settle(s){
  // Effects that are currently blocked are retained while another effect may
  // unblock them (e.g. removing a single enemy stronghold before a free card).
  if(s.effects.some((e,i)=>effectMoves(s,e,i).length)){s.phase='effects';return;}
  s.effects=[];
  if(!s.conquestDone&&conquestTargets(s,s.turn).some(id=>buyMoves(s,id,'conquest').length)){s.phase='conquest';return;}
  s.conquestDone=true;refill(s);
  if(sum(player(s).tok)>10){s.phase='discard';return;}
  afterDiscard(s);
}
export function expansionApplyMove(s,m){
  if(!expansionLegalMoves(s).some(x=>eq(x,m)))throw Error('illegal expansion move '+JSON.stringify(m));
  const p=player(s);s.moves++;s.last={seat:s.turn,t:m.t};
  switch(m.t){
    case 'take':for(const c of m.g){s.supply[c]--;p.tok[c]++;}break;
    case 'take2':s.supply[m.c]-=2;p.tok[m.c]+=2;if(hasPost(p,'take-two-extra'))s.effects.push({kind:'gem',exclude:m.c});break;
    case 'buy':case 'buy-reserved':payBuy(s,m);break;
    case 'conquest':s.conquestDone=true;payBuy(s,m);break;
    case 'skip-conquest':s.conquestDone=true;break;
    case 'reserve':removeMarket(s,m.id,false);reserve(s,m.id,true);break;
    case 'reserve-deck':{
      const d=s.decks[m.d];if(hasPost(p,'reserve-choice')&&d.length>1){
        s.reservePending={d:m.d,ids:d.splice(0,2)};s.phase='reserve-choice';return s;
      }
      reserve(s,d.shift(),false);break;
    }
    case 'reserve-pick':{
      const pending=s.reservePending;
      s.decks[pending.d].push(...pending.ids.filter(id=>id!==m.id));
      reserve(s,m.id,false);s.reservePending=null;break;
    }
    case 'effect-gem':s.effects.splice(m.e,1);s.supply[m.c]--;p.tok[m.c]++;break;
    case 'hold-place':case 'hold-remove':{
      s.effects.splice(m.e,1);const {e,...hold}=m;applyHold(s,s.turn,hold);break;
    }
    case 'free':s.effects.splice(m.e,1);removeMarket(s,m.id,true);enqueueAcquisition(s,m.id,m.copy,false);break;
    case 'discard':p.tok[m.c]--;s.supply[m.c]++;if(sum(p.tok)<=10)afterDiscard(s);return s;
    case 'noble':giveNoble(s,m.k);afterNoble(s);return s;
    case 'post':p.posts.push(m.id);endTurn(s);return s;
    case 'pass':break;
  }
  settle(s);return s;
}
export function expansionViewFor(s,seat){
  const v=JSON.parse(JSON.stringify(s));
  v.decks=v.decks.map(d=>d.map(()=>null));
  v.players.forEach((p,i)=>{if(i!==seat)p.res=p.res.map(r=>r.open?r:{id:null,open:false,lv:card(r.id).lv,deck:card(r.id).deck});});
  if(v.reservePending&&seat!==s.turn)v.reservePending.ids=v.reservePending.ids.map(()=>null);
  return v;
}
export function expansionResult(s){return {ranking:rankExpansion(s,REG),summary:'확장 '+s.mask+' · '+s.round+'라운드'};}
export function expansionInvariant(s){
  const ids=[...s.decks.flat(),...s.market.flat().filter(x=>x!=null),...s.players.flatMap(p=>[...p.owned.map(x=>x.id),...p.res.map(x=>x.id)]),...s.retired,...(s.reservePending?.ids||[])];
  const expected=hasModule(s.mask,'orient')?120:90;
  if(ids.length!==expected||new Set(ids).size!==expected||ids.some(id=>!REG.has(id)))throw Error('card conservation');
  const g={2:4,3:5,4:7}[s.n];
  for(let c=0;c<6;c++){
    const vals=[s.supply[c],...s.players.map(p=>p.tok[c])];
    if(vals.some(x=>!Number.isInteger(x)||x<0)||sum(vals)!==(c===5?5:g))throw Error('token conservation '+c);
  }
  for(let seat=0;seat<s.n;seat++)if(s.holds.filter(h=>h.seat===seat).length>3)throw Error('stronghold conservation');
  for(const h of s.holds)if(!publicCards(s).includes(h.id)||!accessible(s,h.id,h.seat))throw Error('illegal occupancy');
  if(!s.over&&!expansionLegalMoves(s).length)throw Error('no legal action');
  return true;
}
// Initial deterministic legal-action bot, not the final character AI.
export function expansionBotChoose(s,traits,rng){
  const p=player(s),b=bonuses(p);
  const legal=expansionLegalMoves(s);let best=null,score=-Infinity;
  const targets=[...publicCards(s).filter(id=>accessible(s,id,s.turn)),...p.res.map(r=>r.id)].map(card).filter(c=>c.cost&&copies(p,c).length);
  const target=targets.map(c=>({c,need:c.cost.map((x,i)=>Math.max(0,x-b[i]-p.tok[i]))})).sort((a,b)=>sum(a.need)-sum(b.need)||b.c.pts-a.c.pts)[0];
  for(const m of legal){
    let v=0;const c=m.id!=null?card(m.id):null;
    if(['buy','buy-reserved','conquest','free'].includes(m.t)){
      const pts=c.pts,units=c.units||1;
      v=6+pts*(prestige(p,REG)>=10?4:2.5)+units*1.5+(c.effect.startsWith('free')?3:0)+(m.t==='free'?3:0);
      if(m.plan)v-=m.plan.paid[5]*.4+m.plan.sacrifice.length*1.3+m.plan.virtual.length*.4;
    }else if(m.t==='take'||m.t==='take2'){
      const colors=m.g||[m.c,m.c];
      v=2+sum(colors.map(i=>Math.max(.1,2.2-p.tok[i]*.55-b[i]*.25)))+(target?sum(COLORS.map(i=>Math.min(target.need[i],colors.filter(x=>x===i).length)))*2.5:0)-(sum(p.tok)>=10?2:0);
    }else if(m.t==='reserve'||m.t==='reserve-deck')v=.2+(s.supply[5]>0?.8:0)+(c?c.pts*.25:0);
    else if(m.t==='discard')v=p.tok[m.c]-b[m.c]*.3-(m.c===5?5:0)-(target&&m.c<5&&p.tok[m.c]<=Math.max(0,target.c.cost[m.c]-b[m.c])?6:0);
    else if(m.t==='effect-gem')v=3-p.tok[m.c]*.4-b[m.c]*.2;
    else if(m.t==='reserve-pick')v=c.pts*1.5-sum(c.cost||[])*.2;
    else if(m.t==='hold-place')v=1+s.holds.filter(h=>h.seat===s.turn&&h.id===m.id).length*2+(c?c.pts*.2:0)-(m.from!=null?1:0);
    else if(m.t==='hold-remove')v=1;
    else if(m.t==='skip-conquest')v=-2;
    else if(m.t==='post')v=m.id==='gold-double'?4:m.id==='buy-gem'?3:2;
    v+=(rng?.next?rng.next():0)*Math.max(.1,(10-(traits?.skill??5))*.15);
    if(v>score){score=v;best=m;}
  }
  return best;
}
export const expansionRegistry=REG;
