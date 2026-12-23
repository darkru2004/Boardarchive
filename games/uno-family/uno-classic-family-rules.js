// Classic UNO add-on family draft. Existing UNO v1 state/IDs untouched.
// Explicit reaction/sequence phases; mixed-pack precedence requires review.
import {assembleClassic,FAMILY_COLORS,assertConservation} from './uno-family-decks.js';
const C=FAMILY_COLORS,cache=new WeakMap(),stackKinds=new Set(['stack1','stack2','wildStack3','wildStackNumber']);
const rev=new Set(['reverse','reverseDraw2','reverseSkip','wildPowerReverse','wildNoU']);
const d2=new Set(['draw2','reverseDraw2']),skip=new Set(['skip','reverseSkip']);
const block=new Set(['wildBlock','wildBlockRebound','wildBlockDeflect','wildRedirect']);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const emit=(s,k,x={})=>s.ev.push({k,...x});
const next=(s,p,k=1)=>(p+s.dir*k+s.n*4)%s.n;
const numeric=c=>/^\d+$/.test(c.kind);
const available=s=>s.deck.length+s.dis.length-1;
const STACK_LIMIT=300;
const limitReached=s=>Number.isSafeInteger(s.stackActions)&&s.stackActions>=STACK_LIMIT;
function defs(base,packs){
 let byPack=cache.get(base);if(!byPack){byPack=new Map();cache.set(base,byPack);}
 const key=packs.slice().sort().join(',');
 if(!byPack.has(key)){const deck=assembleClassic(base,packs.slice().sort());byPack.set(key,{deck,map:new Map(deck.map(c=>[c.id,c]))});}
 return byPack.get(key);
}
export function createClassicFamily(base){
 const card=(s,id)=>defs(base,s.packs).map.get(id);
 const enabled=(s,p)=>s.packs.includes(p);
 const matches=(s,id)=>{
  const c=card(s,id),t=card(s,s.dis.at(-1));
  return !c.color||c.color===s.color||c.kind===t.kind||(rev.has(c.kind)&&rev.has(t.kind))||(d2.has(c.kind)&&d2.has(t.kind))||(skip.has(c.kind)&&skip.has(t.kind));
 };
 function pull(s,rng){
  if(!s.deck.length){if(s.dis.length<=1)return null;const top=s.dis.pop();s.deck=rng.shuffle(s.dis);s.dis=[top];emit(s,'recycle');}
  return s.deck.pop();
 }
 function take(s,p,n,rng){
  const ids=[];while(n-->0){const id=pull(s,rng);if(id==null)break;ids.push(id);s.hands[p].push(id);}
  if(ids.length){s.uno=s.uno.filter(q=>q!==p);emit(s,'draw',{seat:p,ids});}return ids;
 }
 function mark(s,ps,actor,declared){
  s.uno=[];for(const p of new Set(ps))if(s.hands[p].length===1){if(p===actor&&declared)emit(s,'uno',{seat:p});else s.uno.push(p);}
 }
 function finish(s,p){
  s.phase='over';s.winner=p;s.pending=null;s.uno=[];s.revealUntil=null;emit(s,'win',{seat:p});
 }
 function handValues(s){return s.hands.map(h=>h.reduce((a,id)=>{const c=card(s,id);return a+(numeric(c)?+c.kind:c.color?20:50);},0));}
 function limitRanking(s,values){return values.map((_,i)=>i).sort((a,b)=>s.hands[a].length-s.hands[b].length||values[a]-values[b]||((a-s.turn)*s.dir+s.n)%s.n-((b-s.turn)*s.dir+s.n)%s.n);}
 function finishLimit(s){
  const order=limitRanking(s,handValues(s));s.limitOrder=order;s.limitEnd=true;
  emit(s,'stackLimit',{seat:order[0],actions:s.stackActions});finish(s,order[0]);
 }
 function advance(s,p){
  const empty=s.hands.findIndex(h=>!h.length);if(empty>=0){finish(s,empty);return;}
  s.turn=p;s.phase='play';s.drawn=null;s.pending=null;s.played=0;s.quota=s.speed;s.speedUp=0;
  if(s.revealUntil===p){s.revealUntil=null;emit(s,'hideHands',{seat:p});}
 }
 function check(s){
  assertConservation(defs(base,s.packs).deck,[s.deck,s.dis,...s.hands]);
  if(s.turn<0||s.turn>=s.n||s.speed<1||s.quota<1)throw Error('Classic add-on state');
  if(s.phase==='reaction'&&!s.pending)throw Error('Missing pending action');
  if(s.phase==='drawn'&&!s.hands[s.turn].includes(s.drawn))throw Error('Missing drawn card');
 }
 function newGame({players,rng,packs=[]}){
  const n=players.length;if(n<2||n>10)throw Error('Classic UNO: 2–10 players');
  if(packs.includes('stack')&&n>6)throw Error('스택 포함 게임은 최대 6인까지 가능합니다.');
  const catalog=defs(base,packs),deck=rng.shuffle(catalog.deck.map(c=>c.id)),hands=players.map(()=>[]);
  const dealer=rng.pick(players.map((_,i)=>i));
  const s={v:1,n,packs:packs.slice().sort(),deck,dis:[],hands,dealer,turn:(dealer+1)%n,dir:1,color:null,phase:'play',speed:1,quota:1,speedUp:0,played:0,drawn:null,pending:null,uno:[],winner:null,revealUntil:null,challenge:null,ev:[],...(packs.includes('stack')?{stackActions:0,stackLimit:STACK_LIMIT}:{})};
  for(let j=0;j<7;j++)for(const h of hands)h.push(deck.pop());
  // Opening add-on effects are not defined in every pack sheet. Use base
  // classic opening cards only; flag this policy before enabling gameplay.
  const i=s.deck.findLastIndex(id=>typeof id==='number'&&card(s,id).kind!=='wild4');
  const first=s.deck.splice(i,1)[0],c=card(s,first);s.dis.push(first);s.color=c.color;
  if(c.kind==='wild')s.phase='color';
  if(c.kind==='reverse'){s.dir=-1;s.turn=dealer;}
  if(c.kind==='skip')s.turn=next(s,s.turn);
  if(c.kind==='draw2'){take(s,s.turn,2,rng);s.turn=next(s,s.turn);}
  check(s);return s;
 }
 function playOptions(s,p,ids,mode='play'){
  const out=[];
  for(const id of ids){
   const c=card(s,id),k=c.kind;
   for(const color of c.color?[null]:C){
    let combos=[{}];
    if(mode==='reaction'&&k==='wildRedirect')combos=Array.from({length:s.n},(_,i)=>i).filter(i=>i!==p).map(target=>({target}));
    if(mode==='play'&&k==='swap1'&&s.hands[p].length>1){
     combos=Array.from({length:s.n},(_,i)=>i).filter(i=>i!==p&&s.hands[i].length).flatMap(target=>s.hands[p].filter(x=>x!==id).map(gift=>({target,gift})));
    }
    if(mode==='play'&&k==='wildForceTrade'){
     combos=Array.from({length:s.n},(_,i)=>i).flatMap(a=>Array.from({length:s.n-a-1},(_,i)=>({a,b:a+i+1})));
    }
    for(const x of combos){
     out.push({t:mode,id,color,...x,uno:false});
     if(s.hands[p].length===2||['wildForceTrade','wildPassHands','wildPassColor'].includes(k))out.push({t:mode,id,color,...x,uno:true});
    }
   }
  }
  return out;
 }
 function reacts(s,id){
  const c=card(s,id),q=s.pending;
  if(q.kind==='draw'){
   if(q.deflected)return false; // A Defense response is not itself a new Draw/Skip card.
   if(c.kind==='wildNoU'||block.has(c.kind))return true;
   if(stackKinds.has(c.kind))return q.stack||!c.color||c.color===s.color;
  }
  return !q.deflected&&q.kind==='skip'&&(c.kind==='wildBlock'||c.kind==='wildBlockDeflect');
 }
 function moves(s){
  if(s.phase==='over')return [];
  const p=s.turn, h=s.hands[p],out=s.uno.filter(q=>q!==p&&s.hands[q].length===1).map(target=>({t:'catch',target}));
  if(s.uno.includes(p))out.push({t:'declare'});
  if(s.phase==='color')return C.map(color=>({t:'color',color}));
  if(s.phase==='reaction'){
   if(limitReached(s))out.length=0; // finish the existing chain only; no unrelated declarations or catches
   out.push(...playOptions(s,p,h.filter(id=>reacts(s,id)),'reaction'),{t:'accept'});
   if(s.pending.challenge)out.push({t:'challenge'});return out;
  }
  if(s.phase==='colorChallenge'){
   const ids=h.filter(id=>card(s,id).color===s.challenge.color);
   return ids.length?ids.map(id=>({t:'showColor',id})): [{t:'failColor'}];
  }
  const ids=h.filter(id=>(s.phase!=='drawn'||s.drawn===id)&&matches(s,id));
  out.push(...playOptions(s,p,ids));
  if(s.phase==='drawn')out.push({t:'pass'});
  else if(s.quota>1){if(!ids.length)out.push({t:'crash'});}
  else out.push({t:'draw'});
  return out;
 }
 function stackNumber(s,rng){
  const shown=[],limit=available(s);
  let n=0;
  for(let i=0;i<limit;i++){const id=pull(s,rng);if(id==null)break;shown.push(id);const c=card(s,id);if(numeric(c)){n=+c.kind;break;}}
  s.dis.unshift(...shown);emit(s,'stackNumber',{ids:shown,amount:n});return n;
 }
 function drawCount(s,k,rng){
  return k==='wildStackNumber'?stackNumber(s,rng):({draw2:2,reverseDraw2:2,wild4:4,stack1:1,stack2:2,wildStack3:3}[k]??0);
 }
 function beginPenalty(s,p,q,kind,amount,c,illegal,rng){
  const r={kind,amount,source:p,stack:stackKinds.has(c.kind),challenge:c.kind==='wild4',illegal};
  const reactive=enabled(s,'stack')||enabled(s,'reverse')||enabled(s,'defense')||r.challenge;
  if(reactive){s.pending=r;s.turn=q;s.phase='reaction';s.drawn=null;s.played=0;s.quota=s.speed;return;}
  if(kind==='draw')take(s,q,amount,rng);
  emit(s,'skip',{seat:q,plus:amount});advance(s,next(s,q));
 }
 function applyAction(s,p,m,c,illegal,rng){
  const k=c.kind,changed=[p];let q=next(s,p);
  if(rev.has(k)){
   s.dir*=-1;emit(s,'reverse',{seat:p,dir:s.dir});
   q=k==='wildPowerReverse'||(s.n===2&&k==='reverse')?p:next(s,p);
  }
  if(k==='swap1'&&m.target!=null&&s.hands[p].includes(m.gift)){
   const taken=rng.pick(s.hands[m.target]);s.hands[p]=s.hands[p].filter(x=>x!==m.gift);s.hands[m.target]=s.hands[m.target].filter(x=>x!==taken);
   s.hands[p].push(taken);s.hands[m.target].push(m.gift);changed.push(m.target);
   emit(s,'swapOne',{seat:p,target:m.target,gift:m.gift,taken});
  }
  if(k==='refreshHand'){
   const h=s.hands[p].slice();s.hands[p]=[];s.dis.unshift(...h);take(s,p,h.length,rng);emit(s,'refresh',{seat:p,count:h.length});
  }
  if(k==='wildForceTrade'){
   [s.hands[m.a],s.hands[m.b]]=[s.hands[m.b],s.hands[m.a]];changed.push(m.a,m.b);emit(s,'swap',{a:m.a,b:m.b});
  }
  if(k==='wildPassHands'){
   const h=s.hands.slice();for(let i=0;i<s.n;i++)s.hands[next(s,i)]=h[i];changed.push(...Array.from({length:s.n},(_,i)=>i));emit(s,'passHands',{dir:s.dir});
  }
  if(k==='wildPassColor'){
   const gifts=s.hands.map(h=>h.filter(id=>card(s,id).color===m.color));
   s.hands=s.hands.map((h,i)=>[...h.filter(id=>card(s,id).color!==m.color),...gifts[(i+s.n-1)%s.n]]);
   changed.push(...Array.from({length:s.n},(_,i)=>i));emit(s,'passColor',{color:m.color,counts:gifts.map(h=>h.length)});
  }
  if(k==='trickWild'&&!s.hands[q].some(id=>card(s,id).color===m.color)){q=p;emit(s,'trick',{seat:p});}
  if(k==='revealHands'){s.revealUntil=p;emit(s,'revealHands',{seat:p});}
  mark(s,changed,p,m.uno);
  if(k==='wildColorChallenge'){
   s.challenge={p,color:m.color,queue:Array.from({length:s.n-1},(_,i)=>next(s,p,i+1)),failed:false,next:q};
   s.turn=s.challenge.queue[0];s.phase='colorChallenge';return;
  }
  if(stackKinds.has(k)||d2.has(k)||k==='wild4'){beginPenalty(s,p,q,'draw',drawCount(s,k,rng),c,illegal,rng);return;}
  if(skip.has(k)){beginPenalty(s,p,q,'skip',0,c,false,rng);return;}
  advance(s,q);
 }
 function applyMove(s,m,rng){
  if(!moves(s).some(x=>equal(x,m)))throw Error('Illegal classic add-on move');
  s.ev=[];const p=s.turn;
  if(Number.isSafeInteger(s.stackActions))s.stackActions++;
  switch(m.t){
   case 'catch':s.uno=s.uno.filter(q=>q!==m.target);take(s,m.target,2,rng);emit(s,'catch',{seat:p,target:m.target});break;
   case 'declare':s.uno=s.uno.filter(q=>q!==p);emit(s,'uno',{seat:p});break;
   case 'color':s.color=m.color;s.phase='play';break;
   case 'draw':{
    s.uno=[];const [id]=take(s,p,1,rng);
    if(id!=null&&matches(s,id)){s.drawn=id;s.phase='drawn';}else advance(s,next(s,p));break;
   }
   case 'pass':s.uno=[];advance(s,next(s,p));break;
   case 'crash':
    take(s,p,s.quota,rng);s.speed=1;s.speedUp=0;emit(s,'crash',{seat:p});advance(s,next(s,p));break;
   case 'play':{
    const c=card(s,m.id),illegal=c.kind==='wild4'&&s.hands[p].some(id=>id!==m.id&&card(s,id).color===s.color);
    s.uno=[];s.hands[p]=s.hands[p].filter(id=>id!==m.id);s.dis.push(m.id);s.color=c.color||m.color;s.played++;s.speedUp+=c.speed||0;s.drawn=null;
    emit(s,'play',{seat:p,id:m.id,color:s.color});
    if(s.played<s.quota&&s.hands[p].length){s.phase='play';mark(s,[p],p,m.uno);break;}
    s.speed+=s.speedUp;s.speedUp=0;applyAction(s,p,m,c,illegal,rng);break;
   }
   case 'accept':{
    const q=s.pending;s.uno=[];if(q.kind==='draw')take(s,p,q.amount,rng);
    emit(s,'skip',{seat:p,plus:q.amount});advance(s,next(s,p));break;
   }
   case 'challenge':{
    const q=s.pending;s.uno=[];emit(s,'challenge',{seat:p,target:q.source,guilty:q.illegal,hand:s.hands[q.source].slice()});
    if(q.illegal){take(s,q.source,4,rng);advance(s,p);}
    else{take(s,p,q.amount+2,rng);advance(s,next(s,p));}break;
   }
   case 'reaction':{
    const c=card(s,m.id),q=s.pending,k=c.kind;
    s.hands[p]=s.hands[p].filter(id=>id!==m.id);s.dis.push(m.id);s.color=c.color||m.color;mark(s,[p],p,m.uno);emit(s,'react',{seat:p,id:m.id,color:s.color});
    if(stackKinds.has(k)){s.pending={kind:'draw',amount:q.amount+drawCount(s,k,rng),source:p,stack:true,challenge:false,illegal:false};s.turn=next(s,p);break;}
    if(k==='wildNoU'){
     s.dir*=-1;take(s,q.source,q.amount,rng);emit(s,'reverse',{seat:p,dir:s.dir});advance(s,next(s,p));break;
    }
    if(k==='wildBlockRebound'){take(s,q.source,q.amount+1,rng);advance(s,next(s,p));break;}
    if(k==='wildBlockDeflect'){s.pending={...q,challenge:false,deflected:true};s.turn=next(s,p);break;}
    if(k==='wildRedirect'){take(s,m.target,q.amount,rng);advance(s,next(s,p));break;}
    advance(s,next(s,p));break;
   }
   case 'showColor':case 'failColor':{
    const q=s.challenge;
    if(m.t==='showColor')emit(s,'showColor',{seat:p,id:m.id});else{q.failed=true;take(s,p,2,rng);}
    q.queue.shift();
    if(q.queue.length)s.turn=q.queue[0];
    else{if(!q.failed)take(s,q.p,3,rng);s.challenge=null;advance(s,q.next);}
    break;
   }
  }
  if(s.phase!=='over'&&limitReached(s)&&s.phase!=='reaction'&&s.phase!=='colorChallenge')finishLimit(s);
  check(s);
 }
 function viewFor(s,seat){
  const v=JSON.parse(JSON.stringify(s));v.humanSeat=seat;v.view=true;v.deck=v.deck.map(()=>null);
  if(v.revealUntil==null)v.hands=v.hands.map((h,i)=>i===seat?h:h.map(()=>null));
  if(v.turn!==seat)v.drawn=null;
  if(v.pending)delete v.pending.illegal;
  v.ev=v.ev.map(e=>{
   if(e.k==='draw'&&e.seat!==seat&&v.revealUntil==null)return {...e,ids:e.ids.map(()=>null)};
   if(e.k==='swapOne'&&e.seat!==seat&&e.target!==seat&&v.revealUntil==null)return {...e,gift:null,taken:null};
   if(e.k==='challenge'&&e.seat!==seat&&v.revealUntil==null)return {...e,hand:null};
   return e;
  });return v;
 }
 function botChoose(s,traits={},rng){
  const p=s.turn,ms=moves(s),score=m=>{
   if(m.t==='declare'||m.t==='catch')return 1000;
   if(m.t==='challenge')return rng.next()<.15?3:-30;
   if(m.t==='play'||m.t==='reaction'){
    const c=card(s,m.id),counts=color=>s.hands[p].filter(id=>card(s,id).color===color).length;
    const illegal=c.kind==='wild4'&&s.hands[p].some(id=>id!==m.id&&card(s,id).color===s.color);
    return (illegal?-20:20)+(m.uno?3:0)+(c.color?3:0)+(m.color?counts(m.color):0)+(c.speed||0)+(m.t==='reaction'?20:0)+(s.hands[p].length===1?1000:0)+rng.next();
   }
   if(m.t==='accept')return 1;
   return rng.next();
  };
  return {move:ms.map(m=>[m,score(m)]).sort((a,b)=>b[1]-a[1])[0]?.[0],reason:'classic-packs'};
 }
 function result(s){
  const values=handValues(s);
  const gain=values.reduce((a,b)=>a+b,0)-values[s.winner],seats=s.limitEnd?s.limitOrder:values.map((_,i)=>i).sort((a,b)=>a===s.winner?-1:b===s.winner?1:values[a]-values[b]||a-b);
  return {ranking:seats.map((seat,i)=>({seat,rank:i+1,score:seat===s.winner?gain:-values[seat]})),summary:(s.limitEnd?'300행동 제한 · ':'')+'+'+gain+'점',detail:{values,gain,packs:s.packs,...(s.limitEnd?{limitEnd:true,actions:s.stackActions,handCounts:s.hands.map(h=>h.length)}:{})}};
 }
 return {newGame,legalMoves:moves,applyMove,botChoose,viewFor,result,check};
}
