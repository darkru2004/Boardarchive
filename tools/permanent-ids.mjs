// 영구 ID 목록(tests/fixtures/permanent-ids.json) 관리.
// 게임 ID · 캐릭터 ID · 업적 ID · 소리 칸 id · 그림 그룹 id(+장수) · 원작 문구 키는 한 번 생기면 영구다(추가만, 변경·재사용 금지).
// 게임별 대전 호환 버전(compatVersion)도 여기 기록한다 — 올리기만 가능(내려가면 실패).
// 사용: node tools/permanent-ids.mjs          → 지금 목록과 비교만 (사라진 것·새로 생긴 것 출력)
//       node tools/permanent-ids.mjs --add    → 새로 생긴 id를 목록에 추가(사라진 id는 절대 지우지 않음)
// 테스트(tests/assets.test.mjs)가 이 목록을 읽어 "예전에 있던 id가 사라지면 실패"를 검사한다.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SNAPSHOT = join(ROOT, 'tests/fixtures/permanent-ids.json');
const readJson = p => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));

// 지금 저장소에 있는 영구 ID 전부 → { games:[], characters:[], achievements:[], sound:{all:[], <게임>:[]}, art:{<게임>:{<그룹>:장수}}, text:{<게임>:[]} }
export function currentIds(root = ROOT) {
  const rj = p => JSON.parse(readFileSync(join(root, p), 'utf8'));
  const registry = rj('games/index.json');
  const games = [...registry.games, ...(registry.archivedGames || [])], out = { games: [], characters: [], achievements: [], sound: { all: [] }, art: {}, text: {}, compat: {} };
  out.characters = rj('sdk/data/characters.json').characters.map(c => c.id);
  out.achievements = rj('platform/data/achievements.json').achievements.map(a => a.id);
  out.sound.all = rj('sdk/core/sounds.json').slots.map(s => s.id);
  for (const g of games) {
    out.games.push(g.id);
    out.compat[g.id] = g.compatVersion != null ? g.compatVersion : 1;
    const ss = ((g.sound && g.sound.slots) || []).map(s => s.id); if (ss.length) out.sound[g.id] = ss;
    const ag = (g.art && g.art.groups) || []; if (ag.length) out.art[g.id] = Object.fromEntries(ag.map(x => [x.id, x.max]));
    const tk = (g.text && g.text.keys) || []; if (tk.length) out.text[g.id] = tk.map(k => typeof k === 'string' ? k : k.id);
  }
  return out;
}

// 예전 목록(old)과 지금(cur) 비교 → { missing:[설명…], shrunk:[설명…], added:[설명…] }
export function diffIds(old, cur) {
  const missing = [], shrunk = [], added = [];
  const lists = (o, c, label) => {
    const cs = new Set(c || []), os = new Set(o || []);
    for (const id of o || []) if (!cs.has(id)) missing.push(`${label}: ${id}`);
    for (const id of c || []) if (!os.has(id)) added.push(`${label}: ${id}`);
  };
  lists(old.games, cur.games, '게임'); lists(old.characters, cur.characters, '캐릭터'); lists(old.achievements, cur.achievements, '업적');
  for (const sc of new Set([...Object.keys(old.sound || {}), ...Object.keys(cur.sound || {})])) lists((old.sound || {})[sc], (cur.sound || {})[sc], `소리 칸(${sc})`);
  for (const sc of new Set([...Object.keys(old.text || {}), ...Object.keys(cur.text || {})])) lists((old.text || {})[sc], (cur.text || {})[sc], `원작 문구 키(${sc})`);
  for (const g of new Set([...Object.keys(old.art || {}), ...Object.keys(cur.art || {})])) {
    const o = (old.art || {})[g] || {}, c = (cur.art || {})[g] || {};
    for (const [grp, max] of Object.entries(o)) {
      if (!(grp in c)) missing.push(`그림 그룹(${g}): ${grp}`);
      else if (c[grp] < max) shrunk.push(`그림 그룹(${g}): ${grp} 장수 ${max} → ${c[grp]}`);
    }
    for (const grp of Object.keys(c)) if (!(grp in o)) added.push(`그림 그룹(${g}): ${grp}`);
  }
  for (const [g, v] of Object.entries(old.compat || {})) {
    const c = (cur.compat || {})[g];
    if (c != null && c < v) shrunk.push(`대전 호환 버전(${g}): ${v} → ${c} (올리기만 가능)`);
  }
  for (const [g, v] of Object.entries(cur.compat || {})) if ((old.compat || {})[g] !== v && !((old.compat || {})[g] > v)) added.push(`대전 호환 버전(${g}): ${(old.compat || {})[g] ?? '없음'} → ${v}`);
  return { missing, shrunk, added };
}

// 추가만 하는 합치기: old에 없는 것만 더하고, 장수는 큰 쪽을 남긴다
export function mergeIds(old, cur) {
  const u = (a, b) => [...(a || []), ...(b || []).filter(x => !(a || []).includes(x))];
  const out = { games: u(old.games, cur.games), characters: u(old.characters, cur.characters), achievements: u(old.achievements, cur.achievements), sound: {}, art: {}, text: {} };
  for (const sc of new Set([...Object.keys(old.sound || {}), ...Object.keys(cur.sound || {})])) out.sound[sc] = u((old.sound || {})[sc], (cur.sound || {})[sc]);
  for (const sc of new Set([...Object.keys(old.text || {}), ...Object.keys(cur.text || {})])) out.text[sc] = u((old.text || {})[sc], (cur.text || {})[sc]);
  for (const g of new Set([...Object.keys(old.art || {}), ...Object.keys(cur.art || {})])) {
    const o = (old.art || {})[g] || {}, c = (cur.art || {})[g] || {}, m = { ...o };
    for (const [grp, max] of Object.entries(c)) m[grp] = Math.max(m[grp] || 0, max);
    out.art[g] = m;
  }
  out.compat = { ...(old.compat || {}) };
  for (const [g, v] of Object.entries(cur.compat || {})) out.compat[g] = Math.max(out.compat[g] || 0, v);
  return out;
}

export function nextSnapshot(old, cur) {
  return { _doc: '영구 ID 목록 — 추가만 가능. 사라진 id를 여기서 지우지 말 것(tools/permanent-ids.mjs --add 로만 갱신)', ...mergeIds(old, cur) };
}

export const readSnapshot = () => existsSync(SNAPSHOT) ? JSON.parse(readFileSync(SNAPSHOT, 'utf8')) : null;

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const old = readSnapshot() || { games: [], characters: [], achievements: [], sound: {}, art: {}, text: {}, compat: {} };
  const cur = currentIds(), d = diffIds(old, cur);
  for (const x of d.missing) console.log('❌ 사라짐  ' + x);
  for (const x of d.shrunk) console.log('❌ 줄어듦  ' + x);
  for (const x of d.added) console.log('➕ 새로 생김 ' + x);
  if (process.argv.includes('--add')) {
    writeFileSync(SNAPSHOT, JSON.stringify(nextSnapshot(old, cur), null, 1) + '\n');
    console.log(`목록 저장: ${d.added.length}개 추가`);
  } else if (!d.missing.length && !d.shrunk.length && !d.added.length) console.log('변화 없음');
  if (d.missing.length || d.shrunk.length) process.exitCode = 1;
}
