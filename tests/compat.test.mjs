// 대전 호환 버전(compatVersion)·통신 규격 버전(protocolVersion) 테스트. 실행: node tests/compat.test.mjs
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, assert, eq, report } from './harness.mjs';
import { PROTOCOL_VERSION, compatInfo, compatOf, isHello, checkCompat, canResume, validateCompatFields, compatRegressions } from '../sdk/core/compat.js';
import { LanLink, makeHostSession, makeGuestSession } from '../sdk/core/multiplayer.js';
import { currentIds, diffIds, readSnapshot } from '../tools/permanent-ids.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const INDEX = JSON.parse(readFileSync(join(ROOT, 'games/index.json'), 'utf8'));
const G = { id: 'splendor', version: '1.0.0', compatVersion: 2 };

// ============ 목록 ============
await test('목록', 'games/index.json의 모든 게임에 compatVersion(1 이상의 정수)이 있고, protocolVersion은 게임별로 두지 않는다', () => {
  eq(validateCompatFields(INDEX), []);
});
await test('목록', '검사기 자체 점검: 빠짐·0·소수·문자열·게임별 protocolVersion을 잡아낸다', () => {
  const bad = { games: [{ id: 'a' }, { id: 'b', compatVersion: 0 }, { id: 'c', compatVersion: 1.5 }, { id: 'd', compatVersion: '1' }, { id: 'e', compatVersion: 1, protocolVersion: 2 }] };
  eq(validateCompatFields(bad).length, 5);
});
await test('목록', 'compatVersion은 영구 목록(permanent-ids.json)에 기록되고 내려가면 실패한다(올리기만 가능)', () => {
  const snap = readSnapshot(); assert(snap.compat && Object.keys(snap.compat).length === INDEX.games.length + (INDEX.archivedGames || []).length, '영구 목록에 compat 없음');
  eq(diffIds(snap, currentIds()).shrunk, []);
  const cur = currentIds(); cur.compat.splendor = 0;
  assert(diffIds({ ...snap, compat: { ...snap.compat, splendor: 3 } }, cur).shrunk.some(x => x.includes('splendor')), '내려감을 못 잡음');
  eq(compatRegressions({ games: [{ id: 'x', compatVersion: 3 }] }, { games: [{ id: 'x', compatVersion: 2 }] }).length, 1);
  eq(compatRegressions({ games: [{ id: 'x' }] }, { games: [{ id: 'x', compatVersion: 2 }] }), []);
});

// ============ 판정 ============
await test('판정', 'compatInfo: 목록 한 줄 → 교환 정보(없으면 compatVersion 1, protocolVersion은 앱 값)', () => {
  eq(compatInfo(G), { app: 'boardarchive', gameId: 'splendor', version: '1.0.0', compatVersion: 2, protocolVersion: PROTOCOL_VERSION });
  eq(compatOf({ id: 'old' }), 1);
  eq(compatInfo({ id: 'old', version: '0.1' }, 'ribbon').compatVersion, 1);
  assert(isHello(compatInfo(G)));
});
await test('판정', '같은 게임·호환 버전·통신 규격이면 허용, 게임 버전(version)만 다르면 허용 + 안내 문구', () => {
  const r = checkCompat(compatInfo(G), compatInfo(G)); eq([r.ok, r.code, r.note], [true, 'ok', null]);
  const r2 = checkCompat(compatInfo(G), compatInfo({ ...G, version: '1.3.0' })); eq([r2.ok, r2.code], [true, 'ok']); assert(/1\.3\.0/.test(r2.note));
});
await test('판정', '다른 게임은 막는다', () => {
  const r = checkCompat(compatInfo(G), compatInfo({ ...G, id: 'kingdomino' })); eq([r.ok, r.code, r.update], [false, 'game', null]);
});
await test('판정', '호환 버전이 다르면 막고, 낮은 쪽에 업데이트 안내', () => {
  const low = compatInfo({ ...G, compatVersion: 1 }), high = compatInfo(G);
  const a = checkCompat(low, high), b = checkCompat(high, low);
  eq([a.ok, a.code, a.update, b.update], [false, 'compat', 'me', 'them']); assert(/내 앱/.test(a.message) && /상대 앱/.test(b.message));
});
await test('판정', '통신 규격이 다르면 호환 버전보다 먼저 막는다', () => {
  const r = checkCompat(compatInfo(G), { ...compatInfo({ ...G, compatVersion: 9 }), protocolVersion: PROTOCOL_VERSION + 1 });
  eq([r.ok, r.code, r.update], [false, 'protocol', 'me']);
});
await test('판정', '읽을 수 없는 hello(빈 값·배열·숫자 아닌 버전·긴 id)는 막는다', () => {
  for (const p of [null, [], { gameId: 'splendor' }, { gameId: 'splendor', compatVersion: '1', protocolVersion: 1 }, { gameId: 'x'.repeat(65), compatVersion: 1, protocolVersion: 1 }, { gameId: 'splendor', compatVersion: 1, protocolVersion: 1, version: 3 }])
    eq(checkCompat(compatInfo(G), p).code, 'bad-hello');
});

