import assert from 'node:assert/strict';
import game,{seeded,startChips,cardScore,marginal,chipBurden} from '../games/nothanks/nothanks-revival.js';
import fs from 'node:fs';
const entry=JSON.parse(fs.readFileSync(new URL('../games/index.json',import.meta.url))).games.find(g=>g.id==='nothanks');
assert.equal(entry.version,game.meta.version);
assert.equal(entry.file,'nothanks/nothanks-revival.js');
assert.equal(entry.retired,false);
assert.equal(cardScore([24,25,26]),24);
assert.equal(marginal([24,26],25),-26);
for(let n=3;n<=7;n++){
 assert.equal(chipBurden(4,0,n),-4);
 assert.ok(chipBurden(0,23,n)-chipBurden(1,23,n)>chipBurden(6,23,n)-chipBurden(7,23,n));
}
const raw=JSON.parse(fs.readFileSync(new URL('../sdk/data/characters.json',import.meta.url))).characters.filter(c=>c.status!=='retired');
function table(n,r){
 const picked=r.shuffle(raw).slice(0,n);
 return picked.map((p,i)=>({human:false,characterId:p.id,traits:{...p.traits,...p.gameTweaks?.nothanks?.traits},allySeats:picked.flatMap((q,j)=>(p.relations||[]).filter(x=>x.id===q.id&&x.type==='ally').map(x=>({seat:j,strength:x.strength||1}))),rivalSeats:picked.flatMap((q,j)=>(p.relations||[]).some(x=>x.id===q.id&&x.type==='rival')?[j]:[])}));
}
function run(n,seed,budget){
 const r=seeded(seed),p=table(n,r),s=game.newGame({players:p,rng:r});let steps=0;
 while(!s.over){const q=p[s.turn],ch=game.botChoose(s,q.traits,r,{samples:budget,allySeats:q.allySeats,rivalSeats:q.rivalSeats});
 assert.ok(game.legalMoves(s).includes(ch.move));game.applyMove(s,ch.move);
 assert.equal(s.chips.reduce((a,b)=>a+b,0)+s.pot,n*startChips(n));assert.ok(s.chips.every(x=>x>=0));assert.ok(++steps<2500);}
 assert.equal(s.cards.flat().length,24);assert.equal(new Set(s.cards.flat()).size,24);return {steps,result:game.result(s)};
}
let steps=0;
for(let n=3;n<=7;n++){for(let k=1;k<=5;k++)steps+=run(n,n*100+k,2).steps;}
assert.deepEqual(run(4,77,2),run(4,77,2));
const r=seeded(91),p=table(7,r),s=game.newGame({players:p,rng:r}),t=p[s.turn].traits;
const hidden={...s,deck:Array(s.deck.length).fill(0)};
assert.deepEqual(game.botChoose(s,t,seeded(55)),game.botChoose(hidden,t,seeded(55)));
for(const n of [4,7]){const z=game.newGame({players:table(n,seeded(n)),rng:seeded(n+500)});for(const v of [5,21,31]){z.card=v;z.pot=v===21?4:0;z.chips[0]=v===21?1:startChips(n);const ch=game.botChoose(z,z.profiles[0].traits,seeded(v));assert.ok(game.legalMoves(z).includes(ch.move));assert.ok(Number.isFinite(ch.analysis.adv));}}
console.log('No Thanks revival: 25 games, '+steps+' moves, determinism, deck secrecy and full-budget smoke OK');
