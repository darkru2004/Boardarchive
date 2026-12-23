// Authoritative offline game loop; time is supplied by the presentation, not Date.now.
// A game can be serialized between any two actions. All scores are virtual points.
import {BOARD_SPOTS,COLOR_SPOTS,PROP_CARDS,EXOTIC_CARDS,VIP_CARDS,VIP_GRANT} from "./ready-set-bet-data.mjs";
import {newRace,advanceRace,betTokens,canPlace,placeBet,settleBets,rollVip,vipRaceAwards} from "./ready-set-bet-rules.mjs";
const random=rng=>typeof rng==="function"?rng():rng.next();
export function shuffle(cards,rng){
 const a=[...cards];for(let i=a.length-1;i>0;i--){const j=Math.floor(random(rng)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;
}
const copy=s=>JSON.parse(JSON.stringify(s));
export function createGame({players,options={},rng}){
 if(!Array.isArray(players)||players.length<2||players.length>8)throw new RangeError("2–8 seats");
 const modes={prop:options.prop!==false,exotic:options.exotic!==false,vip:options.vip!==false};
 const s={round:1,phase:"ready",revision:0,race:newRace(),modes,
  players:players.map((p,seat)=>({seat,name:String(p.name??("P"+(seat+1))),characterId:p.characterId??null,human:!!p.human,score:0,vip:[],accounts:{},offer:[]})),
  propDeck:modes.prop?shuffle(PROP_CARDS,rng):[],exoticDeck:modes.exotic?shuffle(EXOTIC_CARDS,rng):[],
  vipDeck:modes.vip?shuffle(VIP_CARDS,rng):[],vipDiscard:[],props:[],exotics:[],bets:[],history:[]};
 reveal(s);return s;
}
function reveal(s){
 s.props=s.propDeck.splice(0,5);
 if(s.exoticDeck.length)s.exotics.push(s.exoticDeck.shift());
}
export function spotsFor(s){
 return [...BOARD_SPOTS,...COLOR_SPOTS,...s.props.map(c=>({...c,kind:"prop"})),
 ...s.exotics.flatMap(c=>Array.from({length:3},(_,i)=>({...c,cardId:c.id,id:c.id+"-"+i,kind:"exotic"})))];
}
function args(s,seat,tokenId,spotId){
 const p=s.players[seat];if(!p)return null;
 return {race:s.race,spots:spotsFor(s),bets:s.bets,seat,tokenId,spotId,tokens:betTokens(s.players.length,p.vip),vip:p.vip};
}
export function legalBets(s,seat){
 if(s.phase!=="race"||!s.players[seat])return [];
 const a=args(s,seat);const out=[];
 for(const token of a.tokens)for(const spot of a.spots){
  if(canPlace({...a,tokenId:token.id,spotId:spot.id}))out.push({type:"bet",seat,tokenId:token.id,spotId:spot.id});
 }return out;
}
// No acceleration while ANY legal placement remains, including VIP exceptions.
export function raceSpeed(s){
 if(s.phase!=="race"||Math.max(...Object.values(s.race.positions))>=13)return 1;
 return s.players.some(p=>legalBets(s,p.seat).length>0)?1:3;
}
export function legalVip(s,seat){
 return s.phase==="vip"&&s.players[seat]?s.players[seat].offer.map(c=>({type:"vip",seat,cardId:c.id})):[];
}
function dealVip(s,rng){
 for(const p of s.players){
  while(p.offer.length<2){
   if(!s.vipDeck.length){s.vipDeck=shuffle(s.vipDiscard,rng);s.vipDiscard=[];}
   if(!s.vipDeck.length)throw new Error("VIP exhausted");
   p.offer.push(s.vipDeck.shift());
  }
 }
}
function settle(s){
 const spots=spotsFor(s),summary=[];
 for(const p of s.players){
  const scoreAtSettlement=p.score,scoreBefore=p.raceStartScore??p.score;
  const liveBonus=scoreAtSettlement-scoreBefore;
  const awardCards=p.vip.filter(c=>c.kind!=="snake-boxcars").map(c=>({id:c.id,kind:c.kind,delta:vipRaceAwards([c],s.race,p.accounts)}));
  const awards=awardCards.reduce((sum,c)=>sum+c.delta,0);
  const settled=settleBets({race:s.race,spots,bets:s.bets,seat:p.seat,tokens:betTokens(s.players.length,p.vip),vip:p.vip,score:p.score+awards});
  p.score=settled.score;
  const results=settled.results.map(b=>({...b,spot:spots.find(a=>a.id===b.spotId),token:betTokens(s.players.length,p.vip).find(t=>t.id===b.tokenId)}));
  const floorAdjustment=p.score-(scoreAtSettlement+awards+results.reduce((sum,b)=>sum+b.delta,0));
  summary.push({seat:p.seat,scoreBefore,scoreAtSettlement,score:p.score,awards,awardCards,liveBonus,floorAdjustment,complete:p.raceStartScore!==undefined,results});
 }
 s.history.push({round:s.round,positions:{...s.race.positions},winner:s.race.winner,rolls:s.race.rolls,bets:s.bets.length,summary});
 s.phase="result";
}
export function transition(s,action,rng){
 const n=copy(s),a=action;
 switch(a.type){
 case "start":
  if(n.phase!=="ready")throw new Error("Not ready");for(const p of n.players)p.raceStartScore=p.score;n.phase="race";break;
 case "bet":{
  if(n.phase!=="race")throw new Error("Not racing");
  const v=args(n,a.seat,a.tokenId,a.spotId);if(!v)throw new Error("Invalid seat");
  n.bets=placeBet(v);break;
 }
 case "roll":{
  if(n.phase!=="race")throw new Error("Not racing");
  n.race=advanceRace(n.race,[1+Math.floor(random(rng)*6),1+Math.floor(random(rng)*6)]);
  const sum=n.race.dice[0]+n.race.dice[1];
  for(const p of n.players){
   p.accounts=rollVip(p.vip.filter(c=>c.kind!=="snake-boxcars"),n.race,p.accounts);
   if(sum===2||sum===12)p.score+=p.vip.filter(c=>c.kind==="snake-boxcars").length;
  }
  if(n.race.finished)settle(n);break;
 }
 case "continue":
  if(n.phase!=="result")throw new Error("Not result");
  if(n.round===4){n.phase="over";break;}
  if(n.modes.vip){n.phase="vip";dealVip(n,rng);}else nextRace(n);
  break;
 case "vip":{
  if(n.phase!=="vip")throw new Error("Not VIP phase");
  const p=n.players[a.seat],c=p?.offer.find(c=>c.id===a.cardId);
  if(!c)throw new Error("Invalid VIP choice");
  n.vipDiscard.push(...p.offer.filter(x=>x.id!==c.id));p.offer=[];p.vip.push(c);
  if(c.kind==="complimentary")p.score+=VIP_GRANT[p.vip.length-1];
  if(n.players.every(q=>!q.offer.length))nextRace(n);break;
 }
 default:throw new Error("Unknown action");
 }
 n.revision++;return n;
}
function nextRace(s){
 s.round++;s.phase="ready";s.race=newRace();s.bets=[];
 for(const p of s.players){p.accounts={};delete p.raceStartScore;}
 reveal(s);
}
export function publicView(s,seat){
 const {propDeck,exoticDeck,vipDeck,vipDiscard,...view}=s;
 return {...copy(view),players:s.players.map(p=>({...copy(p),offer:p.seat===seat?copy(p.offer):[]})),
  deckCounts:{prop:propDeck.length,exotic:exoticDeck.length,vip:vipDeck.length}};
}
export function result(s){
 const scores=s.players.map(p=>p.score);
 // Keep the complete settlement in the campaign state, not the bounded archive record.
 const rounds=s.history.map(h=>({round:h.round,winner:h.winner,rolls:h.rolls,bets:h.bets,
  positions:h.positions,summary:h.summary.map(p=>({seat:p.seat,scoreBefore:p.scoreBefore,score:p.score,awards:p.awards,
   won:p.results.filter(b=>b.won).length,lost:p.results.filter(b=>!b.won).length}))}));
 const detail={rounds};
 return {ranking:s.players.map(p=>({seat:p.seat,rank:1+scores.filter(v=>v>p.score).length,score:p.score})),summary:"4경주 · "+Math.max(...scores)+"점",
  detail:JSON.stringify(detail).length<=4000?detail:{rounds:rounds.map(h=>({round:h.round,winner:h.winner,scores:h.summary.map(p=>p.score)}))}};
}
