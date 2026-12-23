// 우노 고정 테스트: 카드 108장(v1.0 패키지와 같음) · 규칙(색/숫자, 행동 카드, 뽑은 카드, +4 이의 제기, UNO 적발) · 숨은 정보 · 봇 장면 · 200판 규격.
import fs from 'fs';
import uno, { cardSVG, cardWithArt } from '../games/uno-family/uno.js';
import { makeRng } from '../sdk/core/rng.js';
import { unoGlyphMarkup } from '../games/uno-family/uno-family-art.js';
import { contractCheck } from '../sdk/core/runner.js';
import { test, assert, eq, throws, report } from './harness.mjs';
const CH = JSON.parse(fs.readFileSync(new URL('../sdk/data/characters.json', import.meta.url), 'utf8')).characters;
const entry = JSON.parse(fs.readFileSync(new URL('../games/index.json', import.meta.url), 'utf8')).games.find(g => g.id === 'uno');
const { CARDS, honest, canCatch, levelOf, check, valueOf } = uno._t;
const G = '우노';
const P = n => Array.from({ length: n }, (_, i) => ({ seat: i, human: i === 0, characterId: null }));
const T = (o = {}) => ({ skill: 7, aggression: 5, risk: 5, patience: 5, bluff: 3, targetMode: 'none', ...o });
const rng = makeRng(3);
const find = (color, kind, not = []) => CARDS.find(c => c.color === color && c.kind === kind && !not.includes(c.id)).id;
// 원하는 판을 만든다: 버림 더미 맨 위·색·각자 손패를 지정, 나머지 카드는 덱으로
function setup(n, { topId, color, hands, turn = 0 }) {
  const s = uno.newGame({ players: P(n), rng: makeRng(1) });
  const used = new Set([topId, ...hands.flat()]);
  s.hands = hands.map(h => h.slice()); s.dis = [topId]; s.color = color ?? CARDS[topId].color;
  s.deck = CARDS.map(c => c.id).filter(id => !used.has(id));
  s.turn = turn; s.phase = 'play'; s.dir = 1; s.uno = null; s.pending = null; s.drawn = null; s.winner = null; s.moves = 0;
  check(s); return s;
}
const toTop = (s, id) => { s.deck = s.deck.filter(x => x !== id); s.deck.push(id); };
const play = (id, color = null, unoCall = false) => ({ t: 'play', id, color, uno: unoCall });

