import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../games/las-vegas/las-vegas-royale.js';
import {makeRng} from '../sdk/core/rng.js';
import {validateDialoguePack} from '../sdk/core/dialogue.js';
import {readFileSync} from 'node:fs';
const players=n=>Array.from({length:n},(_,seat)=>({seat}));
const setup=(n,seed=1)=>{const rng=makeRng(seed),s=R.newGame({players:players(n),rng});return {rng,s};};
test('Royale deck and descending prize pairs',()=>{const {s}=setup(3);assert.equal(R.banknotes().length,90);assert.deepEqual(Array.from({length:8},(_,i)=>R.banknotes().filter(b=>b.value===(i+3)*10000).length),[11,11,13,15,13,11,9,7]);assert.ok(s.casinos.every(c=>c.bills.length===2));const totals=s.casinos.map(c=>c.bills.reduce((a,b)=>a+b.value,0));assert.deepEqual(totals,totals.slice().sort((a,b)=>a-b));assert.deepEqual(s.chips,[2,2,2]);});
test('Biggy weighs two and pass consumes chip but not dice',()=>{const {s,rng}=setup(3);const p=s.seat;s.phase='place';s.rolled=[{face:2,big:true},{face:2,big:false}];R.applyMove(s,{type:'place',face:2},rng);assert.equal(s.casinos[1].counts[p],3);assert.deepEqual(s.remaining[p],{own:6,big:0,neutral:0});const j=s.seat,before={...s.remaining[j]};R.applyMove(s,{type:'roll'},rng);R.applyMove(s,{type:'pass'},rng);assert.equal(s.chips[j],1);assert.deepEqual(s.remaining[j],before);});
test('Royale chip scoring and neutral dice',()=>{const {s}=setup(2);assert.equal(s.casinos.reduce((a,c)=>a+c.counts[2],0),8);s.wallets=[[{value:50000}],[{value:30000}]];s.chips=[0,2];assert.deepEqual(R.result(s).ranking.map(x=>[x.seat,x.score,x.rank]),[[1,50000,1],[0,50000,2]]);});
for(const n of [2,3,4,5])test('Royale '+n+' seats 200 seeded games',()=>{for(let i=1;i<=200;i++){const {s,rng}=setup(n,i);let steps=0;while(!R.isOver(s)){assert.ok(++steps<=500);const {move}=R.botChoose(s,{},rng);assert.ok(R.legalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(move)));R.applyMove(s,move,rng);const b=[...s.deck,...s.wallets.flat(),...s.casinos.flatMap(c=>c.bills)];assert.equal(b.length,90);assert.equal(new Set(b.map(x=>x.id)).size,90);assert.deepEqual(JSON.parse(JSON.stringify(s)),s);}assert.equal(s.round,3);}});
test('casino dialogue pack covers every registered character',()=>{const pack=JSON.parse(readFileSync(new URL('../games/las-vegas/dialogue/las-vegas.json',import.meta.url)));const chars=JSON.parse(readFileSync(new URL('../sdk/data/characters.json',import.meta.url)));const ids=(Array.isArray(chars)?chars:chars.characters).map(c=>c.id);assert.deepEqual(validateDialoguePack(pack,'las-vegas',ids),[]);assert.equal(Object.keys(pack.events).length,5);for(const e of Object.values(pack.events))assert.deepEqual(Object.keys(e.lines).sort(),[...ids].sort());});

