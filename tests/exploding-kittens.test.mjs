// 폭발 고양이 고정 테스트: 카드 구성(v0.8 패키지와 같음) · 규칙 · 무효화 사슬 · 숨은 정보 · 봇 장면 · 200판 규격.
import fs from 'fs';
import ek from '../games/exploding-kittens/exploding-kittens.js';
import { makeRng } from '../sdk/core/rng.js';
import { contractCheck } from '../sdk/core/runner.js';
import { test, assert, eq, throws, report } from './harness.mjs';
const CH = JSON.parse(fs.readFileSync(new URL('../sdk/data/characters.json', import.meta.url), 'utf8')).characters;
const entry = JSON.parse(fs.readFileSync(new URL('../games/index.json', import.meta.url), 'utf8')).games.find(g => g.id === 'exploding-kittens');
const { TYPES, fullDeck, typeOf, profileOf } = ek._t;
const G = '폭발 고양이';
const P = n => Array.from({ length: n }, (_, i) => ({ seat: i, human: i === 0, characterId: null }));
const T = (o = {}) => ({ skill: 7, aggression: 5, risk: 5, patience: 5, bluff: 3, targetMode: 'none', ...o });
const fresh = (n = 3, seed = 1) => ek.newGame({ players: P(n), rng: makeRng(seed) });
const rng = makeRng(5);
const hasType = (hand, t) => hand.some(id => typeOf(id) === t);
// 손패를 원하는 카드로 바꿔 끼운다(덱·버림에서 가져와 카드 수를 지킨다)
function give(s, seat, ids) {
  for (const id of ids) {
    for (const zone of [s.deck, s.discard, s.removed, ...s.players.map(p => p.hand)]) { const i = zone.indexOf(id); if (i >= 0) zone.splice(i, 1); }
    s.players[seat].hand.push(id);
  }
}
function toDiscard(s, seat) { s.discard.push(...s.players[seat].hand.splice(0)); }
function deckTop(s, ids) { for (const id of ids.slice().reverse()) { for (const zone of [s.deck, s.discard, ...s.players.map(p => p.hand)]) { const i = zone.indexOf(id); if (i >= 0) zone.splice(i, 1); } s.deck.unshift(id); } }

