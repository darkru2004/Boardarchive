import assert from 'node:assert/strict';
import fs from 'node:fs';
import {makeRng} from '../sdk/core/rng.js';
import {CARDS,NOBLES} from '../games/splendor/splendor.js';
import {ORIENT as TRANSCRIBED_ORIENT,CITIES as TRANSCRIBED_CITIES,POSTS as TRANSCRIBED_POSTS} from '../games/splendor/complete-rules.js';
import {ORIENT,CITIES,POSTS,chooseCities} from '../games/splendor/expansion-data.js';
import {coloredCounts,bonuses,makeOwned,paymentPlans,sacrificeChoices,holdChoices,applyHold,accessible,cityMet} from '../games/splendor/expansion-rules.js';
import {newExpansionGame,expansionLegalMoves,expansionApplyMove,expansionInvariant,expansionViewFor,expansionBotChoose,expansionRegistry,expansionResult} from '../games/splendor/expansion-engine.js';
import {COMPLETE_GROUPS,createCompleteArt,completeCardHTML} from '../games/splendor/complete-presentation.js';
assert.equal(CARDS.length,90);assert.equal(ORIENT.length,30);
assert.deepEqual([1,2,3].map(l=>ORIENT.filter(c=>c.lv===l).length),[10,10,10]);
assert.equal(CITIES.length,14);assert.equal(new Set(CITIES.map(c=>c.tile)).size,7);assert.equal(POSTS.length,5);
for(let i=0;i<100;i++)assert.equal(new Set(chooseCities(makeRng(i)).map(id=>id.slice(0,-2))).size,3);
const makePlayer=()=>({owned:[],tok:[0,0,0,0,0,0],posts:[],nobles:[],res:[]});
{
  const p=makePlayer(),double=makeOwned(ORIENT[10]);p.owned=[double];
  assert.deepEqual(coloredCounts(p),[1,0,0,0,0]);assert.deepEqual(bonuses(p),[2,0,0,0,0]);
  const copy=makeOwned(ORIENT[5],double);p.owned.push(copy);p.owned.shift();
  assert.equal(copy.units,2);assert.deepEqual(coloredCounts(p),[1,0,0,0,0]);
  p.posts=['gold-double'];p.tok[5]=1;
  const target={cost:[2,1,1,0,0],effect:'none'};
  assert.equal(paymentPlans(p,target).length,0,'one gold cannot pay two colors');
  p.tok[5]=2;assert.equal(paymentPlans(p,target)[0].paid[5],2);
  p.owned.push(makeOwned(ORIENT[0]));p.tok[5]=0;
  assert.equal(paymentPlans(p,target)[0].virtual[0],ORIENT[0].id);
  const sac={sacrifice:{color:0,count:2}};
  p.owned.push(double,{...makeOwned(CARDS.find(x=>x.col===0))});
  assert(sacrificeChoices(p,sac).every(ids=>ids.includes(copy.id)));
}
{
 const s={mask:4,market:[[0,1,2]],holds:[{seat:1,id:1},{seat:1,id:2},{seat:1,id:2}]};
 assert(!accessible(s,1,0));assert(holdChoices(s,0).some(m=>m.t==='hold-remove'&&m.id===1));
 assert(!holdChoices(s,0).some(m=>m.t==='hold-remove'&&m.id===2));
 applyHold(s,0,{t:'hold-remove',id:1});assert(accessible(s,1,0));
}
{
 const entry=JSON.parse(fs.readFileSync(new URL('../games/index.json',import.meta.url),'utf8')).games.find(x=>x.id==='splendor');
 assert.equal(COMPLETE_GROUPS.reduce((n,g)=>n+g.max,0),79);
 for(const g of COMPLETE_GROUPS){const found=entry.art.groups.find(x=>x.id===g.id);assert(found);assert.equal(found.max,g.max);assert.equal(found.w,g.w);assert.equal(found.h,g.h);}
 const u='data:image/png;base64,AA==',assets={'complete-universal-frame':[u],'complete-card-bg':[u],'complete-gem':[null,u]};
 const seen=[];const art=createCompleteArt({artAt:g=>assets[g]||[]},(cls,url)=>seen.push(cls));
 assert(art.ready());assert.equal(art.get('complete-gem',0),'');assert(art.get('complete-gem',1));
 assert.equal(createCompleteArt({art:()=>[]},()=>{}).ready(),false);
 const html=completeCardHTML(CARDS[0],{attr:' data-id="0"'},art,()=>'<svg></svg>');
 assert(html.includes('sp-complete-card'));assert(html.includes('data-id="0"'));assert(html.includes('aria-label='));
}
{
 const s=newExpansionGame({players:[{},{}],rng:makeRng(8),mask:15});const snapshot=JSON.stringify(s);
 assert.throws(()=>expansionApplyMove(s,{t:'take',g:[0,0,0]}));assert.equal(JSON.stringify(s),snapshot);
 assert.equal(s.market.flat().length,18);assert.equal(s.nobles.length,0);assert.equal(s.cities.length,3);
 const v=expansionViewFor(s,1);assert(v.decks.flat().every(id=>id===null));assert(expansionInvariant(s));
}
// Check the implementation against the Stage 02 transcription, not a second
// inferred color rotation. This is internal consistency, not independent
// verification of the physical component faces.
for(const x of TRANSCRIBED_ORIENT){
 const y=ORIENT.find(c=>c.id===x.id);
 assert.deepEqual([y.lv,y.pts,y.col,y.units,y.effect],[x.level,x.prestige,x.color,x.units,x.effect]);
 if(x.cost.kind==='gem')assert.deepEqual(y.cost,x.cost.values);
 else assert.deepEqual(y.sacrifice,{color:x.cost.color,count:2});
}
for(const x of TRANSCRIBED_CITIES.flatMap(c=>c.faces)){
 const y=CITIES.find(c=>c.id===x.id);
 assert.deepEqual([y.pts,y.req,y.other],[x.points,x.counts,x.other]);
}
for(const x of TRANSCRIBED_POSTS)assert.deepEqual(POSTS.find(p=>p.id===x.id).req,x.counts);
// Public information policy: rearranging hidden decks and an opponent's
// hidden reservation without changing public facts must not change a decision.
{
 const s=newExpansionGame({players:[{},{}],rng:makeRng(41),mask:15});
 const h=s.decks[0].shift();s.players[1].res.push({id:h,open:false});
 const t=JSON.parse(JSON.stringify(s));
 const replacement=t.decks[0].pop();t.decks[0].unshift(h);t.players[1].res[0].id=replacement;
 t.decks=t.decks.map(d=>d.slice().reverse());
 const tr={skill:9,aggression:8,risk:3,patience:7,targetMode:'leader'};
 assert(expansionInvariant(s));assert(expansionInvariant(t));
 assert.deepEqual(expansionBotChoose(s,tr,makeRng(100)),expansionBotChoose(t,tr,makeRng(100)));
 const v=expansionViewFor(s,0);assert.equal(v.players[1].res[0].id,null);
}
// Gold doubling applies to virtual gold too, but virtual units cannot be
// split to pay half units of different colors.
{
 const p=makePlayer();p.posts=['gold-double'];p.owned=[makeOwned(ORIENT[0])];
 const c={cost:[3,1,1,0,0],effect:'none'};
 assert.equal(paymentPlans(p,c).length,0);
 p.tok[5]=2;assert.equal(paymentPlans(p,c)[0].virtual.length,1);
}
// Same-color wildcard must use a different color from every printed color.
{
 const p=makePlayer(),g=CITIES.find(c=>c.id==='samarkand-a');
 p.owned=CARDS.filter(c=>c.col===0).slice(-4).map(c=>makeOwned(c));
 assert(!cityMet(p,g,expansionRegistry));
 p.owned.push(...CARDS.filter(c=>c.col===1).slice(0,4).map(c=>makeOwned(c)));
 assert(cityMet(p,g,expansionRegistry));
}
let total=0,finished=0,maxMoves=0;const failures=[];
const seeds=Number(process.env.SPLENDOR_SEEDS||3);
const characters=JSON.parse(fs.readFileSync(new URL('../sdk/data/characters.json',import.meta.url),'utf8')).characters;
for(let mask=0;mask<16;mask++)for(let n=2;n<=4;n++)for(let seed=1;seed<=seeds;seed++){
 const rng=makeRng(seed*100+mask*7+n),s=newExpansionGame({players:Array.from({length:n},()=>({})),rng,mask});
 total++;
 try{
  expansionInvariant(s);
  while(!s.over&&s.moves<1800){
   const tr=characters[(seed*3+mask+n+s.turn*7)%characters.length].traits;
   const m=expansionBotChoose(s,tr,rng,{humanSeat:0});assert(m);expansionApplyMove(s,m);expansionInvariant(s);
  }
  maxMoves=Math.max(maxMoves,s.moves);
  if(!s.over)throw Error('turn limit');
  const result=expansionResult(s);assert.equal(result.ranking.length,n);assert.equal(result.ranking[0].rank,1);
  finished++;
 }catch(e){failures.push({mask,n,seed,moves:s.moves,phase:s.phase,error:String(e)});}
}
console.log(JSON.stringify({total,finished,maxMoves,failures},null,2));
assert.deepEqual(failures,[]);
