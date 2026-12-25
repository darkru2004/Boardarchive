import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const repoPath = new URL('../standalone/scout/index.html', import.meta.url);
const localPath = new URL('./scout.html', import.meta.url);
const htmlPath = fs.existsSync(repoPath) ? repoPath : localPath;
const html = fs.readFileSync(htmlPath, 'utf8');
const match = html.match(/<script>([\s\S]*)<\/script>/);
assert.ok(match, 'scout.html must contain a <script> block');

function makeSandbox(hash = '#ba_network=1') {
  const noop = () => {};
  const els = new Map();
  const makeEl = (id = '') => {
    if (id && els.has(id)) return els.get(id);
    const el = {
      id,
      classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
      style: {},
      dataset: {},
      textContent: '',
      innerHTML: '',
      onclick: null,
      clientWidth: 390,
      setAttribute: noop,
      getAttribute: () => null,
      appendChild: noop,
      remove: noop,
      animate: () => ({ onfinish: null }),
      addEventListener: noop,
      querySelector: () => makeEl(),
      querySelectorAll: () => [],
      parentElement: { classList: { add: noop, remove: noop }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }) },
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
      getContext: () => ({ clearRect: noop, beginPath: noop, arc: noop, fill: noop }),
    };
    if (id) els.set(id, el);
    return el;
  };
  const sandbox = {
    console, Date, Math, Number, String, Boolean, Array, Object, Set, Map, WeakMap, Promise,
    setTimeout: (fn) => { const id = 1; return id; }, // don't auto-fire AI timers in deterministic unit test
    clearTimeout: noop,
    setInterval: () => 1,
    clearInterval: noop,
    requestAnimationFrame: noop,
    performance: { now: () => 0 },
    location: { hash, protocol: 'file:', href: `file:///scout/index.html${hash}` },
    navigator: { vibrate: noop },
    localStorage: { getItem: () => null, setItem: noop },
    matchMedia: () => ({ matches: false }),
    innerWidth: 390,
    innerHeight: 844,
    Image: class { decode() { return Promise.resolve(); } },
    document: {
      hidden: false,
      getElementById: (id) => makeEl(id),
      querySelector: () => makeEl(),
      querySelectorAll: () => [],
      createElement: () => makeEl(),
      addEventListener: noop,
    },
    window: null,
    __els: els,
  };
  sandbox.window = sandbox;
  sandbox.window.addEventListener = noop;
  sandbox.window.location = sandbox.location;
  sandbox.window.matchMedia = sandbox.matchMedia;
  vm.createContext(sandbox);
  vm.runInContext(match[1], sandbox, { filename: 'scout.html' });
  return sandbox;
}

const archivePlayers = [
  { seat: 0, characterId: 'levi', name: '리바이 방장', isBot: false, color: '#2b646f', initial: '리', standingUrl: 'data:image/webp;base64,AAAA', traits: { skill: 10 }, lines: { start: ['시작하지.'] } },
  { seat: 1, characterId: 'scarlet', name: '홍련 참가자', isBot: false, color: '#8f1722', initial: '홍', standingUrl: null, traits: { skill: 8 }, lines: { start: ['한 판 뜨자.'] } },
  { seat: 2, characterId: 'frieren', name: '프리렌 AI', isBot: true, color: '#3c4d9c', initial: '프', standingUrl: null, traits: { skill: 9 }, lines: { start: ['천천히 가자.'] } },
];

