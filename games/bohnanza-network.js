// Multiplayer scheduling and recipient projections around the existing Bohnanza rules and negotiation AI.
import {createBohnanzaRuntime} from './bohnanza.js';
let runtime=null;
const rt=()=>runtime??=createBohnanzaRuntime();
const clone=x=>JSON.parse(JSON.stringify(x,(_,v)=>v instanceof Set?{__set:[...v]}:v));
const revive=x=>JSON.parse(JSON.stringify(x),(_,v)=>v&&Object.hasOwn(v,'__set')?new Set(v.__set):v);
const cache=new WeakMap();
function seatsFor(players){const {BeanRoster,BeanPersonality}=rt();return players.map(p=>{const base=BeanRoster.find(c=>c.id===p.characterId)||BeanPersonality.neutral;return {card:{...base,id:p.characterId||'human-'+p.seat,name:p.name||base.name,traits:{...base.traits,...p.traits},relations:p.relations??base.relations}};});}
const humansFor=players=>players.filter(p=>p.human||p.remote).map(p=>p.seat);
function sync(st,t){
 st.board=t.s;
 const control={};for(const [k,v] of Object.entries(t))if(!['s','seats','mem','human','humanSeats','onEvent','onDecision','onProbe'].includes(k))control[k]=v;
 st.control=clone(control);st.memory=clone(t.mem);cache.set(st,t);
}
function table(st){
 let t=cache.get(st);if(t)return t;
 const {BeanExchange,BeanMemory}=rt();
 t=new BeanExchange(st.board,st.cast,{humanSeats:st.humans,onEvent:e=>{st.events.push(clone(e));if(st.events.length>120)st.events.shift();}});
 Object.assign(t,revive(st.control));t.mem=revive(st.memory).map(m=>Object.assign(new BeanMemory(st.cast.length),m));cache.set(st,t);return t;
}
function preparePhase(st,t){
 if(t.s.phase==='trade'&&st.tradeTurn!==t.s.turn){
  t.opened();st.tradeTurn=t.s.turn;st.bidQueue=st.humans.filter(i=>i!==t.s.active);st.tradeDone=false;
 }
}
export function newGame({players,options={},rng}){
 const {Bohnanza:B,BeanExchange}=rt(),cast=seatsFor(players),humans=humansFor(players),board=B.start({count:players.length,seed:Math.floor(rng.next()*4294967296),names:players.map(p=>p.name)}),st={board,cast,humans,control:{},memory:[],tradeTurn:-1,bidQueue:[],tradeDone:false,events:[],serial:0};
 const t=new BeanExchange(board,cast,{humanSeats:humans,onEvent:e=>{st.events.push(clone(e));if(st.events.length>120)st.events.shift();}});sync(st,t);return st;
}
export function decision(st){
 const s=st.board;
 if(s.phase==='ended')return {seat:-1,kind:'end',auto:false};
 if(s.phase==='plant'||s.phase==='draw')return {seat:s.active,kind:s.phase,auto:false};
 if(s.phase==='pending')return {seat:s.players.findIndex(p=>p.pending.length),kind:'pending',auto:false};
 if(s.offer)return {seat:s.offer.to,kind:'offer',auto:false};
 if(st.bidQueue.length)return {seat:st.bidQueue[0],kind:'bid',auto:false};
 if(st.control.picked==='waiting'&&st.humans.includes(s.active)||st.tradeDone&&st.humans.includes(s.active))return {seat:s.active,kind:'trade',auto:false};
 return {seat:s.active,kind:'tick',auto:true};
}
export const currentSeat=st=>decision(st).seat;
export const isOver=st=>st.board.phase==='ended';
function basic(st){
 const {Bohnanza:B}=rt(),s=st.board,d=decision(st),p=s.players[d.seat];if(!p)return [];
 if(d.kind==='tick')return [{type:'tick'}];
 if(d.kind==='bid')return [{type:'passBid'}];
 if(d.kind==='offer')return [{type:'accept'},{type:'reject'},...(!st.humans.includes(d.seat)?[{type:'botReply'}]:[])];
 if(d.kind==='trade')return [...(st.control.picked==='waiting'?(st.control.bids||[]).map((_,index)=>({type:'chooseBid',index})):[]),...(st.control.picked==='waiting'?[{type:'skipBids'}]:[]),{type:'endTrade'}];
 if(d.kind==='draw')return [{type:'draw'}];
 const a=p.fields.flatMap((_,field)=>B.canHarvest(s,d.seat,field)?[{type:'harvest',field}]:[]);
 if(d.kind==='plant'){if(p.hand.length)for(const field of B.legalFields(s,d.seat,p.hand[0]))a.push({type:'plantHand',card:p.hand[0],field});if(s.planted>=1||!p.hand.length)a.push({type:'endPlant'});}
 else if(d.kind==='pending')for(const card of p.pending)for(const field of B.legalFields(s,d.seat,card))a.push({type:'plantPending',card,field});
 return a;
}
const canonical=a=>JSON.stringify(Object.fromEntries(Object.keys(a).sort().map(k=>[k,a[k]])));
export const legalMoves=basic;
function tradeIntent(st,seat,a){
 const {Bohnanza:B}=rt(),s=st.board;
 if(!a||!Number.isInteger(a.to)||a.to<0||a.to>=s.players.length||a.to===seat||!(seat===s.active||a.to===s.active)||!Array.isArray(a.give)||!Array.isArray(a.request)||a.give.length>104||a.request.length>8||!a.give.length&&!a.request.length||new Set(a.give).size!==a.give.length||!a.give.every(c=>typeof c==='string'&&B.tradable(s,seat).includes(c))||!a.request.every(k=>typeof k==='string'&&Object.hasOwn(B.BEANS,k)))return null;
 return {from:seat,to:a.to,give:a.give.slice(),request:a.request.slice()};
}
function valid(st,seat,a,internal=false){
 const d=decision(st),s=st.board;
 if(d.seat!==seat||!a||typeof a!=='object'||Array.isArray(a)||typeof a.type!=='string')return false;
 if(['tick','botReply'].includes(a.type)&&!internal)return false;
 if(basic(st).some(m=>canonical(m)===canonical(a)))return true;
 if(a.type==='bid'&&d.kind==='bid'||a.type==='offer'&&d.kind==='trade'||a.type==='counter'&&d.kind==='offer'&&a.to===s.offer.from&&table(st).allowedCounter(seat))return !!tradeIntent(st,seat,a);
 return false;
}
export function remoteMoveOK(st,seat,a){return valid(st,seat,a,false);}
export function applyMove(st,a,rng){
 const d=decision(st),seat=d.seat;if(!valid(st,seat,a,true))return false;
 const t=table(st),s=t.s;
 try{
  if(a.type==='tick'){
   if(st.tradeDone||t.picked==='waiting'&&!st.humans.includes(s.active)){
    if(t.picked==='waiting')t.picked=false;
    if(st.tradeDone){t.bids=[];t.act({type:'endTrade',player:s.active});st.tradeDone=false;}
    else st.tradeDone=t.step()==='done';
   }else st.tradeDone=t.step()==='done';
  }else if(a.type==='passBid')st.bidQueue.shift();
  else if(a.type==='bid'){t.postBid(tradeIntent(st,seat,a));st.bidQueue.shift();}
  else if(a.type==='chooseBid')t.choose(a.index);
  else if(a.type==='skipBids'){t.bids=[];t.picked=true;st.tradeDone=true;}
  else if(a.type==='offer'||a.type==='counter'){
   const i=tradeIntent(st,seat,a),bound=t.prepare(i,a.type==='counter'?s.offer.give:[]);
   if(!bound){sync(st,t);st.serial++;return true;}
   if(a.type==='counter')t.answer('counter',bound);
   else {t.previous=null;t.depth=0;t.competing=false;t.bids=[];t.picked=true;t.backup=[];t.send(bound);}
  }else if(a.type==='accept'||a.type==='reject')t.answer(a.type);
  else if(a.type==='botReply')t.botReply();
  else if(a.type==='endTrade'){t.bids=[];t.act({type:'endTrade',player:seat});st.tradeDone=false;}
  else t.act({...a,player:seat});
  preparePhase(st,t);sync(st,t);st.serial++;return true;
 }catch(e){console.warn('Bohnanza network action',e.message);return false;}
}
export function botChoose(st,traits,rng,opts={}){
 const d=decision(st),t=table(st),s=t.s,legal=basic(st);if(!legal.length)return {move:null};
 if(d.kind==='tick')return {move:{type:'tick'}};
 if(d.kind==='bid')return {move:{type:'passBid'}};
 if(d.kind==='offer'){
  if(!st.humans.includes(d.seat))return {move:{type:'botReply'}};
  const judge=t.judge(d.seat,rt().Bohnanza.view(s,d.seat));return {move:{type:judge.accept?'accept':'reject'}};
 }
 if(d.kind==='trade')return {move:legal.find(m=>m.type==='chooseBid')||legal.find(m=>m.type==='endTrade')};
 if(d.kind==='draw')return {move:{type:'draw'}};
 const {player,forced,...a}=t.otherAction(d.seat);
 return {move:legal.find(m=>canonical(m)===canonical(a))||legal[0]};
}
export function updatePlayers(st,players){
 const t=table(st);st.humans=humansFor(players);st.cast=seatsFor(players);t.humanSeats=st.humans;t.seats=st.cast;
 st.bidQueue=st.bidQueue.filter(i=>st.humans.includes(i));if(t.picked==='waiting'&&!st.humans.includes(t.s.active)){t.picked=false;t.jobs.unshift({compare:true});}
 sync(st,t);st.serial++;
}
export function viewFor(st,seat){
 const {Bohnanza:B}=rt(),s=st.board,d=decision(st),board=B.view(s,seat);board.log=board.log.slice(-30);
 const t=table(st),bids=(st.control.bids||[]).map(b=>({player:b.player,to:b.to,give:b.give.map(c=>B.CARDS[c]),request:b.request.slice()}));
 const labels={propose:'거래 제안',bid:'공개 입찰',accept:'수락',reject:'거절',miss:'조건 불충족',competition:'입찰 경쟁',chosen:'제안 선택',improved:'조건 변경',harvest:'수확',win:'승리',lose:'패배',intercept:'경쟁 거래',lead:'선두 역전'};
 const fact=cards=>(cards||[]).map(c=>B.BEANS[B.CARDS[c]||c]?.name||'').filter(Boolean).join(' · ');
 const events=st.events.filter(e=>(!e.privateTo||e.privateTo.includes(seat))&&labels[e.type]).map(e=>({turn:e.turn,p:e.p,from:e.from,to:e.to,label:labels[e.type],detail:e.give?'제공 '+fact(e.give)+' / 요청 '+fact(e.ask):e.k?B.BEANS[e.k].name+' '+e.count+'장 · '+e.gold+'골드':''})).slice(-28);
 return {board,serial:st.serial,decision:d,moves:d.seat===seat&&!d.auto?basic(st).filter(a=>a.type!=='botReply'):[],bids,canChooseBid:d.seat===seat&&st.control.picked==='waiting',canCounter:d.seat===seat&&d.kind==='offer'&&t.allowedCounter(seat),events};
}
export function result(st){const s=st.board;return {ranking:s.ranking.map((r,i)=>({seat:r.player,rank:i+1,score:r.coins})),summary:'보난자 · '+s.players[s.ranking[0].player].name+' 승리',detail:{turns:s.turn}};}
