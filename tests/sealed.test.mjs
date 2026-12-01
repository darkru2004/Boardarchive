import assert from 'node:assert/strict';
import game,{validate,restore,themeFor,artRef,artURL} from '../games/sealed.js';
const initial=game.newGame();
const checked=validate(initial.scenario);
assert.equal(checked.ok,true);assert.equal(checked.states,49);assert.equal(checked.reachedCards,40);assert.equal(checked.dead,0);
for(let n=1;n<=200;n++){let s=game.newGame(),seed=n,steps=0;while(!game.isOver(s)){const ms=game.legalMoves(s);assert(ms.length);seed=(seed*1664525+1013904223)>>>0;assert(game.applyMove(s,ms[seed%ms.length]));assert(++steps<100);}assert.deepEqual(restore(JSON.parse(JSON.stringify(s))),s);assert.equal(s.retired.length,35);}
assert.equal(themeFor(initial.scenario),'storybook');assert.equal(themeFor({artTheme:'noir'}),'noir');
assert.equal(artRef(initial.scenario,initial.scenario.cards[2]).group,'key-circle-02');
const data='data:image/png;base64,AAAA';const ctx={artAt:g=>g==='key-circle-02'?[data]:[]};
assert.equal(artURL(ctx,initial.scenario,'key-circle-02'),data);
assert.equal(artURL(ctx,{artTheme:'noir'},'key-circle-02'),null);
console.log('SEALED 200 clears; 49 states; theme isolation OK');
