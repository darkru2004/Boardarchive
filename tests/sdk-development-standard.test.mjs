import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const read=path=>readFileSync(new URL(path,root),'utf8');
test('canonical intake is discoverable from existing development entry points',()=>{
 for(const path of ['docs/AI-GAME-RULES.md','docs/OPERATION-RESET-SDK-1.0.md']) {
  const intro=read(path).slice(0,3000);
  for(const target of ['SDK-1.0-DEVELOPMENT.md','SDK-NEW-GAME-CHECKLIST.md'])assert.ok(intro.includes(']('+target+')'),path+' missing '+target);
 }
 assert.ok(read('README.md').includes('docs/AI-GAME-RULES.md'));
});
test('all relative links in canonical development docs exist',()=>{
 for(const path of ['docs/SDK-1.0-DEVELOPMENT.md','docs/SDK-NEW-GAME-CHECKLIST.md']){
  for(const m of read(path).matchAll(/\]\(([^)]+)\)/g)){
   const href=m[1];if(/^https?:|^#/.test(href))continue;
   assert.ok(existsSync(new URL(href.split('#')[0],new URL(path,root))),path+' broken link '+href);
  }
 }
});
test('key SDK entrypoints match actual exports',async()=>{
 for(const [path,names] of [
  ['core/runner.js',['contractCheck','createTakeoverManager']],
  ['core/render-budget.js',['createFrameGate','canvasDpr','appendBounded']],
  ['src/card-kit.js',['createCardKit']],
  ['src/board-space-map.js',['mountBoardMap']],
  ['src/board-space-grid.js',['mountGrid']],
  ['src/board-drag.js',['BoardDrag']],
  ['core/board-slide.js',['BoardSlide']],
  ['src/dice-presenter.js',['createDicePresenter']],
  ['src/token-host.js',['createTokenHost']],
  ['src/fx.js',['makeFx']],
  ['core/dialogue.js',['makeDialogue','createDialogueDisplay']],
  ['core/netplay.js',['makeNetHost','makeNetGuest']],
  ['core/online-link.js',['createOnlineRoom','joinOnlineRoom','resumeOnlineRoom']]
 ]){
  const m=await import(new URL(path,root));
  for(const name of names)assert.ok(Object.hasOwn(m,name),path+' missing '+name);
 }
});