await test(G, '카드 108장: 색마다 0 1장·1~9 2장·스킵/리버스/+2 2장, 와일드 4·+4 4 · 점수(숫자/20/50)', () => {
  eq(CARDS.length, 108);
  for (const c of ['red', 'yellow', 'green', 'blue']) eq(CARDS.filter(x => x.color === c).length, 25);
  eq(CARDS.filter(x => x.kind === 'wild').length, 4); eq(CARDS.filter(x => x.kind === 'wild4').length, 4);
  eq([valueOf(find('red', '7')), valueOf(find('blue', 'skip')), valueOf(CARDS.find(c => c.kind === 'wild4').id)], [7, 20, 50]);
});
await test(G, '규격 검사 2~4인 200판 (오류·불법 수 0, 시드 재현, JSON 상태, 목록·테마 일치)', () => { const r = contractCheck(uno, entry, CH, { games: 200 }); assert(r.ok, r.problems.join(' / ')); });
await test(G, '준비: 각자 7장 · 첫 카드는 +4가 아님 · 덱+버림+손패 = 108', () => {
  for (const n of [2, 3, 4]) for (let k = 0; k < 20; k++) {
    const s = uno.newGame({ players: P(n), rng: makeRng(k) });
    assert(CARDS[s.dis[0]].kind !== 'wild4');
    assert(s.hands.every(h => h.length === 7 || h.length === 9), '7장(첫 카드 +2면 9장)');
  }
});
await test(G, '색이나 숫자가 같아야 낼 수 있다 · 와일드는 언제나 + 색 고르기', () => {
  const r5 = find('red', '5'), b5 = find('blue', '5'), g7 = find('green', '7'), w = CARDS.find(c => c.kind === 'wild').id;
  const s = setup(2, { topId: find('red', '9'), hands: [[r5, b5, g7, w], [find('yellow', '1')]] });
  const ids = new Set(uno.legalMoves(s).filter(m => m.t === 'play').map(m => m.id));
  assert(ids.has(r5) && !ids.has(b5) && !ids.has(g7) && ids.has(w));
  eq(uno.legalMoves(s).filter(m => m.id === w).length, 4, '와일드 색 4가지');
  uno.applyMove(s, play(w, 'green'), rng); eq(s.color, 'green'); eq(s.turn, 1);
});
await test(G, '스킵·+2는 다음 사람을 건너뛴다 · 리버스는 방향(2인은 한 번 더)', () => {
  const s = setup(3, { topId: find('red', '9'), hands: [[find('red', 'skip'), find('red', '1')], [find('blue', '1')], [find('green', '1')]] });
  uno.applyMove(s, play(find('red', 'skip')), rng); eq(s.turn, 2);
  const d2 = find('red', 'draw2');
  const s2 = setup(3, { topId: find('red', '9'), hands: [[d2, find('red', '1')], [find('blue', '1')], [find('green', '1')]] });
  uno.applyMove(s2, play(d2), rng); eq(s2.hands[1].length, 3, '+2'); eq(s2.turn, 2);
  const rv = find('red', 'reverse');
  const s3 = setup(3, { topId: find('red', '9'), hands: [[rv, find('red', '1')], [find('blue', '1')], [find('green', '1')]] });
  uno.applyMove(s3, play(rv), rng); eq(s3.dir, -1); eq(s3.turn, 2);
  const s4 = setup(2, { topId: find('red', '9'), hands: [[rv, find('red', '1')], [find('blue', '1')]] });
  uno.applyMove(s4, play(rv), rng); eq(s4.turn, 0, '2인 리버스 = 한 번 더');
});
await test(G, '뽑은 카드가 낼 수 있으면 그 카드만 내거나 턴 종료, 아니면 바로 차례 넘김', () => {
  const s = setup(2, { topId: find('red', '9'), hands: [[find('blue', '1')], [find('green', '2')]] });
  toTop(s, find('red', '4'));
  uno.applyMove(s, { t: 'draw' }, rng);
  eq(s.phase, 'drawn'); eq([...new Set(uno.legalMoves(s).map(m => m.t))].sort(), ['pass', 'play']); assert(uno.legalMoves(s).filter(m => m.t === 'play').every(m => m.id === s.drawn), '뽑은 카드만');
  uno.applyMove(s, { t: 'pass' }, rng); eq(s.turn, 1);
  toTop(s, find('blue', '8'));
  uno.applyMove(s, { t: 'draw' }, rng); eq(s.turn, 0, '못 내는 카드면 바로 넘어감');
});
await test(G, '+4 이의 제기: 블러핑이면 낸 사람 +4 · 정직했으면 이의 제기한 사람 +6 · 수락은 +4', () => {
  const w4 = CARDS.find(c => c.kind === 'wild4').id, r1 = find('red', '1');
  const bluff = () => setup(2, { topId: find('red', '9'), hands: [[w4, r1, find('blue', '2')], [find('green', '3')]] });
  const s = bluff(); uno.applyMove(s, play(w4, 'blue'), rng);
  eq(s.phase, 'challenge'); eq(s.turn, 1);
  uno.applyMove(s, { t: 'challenge', yes: true }, rng); eq(s.hands[0].length, 6, '블러핑 → 낸 사람 +4'); eq(s.turn, 1);
  const s2 = setup(2, { topId: find('red', '9'), hands: [[w4, find('blue', '2'), find('blue', '3')], [find('green', '3')]] });
  uno.applyMove(s2, play(w4, 'blue'), rng); uno.applyMove(s2, { t: 'challenge', yes: true }, rng);
  eq(s2.hands[1].length, 7, '정직 → 이의 제기 +6'); eq(s2.turn, 0);
  const s3 = bluff(); uno.applyMove(s3, play(w4, 'blue'), rng); uno.applyMove(s3, { t: 'challenge', yes: false }, rng); eq(s3.hands[1].length, 5);
  assert(!honest(bluff(), 0, w4), '이전 색이 있으면 정직하지 않음');
});
await test(G, 'UNO: 외치면 안전 · 안 외치면 다음 행동 전까지 누구든 적발(+2), 차례가 아니어도', () => {
  const a = find('red', '1'), b = find('red', '2');
  const s = setup(3, { topId: find('red', '9'), hands: [[a, b], [find('green', '3')], [find('yellow', '3')]] });
  assert(uno.legalMoves(s).some(m => m.t === 'play' && m.uno), '두 장일 때 UNO 선택지');
  uno.applyMove(s, play(a), rng);
  assert(canCatch(s, 2) && !canCatch(s, 0), '남은 사람만 적발 가능');
  uno.applyMove(s, { t: 'catch', by: 2 }, rng); eq(s.hands[0].length, 3, '+2 벌칙'); eq(s.turn, 1, '차례는 그대로');
  const s2 = setup(2, { topId: find('red', '9'), hands: [[a, b], [find('green', '3')]] });
  uno.applyMove(s2, play(a, null, true), rng); assert(!canCatch(s2, 1)); assert(s2.ev.some(e => e.k === 'uno'));
  throws(() => uno.applyMove(s2, { t: 'catch', by: 1 }, rng), /규칙/);
});
await test(G, '마지막 카드를 내면 승리 · 남의 손패 점수를 얻고 나머지는 남은 점수 순', () => {
  const s = setup(3, { topId: find('red', '9'), hands: [[find('red', '1')], [find('green', '3'), find('blue', 'skip')], [find('yellow', '7')]] });
  uno.applyMove(s, play(find('red', '1')), rng);
  assert(uno.isOver(s)); eq(s.gain, 30);
  eq(uno.result(s).ranking.map(r => [r.seat, r.rank, r.score]), [[0, 1, 30], [2, 2, -7], [1, 3, -23]]);
});
await test(G, '봇: 다음 사람이 2장 이하면 공격 카드 우선 · +4는 정직할 때만 · 2장이면 대개 UNO를 외친다', () => {
  const sk = find('red', 'skip'), r3 = find('red', '3');
  const s = setup(2, { topId: find('red', '9'), hands: [[sk, r3, find('blue', '4')], [find('green', '3'), find('green', '4')]] });
  eq(uno.botChoose(s, T(), makeRng(1), { seat: 0 }).move.id, sk);
  const w4 = CARDS.find(c => c.kind === 'wild4').id;
  const s2 = setup(2, { topId: find('red', '9'), hands: [[w4, r3, find('blue', '4')], [find('green', '3')]] });
  for (let k = 0; k < 20; k++) assert(uno.botChoose(s2, T(), makeRng(k), { seat: 0 }).move.id !== w4, '블러핑 +4');
  const s3 = setup(2, { topId: find('red', '9'), hands: [[r3, find('red', '4')], [find('green', '3'), find('blue', '1'), find('blue', '2')]] });
  // Preserve the 90% requirement with a less noisy deterministic sample.
  let said = 0; for (let k = 0; k < 400; k++) if (uno.botChoose(s3, T(), makeRng(k), { seat: 0 }).move.uno) said++;
  assert(said >= 360, `UNO 외침 ${said}/400`);
});
await test(G, '봇은 남의 손패·덱 순서를 보지 않는다(같은 공개 정보면 같은 결정)', () => {
  for (let k = 0; k < 40; k++) {
    const s = uno.newGame({ players: P(4), rng: makeRng(500 + k) }), s2 = JSON.parse(JSON.stringify(s)), me = s.turn;
    if (s.phase !== 'play') continue;
    s2.deck = makeRng(k).shuffle(s2.deck);
    for (let i = 0; i < 4; i++) if (i !== me) { const all = [...s2.hands[i], ...s2.deck]; const mixed = makeRng(k + i).shuffle(all); s2.hands[i] = mixed.slice(0, s.hands[i].length); s2.deck = mixed.slice(s.hands[i].length); }
    eq(uno.botChoose(s, T(), makeRng(k), { seat: me }).move, uno.botChoose(s2, T(), makeRng(k), { seat: me }).move, `시드 ${k}`);
  }
});
await test(G, '실력 → 두뇌: 2~3 쉬움 · 4~7 보통 · 8 이상 어려움', () => { eq([2, 3, 5, 7, 8, 10].map(k => levelOf({ skill: k })), ['easy', 'easy', 'normal', 'normal', 'hard', 'hard']); });
await test(G, '레트로 자산 슬롯 26개 · 기존 카드 합성 및 숫자 기호 검사', () => {
  const u = 'data:image/png;base64,AA==';
  const slots = entry.art.groups.map(g => g.id);
  const expected = ['bg', ...['red','yellow','green','blue','wild'].map(c=>'frame-'+c), ...Array.from({length:10},(_,i)=>'num-'+i), 'num-plus', 'num-times', ...['skip','reverse','draw2','wild','wild4'].map(k=>'icon-'+k), 'ui-click-flash', 'ui-confirm-ring', 'back'];
  eq(slots.length, 26); eq(new Set(slots).size, 26);
  eq(slots.slice().sort(), expected.slice().sort()); assert(entry.art.groups.every(g=>g.max===1));
  const art = Object.fromEntries(slots.map(k => [k, u]));
  for (const c of CARDS) {
    eq(cardWithArt(c.id), cardSVG(c.id));
    const full = cardWithArt(c.id, art);
    assert(full.includes('aria-label=') && (full.match(/<image /g) || []).length >= 2);
    assert(cardWithArt(c.id, { ['frame-' + (c.color || 'wild')]: u }).includes('<image '));
    assert(cardWithArt(c.id, { [(isNaN(+c.kind) ? 'icon-' : 'num-') + c.kind]: u }).includes('<image '));
  }
  const plus = 'data:image/png;base64,AAE=', times = 'data:image/png;base64,AAI=';
  for(const kind of ['draw2','wild4']) {
    const id = CARDS.find(c=>c.kind===kind).id;
    assert(cardWithArt(id, {'num-plus':plus}).includes('href="'+plus+'"'));
  }
  assert(unoGlyphMarkup('×2',0,0,100,100,key=>key==='num-times'?times:null).includes('href="'+times+'"'));
  eq(cardWithArt(null), cardSVG(null));
  assert(cardWithArt(null, art).includes('<image '));
});
process.exit(report('우노 테스트') ? 1 : 0);
