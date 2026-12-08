// UNO Golf JGM11. Pure rules draft; no registration until UI and edge review.
import {GOLF,assertConservation} from './uno-family-decks.js';
const D=new Map(GOLF.map(c=>[c.id,c]));
const numeric=c=>/^\d+$/.test(c.kind);
const next=(s,p,k=1)=>(p+s.dir*k+s.n*4)%s.n;
const cell=id=>({id,up:false});
const emit=(s,k,x={})=>s.ev.push({k,...x});
const hidden=(s,p)=>s.grids[p].flat().filter(c=>!c.up).length;
const eq=(a,b)=>Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);
const pair=(a,b)=>a.up&&b.up&&(D.get(a.id).color===D.get(b.id).color||D.get(a.id).points===D.get(b.id).points);
const available=s=>s.deck.length+Math.max(0,s.dis.length-1);
function pull(s,rng){
  if(!s.deck.length){
    if(s.dis.length<=1)return null;
    const top=s.dis.pop();s.deck=rng.shuffle(s.dis);s.dis=[top];emit(s,'recycle');
  }
  return s.deck.pop();
}
function extra(s,p,count,rng){
  const got=[];
  for(let i=0;i<count&&available(s)>=2;i++){
    const a=pull(s,rng),b=pull(s,rng);s.grids[p].push([cell(a),cell(b)]);got.push(a,b);
  }
  if(got.length)emit(s,'extraColumns',{seat:p,ids:got});
}
function roundStart(s,rng,first){
  s.deck=rng.shuffle(GOLF.map(c=>c.id));s.dis=[];s.held=null;s.source=null;s.dir=1;s.turn=first;s.first=first;s.phase='setup';s.uno=null;s.finalQueue=[];s.action=null;
  s.grids=Array.from({length:s.n},()=>Array.from({length:3},()=>[cell(s.deck.pop()),cell(s.deck.pop())]));
  do{s.dis.push(s.deck.pop());}while(!numeric(D.get(s.dis.at(-1))));emit(s,'roundStart',{round:s.round,seat:first});
}
export function newGolf({players,rng}){
  const n=players.length;if(n<2||n>8)throw Error('Golf: 2–8 players');
  const s={v:1,n,round:1,totals:players.map(()=>0),history:[],ev:[],winner:null,setupDone:[]};
  roundStart(s,rng,rng.pick(players.map((_,i)=>i)));checkGolf(s);return s;
}
export function checkGolf(s){
  assertConservation(GOLF,[s.deck,s.dis,s.grids.flat(2).map(c=>c.id),s.held==null?[]:[s.held]]);
  if(s.round<1||s.round>9||s.turn<0||s.turn>=s.n||s.grids.length!==s.n)throw Error('Golf state');
  if(s.grids.some(g=>g.some(col=>col.length!==2)))throw Error('Incomplete column');
  if(s.phase==='replace'&&s.held==null)throw Error('Missing held card');
  if(s.phase!=='replace'&&s.held!=null)throw Error('Unexpected held card');
}
function clearMoves(s,p){
  return s.grids[p].flatMap((col,index)=>pair(...col)?[{t:'clear',index,top:0},{t:'clear',index,top:1}]:[]);
}
function clear(s,p,m){
  const [col]=s.grids[p].splice(m.index,1);
  s.dis.push(col[1-m.top].id,col[m.top].id);
  emit(s,'clear',{seat:p,ids:col.map(c=>c.id)});
}
export function golfMoves(s){
  if(s.phase==='over')return [];
  const p=s.turn,slots=s.grids[p].flatMap((col,index)=>col.map((c,row)=>({index,row,up:c.up})));
  if(s.phase==='setup')return slots.filter(c=>!c.up).map(({index,row})=>({t:'reveal',index,row}));
  if(s.phase==='finalClear')return [...clearMoves(s,p),{t:'done'}];
  if(s.phase==='roundEnd')return [{t:'nextRound'}];
  if(s.phase==='action'){
    const ts=Array.from({length:s.n},(_,i)=>i).filter(i=>i!==p);
    return ts.flatMap((a,i)=>[{t:'double',a,b:a},...ts.slice(i+1).map(b=>({t:'double',a,b}))]);
  }
  if(s.phase==='draw')return [
    ...(s.uno!=null&&s.uno!==p?[{t:'catch',target:s.uno}]:[]),
    ...clearMoves(s,p),
    ...(available(s)?[{t:'draw'}]:[]),
    ...(s.dis.length?[{t:'discard'}]:[])
  ];
  if(s.phase==='replace')return [
    ...slots.map(({index,row})=>({t:'replace',index,row})),
    ...(s.source==='deck'?slots.filter(c=>!c.up).map(({index,row})=>({t:'reject',index,row})):[])
  ];
  if(s.phase==='post')return [...clearMoves(s,p),{t:'end',uno:false},...(hidden(s,p)===1?[{t:'end',uno:true}]:[])];
  throw Error('Unknown Golf phase');
}
function endRound(s,p){
  s.uno=null;
  for(const grid of s.grids)for(const col of grid)for(const c of col)c.up=true;
  s.finalQueue=Array.from({length:s.n},(_,i)=>(p+i)%s.n);s.turn=s.finalQueue[0];s.phase='finalClear';
  emit(s,'allReveal',{seat:p});
}
function afterAction(s,p,q){
  const h=hidden(s,p);
  if(h===0){endRound(s,p);return;}
  s.turn=q;s.phase='draw';s.action=null;
}
function applyTop(s,p,rng){
  if(!s.dis.length){afterAction(s,p,next(s,p));return;}
  const kind=D.get(s.dis.at(-1)).kind;
  let q=next(s,p);
  if(kind==='reverse'){s.dir*=-1;q=next(s,p);emit(s,'reverse',{seat:p,dir:s.dir});}
  if(kind==='skip')q=next(s,q);
  if(kind==='draw2'){extra(s,q,1,rng);q=next(s,q);}
  if(kind==='doubleDraw2'){s.phase='action';s.action={seat:p};return;}
  afterAction(s,p,q);
}
function scoreRound(s){
  const scores=s.grids.map(g=>g.flat().reduce((sum,c)=>sum+D.get(c.id).points,0));
  const min=Math.min(...scores),winner=scores.indexOf(min);
  s.totals=s.totals.map((n,i)=>n+scores[i]);s.history.push({round:s.round,scores,winner});
  emit(s,'score',{scores,totals:s.totals.slice()});
  if(s.round===9){s.phase='over';s.winner=s.totals.indexOf(Math.min(...s.totals));emit(s,'win',{seat:s.winner});}
  else{s.turn=winner;s.phase='roundEnd';}
}
export function applyGolf(s,m,rng){
  if(!golfMoves(s).some(x=>eq(x,m)))throw Error('Illegal Golf move');
  s.ev=[];const p=s.turn;
  switch(m.t){
    case 'reveal':
      s.grids[p][m.index][m.row].up=true;emit(s,'reveal',{seat:p,index:m.index,row:m.row});
      s.turn=next(s,p);
      if(s.turn===s.first)s.phase='draw';
      break;
    case 'catch':
      s.uno=null;extra(s,m.target,1,rng);emit(s,'catch',{seat:p,target:m.target});break;
    case 'draw':
    case 'discard':
      s.uno=null;s.source=m.t==='draw'?'deck':'discard';
      s.held=m.t==='draw'?pull(s,rng):s.dis.pop();
      s.phase='replace';emit(s,'take',{seat:p,source:s.source,id:s.held});break;
    case 'replace':{
      const old=s.grids[p][m.index][m.row].id;
      s.grids[p][m.index][m.row]={id:s.held,up:true};s.dis.push(old);s.held=null;s.source=null;s.phase='post';
      emit(s,'replace',{seat:p,index:m.index,row:m.row,id:s.grids[p][m.index][m.row].id,old});break;
    }
    case 'reject':
      s.dis.push(s.held);s.held=null;s.source=null;s.grids[p][m.index][m.row].up=true;s.phase='post';emit(s,'reveal',{seat:p,index:m.index,row:m.row});break;
    case 'clear':
      clear(s,p,m);
      if(s.phase==='draw'&&hidden(s,p)===0)endRound(s,p);
      break;
    case 'end':
      if(hidden(s,p)===1){if(m.uno)emit(s,'uno',{seat:p});else s.uno=p;}
      applyTop(s,p,rng);break;
    case 'double':
      extra(s,m.a,1,rng);extra(s,m.b,1,rng);afterAction(s,p,next(s,p));break;
    case 'done':
      s.finalQueue.shift();if(s.finalQueue.length)s.turn=s.finalQueue[0];else scoreRound(s);break;
    case 'nextRound':s.round++;roundStart(s,rng,p);break;
  }
  checkGolf(s);
}
export function golfView(s,seat){
  const v=JSON.parse(JSON.stringify(s));v.view=true;v.humanSeat=seat;v.deck=v.deck.map(()=>null);
  v.grids=v.grids.map(grid=>grid.map(col=>col.map(c=>c.up?c:{id:null,up:false})));
  if(v.turn!==seat&&v.source==='deck')v.held=null;
  v.ev=v.ev.map(e=>e.k==='extraColumns'?{...e,ids:e.ids.map(()=>null)}:e.k==='take'&&e.source==='deck'&&e.seat!==seat?{...e,id:null}:e);
  return v;
}
export function golfResult(s){
  const seats=s.totals.map((_,i)=>i).sort((a,b)=>s.totals[a]-s.totals[b]||a-b);
  let rank=1;
  return {ranking:seats.map((seat,i)=>{if(i&&s.totals[seat]!==s.totals[seats[i-1]])rank=i+1;return {seat,rank,score:-s.totals[seat]};}),summary:'9라운드 · 최저 '+Math.min(...s.totals)+'점',detail:{totals:s.totals,history:s.history}};
}
export function chooseGolf(s,traits={},rng){
  const p=s.turn,moves=golfMoves(s);
  const score=m=>{
    if(m.t==='catch'||m.t==='clear')return 100+rng.next();
    if(m.t==='end')return m.uno?10:0;
    if(m.t==='draw'||m.t==='discard'){
      const c=D.get(s.dis.at(-1));
      const matches=s.grids[p].some(col=>col.some(x=>x.up&&pair(x,{id:c.id,up:true})));
      return m.t==='discard'?(matches?10:4-c.points):0;
    }
    if(m.t==='replace'||m.t==='reject'){
      const col=s.grids[p][m.index],old=col[m.row],other=col[1-m.row],c=D.get(s.held);
      if(m.t==='reject')return c.points>6?2:0;
      return (other.up&&pair(other,{id:c.id,up:true})?20:0)+(old.up?D.get(old.id).points:4)-c.points+rng.next();
    }
    if(m.t==='double')return -s.totals[m.a]-s.totals[m.b]+rng.next();
    return rng.next();
  };
  return {move:moves.map(m=>[m,score(m)]).sort((a,b)=>b[1]-a[1])[0]?.[0],reason:'golf'};
}
