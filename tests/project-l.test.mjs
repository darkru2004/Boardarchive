import assert from 'node:assert/strict';
import fs from 'node:fs';
import mod,{readData,contractData} from '../games/project-l/project-l.js';
const a=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')):null;
const data=a?readData((k,f)=>a.text[k]??f):contractData();
function rng(seed){return {next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}};}
const traits=[{skill:8,patience:9,aggression:4,risk:2},{skill:5,patience:5,aggression:5,risk:5},{skill:3,patience:3,aggression:8,risk:9},{skill:9,patience:10,aggression:3,risk:4}];
const games=+(process.argv[3]||10);let total=0;
for(let n=1;n<=4;n++){let steps=0,score=0;for(let k=0;k<games;k++){let r=rng(k+42),st=mod.newGame({players:Array.from({length:n},(_,seat)=>({seat,human:seat===0,name:'P'+seat})),options:{data,difficulty:[6,3,0][k%3]},rng:r});let i=0;while(!mod.isOver(st)){if(++i>1500)throw Error(`turn limit ${n} seed ${k} round ${st.game.round}`);let m=mod.legalMoves(st),ch=mod.botChoose(st,traits[mod.currentSeat(st)],r);assert(m.some(x=>JSON.stringify(x)===JSON.stringify(ch.move)),`illegal ${JSON.stringify(ch)} ${n}/${k}`);assert(mod.applyMove(st,ch.move,r));if(i===9)st=JSON.parse(JSON.stringify(st));}let res=mod.result(st);if(n===1)score+=res.coop.score;else {assert.equal(res.ranking.length,n);score+=res.ranking.reduce((a,b)=>a+b.score,0)/n;}steps+=i;total++;}console.log(`${n}인 ${games}판 정상 종료, 평균 ${Math.round(steps/games)}행동, ${Math.round(score/games*10)/10}점`)}console.log(`${total}판 완료`);
