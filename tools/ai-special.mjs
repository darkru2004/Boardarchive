// QA-only adapters for games which do not share standard ranking / engine interfaces.
// Only pass the checked-out trusted repository's Bohnanza module source. Never user input.
import {createBohnanzaRules} from '../games/bohnanza/bohnanza.js';
import {makeRng} from '../sdk/core/rng.js';
import {buildPlayers} from '../sdk/core/runner.js';
import {balancedSeats,strictGame,active} from './ai-quality.mjs';
const check=(x,msg)=>{if(!x)throw Error(msg)};
export function bohnanzaQa(source){
 const start='/* Bohnanza base game, 3–5 players. Pure state transition; no AI/UI dependencies. */';
 const end=';const BeanExchange=runtime.BeanExchange;';
 const a=source.indexOf(start),b=source.indexOf(end,a);
 check(a>=0&&b>a&&source.indexOf(start,a+1)<0&&source.indexOf(end,b+1)<0,'Bohnanza QA boundaries changed');
 // The same pure factory bodies used by mount, not a reimplementation.
 const {Bohnanza:B,BeanExchange:Exchange}=new Function('createBohnanzaRules','const runtime={};\n'+source.slice(a,b+end.length)+'\nreturn runtime;')(createBohnanzaRules);
 check(B?.start&&B?.assertState&&Exchange?.prototype?.step&&Exchange?.prototype?.otherAction,'Bohnanza QA factory mismatch');
 return (players,seed,chars,maxSteps=5000)=>{
  const roster=new Map(chars.map(c=>[c.id,c]));
  const seats=players.map(p=>{const base=roster.get(p.characterId);check(base,'unknown character');const relations=[...(base.relations||[])];for(const [arr,type] of [[p.allySeats||[],'ally'],[p.rivalSeats||[],'rival']])for(const x of arr){const id=players[typeof x==='number'?x:x.seat]?.characterId;if(id&&!relations.some(r=>r.id===id))relations.push({id,type,strength:1});}return {card:{...base,name:p.name,traits:{...base.traits,...p.traits},relations}};});
  const reasons={};
  const table=new Exchange(B.start({count:players.length,seed,names:players.map(p=>p.name)}),seats,{human:-1,onEvent:e=>{reasons[e.type]=(reasons[e.type]||0)+1;}});
  let steps=0;
  while(table.s.phase!=='ended'){
   check(++steps<=maxSteps,'Bohnanza step limit');
   const s=table.s;
   if(s.phase==='trade'){const r=table.step();check(r==='done'||r==='step','unexpected human wait');if(r==='done')table.act({type:'endTrade',player:s.active});}
   else if(s.phase==='draw')table.act({type:'draw',player:s.active});
   else if(s.phase==='plant')table.act(table.otherAction(s.active));
   else if(s.phase==='pending'){const p=s.players.findIndex(x=>x.pending.length);check(p>=0,'no pending player');table.act(table.otherAction(p));}
   else throw Error('unknown phase '+s.phase);
   B.assertState(table.s);
  }
  return {steps,reasons,result:{ranking:table.s.ranking.map((r,i)=>({seat:r.player,rank:i+1,score:r.coins}))}};
 };
}
export function measureSpecial(entry,chars,run,{count=entry.players.min,blocks=1,seed=20261204,maxSteps=5000}={}){
 check(['bohnanza','embalming-girl'].includes(entry.id),'unsupported special game');
 check(count>=entry.players.min&&count<=entry.players.max,'unsupported count');
 const roleGame=entry.id==='embalming-girl',rng=makeRng(seed),seedOf=()=>Math.floor(rng.next()*4294967296),schedule=balancedSeats(chars,count,blocks,seedOf());
 const stats=Object.fromEntries(active(chars).map(c=>[c.id,{played:0,wins:0,rankSum:0,scoreSum:0,roles:{},seatCounts:Array(count).fill(0)}]));
 let completed=0,steps=0,noWinner=0,multipleWinners=0,winnerSlots=0;const failures=[],reasons={};
 for(let i=0;i<schedule.length;i++){
  const seats=schedule[i],gameSeed=seedOf();
  try{
   const players=buildPlayers(seats,chars,entry.id),g=run(players,gameSeed,chars,maxSteps);
   const a=g.result.ranking;
   check(Array.isArray(a)&&a.length===count&&new Set(a.map(x=>x.seat)).size===count&&a.every(x=>Number.isInteger(x.seat)&&x.seat>=0&&x.seat<count),'invalid seats');
   const detail=g.result.detail;
   let winners;
   if(roleGame){
    check(Array.isArray(detail?.roles)&&detail.roles.length===count&&detail.roles.every(x=>typeof x==='string')&&Array.isArray(detail.winners)&&new Set(detail.winners).size===detail.winners.length&&detail.winners.every(x=>Number.isInteger(x)&&x>=0&&x<count),'invalid role result');
    winners=detail.winners;
    check(a.every(x=>x.rank===(winners.includes(x.seat)?1:2)),'role outcome mismatch');
   }else{
    check(a.every(x=>Number.isInteger(x.rank)&&x.rank>=1&&x.rank<=count&&Number.isFinite(x.score))&&new Set(a.map(x=>x.rank)).size===count,'invalid bean ranking');
    winners=a.filter(x=>x.rank===1).map(x=>x.seat);
   }
   noWinner+=Number(winners.length===0);multipleWinners+=Number(winners.length>1);winnerSlots+=winners.length;
   for(const x of a){const st=stats[players[x.seat].characterId],won=Number(winners.includes(x.seat));st.played++;st.wins+=won;st.seatCounts[x.seat]++;
    if(roleGame){const r=st.roles[detail.roles[x.seat]]||={played:0,wins:0};r.played++;r.wins+=won;}
    else{st.rankSum+=x.rank;st.scoreSum+=x.score;}
   }
   completed++;steps+=g.steps;for(const [k,v] of Object.entries(g.reasons||{}))reasons[k]=(reasons[k]||0)+v;
  }catch(e){failures.push({game:i,seed:gameSeed,seats:seats.map(x=>x.characterId),error:String(e.message||e)});}
 }
 const perCharacter=Object.fromEntries(Object.entries(stats).map(([id,s])=>[id,{played:s.played,wins:s.wins,winRate:s.played?s.wins/s.played:null,seatCounts:s.seatCounts,...(roleGame?{roles:s.roles}:{meanRank:s.played?s.rankSum/s.played:null,rankPercentile:s.played?100*(count-s.rankSum/s.played)/(count-1):null,meanScore:s.played?s.scoreSum/s.played:null})}]));
 return {schemaVersion:1,gameId:entry.id,gameVersion:entry.version,kind:roleGame?'role-outcome':'negotiation',count,blocks,seed,planned:schedule.length,completed,steps,failures,reasons,noWinner,multipleWinners,observedSeatWinRate:completed?winnerSlots/(completed*count):null,perCharacter,sampleStatus:roleGame?'role-pilot':'native-ai-pilot',limitations:roleGame?'Full win credit per winner; no winner is valid; compare within role only when sufficiently sampled. No standard rank aptitude.':'Native Exchange AI at all seats; no common randomAware override because negotiation is not exposed as legalMoves. Not comparable to standard aptitude until random policy and UI equivalence are verified.'};
}
export const roleRunner=mod=>(players,seed,chars,maxSteps)=>strictGame(mod,players,seed,{maxSteps});
