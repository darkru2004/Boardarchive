// 공용 장면 묶음(fx.play) 규격 점검 — 노드에서 돈다(화면 없이 규격만).
import { readFileSync } from 'node:fs';
import { SCENES, SCENE_NAMES, SCENE_ALIAS, SCENE_DOC, fromBag } from '../sdk/src/fxscenes.js';
import { SYNTH_ALIAS, SFX_NAMES, NOFX } from '../sdk/src/fx.js';
let ok = 0, n = 0;
const t = (name, fn) => { n++; try { fn(); ok++; console.log('  ✅ ' + name); } catch (e) { console.log('  ❌ ' + name + ' → ' + e.message); } };
const assert = (c, m) => { if (!c) throw new Error(m || 'assert'); };
const sounds = JSON.parse(readFileSync(new URL('../sdk/core/sounds.json', import.meta.url), 'utf8')).slots;
const src = readFileSync(new URL('../sdk/src/fxscenes.js', import.meta.url), 'utf8');

t('장면이 20개 이상이고 모든 장면에 설명(SCENE_DOC)이 있다', () => {
  assert(SCENE_NAMES.length >= 20, SCENE_NAMES.length);
  for (const k of SCENE_NAMES) assert(SCENE_DOC[k] && SCENE_DOC[k][0] && SCENE_DOC[k][1], '설명 없음: ' + k);
  for (const k of Object.keys(SCENE_DOC)) assert(SCENES[k], '설명만 있고 장면 없음: ' + k);
});
t('옛 이름(별칭)은 모두 있는 장면을 가리킨다', () => { for (const [a, b] of Object.entries(SCENE_ALIAS)) assert(SCENES[b], a + '→' + b); });
t('장면이 부르는 소리는 모두 공용 소리 칸 id다(사용자 소리 파일이 붙는다)', () => {
  const ids = new Set(sounds.map(s => s.id));
  const used = [...src.matchAll(/sfx\('([^']+)'/g)].map(m => m[1]);
  assert(used.length > 20, '소리 호출이 너무 적음');
  const bad = used.filter(x => !ids.has(x)); assert(!bad.length, '칸에 없는 소리: ' + [...new Set(bad)].join(', '));
});
t('fx.js의 칸→합성음 표(SYNTH_ALIAS)가 core/sounds.json과 같다(fx-kit 단독에서도 소리가 남)', () => {
  for (const s of sounds.filter(s => s.kind === 'sfx')) {
    const a = SYNTH_ALIAS[s.id]; assert(a, '표에 없음: ' + s.id);
    assert(a[0] === s.synth && Math.abs(a[1] - (s.pitch || 1)) < 1e-9, `${s.id}: 표 ${a} / 칸 ${s.synth} ${s.pitch || 1}`);
    assert(SFX_NAMES.includes(a[0]), '없는 합성음: ' + a[0]);
  }
});
t('빈 도구(NOFX)도 play·material·anim·WebGL 효과를 갖고 있어 게임이 죽지 않는다', async () => {
  for (const k of ['play', 'material', 'anim', 'shockwave', 'aura', 'rays', 'cutscene']) assert(typeof NOFX[k] === 'function', k);
  assert(typeof NOFX.material() === 'function', 'material은 떼기 함수를 돌려줘야 함');
  assert(Array.isArray(NOFX.scenes) && NOFX.scenes.length === SCENE_NAMES.length);
});
t('옛 장면 호출(fromBag)이 새 옵션으로 바뀐다', () => {
  const bag = { hand: ['h'], deck: 'd', play: 'p', opp: ['o'], score: 's', pot: 'pot', me: 'm' };
  assert(fromBag('hit', bag).to === 'o' && fromBag('hit', bag).from === 'p');
  assert(fromBag('chips', bag).from === 'pot' && fromBag('chips', bag).el === 's');
  assert(fromBag('deal', bag).from === 'd' && fromBag('deal', bag).els[0] === 'h');
});
console.log(`\n합계: ${ok}/${n} 통과`); process.exit(ok === n ? 0 : 1);
