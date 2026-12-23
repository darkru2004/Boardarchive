// Pure race and bet evaluation. UI, scheduling, RNG and persistence stay outside this module.
import {HORSES, HIGH_ROLLER_BONUS, SIDE_PAY} from "./ready-set-bet-data.mjs";
export const FINISH=15;
// Physical track photo: red line between space 9 and 10.
// https://misutmeeple.com/2023/02/resena-ready-set-bet/
export const DEFAULT_RED_LINE=10;
const horseById=new Map(HORSES.map(h=>[h.id,h]));
const validDie=n=>Number.isInteger(n)&&n>=1&&n<=6;
export const horseForSum=sum=>sum===2?3:sum===12?11:sum;
export function newRace(redLine=DEFAULT_RED_LINE){
 if(!Number.isInteger(redLine)||redLine<1||redLine>=FINISH)throw new RangeError("red line");
 return {positions:Object.fromEntries(HORSES.map(h=>[h.id,0])),previous:null,streak:0,rolls:0,dice:null,redLine,closed:false,finished:false,winner:null};
}
export function advanceRace(race,dice){
 if(race.finished)throw new Error("Race already finished");
 if(!Array.isArray(dice)||dice.length!==2||!dice.every(validDie))throw new RangeError("Two D6 values required");
 const horse=horseForSum(dice[0]+dice[1]),h=horseById.get(horse);
 const streak=race.previous===horse?race.streak+1:1;
 const bonus=streak%2===0?h.bonus:0;
 const positions={...race.positions,[horse]:Math.min(FINISH,race.positions[horse]+1+bonus)};
 const finished=positions[horse]===FINISH;
 const crossed=Object.values(positions).filter(n=>n>=race.redLine).length;
 return {...race,positions,previous:horse,streak,rolls:race.rolls+1,dice:[...dice],closed:race.closed||crossed>=3||finished,finished,winner:finished?horse:null};
}
export function ranking(positions){
 return Object.fromEntries(HORSES.map(h=>[h.id,1+HORSES.filter(other=>positions[other.id]>positions[h.id]).length]));
}
export function spotWins(spot,race){
 if(!race.finished)throw new Error("Race not finished");
 const p=race.positions,r=ranking(p);
 switch(spot.kind){
  case "win":return r[spot.horse]===1;
  case "place":return r[spot.horse]<=2;
  case "show":return r[spot.horse]<=3;
  case "color":return horseById.get(race.winner).color===spot.color;
  case "rank-worse":return r[spot.horse]>=spot.rank;
  case "prop":return spot.opponents.every(h=>p[spot.horse]>p[h]);
  case "exotic":{
   const values=Object.values(p).sort((a,b)=>b-a);
   switch(spot.cardId){
    case "tight-race":return values.every(n=>n>=6);
    case "late-start":return values.filter(n=>n<=3).length>=2;
    case "photo-finish":return FINISH-values[2]<=3;
    case "by-a-nose":return FINISH-values[1]===1;
    case "blow-out":return FINISH-values[1]>5;
    default:throw new Error("Unknown exotic card");
   }
  }
  default:throw new Error("Unknown bet kind");
 }
}
export function betTokens(playerCount,vip=[]){
 if(!Number.isInteger(playerCount)||playerCount<2||playerCount>8)throw new RangeError("player count");
 const base=(playerCount>=7?[2,3,4,5]:[2,3,3,4,5]).map((value,i)=>({id:"base-"+i,value,extraLoss:0,waiveSpotLoss:false}));
 return [...base,...vip.filter(c=>c.kind==="extra-token").map(c=>({id:c.id,value:c.value,extraLoss:c.extraLoss,waiveSpotLoss:c.waiveSpotLoss}))];
}
// All seat decisions are validated against the latest authoritative state.
export function canPlace({race,spots,bets,seat,tokenId,spotId,tokens,vip=[]}){
 if(race.finished||race.closed&&!vip.some(c=>c.kind==="last-minute"))return false;
 const spot=spots.find(s=>s.id===spotId),token=tokens.find(t=>t.id===tokenId);
 if(!spot||!token||bets.some(b=>b.seat===seat&&b.tokenId===tokenId))return false;
 if(spot.kind==="exotic"&&bets.some(b=>b.seat===seat&&spots.find(s=>s.id===b.spotId)?.cardId===spot.cardId))return false;
 const occupying=bets.filter(b=>b.spotId===spotId);
 if(!occupying.length)return true;
 return occupying.length===1&&occupying[0].seat!==seat&&vip.some(c=>c.kind==="piggyback"&&c.value===token.value&&!bets.some(b=>b.seat===seat&&b.piggybackCard===c.id));
}
export function placeBet(args){
 if(!canPlace(args))throw new Error("Illegal bet");
 const {bets,seat,tokenId,spotId}=args;
 const piggyback=bets.some(b=>b.spotId===spotId);
 const piggybackCard=piggyback?args.vip.find(c=>c.kind==="piggyback"&&c.value===args.tokens.find(t=>t.id===tokenId).value&&!bets.some(b=>b.seat===seat&&b.piggybackCard===c.id)).id:null;
 return [...bets,{seat,tokenId,spotId,piggyback,piggybackCard}];
}
export function betOutcome(spot,token,race,vip=[]){
 const won=spotWins(spot,race);
 const roller=spot.kind==="win"?vip.filter(c=>c.kind==="high-roller").length*(HIGH_ROLLER_BONUS[horseById.get(spot.horse).color]||0):0;
 const bold=vip.filter(c=>c.kind==="bold").length;
 const delta=won?token.value*(spot.multiplier+roller)+2*bold:-(token.waiveSpotLoss?0:spot.loss)-(token.extraLoss||0)-bold;
 return {won,delta:delta||0};
}
export function settleBets({race,spots,bets,seat,tokens,vip=[],score=0}){
 const results=bets.filter(b=>b.seat===seat).map(b=>({...b,...betOutcome(spots.find(s=>s.id===b.spotId),tokens.find(t=>t.id===b.tokenId),race,vip)}));
 return {score:Math.max(0,score+results.reduce((sum,b)=>sum+b.delta,0)),results};
}
export function rollVip(vip,race,accounts={}){
 const next={...accounts};
 const sum=race.dice?.reduce((a,b)=>a+b,0);
 for(const c of vip){
  if(c.kind==="snake-boxcars"&&(sum===2||sum===12))next[c.id]=(next[c.id]||0)+1;
  if(c.kind==="favorite"&&race.previous===c.horse)next[c.id]=(next[c.id]||0)+1;
 }
 return next;
}
export function vipRaceAwards(vip,race,accounts={}){
 if(!race.finished)throw new Error("Race not finished");
 const rank=ranking(race.positions);
 return vip.reduce((total,c)=>{
  if(c.kind==="snake-boxcars")return total+(accounts[c.id]||0);
  if(c.kind==="favorite")return total+(race.winner===7?0:accounts[c.id]||0);
  if(c.kind==="side-bet")return total+c.horses.reduce((s,h)=>s+(SIDE_PAY[h][rank[h]-1]||0),0);
  return total;
 },0);
}
