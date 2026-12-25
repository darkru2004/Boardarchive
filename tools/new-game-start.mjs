// Legacy module developer-only, read-only scaffold. New HTML uses sdk/docs/DEVELOPMENT.md. Never registers a game or writes files.
import {execFileSync} from 'node:child_process';
const engines=[
 ['map','지도·격자·카메라','mountBoardMap / mountGrid / BoardSpace','games/railroad-ink/railroad-ink.js; games/food-chain-island/food-chain-island.js'],
 ['tile','타일·패','createTileKit','sdk/src/tile-kit.js'],
 ['card','카드','createCardKit / createCardRenderer','games/palm-island/palm-island.js; games/tiny-towns/tiny-towns-preview.mjs'],
 ['token','토큰·자원','ctx.tokens.mount / createTokenEffects','games/for-northwood/for-northwood.js; games/machi-koro-2/machi-koro-2.js'],
 ['dice','주사위','createDicePresenter','games/railroad-ink/railroad-ink.js; games/machi-koro-2/machi-koro-2.js'],
 ['drag','드래그·슬라이딩','BoardDrag.mount / BoardSlide','games/tiny-towns/tiny-towns-preview.mjs; games/railroad-ink/railroad-ink.js'],
 ['theme','테마 V4·UI','RECOMMENDED / V4 대상 / ctx.ui.role','sdk/docs/ENGINE-REFERENCE.md; games/for-northwood/for-northwood.js'],
 ['fx','FX','ctx.fx.scope / play','games/food-chain-island/food-chain-island.js'],
 ['sfx','SFX','fx.sfx','games/for-northwood/for-northwood.js'],
 ['number','숫자 모션','ctx.numberMotion.popup','games/railroad-ink/railroad-ink.js'],
 ['ai','캐릭터 AI','botChoose / legalMoves','games/railroad-ink/railroad-ink.js; games/machi-koro-2/machi-koro-2-engine.js'],
 ['dialogue','대사','ctx.dialogue.say','games/machi-koro-2/machi-koro-2.js'],
 ['net','멀티플레이','meta.net / viewFor / ctx.net','games/railroad-ink/railroad-ink.js; sdk/docs/INTEGRATION.md'],
 ['flow','연결망·물류','createNetwork','games/railroad-ink/railroad-ink.js']
];
const args=process.argv.slice(2), id=args[0], mode=args.includes('--module')?'module':'plan';
if(!id||! /^[a-z0-9][a-z0-9-]*$/.test(id)){
 console.error('Usage: node tools/new-game-start.mjs <game-id> [--module]');
 process.exitCode=1;
}else if(mode==='plan'){
 let sha='UNVERIFIED';
 try{sha=execFileSync('git',['rev-parse','main'],{encoding:'utf8'}).trim()}catch{}
 console.log('gameId: '+id+' / local main: '+sha+' (confirm latest remote main before coding)');
 console.log('edition/rule sources/approval/player modes: TODO');
 console.log('| 엔진 | 착수 결정·행동·API·사유 | 구현 결과 |\n|---|---|---|');
 for(const [,name,api,ref] of engines)console.log('| '+name+' | TODO: '+api+'; 참고 '+ref+' | 미확인 |');
 console.log('모바일 세로 UI: TODO / 아트 없이 플레이: TODO / 실제 배포 SHA: 미확인');
}else{
 // Output is a module template, not a playable game. Do not register until rules and UI are implemented.
 console.log([
  '// Copy into games/'+id+'/'+id+'.js after filling the engine plan. Implement rules module first.',
  "import rules from './"+id+"-rules.js';",
  '// See sdk/docs/ENGINE-REFERENCE.md for engine-specific recipes; add only selected imports.',
  'export const meta = rules.meta;',
  'export function mount(container, ctx) {',
  '  const doc = container.ownerDocument;',
  '  const root = doc.createElement("div");',
  '  root.className = "g-'+id+'";',
  '  container.append(root);',
  '  const fx = ctx.fx?.scope?.(root);',
  '  const cleanup = [];',
  '  let disposed = false;',
  '  const own = dispose => { if (typeof dispose === "function") cleanup.push(dispose); };',
  '  const destroy = () => {',
  '    if (disposed) return;',
  '    disposed = true;',
  '    for (const release of cleanup.reverse()) { try { release(); } catch (error) { console.error(error); } }',
  '    root.remove();',
  '  };',
  '  // TODO: create game state using authoritative rules/ctx, mount selected shared engines,',
  '  // wire legal actions and rendering, register SDK disposers with own(), and use ctx.finish(result).',
  '  // Keep the game-specific layout and pass only authorized view data to renderers.',
  '  // Replace this deliberate failure only after actual implementation. Never register this skeleton.',
  '  destroy();',
  '  throw new Error("Game UI not implemented");',
  '}',
  'export default { ...rules, meta, mount };'
 ].join('\n'));
}