import {exactBankPayment,activateTile,settleTiles,PILOT_TILES,tileMoves,applyTile,beginPayoutTiles,refreshPower,powerMoves,ENTRY_TRACK,BOX_VALUES,closedFace} from '../games/las-vegas/las-vegas-tiles.js';
test('bank payment uses exact existing note ids and no synthetic cash',()=>{
 const bank=[{id:'a',value:30000},{id:'b',value:40000},{id:'c',value:70000}];
 assert.deepEqual(exactBankPayment(bank,70000),[2]);assert.deepEqual(exactBankPayment(bank,110000),[2,1]);assert.equal(exactBankPayment(bank,10000),null);
});
test('special pilot reserves round bills separately from bank',()=>{
 const rng=makeRng(73),s=R.newGame({players:players(3),options:{specialTiles:['A2','C1','D1']},rng});
 assert.equal(s.deck.length,24);assert.equal(s.bank.length,54);assert.equal(s.tiles.length,3);
 assert.equal(new Set([...s.deck,...s.bank,...s.casinos.flatMap(c=>c.bills)].map(b=>b.id)).size,90);
 assert.throws(()=>R.newGame({players:players(3),options:{specialTiles:['Z1','C1','D1']},rng}));
});
test('Jackpot failure advances, win pays exact banknote and resets',()=>{
 const rng=makeRng(73),s=R.newGame({players:players(3),options:{specialTiles:['A2','C1','D1']},rng});
 const t=s.tiles[0];s.bank=[{id:'jackpot-40',value:40000}];
 const miss=[0,1];activateTile(s,1,0,0,{int:()=>miss.shift()});assert.equal(t.jackpot,40000);
 const win=[2,3];activateTile(s,1,0,0,{int:()=>win.shift()});assert.equal(t.jackpot,30000);assert.equal(s.wallets[0][0].id,'jackpot-40');
});
test('High Five threshold and single token, payment at settlement',()=>{
 const rng=makeRng(73),s=R.newGame({players:players(3),options:{specialTiles:['A2','C1','D1']},rng});
 s.bank=[{id:'high-100',value:100000}];s.casinos[1].counts[0]=6;activateTile(s,2,0,4,rng);s.casinos[1].counts[1]=5;activateTile(s,2,1,4,rng);
 assert.equal(s.tiles[1].highFiveOwner,0);assert.equal(s.wallets[0].length,0);settleTiles(s);assert.equal(s.wallets[0][0].id,'high-100');assert.equal(s.wallets[1].length,0);
});
test('Pay Day counts occupied casinos, not dice',()=>{
 const rng=makeRng(73),s=R.newGame({players:players(3),options:{specialTiles:['A2','C1','D1']},rng});
 s.bank=[{id:'pay-30',value:30000}];s.casinos[2].counts[0]=4;activateTile(s,3,0,0,rng);assert.equal(s.chips[0],3);
 s.casinos[0].counts[0]=1;s.casinos[1].counts[0]=2;activateTile(s,3,0,3,rng);assert.equal(s.wallets[0][0].id,'pay-30');
});

