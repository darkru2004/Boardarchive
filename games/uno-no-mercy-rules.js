// No Mercy (HVW18) and expansion (JJB29) pure rules, not registered yet.
import {assembleMercy,FAMILY_COLORS,assertConservation} from './uno-family-decks.js';
const C=FAMILY_COLORS, decks=[assembleMercy(false),assembleMercy(true)], maps=decks.map(d=>new Map(d.map(c=>[c.id,c])));
const card=(s,id)=>maps[+s.expanded].get(id);
const num=c=>/^\d+$/.test(c.kind);
const drawValue=c=>({draw2:2,draw4:4,wildReverseDraw4:4,wildDraw6:6,wildDraw10:10,wildReverseDraw8:8}[c.kind]||0);
const eq=(a,b)=>Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);
const emit=(s,k,x={})=>s.ev.push({k,...x});
const live=s=>s.active.map((v,i)=>v?i:-1).filter(i=>i>=0);
function next(s,p,k=1){while(k--){do{p=(p+s.dir+s.n)%s.n;}while(!s.active[p]);}return p;}
const match=(s,id)=>{const c=card(s,id),t=card(s,s.dis.at(-1));return !c.color||c.color===s.color||c.kind===t.kind;};
const canRecycle=s=>s.dis.length>1||s.out.length>0;
const available=s=>s.deck.length+s.dis.length-1+s.out.length;
function pull(s,rng){
  if(!s.deck.length){
    if(!canRecycle(s))return null;
    const top=s.dis.pop();s.deck=rng.shuffle([...s.dis,...s.out]);s.dis=[top];s.out=[];emit(s,'recycle');
  }
  return s.deck.pop();
}
function take(s,p,n,rng,until=null){
  const ids=[];
  while(n-->0){const id=pull(s,rng);if(id==null)break;s.hands[p].push(id);ids.push(id);if(until?.(id))break;}
  if(ids.length)emit(s,'draw',{seat:p,ids});
  return ids;
}
function finish(s,p){s.phase='over';s.winner=p;s.pending=null;s.uno=[];emit(s,'win',{seat:p});}
function eliminate(s,p){
  s.knocked[p]=true;s.active[p]=false;s.out.push(...s.hands[p]);s.hands[p]=[];
  s.uno=s.uno.filter(i=>i!==p);emit(s,'eliminate',{seat:p});
}
function resolveOverflow(s,players,after){
  s.resume=after;
  s.overflow=players.filter(p=>s.active[p]&&s.hands[p].length>=25);
  while(s.overflow.length){
    const p=s.overflow[0];
    if(s.expanded&&s.coins[p]==='mercy'){s.turn=p;s.phase='overflow';return;}
    s.overflow.shift();eliminate(s,p);
    if(live(s).length===1){finish(s,live(s)[0]);return;}
  }
  s.resume=null;
  if(s.phase==='over')return;
  if(after.phase==='forced'&&!s.active[after.turn]){after.phase='play';s.forced=null;}
  s.turn=s.active[after.turn]?after.turn:next(s,after.turn);
  s.phase=after.phase;
}
function refresh(s,p,rng){
  s.coins[p]='spent';
  s.dis.unshift(...s.hands[p]);s.hands[p]=[];
  take(s,p,7,rng);emit(s,'coin',{seat:p,side:'mercy'});
}
export function checkMercy(s){
  assertConservation(decks[+s.expanded],[s.deck,s.dis,s.out,...s.hands]);
  if(s.phase!=='over'&&!s.active[s.turn])throw Error('Inactive turn');
  if(s.phase==='overflow'&&(!s.resume||!s.overflow.length))throw Error('Overflow state');
  if(s.phase==='stack'&&!s.pending)throw Error('Missing stack');
  if(s.phase==='forced'&&!s.hands[s.turn].includes(s.forced))throw Error('Missing mandatory draw');
  if(s.active.some((v,i)=>!v&&s.hands[i].length))throw Error('Eliminated hand');
}
export function newMercy({players,rng,expanded=false}){
  const n=players.length;if(n<2||n>6)throw Error('2–6 players');
  const deck=rng.shuffle(decks[+expanded].map(c=>c.id)),hands=players.map(()=>[]);
  for(let j=0;j<7;j++)for(const h of hands)h.push(deck.pop());
  const dealer=rng.pick(players.map((_,i)=>i)),s={v:1,expanded,n,deck,hands,dis:[],out:[],active:players.map(()=>true),knocked:players.map(()=>false),coins:players.map(()=>expanded?null:'spent'),dealer,turn:(dealer+1)%n,first:(dealer+1)%n,dir:1,color:null,phase:expanded?'coinSetup':'play',pending:null,forced:null,uno:[],overflow:[],resume:null,winner:null,ev:[]};
  const index=s.deck.findLastIndex(id=>num(card(s,id))&&!card(s,id).replay);
  if(index<0)throw Error('Missing opening number');
  s.dis.push(s.deck.splice(index,1)[0]);s.color=card(s,s.dis[0]).color;
  checkMercy(s);return s;
}
function playOptions(s,p,ids,stack=false){
  const out=[];
  for(const id of ids){
    const c=card(s,id),base=drawValue(c);
    const doubles=s.expanded&&s.coins[p]==='noMercy'&&base?[false,true]:[false];
    for(const double of doubles){
      if(stack&&(!base||base*(double?2:1)<s.pending.min))continue;
      for(const color of c.color?[null]:c.kind==='wildColorRoulette'?[null]:C){
        const ts=c.kind==='7'?live(s).filter(q=>q!==p):[null];
        const discards=c.kind==='wildDiscardAll'?C:[null];
        for(const target of ts)for(const discardColor of discards){
          out.push({t:'play',id,color,target,discardColor,double,uno:false});
          if(s.hands[p].length===2||['7','0','discardAll','wildDiscardAll'].includes(c.kind))out.push({t:'play',id,color,target,discardColor,double,uno:true});
        }
      }
    }
  }
  return out;
}
export function mercyMoves(s){
  if(s.phase==='over')return [];
  const p=s.turn;
  if(s.phase==='coinSetup')return ['mercy','noMercy'].map(side=>({t:'coinSetup',side}));
  if(s.phase==='overflow')return [{t:'mercy'},{t:'eliminate'}];
  if(s.phase==='roulette')return C.map(color=>({t:'roulette',color}));
  const out=s.uno.filter(q=>q!==p&&s.active[q]&&s.hands[q].length===1).map(target=>({t:'catch',target}));
  if(s.uno.includes(p))out.push({t:'declare'});
  if(s.expanded&&s.coins[p]==='mercy'&&s.phase==='play'&&available(s)+s.hands[p].length>=7)out.push({t:'mercy'});
  if(s.phase==='stack')return [...out,...playOptions(s,p,s.hands[p],true),{t:'accept'}];
  if(s.phase==='forced')return [...out,...playOptions(s,p,[s.forced])];
  const ids=s.hands[p].filter(id=>match(s,id));
  return [...out,...(ids.length?playOptions(s,p,ids):[{t:'draw'}])];
}
function markUno(s,seats,p,declared){
  s.uno=[];
  for(const q of new Set(seats))if(s.active[q]&&s.hands[q].length===1){
    if(q===p&&declared)emit(s,'uno',{seat:q});else s.uno.push(q);
  }
}
export function applyMercy(s,m,rng){
  if(!mercyMoves(s).some(x=>eq(x,m)))throw Error('Illegal No Mercy move');
  s.ev=[];const p=s.turn;
  switch(m.t){
    case 'coinSetup':{
      s.coins[p]=m.side;
      const q=next(s,p);s.turn=q;if(q===s.first)s.phase='play';break;
    }
    case 'declare':s.uno=s.uno.filter(q=>q!==p);emit(s,'uno',{seat:p});break;
    case 'catch':{
      s.uno=s.uno.filter(q=>q!==m.target);take(s,m.target,2,rng);emit(s,'catch',{seat:p,target:m.target});
      resolveOverflow(s,[m.target],{turn:p,phase:s.phase});break;
    }
    case 'mercy':{
      refresh(s,p,rng);
      if(s.phase==='overflow'){const resume=s.resume;resolveOverflow(s,s.overflow.slice(1),resume);}
      else s.uno=s.uno.filter(q=>q!==p);
      break;
    }
    case 'eliminate':{
      const resume=s.resume,rest=s.overflow.slice(1);eliminate(s,p);
      if(live(s).length===1)finish(s,live(s)[0]);else resolveOverflow(s,rest,resume);
      break;
    }
    case 'accept':{
      s.uno=[];take(s,p,s.pending.total,rng);s.pending=null;
      resolveOverflow(s,[p],{turn:next(s,p),phase:'play'});break;
    }
    case 'roulette':{
      s.uno=[];s.color=m.color;
      const ids=take(s,p,available(s),rng,id=>card(s,id).color===m.color);
      emit(s,'roulette',{seat:p,color:m.color,ids});resolveOverflow(s,[p],{turn:next(s,p),phase:'play'});break;
    }
    case 'draw':{
      s.uno=[];
      const ids=take(s,p,available(s),rng,id=>match(s,id)),id=ids.at(-1);
      if(s.hands[p].length>=25){resolveOverflow(s,[p],{turn:next(s,p),phase:'play'});}
      else if(id&&match(s,id)){s.forced=id;s.phase='forced';}
      else {s.turn=next(s,p);s.phase='play';emit(s,'exhausted',{seat:p});}
      break;
    }
    case 'play':{
      s.uno=[];s.forced=null;
      const c=card(s,m.id),kind=c.kind,oldStack=s.pending;
      s.hands[p]=s.hands[p].filter(id=>id!==m.id);s.dis.push(m.id);
      s.color=c.color||m.color||s.color;
      emit(s,'play',{seat:p,id:m.id,color:s.color});
      // Last-card precedence follows the Winning clause; final-action scoring
      // interaction remains a review item before registration.
      if(!s.hands[p].length){finish(s,p);break;}
      let q=next(s,p),changed=[p],affected=[];
      let draw=drawValue(c);
      if(m.double){s.coins[p]='spent';draw*=2;emit(s,'coin',{seat:p,side:'noMercy'});}
      if(kind==='reverse'||kind==='wildReverseDraw4'||kind==='wildReverseDraw8'){
        s.dir*=-1;q=live(s).length===2?p:next(s,p);emit(s,'reverse',{seat:p,dir:s.dir});
      }
      if(draw){s.pending={total:(oldStack?.total||0)+draw,min:draw};markUno(s,changed,p,m.uno);s.turn=q;s.phase='stack';break;}
      s.pending=null;
      if(kind==='wildColorRoulette'){markUno(s,changed,p,m.uno);s.turn=q;s.phase='roulette';break;}
      if(kind==='skip')q=next(s,q);
      if(kind==='skipEveryone'||c.replay)q=p;
      if(kind==='7'){
        [s.hands[p],s.hands[m.target]]=[s.hands[m.target],s.hands[p]];changed.push(m.target);emit(s,'swap',{seat:p,target:m.target});
      }
      if(kind==='0'){
        const seats=live(s),old=s.hands.slice();
        for(const seat of seats)s.hands[next(s,seat)]=old[seat];
        changed=seats;emit(s,'rotateHands',{dir:s.dir});
      }
      if(kind==='discardAll'||kind==='wildDiscardAll'){
        const color=c.color||m.discardColor,ids=s.hands[p].filter(id=>card(s,id).color===color);
        s.hands[p]=s.hands[p].filter(id=>card(s,id).color!==color);
        s.dis.splice(s.dis.length-1,0,...ids);emit(s,'discardAll',{seat:p,ids,color});
      }
      if(!s.hands[p].length){finish(s,p);break;}
      if(kind==='wildFinalAttack'){
        emit(s,'reveal',{seat:p,ids:s.hands[p].slice()});
        const count=s.hands[p].filter(id=>!num(card(s,id))).length;
        take(s,q,count>=7?25:count,rng);affected.push(q);
        if(count>=7)for(const seat of live(s))if(seat!==q&&seat!==p){take(s,seat,5,rng);affected.push(seat);}
        q=next(s,q);
      }
      if(kind==='wildSuddenDeath'){
        for(const seat of live(s)){take(s,seat,Math.max(0,24-s.hands[seat].length),rng);affected.push(seat);}
      }
      markUno(s,changed,p,m.uno);
      resolveOverflow(s,affected,{turn:q,phase:'play'});
      break;
    }
  }
  checkMercy(s);
}
export function mercyView(s,seat){
  const v=JSON.parse(JSON.stringify(s));v.humanSeat=seat;v.view=true;
  v.deck=v.deck.map(()=>null);v.out=v.out.map(()=>null);
  v.hands=v.hands.map((h,i)=>i===seat?h:h.map(()=>null));
  if(v.turn!==seat)v.forced=null;
  v.ev=v.ev.map(e=>e.k==='draw'&&e.seat!==seat?{...e,ids:e.ids.map(()=>null)}:e);
  return v;
}
export function mercyResult(s){
  const values=s.hands.map(h=>h.reduce((sum,id)=>{const c=card(s,id);return sum+(num(c)?Number(c.kind):c.color?20:50);},0));
  const gain=values.reduce((a,b)=>a+b,0)+250*s.knocked.filter(Boolean).length;
  const seats=live(s).sort((a,b)=>a===s.winner?-1:b===s.winner?1:values[a]-values[b]||a-b);
  seats.push(...s.active.map((v,i)=>v?-1:i).filter(i=>i>=0));
  return {ranking:seats.map((seat,i)=>({seat,rank:i+1,score:seat===s.winner?gain:s.knocked[seat]?-250:-values[seat]})),summary:'+'+gain+'점',detail:{gain,values,knocked:s.knocked}};
}
export function chooseMercy(s,traits={},rng){
  const moves=mercyMoves(s),p=s.turn,skill=traits.skill??5;
  const score=m=>{
    if(m.t==='coinSetup')return rng.next();
    if(m.t==='mercy')return s.hands[p].length>=18||s.phase==='overflow'?100:-10;
    if(m.t==='declare'||m.t==='catch')return 90+rng.next();
    if(m.t==='roulette')return rng.next();
    if(m.t!=='play')return -30+rng.next();
    const c=card(s,m.id),n=s.hands[p].length;
    const count=color=>s.hands[p].filter(id=>card(s,id).color===color).length;
    return (n===1?1000:0)+(m.uno?2:0)+(m.color?count(m.color):0)+(m.discardColor?count(m.discardColor)*3:0)+(c.kind==='7'?n-1-s.hands[m.target].length:0)+(c.kind==='discardAll'?count(c.color)*3:0)+drawValue(c)*(s.hands[next(s,p)].length<3?2:.4)+(m.double&&s.pending?3:m.double?-1:0)+rng.next()*(11-skill);
  };
  return {move:moves.map(m=>[m,score(m)]).sort((a,b)=>b[1]-a[1])[0]?.[0],reason:'no-mercy'};
}