await test(G, '카드 56장 · 종류별 장수가 v0.8 패키지와 같다', () => {
  eq(fullDeck().length, 56);
  eq(Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [k, v.count])), { exploding_kitten: 4, defuse: 6, attack: 4, skip: 4, shuffle: 4, see_future: 5, nope: 5, favor: 4, taco_cat: 4, watermelon_cat: 4, potato_cat: 4, rainbow_cat: 4, beard_cat: 4 });
});
await test(G, '규격 검사 2~4인 200판 (오류·불법 수 0, 시드 재현, JSON 상태, 목록·테마 일치)', () => { const r = contractCheck(ek, entry, CH, { games: 200 }); assert(r.ok, r.problems.join(' / ')); });
await test(G, '준비: 각자 해체 1장 + 7장, 덱에 폭탄 (인원-1)장 + 해체 2장', () => {
  for (const n of [2, 3, 4]) {
    const s = fresh(n);
    s.players.forEach(p => { eq(p.hand.length, 8); assert(hasType(p.hand, 'defuse'), '해체 없음'); });
    eq(s.deck.filter(id => typeOf(id) === 'exploding_kitten').length, n - 1, `${n}인 폭탄`);
    eq(s.deck.filter(id => typeOf(id) === 'defuse').length, 2, `${n}인 덱 해체`);
    eq(s.deck.length + s.removed.length + n * 8, 56);
  }
});
await test(G, '뽑기: 안전한 카드는 손으로, 폭탄은 해체 → 원하는 위치에 몰래 넣기 → 차례 넘김', () => {
  const s = fresh(3), seat = s.current;
  deckTop(s, [s.deck.find(id => typeOf(id) === 'exploding_kitten')]);
  ek.applyMove(s, { t: 'draw' }, rng);
  eq(s.phase, 'insert'); eq(ek.currentSeat(s), seat);
  eq(ek.legalMoves(s).length, s.deck.length + 1, '넣을 자리 = 덱 장수 + 1');
  ek.applyMove(s, { t: 'insert', pos: 0 }, rng);
  eq(typeOf(s.deck[0]), 'exploding_kitten'); assert(s.current !== seat, '차례가 넘어가야 함');
  eq(s.memory[seat][0], 'exploding_kitten', '넣은 사람만 위치를 안다');
  assert(s.memory.every((m, i) => i === seat || !m.length), '다른 사람 기억은 지워짐');
});
await test(G, '해체가 없으면 폭발 → 탈락, 마지막 1명이 승리(순위는 늦게 탈락한 순)', () => {
  const s = fresh(2), seat = s.current, other = 1 - seat;
  s.players[seat].hand = s.players[seat].hand.filter(id => { if (typeOf(id) === 'defuse') { s.removed.push(id); return false; } return true; });
  deckTop(s, [s.deck.find(id => typeOf(id) === 'exploding_kitten')]);
  ek.applyMove(s, { t: 'draw' }, rng);
  assert(ek.isOver(s), '끝나야 함'); eq(s.winner, other);
  eq(ek.result(s).ranking.map(r => [r.seat, r.rank]), [[other, 1], [seat, 2]]);
});
await test(G, '공격: 다음 사람이 2턴, 공격받은 상태에서 다시 공격하면 남은 턴 + 2', () => {
  const s = fresh(3), a = s.current;
  give(s, a, ['attack_01']);
  ek.applyMove(s, { t: 'play', type: 'attack' }, rng);
  eq(s.phase, 'react');
  while (s.phase === 'react') ek.applyMove(s, { t: 'react', nope: false }, rng);
  const b = s.current; assert(b !== a); eq(s.turnsLeft, 2);
  give(s, b, ['attack_02']);
  ek.applyMove(s, { t: 'play', type: 'attack' }, rng);
  while (s.phase === 'react') ek.applyMove(s, { t: 'react', nope: false }, rng);
  eq(s.turnsLeft, 4, '2 + 2');
});
await test(G, '무효화 사슬: 모두가 차례로 대응 기회, 짝수 번이면 다시 발동 · 홀수 번이면 취소', () => {
  const s = fresh(3), a = s.current, b = (a + 1) % 3, c = (a + 2) % 3;
  give(s, a, ['skip_01', 'nope_04']); give(s, b, ['nope_01']); give(s, c, ['nope_02']);
  ek.applyMove(s, { t: 'play', type: 'skip' }, rng);
  eq(ek.currentSeat(s), b, '다음 사람부터 대응');
  ek.applyMove(s, { t: 'react', nope: true }, rng);      // b 무효화(1)
  eq(ek.currentSeat(s), c);
  ek.applyMove(s, { t: 'react', nope: true }, rng);      // c 재무효화(2)
  ek.applyMove(s, { t: 'react', nope: false }, rng);     // a 통과
  ek.applyMove(s, { t: 'react', nope: false }, rng);     // b 통과
  eq(s.phase, 'react', '세 명 모두 통과해야 판정');
  ek.applyMove(s, { t: 'react', nope: false }, rng);     // c 통과 → 판정: 2번 = 발동
  assert(s.current !== a, '건너뛰기가 발동해 차례가 넘어감');
  const s2 = fresh(3), a2 = s2.current, b2 = (a2 + 1) % 3;
  give(s2, a2, ['skip_02']); give(s2, b2, ['nope_03']);
  ek.applyMove(s2, { t: 'play', type: 'skip' }, rng);
  ek.applyMove(s2, { t: 'react', nope: true }, rng);
  while (s2.phase === 'react') ek.applyMove(s2, { t: 'react', nope: false }, rng);
  eq(s2.current, a2, '1번 무효화면 취소 → 같은 사람 차례 계속'); eq(s2.phase, 'turn');
});
await test(G, '조합: 2장 = 무작위 1장, 3장 = 이름 요청(없으면 빈손) · 부탁 = 상대가 골라 줌', () => {
  const s = fresh(2), a = s.current, b = 1 - a;
  give(s, a, ['taco_cat_01', 'taco_cat_02', 'taco_cat_03']); give(s, b, ['defuse_06']);
  const nb = s.players[b].hand.length;
  ek.applyMove(s, { t: 'combo', type: 'taco_cat', n: 3, target: b, wanted: 'defuse' }, rng);
  while (s.phase === 'react') ek.applyMove(s, { t: 'react', nope: false }, rng);
  eq(s.players[b].hand.length, nb - 1); assert(s.ev.some(e => e.k === 'steal' && typeOf(e.id) === 'defuse'), '해체를 가져와야 함');
  give(s, a, ['favor_01']);
  ek.applyMove(s, { t: 'play', type: 'favor', target: b }, rng);
  while (s.phase === 'react') ek.applyMove(s, { t: 'react', nope: false }, rng);
  eq(s.phase, 'gift'); eq(ek.currentSeat(s), b, '받는 쪽이 아니라 주는 쪽이 고른다');
  const t = typeOf(s.players[b].hand[0]);
  ek.applyMove(s, { t: 'give', type: t }, rng);
  eq(s.phase, 'turn'); eq(s.current, a);
  throws(() => ek.applyMove(s, { t: 'combo', type: 'nope', n: 2, target: b }, rng), /규칙/, '없는 카드 조합');
});
await test(G, '미래 보기: 본 사람만 기억 · 섞으면 모두의 기억이 지워진다', () => {
  const s = fresh(3), a = s.current;
  give(s, a, ['see_future_01', 'shuffle_01']);
  ek.applyMove(s, { t: 'play', type: 'see_future' }, rng);
  while (s.phase === 'react') ek.applyMove(s, { t: 'react', nope: false }, rng);
  eq(s.phase, 'peek'); eq(s.memory[a], s.deck.slice(0, 3).map(typeOf));
  assert(s.memory.every((m, i) => i === a || !m.length));
  ek.applyMove(s, { t: 'peekDone' }, rng);
  ek.applyMove(s, { t: 'play', type: 'shuffle' }, rng);
  while (s.phase === 'react') ek.applyMove(s, { t: 'react', nope: false }, rng);
  assert(s.memory.every(m => !m.length), '섞은 뒤 기억 없음');
});
await test(G, '봇 장면: 맨 위가 폭탄인 걸 알면 건너뛰기/공격으로 피한다', () => {
  let dodged = 0;
  for (let k = 0; k < 30; k++) {
    const s = fresh(3, 100 + k), a = s.current;
    give(s, a, ['skip_03']); deckTop(s, [s.deck.find(id => typeOf(id) === 'exploding_kitten')]); s.memory[a] = ['exploding_kitten'];
    const m = ek.botChoose(s, T(), makeRng(k), { seat: a }).move;
    if (m.t === 'play' && ['skip', 'attack', 'shuffle'].includes(m.type)) dodged++;
  }
  eq(dodged, 30, '알고도 뽑음');
});
await test(G, '봇 장면: 맨 위가 안전한 걸 알면 그냥 뽑고, 부탁받으면 해체·무효화는 안 준다', () => {
  const s = fresh(3, 9), a = s.current;
  s.memory[a] = [typeOf(s.deck[0]) === 'exploding_kitten' ? null : typeOf(s.deck[0])];
  if (s.memory[a][0]) eq(ek.botChoose(s, T({ aggression: 2 }), makeRng(1), { seat: a }).move.t, 'draw');
  const b = (a + 1) % 3;
  s.players[b].hand.forEach(id => s.discard.push(id)); s.players[b].hand = [];
  give(s, b, ['defuse_05', 'nope_05', 'potato_cat_01']);
  s.gift = { from: b, to: a }; s.phase = 'gift';
  eq(ek.botChoose(s, T(), makeRng(1), { seat: b }).move, { t: 'give', type: 'potato_cat' });
});
await test(G, '봇은 남의 손패·덱 순서를 보지 않는다(본 카드 기억 + 공개 정보만으로 같은 결정)', () => {
  // 덱 순서를 바꾸고(봇이 모르는 정보) 같은 rng 시드로 고르면 결정이 같아야 한다
  for (let k = 0; k < 40; k++) {
    const s = fresh(4, 300 + k), a = s.current, s2 = JSON.parse(JSON.stringify(s));
    s2.deck = makeRng(k).shuffle(s2.deck);
    for (let i = 0; i < 4; i++) if (i !== a) s2.players[i].hand = makeRng(k + i).shuffle(s2.players[i].hand);
    eq(ek.botChoose(s, T(), makeRng(k), { seat: a }).move, ek.botChoose(s2, T(), makeRng(k), { seat: a }).move, `시드 ${k}`);
  }
});
await test(G, '성향: 실력 낮은 캐릭터는 쉬움 두뇌, 위험 성향이 높을수록 덜 조심', () => {
  assert(profileOf({ skill: 2 }).easy && !profileOf({ skill: 7 }).easy);
  assert(profileOf({ risk: 9 }).risk < profileOf({ risk: 2 }).risk);
});
process.exit(report('폭발 고양이 테스트') ? 1 : 0);