const pilot=(ids,n=3,seed=19)=>{const rng=makeRng(seed);return {rng,s:R.newGame({players:players(n),options:{specialTiles:ids},rng})};};
const fixed=values=>({int:()=>values.shift()});
test('Lucky Punch transfers choice to next seat and masks hidden count',()=>{
 const {s,rng}=pilot(['A1','C1','D1']);s.seat=0;s.phase='place';s.rolled=[{face:1,big:false}];R.applyMove(s,{type:'place',face:1},rng);
 assert.equal(s.phase,'tile');assert.equal(s.seat,0);R.applyMove(s,{type:'tile',action:'hide',count:1},rng);
 assert.equal(s.seat,1);assert.equal(R.viewFor(s,1).pendingTile.secret,undefined);assert.equal(R.viewFor(s,0).pendingTile.secret,1);
 assert.throws(()=>R.applyMove(s,{type:'tile',action:'guess',count:4},rng));R.applyMove(s,{type:'tile',action:'guess',count:2},rng);
 assert.equal(s.chips[0],4);assert.equal(s.seat,1);assert.equal(s.phase,'roll');
});
test('Prime Time permits partial extra dice even with doubles',()=>{
 const {s}=pilot(['B1','C1','D1']);s.casinos[0].counts[0]=2;
 beginPayoutTiles(s,fixed([3,3]));assert.equal(s.pendingTile.step,'prime');assert.deepEqual(s.pendingTile.dice,[4,4]);
 applyTile(s,{type:'tile',action:'prime',mask:1},null);assert.equal(s.casinos[3].counts[0],1);assert.equal(s.casinos[3].pieces[0][0].extra,true);assert.equal(s.pendingTile,null);
});
test('Fifty Fifty equality loses; increasing then cash uses track',()=>{
 const {s}=pilot(['B2','C1','D1']);activateTile(s,1,0,0,fixed([2,3]));
 applyTile(s,{type:'tile',action:'higher'},fixed([1,4]));assert.equal(s.pendingTile,null);assert.equal(s.chips[0],2);
 activateTile(s,1,0,0,fixed([0,1]));applyTile(s,{type:'tile',action:'higher'},fixed([3,3]));assert.equal(s.pendingTile.level,2);applyTile(s,{type:'tile',action:'cash'},null);assert.equal(s.chips[0],3);
});
test('Bad Luck includes zero, can pay all chips if short',()=>{
 const {s}=pilot(['A2','C2','D1']);s.casinos[1].counts[0]=2;s.wallets[1]=[{id:'pay',value:30000}];s.chips[1]=2;s.chips[2]=1;
 settleTiles(s);assert.equal(s.wallets[1].length,0);assert.equal(s.chips[1],0);assert.equal(s.chips[2],0);assert.equal(s.bankIssues.length,0);
});
test('Knockout opponent chooses physical die, bar cap and return',()=>{
 const {s,rng}=pilot(['E2','C1','D1']);activateTile(s,1,0,0,rng);assert.equal(s.pendingTile.seat,1);
 applyTile(s,{type:'tile',action:'knockout',kind:'big'},rng);applyTile(s,{type:'tile',action:'knockout',kind:'own'},rng);
 assert.equal(s.remaining[1].big,0);assert.equal(s.tiles[0].bar[1][0].big,true);
 activateTile(s,1,1,0,rng);assert.equal(s.remaining[1].big,1);assert.equal(s.tiles[0].bar[1].length,0);
});
test('Block It gray player remains distinct from two-player neutral',()=>{
 const {s,rng}=pilot(['F1','C1','D1'],2);const neutral=s.casinos[3].counts[2];
 activateTile(s,1,0,0,rng);applyTile(s,{type:'tile',action:'block',cluster:4,target:4},rng);
 assert.equal(s.casinos[3].counts[2],neutral);assert.equal(s.casinos[3].counts[3],3);assert.equal(s.tiles[0].clusters.length,4);
});
test('Double Down transfers physical dice, then separate payout',()=>{
 const {s,rng}=pilot(['G2','C1','D1']);s.bank=[{id:'sixty',value:60000},{id:'thirty',value:30000}];
 s.casinos[0].pieces[0]=[{face:1,big:true},{face:1,big:false}];s.casinos[0].counts[0]=3;
 activateTile(s,1,0,0,rng);applyTile(s,{type:'tile',action:'double',count:0,big:true},rng);
 assert.equal(s.casinos[0].counts[0],1);assert.equal(s.tiles[0].side[0][0].big,true);
 s.tiles[0].side[1]=[{face:1,big:false}];settleTiles(s);assert.equal(s.wallets[0][0].id,'sixty');assert.equal(s.wallets[1][0].id,'thirty');
});
test('pilot simulations conserve original 90 notes and terminate',()=>{
 const sets=[['A1','B1','C2'],['A2','B2','E2'],['D1','F1','G2']];let issues=0;
 for(const ids of sets)for(let n=2;n<=5;n++)for(let seed=1;seed<=30;seed++){
  const {s,rng}=pilot(ids,n,seed);let steps=0;while(!R.isOver(s)){assert.ok(++steps<=1000);const {move}=R.botChoose(s,{},rng);assert.ok(R.legalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(move)));R.applyMove(s,move,rng);
  const bills=[...s.deck,...s.bank,...s.wallets.flat(),...s.casinos.flatMap(c=>c.bills)];assert.equal(bills.length,90);assert.equal(new Set(bills.map(b=>b.id)).size,90);
  }issues+=s.bankIssues.length;
 }
 console.log('special pilot bank issues (release blocker):',issues);
});