// ============ 이어하기 ============
await test('이어하기', '저장의 호환 버전이 같으면 이어하기, 다르면 막는다. 저장에 값이 없으면 1로 본다(옛 저장)', () => {
  eq(canResume({ compatVersion: 2, data: {} }, G).ok, true);
  const r = canResume({ compatVersion: 1, data: {} }, G); eq([r.ok, r.reason], [false, 'compat']); assert(/1 → 2/.test(r.message));
  eq(canResume({ data: {} }, { id: 'old' }).ok, true);
  eq(canResume({ data: {} }, G).ok, false);
  eq(canResume(null, G).ok, false);
});

// ============ 대전 첫 인사(hello) ============
// 가짜 연결 한 쌍. v를 바꿔 보내면 통신 규격이 다른 상대를 흉내 낸다(실제 LanLink도 hello만은 v가 달라도 받는다).
function pair(vA = PROTOCOL_VERSION, vB = PROTOCOL_VERSION) {
  const make = v => { const hs = new Map(); return { ready: true, out: [], v,
    on(k, f) { const s = hs.get(k) || new Set(); hs.set(k, s); s.add(f); return () => s.delete(f); },
    emit(k, x) { for (const f of hs.get(k) || []) f(x); },
    send(kind, payload) { const m = { v: this.v, kind, payload: JSON.parse(JSON.stringify(payload)) }; this.out.push(m);
      if (m.v === this.other.v || m.kind === 'hello') this.other.emit('message', m); } }; };
  const a = make(vA), b = make(vB); a.other = b; b.other = a; return [a, b];
}
const game = { initial: { turn: 0, n: 0 }, project: (s, seat) => ({ turn: s.turn, n: s.n, me: seat }),
  reduce: (s, seat, act) => { if (s.turn !== seat || act?.type !== 'inc') throw Error('illegal'); s.n++; s.turn = 1 - seat; return s; } };
function play(hostInfo, guestInfo, links = pair()) {
  const [a, b] = links, log = { host: null, guest: null, gv: null };
  const host = makeHostSession({ link: a, ...game, compat: hostInfo, onCompat: r => log.host = r });
  const guest = makeGuestSession({ link: b, compat: guestInfo, onCompat: r => log.guest = r, onView: v => log.gv = v });
  return { a, b, host, guest, log };
}

