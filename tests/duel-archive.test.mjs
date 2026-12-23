import assert from 'node:assert/strict';
import seven from '../games/duel-family/7-wonders-duel.js';
import middle from '../games/duel-family/duel-middle-earth.js';
function rng(seed){let s=seed>>>0;const next=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};return {next,int:n=>Math.floor(next()*n),pick:a=>a[Math.floor(next()*a.length)]};}
const profiles=['balanced','builder','aggressor','collector','tactician','opportunist'];
const players=[{seat:0,human:true},{seat:1,human:false,characterId:'fixture'}];
let totals={};
for(const game of [seven,middle]){
 const n=Number(process.env.GAMES??200),result={games:0,actions:0,reloads:0,invalid:0,winReasons:{},memory:0};
 function one(seed,full=true){const rand=rng(seed),s=game.newGame({players,options:{profiles:[profiles[seed%6],profiles[(seed+1)%6]]},rng:rand});let count=0;
  while(!game.isOver(s)){assert(++count<500);const seat=game.currentSeat(s),moves=game.legalMoves(s),old=JSON.stringify(s),d=game.botChoose(s,{},rand,{seat});assert.equal(JSON.stringify(s),old,'botChoose must be pure');assert(moves.some(m=>JSON.stringify(m)===JSON.stringify(d.move)));assert.equal(game.view(s,1-seat).legalActions.length,0);
   if(full&&count%11===1){assert.throws(()=>game.applyMove(s,{kind:'invalid'},rand));assert.equal(JSON.stringify(s),old);result.invalid++;const restored=game.restore(JSON.parse(old));assert.deepEqual(game.botChoose(restored,{},rand,{seat}),d);result.reloads++;}
   const oldRevision=s.duel.revision;game.applyMove(s,d.move,rand);assert.equal(s.duel.revision,oldRevision+1);assert.equal(s.memories[seat].lastRevision,oldRevision);if(full){result.actions++;result.memory++;}}
  const r=game.result(s);assert.equal(r.ranking.length,2);assert(r.ranking.some(x=>x.rank===1));assert.equal(game.legalMoves(s).length,0);assert.deepEqual(game.restore(JSON.parse(JSON.stringify(s))),s);if(full){result.games++;result.winReasons[r.detail.reason]=(result.winReasons[r.detail.reason]??0)+1;}return JSON.stringify(s);}
 for(let i=0;i<n;i++)one(76000+i);for(let i=0;i<5;i++)assert.equal(one(78000+i,false),one(78000+i,false));totals[game.meta.id]=result;console.log(game.meta.id,JSON.stringify(result));}
console.log('PASS',JSON.stringify(totals));
