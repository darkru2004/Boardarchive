// Public information only. The caller supplies an independent bot RNG.
import {HORSES,VIP_GRANT,HIGH_ROLLER_BONUS} from "./ready-set-bet-data.mjs";
import {advanceRace,spotWins,betTokens} from "./ready-set-bet-rules.mjs";
import {spotsFor,legalBets,legalVip} from "./ready-set-bet-game.mjs";
const random=rng=>typeof rng==="function"?rng():rng.next();
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const frequency={3:3,4:3,5:4,6:5,7:6,8:5,9:4,10:3,11:3};
function forecast(s,spots,samples,rng){
 const wins=new Map(spots.map(a=>[a.id,0]));
 for(let i=0;i<samples;i++){
  let r=s.race;
  while(!r.finished)r=advanceRace(r,[1+Math.floor(random(rng)*6),1+Math.floor(random(rng)*6)]);
  for(const a of spots)if(spotWins(a,r))wins.set(a.id,wins.get(a.id)+1);
 }
 return new Map([...wins].map(([id,v])=>[id,v/samples]));
}
function simpleProbability(a,r,level){
 const score=h=>r.positions[h]+(level>=3?frequency[h]*(level>=4?1.2:2):0);
 const order=HORSES.map(h=>h.id).sort((a,b)=>score(b)-score(a));
 const probability=(h,n)=>clamp((n===1?.38:n===2?.60:.78)-order.indexOf(h)*.085,.035,.9);
 if(a.kind==="win")return probability(a.horse,1);
 if(a.kind==="place")return probability(a.horse,2);
 if(a.kind==="show")return probability(a.horse,3);
 if(a.kind==="color")return clamp(HORSES.filter(h=>h.color===a.color).reduce((v,h)=>v+probability(h.id,1)*.35,0),.05,.85);
 if(a.kind==="rank-worse")return order.indexOf(a.horse)>=4?.55:.18;
 if(a.kind==="prop")return clamp(Math.min(...a.opponents.map(h=>.5+(score(a.horse)-score(h))*.065)),.06,.94);
 return .22;
}
function vipValue(c,s,p,level){
 const races=4-s.round;
 switch(c.kind){
 case "complimentary":return VIP_GRANT[p.vip.length];
 case "extra-token":return races*(c.value*1.5-c.extraLoss*.45+(c.waiveSpotLoss?2:0));
 case "last-minute":return races*(level>=6?10:5);
 case "high-roller":return races*6;
 case "side-bet":return races*4.5;
 case "snake-boxcars":return races*2.8;
 case "favorite":return races*3;
 case "bold":return races*3;
 case "piggyback":return races*c.value*.8;
 default:return 0;
 }
}
export function chooseVip(s,seat,traits,rng){
 const moves=legalVip(s,seat);if(!moves.length)return null;
 const level=clamp(Number(traits?.skill)||2,1,10);
 if(level===1||traits?.random)return moves[Math.floor(random(rng)*moves.length)];
 const p=s.players[seat];
 return moves.map(m=>({m,v:vipValue(p.offer.find(c=>c.id===m.cardId),s,p,level)+(random(rng)-.5)*(11-level)*1.4})).sort((a,b)=>b.v-a.v)[0].m;
}
// One opportunity per scheduler callback, never a whole hand in one burst.
// 'null' means waiting, including when no useful virtual-point opportunity exists.
export function chooseBet(s,seat,traits,rng){
 const moves=legalBets(s,seat);if(!moves.length)return null;
 const level=clamp(Number(traits?.skill)||2,1,10);
 const p=s.players[seat],tokens=betTokens(s.players.length,p.vip);
 const used=s.bets.filter(b=>b.seat===seat).length;
 const lead=Math.max(...Object.values(s.race.positions));
 const patience=clamp(Number(traits?.patience)||5,1,10),risk=clamp(Number(traits?.risk)||5,1,10);
 const late=s.race.closed||lead>=12;
 const target=late?tokens.length:Math.min(tokens.length,Math.max(1,Math.floor((lead+1)*tokens.length/(level>=6?12:10))));
 if(used>=target)return null;
 const gate=late?.98:clamp(.42+(5-patience)*.045+lead*.028,0.12,.93);
 if(random(rng)>gate)return null;
 if(level===1||traits?.random)return moves[Math.floor(random(rng)*moves.length)];
 const board=spotsFor(s),byId=new Map(board.map(a=>[a.id,a]));
 const legalSpots=[...new Set(moves.map(m=>m.spotId))].map(id=>byId.get(id));
 const sampleCounts={5:12,6:20,7:32,8:48,9:80,10:128};
 const chances=level>=5?forecast(s,legalSpots,sampleCounts[level],rng):new Map(legalSpots.map(a=>[a.id,simpleProbability(a,s.race,level)]));
 const tokenById=new Map(tokens.map(t=>[t.id,t]));
 const scored=m=>{
  const a=byId.get(m.spotId),t=tokenById.get(m.tokenId),prob=chances.get(a.id);
  const bold=p.vip.filter(c=>c.kind==="bold").length;
  const roller=a.kind==="win"?p.vip.filter(c=>c.kind==="high-roller").length*(HIGH_ROLLER_BONUS[HORSES.find(h=>h.id===a.horse).color]||0):0;
  const loss=(t.waiveSpotLoss?0:a.loss)+(t.extraLoss||0)+bold;
  const gain=t.value*(a.multiplier+roller)+2*bold;
  const same=a.horse==null?0:s.bets.filter(b=>b.seat===seat&&byId.get(b.spotId)?.horse===a.horse).length;
  const ev=prob*gain-(1-prob)*loss;
  const conservative=(5-risk)*.15*(1-prob)*gain;
  const hold=level>=6&&!late?t.value*.26:0;
  return ev-conservative-hold-(level>=7?same*(11-risk)*.1:0)+(random(rng)-.5)*(11-level)*1.3;
 };
 let best=null,value=-Infinity;
 for(const m of moves){const v=scored(m);if(v>value){best=m;value=v;}}
 return value>0||late?best:null;
}
