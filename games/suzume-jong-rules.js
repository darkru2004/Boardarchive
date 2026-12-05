// Suzume-Jong 2018 / 2025 green edition. Pure rules: physical tile IDs 0..43.
export const TYPES=Object.freeze(['1','2','3','4','5','6','7','8','9','發','中']);
export const typeOf=id=>Math.floor(id/4)+1;
export const isRed=id=>typeOf(id)===11||(typeOf(id)<=9&&id%4===3);
export const tileLabel=id=>TYPES[typeOf(id)-1]+(typeOf(id)<=9&&isRed(id)?' (적)':'');
export const allTiles=()=>Array.from({length:44},(_,i)=>i);
const terminal=t=>t===1||t>=9;
const green=t=>[2,3,4,6,8,10].includes(t);
const validTile=id=>Number.isInteger(id)&&id>=0&&id<44;
const meld=ids=>{const a=ids.map(typeOf).sort((x,y)=>x-y);return a[0]===a[2]?2:a[2]<=9&&a[1]===a[0]+1&&a[2]===a[1]+1?1:0;};
export function scoreHand(hand,dora){
 if(!Array.isArray(hand)||hand.length!==6||new Set(hand).size!==6||hand.some(id=>!validTile(id)))return null;
 const types=hand.map(typeOf),red=hand.filter(isRed).length,bonusDora=types.filter(t=>t===typeOf(dora)).length;
 const special=red===6?['super-red',20]:types.every(terminal)?['chin-yao',15]:hand.every(id=>!isRed(id)&&green(typeOf(id)))?['all-green',10]:null;
 let best=null;
 for(let i=1;i<5;i++)for(let j=i+1;j<6;j++){
  const a=[hand[0],hand[i],hand[j]],b=hand.filter((_,k)=>k!==0&&k!==i&&k!==j),ma=meld(a),mb=meld(b);if(!ma||!mb)continue;
  const bonuses=special?[{key:special[0],points:special[1]}]:[
   {key:'red',points:red},{key:'dora',points:bonusDora},
   {key:'tanyao',points:types.every(t=>t>=2&&t<=8)?1:0},
   {key:'chanta',points:[a,b].every(m=>m.some(id=>terminal(typeOf(id))))?2:0}
  ].filter(x=>x.points>0);
  const score=ma+mb+bonuses.reduce((sum,x)=>sum+x.points,0);
  if(!best||score>best.score)best={score,groups:[a,b],meldPoints:[ma,mb],bonuses,yakuman:special?.[0]??null};
 }
 return best;
}
export const qualifies=(hand,dora,min=5)=>{const s=scoreHand(hand,dora);return s&&s.score>=min?s:null;};
export function canRon(hand,river,tile,dora,min=5){
 return !river.some(id=>typeOf(id)===typeOf(tile))?qualifies([...hand,tile],dora,min):null;
}
const next=(s,i,k=1)=>(i+k)%s.n;
function startRound(s,rng){
 const stock=rng.shuffle(allTiles());
 s.hands=Array.from({length:s.n},()=>stock.splice(0,5));s.rivers=Array.from({length:s.n},()=>[]);
 s.dora=stock.pop();s.stock=stock;s.pending=null;s.turn=s.dealer;s.phase='draw';s.drawn=null;s.last=null;
}
export function newGame({players,options={},rng}){
 const n=players.length;if(n<2||n>5)throw Error('invalid player count');
 const start=rng.int(n),s={n,firstDealer:start,dealer:start,round:0,roundLimit:n*(options.mode==='quick'?1:4),minScore:options.mode==='beginner'?2:5,mode:['beginner','quick'].includes(options.mode)?options.mode:'standard',scores:Array(n).fill(40),history:[],revision:0,over:false};
 startRound(s,rng);return s;
}
export const currentSeat=s=>s.turn;
export const isOver=s=>s.over;
export function legalMoves(s){
 if(s.over)return [];
 if(s.phase==='draw')return ['draw'];
 if(s.phase==='discard'){const h=s.hands[s.turn];return [...(qualifies(h,s.dora,s.minScore)?['tsumo']:[]),...h.map(id=>'discard:'+id)];}
 if(s.phase==='ron'){const p=s.pending;return [...(canRon(s.hands[s.turn],s.rivers[s.turn],p.tile,s.dora,s.minScore)?['ron']:[]),'pass'];}
 if(s.phase==='result')return ['next'];
 throw Error('invalid phase');
}
export function transfer(scores,from,to,amount){
 const paid=Math.min(scores[from],amount);scores[from]-=paid;scores[to]+=paid;return paid;
}
function settle(s,kind,winners,discarder=null,tile=null){
 const delta=Array(s.n).fill(0),before=s.scores.slice(),wins=[];
 for(const seat of winners){
  const hand=kind==='ron'?[...s.hands[seat],tile]:s.hands[seat].slice();
  const detail=qualifies(hand,s.dora,s.minScore);if(!detail)throw Error('invalid winner');
  const nominal=detail.score+(seat===s.dealer?2:0),payments=[];
  if(kind==='ron'){payments.push({from:discarder,paid:transfer(s.scores,discarder,seat,nominal)});}
  else for(let i=0;i<s.n;i++)if(i!==seat)payments.push({from:i,paid:transfer(s.scores,i,seat,Math.ceil(nominal/(s.n-1)))});
  wins.push({seat,hand,detail,nominal,payments,received:payments.reduce((a,b)=>a+b.paid,0)});
 }
 s.scores.forEach((v,i)=>delta[i]=v-before[i]);
 s.last={round:s.round,dealer:s.dealer,dora:s.dora,kind,wins,delta,discarder,tile};
 s.history.push(s.last);s.pending=null;s.drawn=null;s.phase='result';s.turn=s.dealer;
}
export function applyMove(s,move,rng){
 if(!legalMoves(s).includes(move))throw Error('illegal move '+move);
 const me=s.turn;s.revision++;
 if(move==='draw'){
  if(!s.stock.length){settle(s,'draw',[]);return s;}
  s.drawn=s.stock.pop();s.hands[me].push(s.drawn);s.phase='discard';
 }else if(move==='tsumo')settle(s,'tsumo',[me]);
 else if(move.startsWith('discard:')){
  const id=Number(move.slice(8)),h=s.hands[me];h.splice(h.indexOf(id),1);s.rivers[me].push(id);s.drawn=null;
  s.pending={tile:id,from:me,responded:0,winners:[]};s.turn=next(s,me);s.phase='ron';
 }else if(move==='ron'||move==='pass'){
  const p=s.pending;if(move==='ron')p.winners.push(me);p.responded++;
  if(p.responded<s.n-1)s.turn=next(s,me);
  else if(p.winners.length)settle(s,'ron',p.winners,p.from,p.tile);
  else if(!s.stock.length)settle(s,'draw',[]);
  else{s.turn=next(s,p.from);s.pending=null;s.phase='draw';}
 }else if(move==='next'){
  s.round++;if(s.round>=s.roundLimit){s.over=true;s.phase='over';}
  else{s.dealer=next(s,s.dealer);startRound(s,rng);}
 }
 return s;
}
export function result(s){return {ranking:s.scores.map((score,seat)=>({seat,score,rank:1+s.scores.filter(x=>x>score).length})).sort((a,b)=>a.rank-b.rank||a.seat-b.seat)};}
// Only public information and the requesting seat's own hand are copied.
export function viewFor(s,seat){
 if(!Number.isInteger(seat)||seat<0||seat>=s.n)throw Error('invalid seat');
 return {n:s.n,seat,revision:s.revision,round:s.round,roundLimit:s.roundLimit,dealer:s.dealer,firstDealer:s.firstDealer,mode:s.mode,minScore:s.minScore,phase:s.phase,turn:s.turn,over:s.over,scores:s.scores.slice(),dora:s.dora,stockCount:s.stock.length,hands:s.hands.map((h,i)=>i===seat?h.slice():null),handCounts:s.hands.map(h=>h.length),rivers:s.rivers.map(r=>r.slice()),drawn:s.turn===seat?s.drawn:null,pending:s.pending?{tile:s.pending.tile,from:s.pending.from}:null,last:s.last?JSON.parse(JSON.stringify(s.last)):null,moves:s.turn===seat?legalMoves(s):[]};
}
