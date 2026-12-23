import test from "node:test";
import assert from "node:assert/strict";
import {makeRng} from "../sdk/core/rng.js";
import {newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result} from "../games/ready-set-bet/ready-set-bet-adapter.mjs";
test("shared runner contract: 2–8 seats complete four races with legal moves",()=>{
 for(let n=2;n<=8;n++){
  const rng=makeRng(900+n),s=newGame({players:Array.from({length:n},(_,i)=>({name:"P"+i,seat:i})),rng});
  let steps=0;
  while(!isOver(s)&&++steps<5000){
   const m=botChoose(s,{skill:2+currentSeat(s)%9,risk:5,patience:5},rng).move;
   assert.ok(legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)));
   applyMove(s,m,rng);
  }
  assert.equal(s.phase,"over");assert.equal(s.history.length,4);assert.equal(result(s).ranking.length,n);
 }
});