test('Power Play grants a free directed die and loses token on tie',()=>{
 const {s,rng}=pilot(['D2','C1','A2']);s.seat=0;s.phase='place';s.rolled=[{face:1,big:false}];R.applyMove(s,{type:'place',face:1},rng);
 assert.equal(s.tiles[0].powerOwner,0);s.seat=0;s.phase='roll';assert.ok(powerMoves(s).some(m=>m.face===3&&m.kind==='own'));
 const before=s.remaining[0].own;R.applyMove(s,{type:'power',kind:'own',face:3},rng);assert.equal(s.remaining[0].own,before-1);
 s.casinos[0].counts[1]=1;refreshPower(s);assert.equal(s.tiles[0].powerOwner,null);
});
test('Handicap uses nine distinct gray dice and allows die retrieval',()=>{
 const {s,rng}=pilot(['F2','C1','D1']);const gray=4;assert.deepEqual(s.casinos.map(c=>c.counts[gray]),[1,1,1,2,2,2]);
 s.casinos[3].pieces[0]=[{face:4,big:true}];s.casinos[3].counts[0]=2;s.remaining[0].big=0;
 activateTile(s,1,0,0,rng);applyTile(s,{type:'tile',action:'handicap',target:4,slot:5},rng);
 assert.equal(s.casinos[3].counts[gray],1);applyTile(s,{type:'tile',action:'retrieve',target:4,index:0},rng);assert.equal(s.remaining[0].big,1);assert.equal(s.casinos[3].counts[0],0);
});
test('Nice Dice replaces the previous occupant without triggering casino',()=>{
 const {s,rng}=pilot(['H1','C1','D1']);s.activationContext={seat:0,face:1,rolled:[{face:6,big:false}]};activateTile(s,1,0,0,rng);
 applyTile(s,{type:'tile',action:'nice',target:6,kind:'own',source:'rolled'},rng);assert.equal(s.remaining[0].own,6);
 s.activationContext={seat:1,face:1,rolled:[{face:6,big:true}]};activateTile(s,1,1,0,rng);applyTile(s,{type:'tile',action:'nice',target:6,kind:'big',source:'rolled'},rng);
 assert.equal(s.casinos[5].counts[0],1);assert.equal(s.tiles[0].nice[5].seat,1);assert.equal(s.remaining[1].big,0);
 s.bank=[{id:'sixty',value:60000}];settleTiles(s);assert.equal(s.wallets[1][0].id,'sixty');
});
test('My Choice park returns previous die and pays current occupant',()=>{
 const {s,rng}=pilot(['H2','C1','D1']);activateTile(s,1,0,0,fixed([5,2]));applyTile(s,{type:'tile',action:'my-choice',value:6},rng);applyTile(s,{type:'tile',action:'park',kind:'big'},rng);
 activateTile(s,1,1,0,fixed([5,1]));applyTile(s,{type:'tile',action:'my-choice',value:6},rng);applyTile(s,{type:'tile',action:'park',kind:'own'},rng);
 assert.equal(s.remaining[0].big,1);assert.equal(s.remaining[1].own,6);s.bank=[{id:'sixty',value:60000}];settleTiles(s);assert.equal(s.wallets[1][0].id,'sixty');
});
test('additional tile combinations conserve notes and physical dice',()=>{
 for(const ids of [['D2','F2','H1'],['A1','F1','H2'],['B1','D2','H2']])for(let n=2;n<=5;n++)for(let seed=1;seed<=20;seed++){
  const {s,rng}=pilot(ids,n,seed);let steps=0;while(!R.isOver(s)){assert.ok(++steps<=1000,ids.join());const {move}=R.botChoose(s,{},rng);R.applyMove(s,move,rng);
  const bills=[...s.deck,...s.bank,...s.wallets.flat(),...s.casinos.flatMap(c=>c.bills)];assert.equal(bills.length,90);assert.equal(new Set(bills.map(b=>b.id)).size,90);
  for(let i=0;i<n;i++){const ds=[...s.casinos.flatMap(c=>c.pieces[i].filter(d=>!d.extra)),...s.tiles.flatMap(t=>[...t.bar[i],...t.side[i],...t.nice.filter(x=>x?.seat===i).map(x=>x.die),...(t.park?.seat===i?[{big:t.park.kind==='big'}]:[])])];assert.equal(s.remaining[i].own+ds.filter(d=>!d.big).length,7);assert.equal(s.remaining[i].big+ds.filter(d=>d.big).length,1);}
  }
 }
});

