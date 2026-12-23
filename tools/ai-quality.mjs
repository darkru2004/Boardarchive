// Offline QA only. No feedback into character traits or game rules.
import {makeRng} from '../sdk/core/rng.js';
import {buildPlayers,randomAware} from '../sdk/core/runner.js';
const clone=x=>JSON.parse(JSON.stringify(x));
const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
const check=(v,msg)=>{if(!v)throw Error(msg)};
const mean=(sum,n)=>n?sum/n:null;
const seedOf=(r)=>Math.floor(r.next()*4294967296);
const neutral={skill:5,aggression:5,risk:5,patience:5,bluff:5,targetMode:'none'};
export const active=chars=>chars.filter(c=>c.status!=='retired');
export function gameKind(entry,count){return count===1?'solo':entry.mode==='coop'?'coop':'competitive';}
// Each block has roster.length games: each character appears once in every seat.
// Opponents are re-shuffled per block; exact pair balance is not claimed.
export function balancedSeats(chars,count,blocks,seed){
 const ids=active(chars).map(c=>c.id),r=makeRng(seed);
 check(new Set(ids).size===ids.length,'duplicate roster id');
 check(Number.isInteger(count)&&count>=1&&count<=ids.length,'invalid count');
 check(Number.isInteger(blocks)&&blocks>=1,'invalid blocks');
 const out=[];
 for(let b=0;b<blocks;b++){
  const order=r.shuffle(ids);
  for(let i=0;i<ids.length;i++)out.push(Array.from({length:count},(_,seat)=>({seat,human:false,characterId:order[(i+seat)%order.length]})));
 }
 return out;
}
function verifyRanking(result,n){
 const a=result?.ranking;
 check(Array.isArray(a)&&a.length===n,'ranking must include every seat');
 check(new Set(a.map(x=>x.seat)).size===n&&a.every(x=>Number.isInteger(x.seat)&&x.seat>=0&&x.seat<n&&Number.isInteger(x.rank)&&x.rank>=1&&x.rank<=n),'invalid ranking');
 const sorted=a.slice().sort((x,y)=>x.rank-y.rank);
 for(let i=0;i<n;i++)check(sorted[i].rank===sorted.findIndex(x=>x.rank===sorted[i].rank)+1,'nonstandard competition rank');
 return a.map(x=>({...x,midrank:x.rank+(a.filter(y=>y.rank===x.rank).length-1)/2}));
}
export function strictGame(mod,players,seed,{options={},maxSteps=5000,onDecision=null}={}){
 randomAware(mod);const rng=makeRng(seed),s=mod.newGame({players:clone(players),options:clone(options),rng});
 let steps=0,forced=0;const reasons={};
 while(!mod.isOver(s)){
  check(++steps<=maxSteps,'step limit');
  const moves=mod.legalMoves(s),seat=mod.currentSeat(s),p=players[seat];
  check(Array.isArray(moves)&&moves.length,'no legal moves');
  check(p&&p.seat===seat,'invalid currentSeat');
  const opts={seat,rivalSeats:p.rivalSeats,allySeats:p.allySeats};
  if(moves.length===1)forced++;
  if(onDecision&&moves.length>1)onDecision(s,p,opts,moves,steps);
  const before=canonical(s),ch=mod.botChoose(s,clone(p.traits),rng,clone(opts));
  check(canonical(s)===before,'botChoose mutated state');
  check(ch&&moves.some(m=>canonical(m)===canonical(ch.move)),'illegal bot move');
  reasons[ch.reason||'-']=(reasons[ch.reason||'-']||0)+1;
  mod.applyMove(s,ch.move,rng);
 }
 return {result:mod.result(s),steps,forced,reasons};
}
const stat=()=>({played:0,wins:0,rankSum:0,rankQuality:0,scoreSum:0,scored:0,seatCounts:[]});
export function measure(mod,entry,chars,{count=entry.players.min,blocks=5,seed=1,options={},maxSteps=5000}={}){
 check(mod.meta.id===entry.id&&mod.meta.version===entry.version,'catalog/module mismatch');
 check(count>=entry.players.min&&count<=entry.players.max,'unsupported player count');
 const kind=gameKind(entry,count);
 check(kind!=='solo','pure solo: use game-specific solver QA, not character aptitude');
 const roster=active(chars),r=makeRng(seed),schedule=balancedSeats(roster,count,blocks,seedOf(r));
 const stats=Object.fromEntries(roster.map(c=>[c.id,stat()])),seatWins=Array(count).fill(0),reasons={};
 let completed=0,steps=0,forced=0,teamWins=0;const failures=[];
 for(let i=0;i<schedule.length;i++){
  const seats=schedule[i],gameSeed=seedOf(r);
  try{
   const players=buildPlayers(seats,chars,entry.id);
   const g=strictGame(mod,players,gameSeed,{options,maxSteps});
   if(kind==='competitive'){
    check(!g.result?.coop,'competitive result returned coop');
    const ranks=verifyRanking(g.result,count),winners=ranks.filter(x=>x.rank===1).length;
    for(const x of ranks){
     const st=stats[players[x.seat].characterId],win=x.rank===1?1/winners:0;
     st.played++;st.wins+=win;st.rankSum+=x.midrank;st.rankQuality+=(count-x.midrank)/(count-1);
     if(typeof x.score==='number'&&Number.isFinite(x.score)){st.scoreSum+=x.score;st.scored++;}
     st.seatCounts[x.seat]=(st.seatCounts[x.seat]||0)+1;seatWins[x.seat]+=win;
    }
   }else{check(typeof g.result?.coop?.won==='boolean','missing team outcome adapter');teamWins+=Number(g.result.coop.won);}
   completed++;steps+=g.steps;forced+=g.forced;
   for(const [k,v] of Object.entries(g.reasons))reasons[k]=(reasons[k]||0)+v;
  }catch(e){failures.push({game:i,seed:gameSeed,seats:seats.map(x=>x.characterId),error:String(e.message||e)});}
 }
 const perCharacter=kind==='competitive'?Object.fromEntries(Object.entries(stats).map(([id,s])=>[id,{played:s.played,wins:s.wins,winRate:mean(s.wins,s.played),expectedWinRate:1/count,winLift:s.played?s.wins/s.played*count:null,meanRank:mean(s.rankSum,s.played),rankPercentile:s.played?100*s.rankQuality/s.played:null,meanScore:mean(s.scoreSum,s.scored),scoreSamples:s.scored,seatCounts:Array.from({length:count},(_,i)=>s.seatCounts[i]||0),sampleStatus:s.played>=200&&blocks>=20&&!failures.length?'measured':'pilot'}])):null;
 return {schemaVersion:1,gameId:entry.id,gameVersion:entry.version,kind,count,seed,blocks,options:clone(options),planned:schedule.length,completed,failures,steps,forced,reasons,perCharacter,seatWinRate:kind==='competitive'?seatWins.map(w=>mean(w,completed)):null,teamClearRate:kind==='competitive'?null:mean(teamWins,completed),policy:'display-only; no trait changes; same-count comparisons only'};
}
// Independent, identical engine-state/seed choice comparisons. No hidden-information audit. Differences are
// sensitivity, not quality or proof of human-like play. Game-specific evaluators needed.
export function sensitivity(mod,entry,chars,{count=entry.players.min,seed=2,games=5,maxSamples=100,options={},maxSteps=5000}={}){
 check(mod.meta.id===entry.id&&mod.meta.version===entry.version,'catalog/module mismatch');
 check(count>=entry.players.min&&count<=entry.players.max,'unsupported player count');
 check(Number.isInteger(games)&&games>0&&Number.isInteger(maxSamples)&&maxSamples>0,'invalid sample budget');
 const r=makeRng(seed),roster=active(chars),pairs={skill:[1,10],risk:[1,10],patience:[1,10],aggression:[1,10],bluff:[1,10]};
 const out=Object.fromEntries(Object.keys(pairs).concat(['relations']).map(k=>[k,{tested:0,different:0}]));
 let sampled=0,completed=0;const failures=[];
 for(let g=0;g<games;g++){
  const seats=r.shuffle(roster).slice(0,count).map((c,seat)=>({seat,characterId:c.id,human:false})),players=buildPlayers(seats,chars,entry.id),gameSeed=seedOf(r);
  try{strictGame(mod,players,gameSeed,{options,maxSteps,onDecision(s,p,opts,moves,step){
   if(sampled>=maxSamples)return;
   if(r.next()>.25)return;
   const probeSeed=seedOf(r),choose=(t,o)=>{const st=clone(s),before=canonical(st),ch=mod.botChoose(st,clone(t),makeRng(probeSeed),clone(o));check(canonical(st)===before,'probe mutated state');check(ch&&moves.some(m=>canonical(m)===canonical(ch.move)),'illegal probe');return canonical(ch.move);};
   const empty={seat:opts.seat,rivalSeats:[],allySeats:[]},values={};
   for(const [k,[lo,hi]] of Object.entries(pairs))values[k]=choose({...neutral,[k]:lo},empty)!==choose({...neutral,[k]:hi},empty);
   if(opts.allySeats.length||opts.rivalSeats.length)values.relations=choose(neutral,empty)!==choose(neutral,opts);
   for(const [k,v] of Object.entries(values)){out[k].tested++;out[k].different+=Number(v);}sampled++;
  }});completed++;}catch(e){failures.push({game:g,seed:gameSeed,error:String(e.message||e)});}
 }
 return {gameId:entry.id,gameVersion:entry.version,count,seed,games,completed,sampled,failures,comparisons:Object.fromEntries(Object.entries(out).map(([k,v])=>[k,{...v,rate:mean(v.different,v.tested)}]))};
}