// Create independent Host & Guest runtimes
test('scout:V2.4 E2E multiplayer host/guest/masking/move/takeover/finish', () => {
  const hostBox = makeSandbox('#ba_network=1');
  const guestBox = makeSandbox('#ba_network=1');

  const hostApi = hostBox.window.BAStandaloneNetwork;
  const guestApi = guestBox.window.BAStandaloneNetwork;

  assert.equal(hostApi.version, 1);
  assert.equal(guestApi.version, 1);

  let hostMoveHandler = null;
  let guestViewHandler = null;
  let guestEndHandler = null;
  let finishPayload = null;
  const publishedViews = [];

  const hostNet = {
    role: 'host',
    isRemote: (s) => s === 1,
    on: () => () => {},
    onMove: (fn) => { hostMoveHandler = fn; return () => {}; },
    publish: (fullState) => {
      const maskedForGuest = hostApi.viewFor(fullState, 1);
      publishedViews.push(maskedForGuest);
      if (guestViewHandler) guestViewHandler(maskedForGuest);
    },
  };

  const hostInst = hostApi.mount({
    players: archivePlayers,
    seat: 0,
    net: hostNet,
    finish: (res) => { finishPayload = res; },
    onExit: () => {},
  });

  // Check #1: __BA_NET_HOST_STATE__ is live!
  const hs = hostBox.window.__BA_NET_HOST_STATE__;
  assert.ok(hs && Array.isArray(hs.players), '__BA_NET_HOST_STATE__ must be populated on host mount');
  assert.equal(hs.players.length, 3);
  assert.equal(hs.players[0].name, '리바이 방장', 'Archive player name applied verbatim');
  assert.equal(hs.players[0].standingUrl, 'data:image/webp;base64,AAAA', 'standingUrl applied verbatim');
  assert.equal(hs.players[1].isHuman, true, 'remote guest seat must be marked human');
  assert.equal(hs.players[2].isBot, true, 'AI seat must be marked bot');

  // Check #2: __BA_NET_APPLY_MOVE__ is live!
  assert.equal(typeof hostBox.window.__BA_NET_APPLY_MOVE__, 'function');

  // Mount Guest with initial masked view from Host
  const guestNet = {
    role: 'guest',
    view: hostApi.viewFor(hs, 1),
    on: (evt, fn) => {
      if (evt === 'view') guestViewHandler = fn;
      if (evt === 'end') guestEndHandler = fn;
      return () => {};
    },
    move: (mv) => {
      assert.ok(hostMoveHandler, 'host onMove must be registered');
      return hostMoveHandler(1, mv);
    },
  };
  const guestInst = guestApi.mount({
    players: archivePlayers,
    seat: 1,
    net: guestNet,
    finish: () => {},
    onExit: () => {},
  });

  // Check #3: Guest view masking (must ONLY see seat 1's hand!)
  const initView = guestNet.view;
  assert.equal(initView.players[0].hand.length, 0, 'guest must NOT see host hand');
  assert.equal(initView.players[1].hand.length, 12, 'guest MUST see own 12-card hand (3p)');
  assert.equal(initView.players[2].hand.length, 0, 'guest must NOT see AI hand');
  assert.ok(guestBox.__els.get('handRail').innerHTML.length > 0, 'guest UI handRail must be rendered');

  // Pin seat 0 for deterministic turn-order assertions (production games randomize startSeat)
  hs.startSeat = 0; hs.turnSeat = 0;
  // Out-of-turn move from Guest (seat 1) when it is seat 0's turn must be REJECTED
  assert.equal(hostMoveHandler(1, { type: 'show', startIdx: 0, endIdx: 0, revision: hs.revision }), false, 'out-of-turn rejected');

  // Host (seat 0) plays a legal single-card SHOW
  const beforeRev = hs.revision;
  const hostPlayed = hostBox.window.__BA_NET_APPLY_MOVE__(0, { type: 'show', startIdx: 0, endIdx: 0, revision: hs.revision });
  assert.equal(hostPlayed, true, 'host legal show succeeds');
  assert.ok(hs.revision > beforeRev, 'revision increments after host show');
  assert.equal(hs.turnSeat, 1, 'turn advances to guest seat 1');
  assert.ok(publishedViews.length >= 2, 'host publishes updated views');

  // Check #4: Guest sends a legal SCOUT move through guestNet.move -> Host applies -> publishes back!
  const scoutOk = guestNet.move({ type: 'scout', side: 'left', flipped: false, insertIdx: 0, isSS: false, revision: hs.revision });
  assert.equal(scoutOk, true, 'guest scout move accepted and applied by host');
  assert.equal(hs.players[1].hand.length, 13, 'guest hand grew to 13 after scouting');
  assert.equal(hs.players[0].chips, 1, 'host earned +1 scout chip');
  assert.equal(hs.turnSeat, 2, 'turn advances to AI seat 2');

  // Stale revision move must be rejected
  assert.equal(hostMoveHandler(2, { type: 'show', startIdx: 0, endIdx: 0, revision: 0 }), false, 'stale revision rejected');

  // Check #6: AI takeover via replacePlayer swaps disconnected guest cleanly
  hostInst.replacePlayer(1, { name: '대타 봇', characterId: 'edel', color: '#444444', initial: '대' });
  assert.equal(hs.players[1].isBot, true, 'replaced seat becomes AI');
  assert.equal(hs.players[1].name, '대타 봇');

  // Check #5: Match finish invokes finish({ ranking, summary }) with exact schema
  hs.round = hs.totalRounds;
  hs.turnSeat = 0;
  hs.players[0].hand = [{ id: 999, a: 9, b: 1, flipped: false }];
  hs.activeSet = null;
  const winOk = hostBox.window.__BA_NET_APPLY_MOVE__(0, { type: 'show', startIdx: 0, endIdx: 0, revision: hs.revision });
  assert.equal(winOk, true);
  assert.ok(finishPayload && Array.isArray(finishPayload.ranking), 'finish() must be called with ranking array');
  assert.equal(finishPayload.ranking.length, 3, 'ranking must contain all 3 seats');
  assert.deepEqual(finishPayload.ranking.map(r => r.rank), [1, 2, 3], 'ranks must be 1..3');
  for (const r of finishPayload.ranking) {
    assert.ok(Number.isInteger(r.seat) && Number.isFinite(r.score), 'each ranking entry needs seat + finite score');
  }

  guestInst.destroy();
  hostInst.destroy();

  console.log('SCOUT V2.3 E2E MULTIPLAYER TEST PASS (all 6 rejection items verified)');
});