await test('첫 인사', '같은 게임·버전: 서로 확인 후 판이 시작되고 손님 행동이 반영된다(손님이 늦게 들어와도)', () => {
  const t = play(compatInfo(G), compatInfo(G));
  eq([t.log.host.ok, t.log.guest.ok, t.host.compat.ok, t.guest.compat.ok], [true, true, true, true]);
  eq(t.log.gv, { turn: 0, n: 0, me: 1 });
  assert(t.host.local({ type: 'inc' })); assert(t.guest.act({ type: 'inc' })); eq(t.log.gv.n, 2);
});
await test('첫 인사', 'UI만 다른 게임 버전(version)은 대전 허용 + 양쪽에 안내 문구', () => {
  const t = play(compatInfo(G), compatInfo({ ...G, version: '1.0.7' }));
  eq([t.log.host.ok, t.log.guest.ok], [true, true]); assert(t.log.host.note && t.log.guest.note); eq(t.log.gv.n, 0);
});
await test('첫 인사', '호환 버전이 다르면: 상태가 하나도 넘어가지 않고 손님 행동도 막힌다, 양쪽 모두 이유를 받는다', () => {
  const t = play(compatInfo(G), compatInfo({ ...G, compatVersion: 1 }));
  eq([t.log.host.code, t.log.guest.code, t.log.host.update, t.log.guest.update], ['compat', 'compat', 'them', 'me']);
  eq(t.log.gv, null); assert(!t.a.out.some(m => m.kind === 'snapshot'), '스냅샷이 넘어감');
  eq(t.guest.act({ type: 'inc' }), false);
  t.b.send('action', { rev: 0, action: { type: 'inc' } });        // 막힌 손님이 억지로 보내도
  assert(t.host.local({ type: 'inc' }) && !t.a.out.some(m => m.kind === 'snapshot'), '막힌 상대에게 스냅샷 전송');
});
await test('첫 인사', '다른 게임이면 막는다', () => {
  const t = play(compatInfo(G), compatInfo({ ...G, id: 'kingdomino' }));
  eq([t.log.host.code, t.log.guest.code, t.log.gv], ['game', 'game', null]);
});
await test('첫 인사', '통신 규격이 다른 상대(v가 다른 메시지)와도 hello는 주고받아 "업데이트하세요"를 알려 준다', () => {
  const newer = { ...compatInfo(G), protocolVersion: PROTOCOL_VERSION + 1 };
  const t = play(compatInfo(G), newer, pair(PROTOCOL_VERSION, PROTOCOL_VERSION + 1));
  eq([t.log.host.code, t.log.host.update, t.log.guest.code, t.log.guest.update], ['protocol', 'me', 'protocol', 'them']);
  eq(t.log.gv, null);
});
await test('첫 인사', '호환 검사를 켠 방장은 hello 없는 옛 손님에게 상태를 주지 않는다', () => {
  const [a, b] = pair(); let gv = null;
  makeHostSession({ link: a, ...game, compat: compatInfo(G) });
  makeGuestSession({ link: b, onView: v => gv = v });
  eq(gv, null); assert(!a.out.some(m => m.kind === 'snapshot'));
});
await test('첫 인사', '호환 검사를 안 쓰면 예전과 똑같이 동작한다(옛 방식 호환)', () => {
  const [a, b] = pair(); let gv = null;
  const host = makeHostSession({ link: a, ...game }); makeGuestSession({ link: b, onView: v => gv = v });
  eq(gv.n, 0); host.local({ type: 'inc' }); eq(gv.n, 1); assert(!a.out.some(m => m.kind === 'hello'));
});
await test('첫 인사', '실제 LanLink: 다른 통신 규격(v)의 hello는 받고, 다른 v의 일반 메시지는 버린다', () => {
  class FakePeer { constructor() {} close() {} }
  const link = new LanLink({ Peer: FakePeer }), got = [];
  const ch = { readyState: 'open', close() {} }; link.bind(ch); link.on('message', m => got.push(m.kind + m.v));
  const v2 = PROTOCOL_VERSION + 1;
  for (const m of [{ v: v2, kind: 'hello', payload: {} }, { v: v2, kind: 'snapshot', payload: {} }, { v: PROTOCOL_VERSION, kind: 'snapshot', payload: {} }, { v: '1', kind: 'hello' }, [1]])
    ch.onmessage({ data: JSON.stringify(m) });
  eq(got, ['hello' + v2, 'snapshot' + PROTOCOL_VERSION]);
});

process.exit(report('대전 호환 버전') ? 1 : 0);
