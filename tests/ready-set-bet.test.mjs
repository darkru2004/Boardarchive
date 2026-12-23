import test from "node:test";
import assert from "node:assert/strict";
import {HORSES,PROP_CARDS,EXOTIC_CARDS,VIP_CARDS} from "../games/ready-set-bet/ready-set-bet-data.mjs";
import {newRace,advanceRace,ranking,spotWins,betTokens,canPlace,placeBet,betOutcome,settleBets,rollVip,vipRaceAwards} from "../games/ready-set-bet/ready-set-bet-rules.mjs";

test("deck inventory and provenance",()=>{
 assert.equal(HORSES.length,9);
 assert.equal(PROP_CARDS.length,28);
 assert.equal(PROP_CARDS.filter(c=>c.source==="house").length,5);
 assert.equal(EXOTIC_CARDS.length,5);
 assert.equal(VIP_CARDS.length,32);
 assert.equal(new Set([...PROP_CARDS,...EXOTIC_CARDS,...VIP_CARDS].map(c=>c.id)).size,65);
 assert.equal(new Set(PROP_CARDS.map(c=>c.horse+":"+c.opponents.join(","))).size,28);
});
test("paired consecutive rolls, including grouped 2/3",()=>{
 let s=newRace();
 for(const [dice,position] of [[[1,1],1],[[1,2],5],[[1,1],6],[[2,1],10]]) {
  s=advanceRace(s,dice);assert.equal(s.positions[3],position);
 }
 assert.equal(s.positions[7],0);
 assert.equal(s.closed,false);
 s=advanceRace(s,[3,4]);assert.equal(s.streak,1);
});
test("finish is immediate; third horse closes betting",()=>{
 let s=newRace(10);
 for(const dice of [[1,1],[1,2],[1,1],[1,2],[2,2],[2,2],[2,2],[2,2],[5,5],[5,5],[5,5],[5,5]]) s=advanceRace(s,dice);
 assert.equal(s.closed,true);
 assert.equal(s.finished,false);
 s=advanceRace(s,[5,5]);s=advanceRace(s,[5,5]);
 assert.equal(s.finished,true);assert.equal(s.winner,10);
 assert.throws(()=>advanceRace(s,[1,1]));
});
function result(){
 const r=newRace();
 return {...r,finished:true,closed:true,winner:7,positions:{3:5,4:4,5:13,6:13,7:15,8:12,9:3,10:2,11:1}};
}
test("competition ranking and ties",()=>{
 const s=result();assert.equal(ranking(s.positions)[5],2);assert.equal(ranking(s.positions)[6],2);
 assert.equal(ranking(s.positions)[8],4);
 assert.equal(spotWins({kind:"show",horse:8},s),false);
 assert.equal(spotWins({kind:"prop",horse:5,opponents:[6]},s),false);
 assert.equal(spotWins({kind:"exotic",cardId:"photo-finish"},s),true);
 assert.equal(spotWins({kind:"exotic",cardId:"late-start"},s),true);
});
test("one token per spot, no reuse, VIP exceptions and no betting after finish",()=>{
 const spots=[{id:"a",kind:"win",horse:7,multiplier:3,loss:2}];
 const tokens=betTokens(2);
 let args={race:newRace(),spots,bets:[],seat:0,tokenId:"base-0",spotId:"a",tokens};
 const bets=placeBet(args);
 assert.equal(canPlace({...args,bets}),false);
 assert.equal(canPlace({...args,bets,seat:1}),false);
 const piggyback=VIP_CARDS.find(c=>c.kind==="piggyback"&&c.value===2);
 assert.equal(canPlace({...args,bets,seat:1,vip:[piggyback]}),true);
 assert.equal(canPlace({...args,race:{...args.race,closed:true}}),false);
 assert.equal(canPlace({...args,race:{...args.race,closed:true},vip:[{kind:"last-minute"}]}),true);
 assert.equal(canPlace({...args,race:result(),vip:[{kind:"last-minute"}]}),false);
 assert.equal(betTokens(8).length,4);
});
test("settlement, VIP bonuses, and score floor",()=>{
 const s=result(),spot={id:"a",kind:"win",horse:7,multiplier:3,loss:2};
 const token={id:"t",value:5,extraLoss:2};
 assert.equal(betOutcome(spot,token,s).delta,15);
 assert.equal(betOutcome({...spot,horse:5},token,s).delta,-4);
 assert.equal(betOutcome({...spot,horse:5}, {...token,extraLoss:0,waiveSpotLoss:true},s).delta,0);
 assert.equal(settleBets({race:s,spots:[{...spot,horse:5}],bets:[{seat:0,spotId:"a",tokenId:"t"}],seat:0,tokens:[token]}).score,0);
 const vip=VIP_CARDS.filter(c=>c.kind==="snake-boxcars").slice(0,1);
 const race=advanceRace(newRace(),[1,1]);
 assert.equal(vipRaceAwards(vip,s,rollVip(vip,race)),1);
});