test('No Entry follows printed track and prevents every legal closed casino placement',()=>{
 const {s,rng}=pilot(['E1','F1','D2']);s.seat=0;s.phase='place';s.rolled=[{face:1,big:false}];R.applyMove(s,{type:'place',face:1},rng);
 assert.equal(s.phase,'tile');R.applyMove(s,{type:'tile',action:'close',target:3},rng);
 assert.equal(closedFace(s),3);assert.equal(s.chips[0],4);assert.deepEqual(ENTRY_TRACK,[0,20000,0,30000,0,10000]);
 s.phase='place';s.rolled=[{face:3,big:false}];assert.deepEqual(R.legalMoves(s),[{type:'reroll'}]);assert.throws(()=>R.applyMove(s,{type:'place',face:3},rng));
 activateTile(s,2,1,0,rng);assert.ok(tileMoves(s).every(m=>m.target!==3));applyTile(s,tileMoves(s)[0],rng);
 activateTile(s,1,0,1,rng);applyTile(s,{type:'tile',action:'skip'},rng);assert.equal(s.tiles[0].track,1);
});
test('Black Box split is masked until choice; 31 unique unordered partitions',()=>{
 const {s}=pilot(['G1','C1','D1']);s.casinos[0].counts[0]=2;beginPayoutTiles(s,fixed([0]));assert.equal(s.pendingTile.step,'box-split');assert.equal(s.pendingTile.seat,1);
 assert.deepEqual(BOX_VALUES,[0,0,0,20000,20000,60000]);assert.equal(tileMoves(s).length,31);
 applyTile(s,{type:'tile',action:'box-split',mask:15},fixed([0]));assert.equal(s.pendingTile.seat,0);assert.deepEqual(s.pendingTile.sizes,[4,2]);assert.equal(R.viewFor(s,0).pendingTile.piles,undefined);
 s.bank=[{id:'eighty',value:80000}];applyTile(s,{type:'tile',action:'box-pick',pile:1},null);assert.equal(s.wallets[0][0].id,'eighty');
});
test('bank shortage: strict records issue, optional digital exchange conserves value and provenance',()=>{
 for(const bankChange of ['strict','digital']){
 const rng=makeRng(4),s=R.newGame({players:players(3),options:{specialTiles:['A2','C1','D1'],bankChange},rng});s.bank=[{id:'original-50',value:50000}];
 activateTile(s,1,0,0,fixed([0,0]));
 if(bankChange==='strict'){assert.equal(s.bankIssues.length,1);assert.equal(s.bank[0].value,50000);}
 else{assert.equal(s.bankIssues.length,0);assert.equal(s.bank[0].value,20000);assert.equal(s.wallets[0][0].value,30000);assert.equal(s.changeLedger[0].retired[0].id,'original-50');assert.equal(s.changeLedger[0].issued.reduce((a,b)=>a+b.value,0),50000);}
 }
});
test('random special: all 16 faces, unique physical tile pairs and monetary conservation',()=>{
 const coverage=new Set(),combos=new Set();
 const count=Number(process.env.LV_RANDOM_GAMES??250);let games=0,issues=0,changes=0;
 for(let n=2;n<=5;n++)for(let seed=1;seed<=count;seed++){
 const rng=makeRng(seed),s=R.newGame({players:players(n),options:{specialTiles:'random',bankChange:'digital'},rng});let steps=0;
 while(!R.isOver(s)){
 assert.ok(++steps<=1200);assert.equal(new Set(s.specialTiles.map(t=>t[0])).size,3);s.specialTiles.forEach(t=>coverage.add(t));combos.add(s.specialTiles.slice().sort().join(','));
 const {move}=R.botChoose(s,{skill:seed%10+1,risk:seed%10+1,aggression:seed%10+1},rng);assert.ok(R.legalMoves(s).some(m=>JSON.stringify(m)===JSON.stringify(move)));R.applyMove(s,move,rng);
 const bills=[...s.deck,...s.bank,...s.wallets.flat(),...s.casinos.flatMap(c=>c.bills)];assert.equal(new Set(bills.map(b=>b.id)).size,bills.length);assert.equal(bills.reduce((v,b)=>v+b.value,0),R.banknotes().reduce((v,b)=>v+b.value,0));
 }assert.equal(s.bankIssues.length,0);games++;changes+=s.changeLedger?.length??0;
 }assert.equal(coverage.size,16);console.log('random special digital games:',games,'tile combinations:',combos.size,'digital exchanges:',changes,'bank issues:',issues);
});

test('Bad Luck cash-first exact change preserves chips and official final piece-count tiebreak',()=>{
 const rng=makeRng(4),s=R.newGame({players:players(2),options:{specialTiles:['C2','A2','D1'],bankChange:'digital'},rng});
 s.wallets[0]=[{id:'a',value:30000},{id:'b',value:30000}];s.chips[0]=2;
 s.wallets[1]=[{id:'c',value:30000}];s.chips[1]=0;
 s.bank=[{id:'bank-50',value:50000},{id:'bank-70',value:70000}];s.casinos[0].counts[1]=1;
 settleTiles(s);
 assert.equal(s.chips[0],2);assert.equal(s.wallets[0].reduce((v,b)=>v+b.value,0),10000);
 assert.equal(s.wallets[0].length,1);assert.equal(s.bankIssues.length,0);
 const ranking=R.result(s).ranking;
 assert.equal(ranking[0].seat,0);assert.equal(ranking[0].score,30000);
 assert.equal(ranking[0].notes,3);assert.equal(ranking[0].moneyCards,1);assert.equal(ranking[0].chips,2);
 assert.equal(ranking[1].score,30000);assert.equal(ranking[1].notes,1);
 assert.equal(R.viewFor(s,1).changeLedger,undefined);
});
test('Bad Luck penalties happen before Black Box choice and exactly once',()=>{
 const {s}=pilot(['C2','G1','A2']);s.wallets[0]=[{id:'pay-a',value:50000},{id:'pay-b',value:50000}];s.wallets[1]=[{id:'pay-c',value:50000}];s.casinos[0].counts[2]=1;s.casinos[1].counts[0]=2;
 beginPayoutTiles(s,makeRng(2));
 assert.equal(s.pendingTile.step,'box-split');assert.equal(s.wallets[0].length,1);assert.equal(s.wallets[1].length,0);
 settleTiles(s);assert.equal(s.wallets[0].length,1);assert.equal(s.wallets[1].length,0);
});
