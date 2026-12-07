// UNO Spin J3719 (2005). Pure rules draft; UI and simultaneous input adapter pending.
import {SPIN,FAMILY_COLORS,assertConservation} from './uno-family-decks.js';
const C=FAMILY_COLORS,D=new Map(SPIN.map(c=>[c.id,c]));
export const WHEEL=Object.freeze(['almost','number','color','red','blue','trade','show','war','race']);
const numeric=c=>/^\d+$/.test(c.kind);
const next=(s,p,k=1)=>(p+s.dir*k+s.n*4)%s.n;
const emit=(s,k,x={})=>s.ev.push({k,...x});
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const matches=(s,id)=>{const c=D.get(id),t=D.get(s.dis.at(-1));return !c.color||c.color===s.color||c.kind===t.kind;};
const canPlay=(s,p,id)=>matches(s,id)&&(D.get(id).kind!=='wild4'||!s.hands[p].some(x=>D.get(x).color===s.color));
const avail=s=>s.deck.length+s.dis.length-1;
function pull(s,rng){
 if(!s.deck.length){if(s.dis.length<=1)return null;const top=s.dis.pop();s.deck=rng.shuffle(s.dis);s.dis=[top];emit(s,'recycle');}
 return s.deck.pop();
}
function take(s,p,n,rng,until=null){
 const ids=[];
 while(n-->0){const id=pull(s,rng);if(id==null)break;s.hands[p].push(id);ids.push(id);if(until?.(D.get(id)))break;}
 if(ids.length)emit(s,'draw',{seat:p,ids});return ids;
}
const points=id=>{const c=D.get(id);return numeric(c)?+c.kind:c.color?20:50;};
function score(s,p){
 const values=s.hands.map(h=>h.reduce((a,id)=>a+points(id),0)),gain=values.reduce((a,b)=>a+b,0)-values[p];
 s.scores[p]+=gain;s.history.push({winner:p,gain,values});s.roundWinner=p;s.uno=[];s.endPending=null;s.wheel=null;s.war=null;
 emit(s,'roundScore',{seat:p,gain,scores:s.scores.slice()});
 if(s.scores[p]>=500||s.singleRound){s.winner=p;s.phase='over';emit(s,'win',{seat:p});}else{s.turn=p;s.phase='roundEnd';}
}
function finishTurn(s,p){
 const empty=s.endPending??s.hands.findIndex(h=>!h.length);
 if(empty>=0){score(s,empty);return;}
 s.turn=next(s,p);s.phase='play';s.wheel=null;s.drawn=null;s.war=null;
}
function startRound(s,rng){
 s.hands=Array.from({length:s.n},()=>[]);s.deck=rng.shuffle(SPIN.map(c=>c.id));s.dis=[];s.dir=1;s.uno=[];s.drawn=null;s.wheel=null;s.war=null;s.endPending=null;s.roundWinner=null;
 const probe=rng.shuffle(SPIN.map(c=>c.id)).slice(0,s.n);s.dealer=probe.reduce((b,id,i)=>((+D.get(id).kind||0)>(+D.get(probe[b]).kind||0)?i:b),0);
 for(let j=0;j<7;j++)for(const h of s.hands)h.push(s.deck.pop());
 const index=s.deck.findLastIndex(id=>D.get(id).kind!=='wild4');s.dis.push(s.deck.splice(index,1)[0]);
 const c=D.get(s.dis[0]);s.color=c.color;s.turn=next(s,s.dealer);s.phase='play';
 if(c.kind==='wild')s.phase='color';
 if(c.kind==='skip')s.turn=next(s,s.turn);
 if(c.kind==='reverse'){s.dir=-1;s.turn=s.dealer;}
 if(c.kind==='draw2'){take(s,s.turn,2,rng);s.turn=next(s,s.turn);}
 emit(s,'roundStart',{seat:s.turn,round:s.history.length+1});
}
export function newSpin({players,rng,singleRound=false}){
 const n=players.length;if(n<2||n>10)throw Error('Spin: 2–10 players');
 const s={v:1,n,scores:players.map(()=>0),history:[],singleRound,winner:null,ev:[]};startRound(s,rng);checkSpin(s);return s;
}
export function checkSpin(s){
 assertConservation(SPIN,[s.deck,s.dis,...s.hands]);
 if(s.turn<0||s.turn>=s.n||!s.dis.length)throw Error('Spin state');
 if(s.phase==='drawn'&&!s.hands[s.turn].includes(s.drawn))throw Error('Drawn card');
 if(s.phase==='wheelSelect'&&!s.wheel)throw Error('Wheel selection');
}
function discard(s,p,ids,top,color){
 if(!ids.length)return;
 s.hands[p]=s.hands[p].filter(id=>!ids.includes(id));
 s.dis.push(...ids.filter(id=>id!==top),top);s.color=D.get(top).color||color;
 emit(s,'discard',{seat:p,ids,top,color:s.color});
}
function mark(s,ps,actor,declared){
 s.uno=[];for(const p of ps)if(s.hands[p].length===1){if(actor===p&&declared)emit(s,'uno',{seat:p});else s.uno.push(p);}
}
// Use sequential pick/unpick to represent arbitrary subsets without exponential legalMoves.
function eligible(s,p,id){
 const c=D.get(id),w=s.wheel;
 return w.kind==='almost'||(w.kind==='color'&&c.color===w.group)||(w.kind==='number'&&numeric(c)&&c.kind===w.group)||w.kind==='race';
}
export function spinMoves(s){
 if(s.phase==='over')return [];
 const p=s.turn,h=s.hands[p];
 if(s.phase==='roundEnd')return [{t:'nextRound'}];
 if(s.phase==='color')return C.map(color=>({t:'color',color}));
 if(s.phase==='spin')return [...s.uno.filter(q=>q!==p).map(target=>({t:'catch',target})),{t:'spin'}];
 if(s.phase==='show')return [{t:'continue'}];
 if(s.phase==='race')return []; // host must resolve simultaneous claims via resolveSpinRace
 if(s.phase==='wheelGroup'){
  const groups=[...new Set(h.map(id=>D.get(id)).filter(c=>s.wheel.kind==='color'?c.color:numeric(c)).map(c=>s.wheel.kind==='color'?c.color:c.kind))];
  return [{t:'noGroup'},...groups.map(group=>({t:'group',group}))];
 }
 if(s.phase==='wheelSelect'){
  const w=s.wheel,k=w.kind,selected=w.selected;
  const max=k==='almost'?Math.max(0,h.length-2):k==='race'?1:h.length;
  const out=selected.map(id=>({t:'unpick',id}));
  if(selected.length<max)for(const id of h)if(!selected.includes(id)&&eligible(s,p,id))out.push({t:'pick',id});
  if((k==='almost'&&selected.length===max)||(k==='race'&&selected.length===1)||k==='number'||k==='color'){
   if(!selected.length)out.push({t:'commit',top:null,color:null,uno:false});
   for(const top of selected)for(const color of D.get(top).color?[null]:C){
    out.push({t:'commit',top,color,uno:false});
    if(h.length-selected.length===1)out.push({t:'commit',top,color,uno:true});
   }
  }
  return out;
 }
 if(s.phase==='warTop'){
  return s.war.winning.map(top=>({t:'warTop',top,uno:false})).concat(h.length-s.war.winning.length===1?s.war.winning.map(top=>({t:'warTop',top,uno:true})):[]);
 }
 const out=s.uno.filter(q=>q!==p&&s.hands[q].length===1).map(target=>({t:'catch',target}));
 if(s.uno.includes(p))out.push({t:'declare'});
 for(const id of h)if((s.phase!=='drawn'||s.drawn===id)&&canPlay(s,p,id)){
  for(const color of D.get(id).color?[null]:C){
   out.push({t:'play',id,color,uno:false});if(h.length===2)out.push({t:'play',id,color,uno:true});
  }
 }
 out.push(s.phase==='drawn'?{t:'pass'}:{t:'draw'});return out;
}
function startWar(s,rng){
 const pool=s.hands.map(h=>h.filter(id=>numeric(D.get(id))).sort((a,b)=>+D.get(b).kind-+D.get(a).kind));
 let contenders=pool.map((h,p)=>h.length?p:-1).filter(p=>p>=0),played=s.hands.map(()=>[]),last=contenders.slice();
 while(contenders.length>1){
  const round=contenders.map(p=>({p,id:pool[p].shift()}));
  for(const x of round)if(x.id!=null)played[x.p].push(x.id);
  emit(s,'warReveal',{cards:round});
  const vals=round.filter(x=>x.id!=null);
  if(!vals.length)break;
  const high=Math.max(...vals.map(x=>+D.get(x.id).kind));
  contenders=vals.filter(x=>+D.get(x.id).kind===high).map(x=>x.p);last=contenders.slice();
 }
 if(!last.length){finishTurn(s,s.turn);return;}
 // Exact unresolved tie resolution is not specified; use seeded choice only in draft.
 const winner=last.length===1?last[0]:rng.pick(last);
 if(!played[winner].length&&pool[winner].length){const id=pool[winner].shift();played[winner].push(id);emit(s,'warReveal',{cards:[{p:winner,id}]});}
 if(!played[winner].length){finishTurn(s,s.turn);return;}
 s.turn=winner;s.war={winning:played[winner]};s.phase='warTop';emit(s,'warWinner',{seat:winner});
}
export function resolveSpinRace(s,winner){
 if(s.phase!=='race'||!Number.isInteger(winner)||winner<0||winner>=s.n)throw Error('Invalid race claim');
 // Authority/latency policy belongs to host; never derive winner from hidden hand.
 s.turn=winner;s.wheel={kind:'race',selected:[]};s.phase='wheelSelect';emit(s,'raceWinner',{seat:winner});
 if(!s.hands[winner].length)finishTurn(s,winner);
 checkSpin(s);
}
export function applySpin(s,m,rng){
 if(!spinMoves(s).some(x=>eq(x,m)))throw Error('Illegal Spin move');
 s.ev=[];const p=s.turn;
 switch(m.t){
 case 'nextRound':startRound(s,rng);break;
 case 'catch':s.uno=s.uno.filter(q=>q!==m.target);take(s,m.target,2,rng);emit(s,'catch',{seat:p,target:m.target});break;
 case 'declare':s.uno=s.uno.filter(q=>q!==p);emit(s,'uno',{seat:p});break;
 case 'color':s.color=m.color;s.phase='play';break;
 case 'draw':{
  s.uno=[];const [id]=take(s,p,1,rng);if(id&&canPlay(s,p,id)){s.drawn=id;s.phase='drawn';}else finishTurn(s,p);break;
 }
 case 'pass':s.uno=[];finishTurn(s,p);break;
 case 'play':{
  const c=D.get(m.id);discard(s,p,[m.id],m.id,m.color);mark(s,[p],p,m.uno);s.drawn=null;
  if(!s.hands[p].length)s.endPending=p;
  if(c.spin){s.turn=next(s,p);s.phase='spin';break;}
  if(c.kind==='reverse'){s.dir*=-1;emit(s,'reverse',{seat:p,dir:s.dir});if(s.n===2){finishTurn(s,next(s,p));break;}}
  if(c.kind==='draw2'||c.kind==='wild4'){const q=next(s,p);take(s,q,c.kind==='draw2'?2:4,rng);finishTurn(s,q);}
  else if(c.kind==='skip')finishTurn(s,next(s,p));
  else finishTurn(s,p);
  break;
 }
 case 'spin':{
  s.uno=[];const kind=rng.pick(WHEEL);s.wheel={kind,selected:[]};emit(s,'spin',{seat:p,kind});
  if(kind==='almost'){s.phase='wheelSelect';}
  if(kind==='number'||kind==='color')s.phase='wheelGroup';
  if(kind==='red'||kind==='blue'){take(s,p,avail(s),rng,c=>!c.color||c.color===kind);finishTurn(s,p);}
  if(kind==='trade'){
   const old=s.hands.slice();for(let i=0;i<s.n;i++)s.hands[(i+1)%s.n]=old[i];
   mark(s,Array.from({length:s.n},(_,i)=>i),null,false);emit(s,'tradeHands');finishTurn(s,p);
  }
  if(kind==='show'){emit(s,'showHand',{seat:p,ids:s.hands[p].slice()});s.phase='show';}
  if(kind==='war')startWar(s,rng);
  if(kind==='race'){s.phase='race';emit(s,'raceOpen');}
  break;
 }
 case 'continue':case 'noGroup':finishTurn(s,p);break;
 case 'group':s.wheel.group=m.group;s.phase='wheelSelect';break;
 case 'pick':s.wheel.selected.push(m.id);break;
 case 'unpick':s.wheel.selected=s.wheel.selected.filter(id=>id!==m.id);break;
 case 'commit':discard(s,p,s.wheel.selected,m.top,m.color);mark(s,[p],p,m.uno);finishTurn(s,p);break;
 case 'warTop':discard(s,p,s.war.winning,m.top,null);mark(s,[p],p,m.uno);finishTurn(s,p);break;
 }
 checkSpin(s);
}
export function spinView(s,seat){
 const v=JSON.parse(JSON.stringify(s));v.humanSeat=seat;v.view=true;v.deck=v.deck.map(()=>null);
 v.hands=v.hands.map((h,i)=>i===seat?h:h.map(()=>null));if(v.turn!==seat){v.drawn=null;if(v.wheel)v.wheel.selected=v.wheel.selected.map(()=>null);}
 v.ev=v.ev.map(e=>e.k==='draw'&&e.seat!==seat?{...e,ids:e.ids.map(()=>null)}:e);
 return v;
}
export function chooseSpin(s,traits={},rng){
 const p=s.turn,moves=spinMoves(s);
 const score=m=>{
  if(m.t==='catch'||m.t==='declare')return 1000;
  if(m.t==='unpick')return -1000;
  if(m.t==='pick')return 100+points(m.id);
  if(m.t==='commit')return 50+(m.uno?10:0);
  if(m.t==='group')return s.hands[p].filter(id=>{const c=D.get(id);return s.wheel.kind==='color'?c.color===m.group:c.kind===m.group;}).length*10;
  if(m.t==='play'){const c=D.get(m.id);return 20+(m.uno?5:0)+(m.color?s.hands[p].filter(id=>D.get(id).color===m.color).length:0)+(c.color?3:0)+rng.next();}
  if(m.t==='draw')return 0;return 1+rng.next();
 };
 return {move:moves.map(m=>[m,score(m)]).sort((a,b)=>b[1]-a[1])[0]?.[0],reason:'spin'};
}
export function spinResult(s){
 const seats=s.scores.map((_,i)=>i).sort((a,b)=>s.scores[b]-s.scores[a]||a-b);
 let rank=1;
 return {ranking:seats.map((seat,i)=>{if(i&&s.scores[seat]!==s.scores[seats[i-1]])rank=i+1;return {seat,rank,score:s.scores[seat]};}),summary:'스핀 '+s.history.length+'라운드',detail:{scores:s.scores,history:s.history}};
}
