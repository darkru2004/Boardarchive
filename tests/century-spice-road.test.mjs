import assert from 'node:assert/strict';
import csr, {
  meta,
  buildMerchantDeck,
  buildPointDeck,
  buildStarterPair,
  newGame,
  currentSeat,
  isOver,
  legalMoves,
  applyMove,
  botChoose,
  result,
  playerScore,
  totalSpices,
  maxTradeTimes,
  applyUpgradePlan
} from '../games/century-spice-road/century-spice-road.js';

function makeSeededRng(seed = 123) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

test('default export matches Boardarchive SDK 1.0 contract', () => {
  for (const key of ['meta', 'newGame', 'currentSeat', 'isOver', 'legalMoves', 'applyMove', 'botChoose', 'result', 'viewFor', 'mount']) {
    assert.ok(key in csr, `missing export: ${key}`);
  }
  assert.equal(meta.id, 'century-spice-road');
  assert.equal(meta.players.min, 2);
  assert.equal(meta.players.max, 5);
});

test('deck counts match Century: Spice Road base game', () => {
  assert.equal(buildMerchantDeck().length, 43);
  assert.equal(buildPointDeck().length, 36);
  assert.equal(buildStarterPair(0).length, 2);
});

test('2-5 player setup, starting spices, and end-game card counts', () => {
  for (const [n, target] of [[2, 6], [3, 6], [4, 5], [5, 5]]) {
    const players = Array.from({ length: n }, (_, i) => ({ name: `P${i}`, isBot: i > 0 }));
    const s = newGame({ players, rng: makeSeededRng(50 + n) });
    assert.equal(s.targetCards, target);
    assert.equal(s.goldCoins, n * 2);
    assert.equal(s.silverCoins, n * 2);
    assert.equal(s.market.length, 6);
    assert.equal(s.pointMarket.length, 5);
    assert.equal(s.players[0].spices.y, 3);
    assert.equal(s.players[1].spices.y, 4);
    if (n >= 4) {
      assert.equal(s.players[3].spices.y, 3);
      assert.equal(s.players[3].spices.r, 1);
    }
  }
});

test('state is strictly JSON-serializable', () => {
  const s = newGame({ players: [{ name: 'A' }, { name: 'B' }, { name: 'C' }], rng: makeSeededRng(9) });
  const copy = JSON.parse(JSON.stringify(s));
  assert.equal(copy.market.length, 6);
  assert.equal(copy.pointMarket.length, 5);
});

test('upgrade plan and repeatable trade math work accurately', () => {
  const sp = { y: 4, r: 1, g: 0, b: 0 };
  const up = applyUpgradePlan(sp, ['y', 'r']);
  assert.deepEqual(up, { y: 3, r: 1, g: 1, b: 0 });
  assert.equal(maxTradeTimes({ y: 5, r: 2, g: 0, b: 0 }, { y: 2 }), 2);
});

test('acquire market card places skip cubes and collects cubes on target card', () => {
  const s = newGame({ players: [{ name: 'A' }, { name: 'B' }], rng: makeSeededRng(7) });
  s.market[2].spices.g = 1;
  applyMove(s, { type: 'acquire', index: 2, pay: ['y', 'y'] });
  assert.equal(s.market[0].spices.y, 1);
  assert.equal(s.market[1].spices.y, 1);
  assert.equal(s.players[0].spices.y, 1);
  assert.equal(s.players[0].spices.g, 1);
  assert.equal(s.players[0].hand.length, 3);
});

test('claim point card grants gold then cascades silver to slot 0', () => {
  const s = newGame({ players: [{ name: 'A' }, { name: 'B' }], rng: makeSeededRng(11) });
  s.goldCoins = 1;
  s.silverCoins = 2;
  s.players[0].spices = { ...s.pointMarket[0].cost };
  applyMove(s, { type: 'claim', index: 0 });
  assert.equal(s.players[0].gold, 1);
  assert.equal(s.goldCoins, 0);
  // Next player claims slot 0 and should get silver!
  s.players[1].spices = { ...s.pointMarket[0].cost };
  applyMove(s, { type: 'claim', index: 0 });
  assert.equal(s.players[1].silver, 1);
  assert.equal(s.silverCoins, 1);
});

test('caravan overflow triggers discard_overflow phase until <= 10 cubes', () => {
  const s = newGame({ players: [{ name: 'A' }, { name: 'B' }], rng: makeSeededRng(3) });
  s.players[0].spices = { y: 9, r: 0, g: 0, b: 0 };
  applyMove(s, { type: 'play', cardId: 's0_p' }); // +2y -> 11 cubes
  assert.equal(s.phase, 'discard_overflow');
  assert.equal(currentSeat(s), 0);
  applyMove(s, { type: 'discard_cube', spice: 'y' });
  assert.equal(totalSpices(s.players[0].spices), 10);
  assert.equal(s.phase, 'action');
  assert.equal(currentSeat(s), 1);
});

test('full automated bot-vs-bot games finish cleanly for 2, 3, 4, and 5 players', () => {
  for (const n of [2, 3, 4, 5]) {
    const rng = makeSeededRng(2000 + n * 31);
    const players = Array.from({ length: n }, (_, i) => ({ name: `Bot${i}`, isBot: true }));
    const s = newGame({ players, rng });
    let steps = 0;
    while (!isOver(s) && steps < 2500) {
      const m = botChoose(s);
      assert.ok(m, `bot returned null at phase=${s.phase}`);
      applyMove(s, m);
      steps++;
    }
    assert.equal(isOver(s), true, `${n}p game did not finish in 2500 steps`);
    const res = result(s);
    assert.ok(res && res.ranks.length === n);
    assert.equal(res.winner, res.ranks[0].seat);
  }
});

console.log(`\nALL ${passed} TESTS PASSED`);
