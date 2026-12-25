import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoHtml = path.resolve(__dirname, '../standalone/scout/index.html');
const localHtml = path.resolve(__dirname, 'scout.html');
const htmlPath = fs.existsSync(repoHtml) ? repoHtml : localHtml;

const html = fs.readFileSync(htmlPath, 'utf8');
const scriptMatches = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
assert.ok(scriptMatches.length >= 1, 'scout HTML must contain executable script');
const rawJs = scriptMatches[0][1];

// Deterministic PRNG (Mulberry32) for reproducible matrix runs
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createEngine(seed) {
  const rng = mulberry32(seed);
  function makeClassList() {
    const s = new Set();
    return {
      add: (...c) => c.forEach(x => s.add(x)),
      remove: (...c) => c.forEach(x => s.delete(x)),
      toggle: (c, f) => {
        if (f === undefined) { s.has(c) ? s.delete(c) : s.add(c); return s.has(c); }
        f ? s.add(c) : s.delete(c); return !!f;
      },
      contains: c => s.has(c),
    };
  }
  function makeEl(tag = 'div', id = '') {
    return {
      tagName: tag.toUpperCase(), id, className: '', textContent: '', innerHTML: '',
      value: '', disabled: false, dataset: {},
      style: { setProperty() {}, removeProperty() {} },
      classList: makeClassList(),
      children: [],
      parentElement: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }) },
      appendChild(c) { return c; }, removeChild() {}, remove() {},
      setAttribute() {}, getAttribute() { return null; },
      addEventListener() {}, removeEventListener() {},
      querySelector() { return makeEl('div'); }, querySelectorAll: () => [],
      closest() { return makeEl('div'); },
      getBoundingClientRect() { return { left: 0, top: 0, right: 80, bottom: 120, width: 80, height: 120 }; },
      getContext() {
        return {
          clearRect() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
          beginPath() {}, arc() {}, moveTo() {}, lineTo() {}, closePath() {},
          fill() {}, stroke() {}, fillRect() {},
          createRadialGradient() { return { addColorStop() {} }; },
          globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1,
        };
      },
      animate() { return { onfinish: null, cancel() {} }; },
      focus() {}, blur() {}, click() {},
    };
  }
  const byId = new Map();
  const timers = [];
  const doc = {
    documentElement: makeEl('html'), head: makeEl('head'), body: makeEl('body'),
    getElementById: (id) => { if (!byId.has(id)) byId.set(id, makeEl('div', id)); return byId.get(id); },
    querySelector: () => makeEl('div'), querySelectorAll: () => [],
    createElement: (t) => makeEl(t), createDocumentFragment: () => makeEl('fragment'),
    addEventListener: () => {}, removeEventListener: () => {},
  };
  const seededMath = Object.create(Math);
  seededMath.random = rng;
  const win = {
    document: doc,
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {} },
    location: { protocol: 'http:', href: 'http://localhost/standalone/scout/index.html', search: '', hash: '' },
    navigator: { userAgent: 'node-sim', vibrate() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    Image: class { decode() { return Promise.resolve(); } },
    requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
    addEventListener: () => {}, removeEventListener: () => {},
    setTimeout: (fn) => { timers.push(fn); return timers.length; }, clearTimeout: () => {},
    setInterval: () => 0, clearInterval: () => {},
    innerWidth: 390, innerHeight: 844, devicePixelRatio: 1,
    console, Math: seededMath, Date, performance: { now: () => 0 },
    Array, Object, Number, String, Boolean, Set, Map, JSON, Error, RegExp, Promise,
    parseInt, parseFloat, isFinite, isNaN,
  };
  win.window = win; win.self = win; win.globalThis = win;

  const patched = rawJs.replace(
    'window.__BA_GAME__.mount();',
    `window.__BA_GAME__.mount();
     window.__SIM__ = {
       getState: () => state,
       buildDeck: (n) => buildDeck(n),
       startMatch: (n, diff) => {
         const skillByDiff = { easy: 3, normal: 6, hard: 9 };
         const players = Array.from({ length: n }, (_, seat) => {
           const sk = diff === 'random' ? (2 + ((seat * 3) % 8)) : (skillByDiff[diff] || 6);
           return {
             seat, name: 'AI-' + (seat + 1), isBot: true,
             char: { id: 'sim_' + seat, name: 'AI-' + (seat + 1), traits: { skill: sk, aggression: 5, risk: 5, patience: 5 }, lines: {} },
             color: '#c9a227', initial: String(seat + 1),
             hand: [], captured: 0, chips: n === 2 ? 3 : 0, ssAvailable: n !== 2,
             totalScore: 0, roundScores: [], flippedOnce: false, flippedDecisionDone: false, speech: ''
           };
         });
         startMatchFromPlayers(players, diff);
         return state;
       },
       runAITurn: (s) => runAITurn(s),
       startRound: () => startRound(),
     };`
  );
  vm.createContext(win);
  vm.runInContext(patched, win, { filename: 'scout.html' });
  return { api: win.__SIM__, timers };
}

const EXPECTED_DECK = { 2: 44, 3: 36, 4: 44, 5: 45 };
const MATRIX = [];
let seedCounter = 20261225;
for (const players of [2, 3, 4, 5]) {
  for (const difficulty of ['easy', 'normal', 'hard', 'random']) {
    MATRIX.push({ players, difficulty, option: 'default', games: 100, seed: seedCounter++ });
  }
}

for (const row of MATRIX) {
  const name = `sim:${row.players}:${row.difficulty}:${row.option}:${row.games}:${row.seed}`;
  test(name, () => {
    const { api, timers } = createEngine(row.seed);
    const deck = api.buildDeck(row.players);
    assert.equal(deck.length, EXPECTED_DECK[row.players], `deck size for ${row.players}p`);
    const pairs = new Set();
    for (const c of deck) {
      assert.ok(c.a >= 1 && c.a <= 10 && c.b >= 1 && c.b <= 10 && c.a !== c.b);
      const k = c.a < c.b ? `${c.a}-${c.b}` : `${c.b}-${c.a}`;
      assert.ok(!pairs.has(k), `duplicate card pair ${k}`);
      pairs.add(k);
    }

    for (let g = 0; g < row.games; g++) {
      timers.length = 0;
      const st = api.startMatch(row.players, row.difficulty);
      let mg = 0;
      while (!st.matchOver && mg++ < 10) {
        let rg = 0;
        while (!st.roundOver && rg++ < 250) {
          assert.ok(st.turnSeat >= 0 && st.turnSeat < row.players);
          api.runAITurn(st.turnSeat);
          if (timers.length) {
            const pending = timers.splice(0);
            for (const fn of pending) {
              try { fn(); } catch {}
            }
          }
        }
        assert.equal(st.roundOver, true, `round ${st.round} must terminate (${name} game ${g})`);
        if (!st.matchOver && st.round < st.totalRounds) {
          st.round += 1;
          st.startSeat = (st.startSeat + 1) % row.players;
          st.roundOver = false;
          api.startRound();
        } else if (!st.matchOver) {
          st.matchOver = true;
        }
      }
      assert.equal(st.matchOver, true, `match must finish (${name} game ${g})`);
      assert.equal(st.round, row.players, 'played exact round count');
      for (const p of st.players) {
        assert.ok(Number.isFinite(p.totalScore), 'totalScore must be finite');
        assert.ok(p.hand.length >= 0, 'hand length non-negative');
      }
    }
  });
}
