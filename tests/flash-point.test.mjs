import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../games/flash-point.js',import.meta.url),'utf8');
const game=(await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).default;
const rng=(seed)=>{let a=seed>>>0;return {int(n){a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return Math.floor(((t^(t>>>14))>>>0)/4294967296*n)}}};
function run(n,seed,options={}){let r=rng(seed),players=Array.from({length:n},(_,seat)=>({seat,human:false})),s=game.newGame({players,options,rng:r}),steps=0;while(!game.isOver(s)){assert.ok(++steps<5000);let l=game.legalMoves(s);assert.ok(l.length,'no legal '+JSON.stringify(s));let c=game.botChoose(s,{},r);assert.ok(l.some(m=>JSON.stringify(m)===JSON.stringify(c.move)),'illegal bot move');game.applyMove(s,c.move,r);assert.ok(s.crew.every(f=>f.ap>=0&&f.move>=0&&f.ext>=0&&f.cmd>=0));if(steps%20===0)assert.deepEqual(JSON.parse(JSON.stringify(s)),s)}return {steps,result:game.result(s),s}}
let wins=0,steps=0;for(let n=1;n<=6;n++){for(let i=0;i<4;i++){let a=run(n,100+n*100+i,{mode:i%2?'expert':'family',map:i%2,difficulty:i%3});wins+=a.result.coop.won;steps+=a.steps}console.log(n,'seats OK')};let a=run(4,77),b=run(4,77);assert.deepEqual(a,b);console.log({games:26,wins,steps,deterministic:true});
