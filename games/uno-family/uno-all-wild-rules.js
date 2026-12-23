// UNO All Wild pure rules draft. HHL33 instruction sheet.
// Not registered: UI, shared card-kit/FX, runner and multiplayer integration pending.
import {ALL_WILD,assertConservation} from './uno-family-decks.js';
const defs=new Map(ALL_WILD.map(c=>[c.id,c]));
const targets=new Set(['wildTargetDraw2','wildForcedSwap']);
const next=(s,p,k=1)=>(p+s.dir*k+s.n*4)%s.n;
const emit=(s,k,detail={})=>s.ev.push({k,...detail});
const point=id=>defs.get(id).kind==='wild'?20:50;
const same=(a,b)=>Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);
export function checkAllWild(s){
  assertConservation(ALL_WILD,[s.deck,s.dis,...s.hands]);
  if(s.n!==s.hands.length||s.turn<0||s.turn>=s.n||!s.dis.length)throw Error('Invalid All Wild state');
  if(s.phase==='drawn'&&!s.hands[s.turn].includes(s.drawn))throw Error('Missing drawn card');
  if(s.uno.some(p=>s.hands[p].length!==1))throw Error('Invalid UNO window');
}
export function newAllWild({players,rng}){
  const n=players.length;
  if(n<2||n>10)throw Error('UNO All Wild: 2–10 players');
  const deck=rng.shuffle(ALL_WILD.map(c=>c.id));
  const hands=players.map(()=>[]);
  for(let j=0;j<7;j++)for(const h of hands)h.push(deck.pop());
  const dealer=rng.pick(players.map((_,i)=>i));
  const s={v:1,n,hands,deck,dis:[deck.pop()],dealer,turn:(dealer+1)%n,dir:1,phase:'play',drawn:null,uno:[],winner:null,ev:[]};
  checkAllWild(s);return s;
}
function take(s,p,n,rng){
  const ids=[];
  for(let i=0;i<n;i++){
    if(!s.deck.length){
      if(s.dis.length===1)break;
      const top=s.dis.pop();s.deck=rng.shuffle(s.dis);s.dis=[top];emit(s,'recycle');
    }
    const id=s.deck.pop();s.hands[p].push(id);ids.push(id);
  }
  if(ids.length){s.uno=s.uno.filter(x=>x!==p);emit(s,'draw',{seat:p,ids});}
  return ids;
}
export function allWildMoves(s){
  if(s.phase==='over')return [];
  const p=s.turn,out=[];
  for(const target of s.uno)if(target!==p)out.push({t:'catch',target});
  if(s.uno.includes(p))out.push({t:'declare',seat:p});
  for(const id of s.hands[p]){
    if(s.phase==='drawn'&&s.drawn!==id)continue;
    const ts=targets.has(defs.get(id).kind)?s.hands.map((_,i)=>i).filter(i=>i!==p):[null];
    for(const target of ts){
      out.push({t:'play',id,target,uno:false});
      if(s.hands[p].length===2||defs.get(id).kind==='wildForcedSwap')out.push({t:'play',id,target,uno:true});
    }
  }
  if(s.phase==='drawn')out.push({t:'pass'});
  else if(s.deck.length||s.dis.length>1)out.push({t:'draw'});
  return out;
}
export function applyAllWild(s,m,rng){
  if(!allWildMoves(s).some(x=>same(x,m)))throw Error('Illegal All Wild move');
  s.ev=[];const p=s.turn;
  if(m.t==='catch'){s.uno=s.uno.filter(x=>x!==m.target);take(s,m.target,2,rng);emit(s,'catch',{seat:p,target:m.target});}
  else if(m.t==='declare'){s.uno=s.uno.filter(x=>x!==p);emit(s,'uno',{seat:p});}
  else{
    s.uno=[];
    if(m.t==='draw'){
      const [id]=take(s,p,1,rng);s.phase='drawn';s.drawn=id;
    }else if(m.t==='pass'){s.turn=next(s,p);s.phase='play';s.drawn=null;}
    else{
      const kind=defs.get(m.id).kind;
      s.hands[p]=s.hands[p].filter(id=>id!==m.id);s.dis.push(m.id);s.drawn=null;
      emit(s,'play',{seat:p,id:m.id});
      // HHL33 Winning clause: going out wins immediately. Final-card swap
      // and two-player reverse edge cases are explicit review items before registration.
      if(!s.hands[p].length){s.winner=p;s.phase='over';emit(s,'win',{seat:p});}
      else{
        let turn=next(s,p), changed=[p];
        if(kind==='wildReverse'){s.dir*=-1;turn=next(s,p);emit(s,'reverse',{seat:p,dir:s.dir});}
        if(kind==='wildSkip')turn=next(s,p,2);
        if(kind==='wildSkip2')turn=next(s,p,3);
        if(kind==='wildDraw2'||kind==='wildDraw4'){take(s,turn,kind==='wildDraw2'?2:4,rng);turn=next(s,p,2);}
        if(kind==='wildTargetDraw2')take(s,m.target,2,rng);
        if(kind==='wildForcedSwap'){
          [s.hands[p],s.hands[m.target]]=[s.hands[m.target],s.hands[p]];
          changed.push(m.target);emit(s,'swap',{seat:p,target:m.target});
        }
        for(const seat of changed)if(s.hands[seat].length===1){
          if(seat===p&&m.uno)emit(s,'uno',{seat});else s.uno.push(seat);
        }
        s.turn=turn;s.phase='play';
      }
    }
  }
  checkAllWild(s);
}
export function allWildView(s,seat){
  const v=JSON.parse(JSON.stringify(s));v.humanSeat=seat;v.view=true;
  v.deck=v.deck.map(()=>null);v.hands=v.hands.map((h,i)=>i===seat?h:h.map(()=>null));
  if(v.turn!==seat)v.drawn=null;
  v.ev=v.ev.map(e=>e.k==='draw'&&e.seat!==seat?{...e,ids:e.ids.map(()=>null)}:e);
  return v;
}
export function allWildResult(s){
  if(s.phase!=='over')throw Error('Round not finished');
  const left=s.hands.map(h=>h.reduce((v,id)=>v+point(id),0));
  const gain=left.reduce((a,b)=>a+b,0);
  const seats=left.map((_,i)=>i).sort((a,b)=>a===s.winner?-1:b===s.winner?1:left[a]-left[b]||a-b);
  let rank=1;
  return {ranking:seats.map((seat,i)=>{if(i&&left[seat]!==left[seats[i-1]])rank=i+1;return {seat,rank,score:seat===s.winner?gain:-left[seat]};}),summary:'+'+gain+'점',detail:{gain,left}};
}
// Draft policy: only own hand, public counts and seeded randomness.
export function chooseAllWild(s,traits={},rng){
  const moves=allWildMoves(s),p=s.turn;
  const declare=moves.find(m=>m.t==='declare');if(declare)return {move:declare,reason:'uno'};
  const catches=moves.filter(m=>m.t==='catch');
  if(catches.length&&rng.next()<0.8)return {move:rng.pick(catches),reason:'catch'};
  const play=moves.filter(m=>m.t==='play'&&(m.uno||!moves.some(x=>x.t==='play'&&x.id===m.id&&x.target===m.target&&x.uno)));
  const score=m=>{
    const kind=defs.get(m.id).kind;
    if(s.hands[p].length===1)return 1000;
    if(kind==='wildForcedSwap')return (s.hands[p].length-1-s.hands[m.target].length)*4;
    const threatened=s.hands[next(s,p)].length<=2;
    return (kind==='wild'?5:0)+(threatened&&['wildDraw2','wildDraw4','wildSkip','wildSkip2'].includes(kind)?10:0)+(kind==='wildTargetDraw2'&&s.hands[m.target].length<=2?10:0)+rng.next();
  };
  return {move:play.map(m=>[m,score(m)]).sort((a,b)=>b[1]-a[1])[0]?.[0]??moves[0],reason:'all-wild'};
}
