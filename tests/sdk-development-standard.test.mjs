import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const read=path=>readFileSync(new URL(path,root),'utf8');
test('canonical intake is discoverable from existing development entry points',()=>{
 for(const path of ['docs/AI-GAME-RULES.md','docs/INDEX.md']) {
  const intro=read(path).slice(0,3000);
  for(const target of ['SDK-1.0-DEVELOPMENT.md','SDK-NEW-GAME-CHECKLIST.md'])assert.ok(intro.includes('](../sdk/docs/'+target+')'),path+' missing '+target);
 }
 assert.ok(read('README.md').includes('docs/AI-GAME-RULES.md'));
});
test('all relative links in canonical development docs exist',()=>{
 for(const path of ['sdk/docs/SDK-1.0-DEVELOPMENT.md','sdk/docs/SDK-NEW-GAME-CHECKLIST.md']){
  for(const m of read(path).matchAll(/\]\(([^)]+)\)/g)){
   const href=m[1];if(/^https?:|^#/.test(href))continue;
   assert.ok(existsSync(new URL(href.split('#')[0],new URL(path,root))),path+' broken link '+href);
  }
 }
});
test('key SDK entrypoints match actual exports',async()=>{
 for(const [path,names] of [
  ['sdk/core/runner.js',['contractCheck','createTakeoverManager']],
  ['sdk/core/render-budget.js',['createFrameGate','canvasDpr','appendBounded']],
  ['sdk/src/card-kit.js',['createCardKit']],
  ['sdk/src/board-space-map.js',['mountBoardMap']],
  ['sdk/src/board-space-grid.js',['mountGrid']],
  ['sdk/src/board-drag.js',['BoardDrag']],
  ['sdk/core/board-slide.js',['BoardSlide']],
  ['sdk/src/dice-presenter.js',['createDicePresenter']],
  ['sdk/src/token-host.js',['createTokenHost']],
  ['sdk/src/fx.js',['makeFx']],
  ['sdk/core/dialogue.js',['makeDialogue','createDialogueDisplay']],
  ['sdk/core/netplay.js',['makeNetHost','makeNetGuest']],
  ['sdk/core/online-link.js',['createOnlineRoom','joinOnlineRoom','resumeOnlineRoom']]
 ]){
  const m=await import(new URL(path,root));
  for(const name of names)assert.ok(Object.hasOwn(m,name),path+' missing '+name);
 }
});
