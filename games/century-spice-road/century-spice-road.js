/* Century: Spice Road (센추리: 향신료의 길) — Board Archive 개발 표준 V2.1 독립형 모듈
 * - 외부 공용 SDK 런타임 import/의존성 0건 (카드 레이아웃·렌더링·CSS·FX/SFX 자체 내장)
 * - 최소 호스트 계약: ctx.artAt(group)[slot-1], ctx.standingArt(id), ctx.dialogue.say, ctx.finish({winner,ranking})
 * - 인원: 2~5인 (2~3인 점수 카드 6장 / 4~5인 5장 종료) / BGG Weight 1.80
 */
export const meta = {
  id: 'century-spice-road',
  name: '센추리: 향신료의 길',
  version: '2.1.0',
  compatVersion: 1,
  players: { min: 2, max: 5 },
  minutes: 35,
  campaign: null
};

/* ---- V2.1 내장 카드 엔진 (외부 card-kit 의존성 완전 제거) ---- */
function createEmbeddedCardKit({ root, definitions = [], backs = [], resolveArt = () => null, onIntent = () => {}, onError = () => {} }) {
  const defs = new Map(definitions.map(d => [d.id, d]));
  const backMap = new Map(backs.map(b => [b.id, b]));
  const mounted = new Map();
  let currentView = null;
  let disposed = false;

  const computeLayout = (z, width, height) => {
    const cards = z.cards || [];
    const n = cards.length;
    if (!n) return [];
    const gap = z.gap ?? 4;
    const pad = z.padding ?? 2;
    const minPx = z.minCardPx ?? 32;
    const prefPx = z.preferredCardPx ?? 80;
    const availW = Math.max(40, width - pad * 2);
    const availH = Math.max(40, height - pad * 2);
    const aspect = 2 / 3;
    const out = [];

    if (z.layout === 'grid') {
      const cols = Math.max(1, z.columns || n);
      const cwByW = (availW - gap * (cols - 1)) / cols;
      const cwByH = availH * aspect;
      const cw = Math.max(minPx, Math.min(prefPx, cwByW, cwByH));
      const ch = cw / aspect;
      const totalW = cw * cols + gap * (cols - 1);
      const startX = pad + Math.max(0, (availW - totalW) / 2);
      const startY = pad + Math.max(0, (availH - ch) / 2);
      for (let i = 0; i < n; i++) {
        out.push({ x: startX + (i % cols) * (cw + gap), y: startY + Math.floor(i / cols) * (ch + gap), w: cw, h: ch, z: i + 1 });
      }
      return out;
    }

    if (z.layout === 'row') {
      const cwByH = availH * aspect;
      const cwByW = (availW - gap * Math.max(0, n - 1)) / n;
      const cw = Math.max(minPx, Math.min(prefPx, Math.max(cwByW, minPx), cwByH));
      const ch = cw / aspect;
      const totalW = cw * n + gap * Math.max(0, n - 1);
      const startX = totalW <= availW ? pad + (availW - totalW) / 2 : pad;
      const startY = pad + Math.max(0, (availH - ch) / 2);
      for (let i = 0; i < n; i++) out.push({ x: startX + i * (cw + gap), y: startY, w: cw, h: ch, z: i + 1 });
      return out;
    }

    // overlap layout
    const ov = z.overlap ?? 0.36;
    const cw = Math.max(minPx, Math.min(prefPx, availH * aspect));
    const ch = cw / aspect;
    const step = Math.max(z.minHitPx ?? 24, cw * ov);
    const totalW = cw + step * Math.max(0, n - 1);
    const startX = pad + Math.max(0, (availW - totalW) / 2);
    const startY = pad + Math.max(0, (availH - ch) / 2);
    for (let i = 0; i < n; i++) out.push({ x: startX + i * step, y: startY, w: cw, h: ch, z: i + 1 });
    return out;
  };

  const renderCardEl = (doc, zoneId, item, box) => {
    const def = defs.get(item.definitionId);
    const el = doc.createElement('button');
    el.type = 'button';
    el.className = `ba-card${item.selectable ? ' ba-card-selectable is-selectable' : ''}`;
    el.dataset.cardId = item.id;
    el.dataset.zoneId = zoneId;
    el.style.cssText = `left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px;z-index:${box.z};`;

    const body = doc.createElement('span');
    body.className = 'ba-card-body';

    if (item.face === 'back' || !def) {
      const b = backMap.get(def?.backId) || backMap.values().next().value;
      const bUrl = b?.art ? resolveArt(b.art) : null;
      if (bUrl) {
        const im = doc.createElement('img');
        im.src = bUrl; im.alt = b.label || ''; im.className = 'ba-card-bg-img';
        body.appendChild(im);
      } else {
        body.style.background = b?.color || '#4d2552';
      }
    } else {
      let drewAny = false;
      for (const l of (def.layers || [])) {
        const [lx, ly, lw, lh] = l.rect;
        const style = `left:${lx * 100}%;top:${ly * 100}%;width:${lw * 100}%;height:${lh * 100}%;`;
        if (l.kind === 'art') {
          const url = resolveArt(l.art);
          if (!url) continue;
          drewAny = true;
          const wrap = doc.createElement('span');
          wrap.className = 'ba-card-layer ba-card-layer-art';
          wrap.style.cssText = style;
          const im = doc.createElement('img');
          im.src = url; im.alt = '';
          im.style.objectFit = l.fit || 'contain';
          wrap.appendChild(im);
          body.appendChild(wrap);
        } else if (l.kind === 'number') {
          drewAny = true;
          const wrap = doc.createElement('span');
          wrap.className = 'ba-card-layer ba-card-layer-number';
          wrap.style.cssText = `${style}color:${l.color || '#fff'};`;
          wrap.textContent = String(l.value);
          body.appendChild(wrap);
        } else if (l.kind === 'text') {
          drewAny = true;
          const wrap = doc.createElement('span');
          wrap.className = 'ba-card-layer ba-card-layer-text';
          wrap.style.cssText = `${style}color:${l.color || '#2b1a10'};`;
          wrap.textContent = l.text;
          body.appendChild(wrap);
        }
      }
      if (!drewAny && def.fallback) {
        body.style.background = def.fallback.color || '#f3e5c8';
        const fb = doc.createElement('span');
        fb.className = 'ba-card-fallback';
        fb.textContent = def.fallback.label || def.label || '';
        body.appendChild(fb);
      }
    }

    el.appendChild(body);
    el.addEventListener('click', ev => {
      ev.stopPropagation();
      try { onIntent({ type: 'activate', zoneId, cardIds: [item.id] }); } catch (e) { onError(e); }
    });
    return el;
  };

  const renderZone = (z) => {
    const slot = mounted.get(z.id);
    if (!slot) return;
    const { el, opts } = slot;
    const doc = el.ownerDocument;
    const w = Math.max(el.clientWidth || 320, 120);
    const h = Math.max((typeof opts.heightLimit === 'function' ? opts.heightLimit() : el.clientHeight) || 96, 40);
    const boxes = computeLayout(z, w, h);

    let stage = el.querySelector('.ba-card-stage');
    if (!stage) {
      stage = doc.createElement('div');
      stage.className = 'ba-card-stage';
      el.appendChild(stage);
    }
    stage.innerHTML = '';

    if (!z.cards || z.cards.length === 0) {
      stage.style.width = '100%';
      stage.style.height = h + 'px';
      const emp = doc.createElement('div');
      emp.className = 'ba-card-zone-empty';
      emp.textContent = '카드 없음';
      stage.appendChild(emp);
      return;
    }

    const maxR = boxes.reduce((m, b) => Math.max(m, b.x + b.w + (z.padding ?? 2)), w);
    stage.style.width = Math.max(w, Math.ceil(maxR)) + 'px';
    stage.style.height = h + 'px';

    for (let i = 0; i < z.cards.length; i++) {
      stage.appendChild(renderCardEl(doc, z.id, z.cards[i], boxes[i]));
    }
  };

  return {
    mountZone(el, opts) {
      if (disposed || !el || !opts?.id) return;
      el.classList.add('ba-card-zone');
      mounted.set(opts.id, { el, opts });
    },
    setView(view) {
      if (disposed) return;
      currentView = view;
      for (const z of (view?.zones || [])) renderZone(z);
    },
    getView() { return currentView; },
    refreshLayout() {
      if (disposed || !currentView) return;
      for (const z of (currentView.zones || [])) renderZone(z);
    },
    dispose() {
      disposed = true;
      mounted.clear();
      currentView = null;
    }
  };
}

export const SPICES = ['y', 'r', 'g', 'b']; // 강황(노), 사프란(빨), 카다멈(초), 시나몬(갈)
export const SPICE_INFO = {
  y: { name: '강황',   short: '노', hex: '#e6b422', dark: '#a67c08', light: '#ffe885', val: 1 },
  r: { name: '사프란', short: '빨', hex: '#c94333', dark: '#872015', light: '#f38f80', val: 2 },
  g: { name: '카다멈', short: '초', hex: '#4f9a5b', dark: '#295c32', light: '#9ad9a4', val: 3 },
  b: { name: '시나몬', short: '갈', hex: '#7a4927', dark: '#45250f', light: '#be865d', val: 4 }
};
const UP_NEXT = { y: 'r', r: 'g', g: 'b' };
export const CARAVAN_LIMIT = 10;

export const emptySpices = () => ({ y: 0, r: 0, g: 0, b: 0 });
export const totalSpices = sp => sp ? ((sp.y || 0) + (sp.r || 0) + (sp.g || 0) + (sp.b || 0)) : 0;
export const nonYellowSpices = sp => (sp.r || 0) + (sp.g || 0) + (sp.b || 0);
export const cloneSpices = sp => ({ y: sp.y || 0, r: sp.r || 0, g: sp.g || 0, b: sp.b || 0 });
export const addSpices = (a, b, mult = 1) => ({
  y: (a.y || 0) + (b.y || 0) * mult,
  r: (a.r || 0) + (b.r || 0) * mult,
  g: (a.g || 0) + (b.g || 0) * mult,
  b: (a.b || 0) + (b.b || 0) * mult
});
export const subSpices = (a, cost, mult = 1) => ({
  y: (a.y || 0) - (cost.y || 0) * mult,
  r: (a.r || 0) - (cost.r || 0) * mult,
  g: (a.g || 0) - (cost.g || 0) * mult,
  b: (a.b || 0) - (cost.b || 0) * mult
});
export const canPay = (have, cost, mult = 1) => SPICES.every(k => (have[k] || 0) >= (cost[k] || 0) * mult);
export const spiceValue = sp => (sp.y || 0) + (sp.r || 0) * 2 + (sp.g || 0) * 3 + (sp.b || 0) * 4;

/* ---------- 43 Merchant Cards + 10 Starter Cards ---------- */
const MERCHANT_SPECS = [
  { kind: 'produce', gain: { y: 3 } },
  { kind: 'produce', gain: { y: 4 } },
  { kind: 'produce', gain: { r: 1, y: 1 } },
  { kind: 'produce', gain: { r: 1, y: 2 } },
  { kind: 'produce', gain: { r: 2 } },
  { kind: 'produce', gain: { g: 1 } },
  { kind: 'produce', gain: { g: 1, y: 1 } },
  { kind: 'produce', gain: { b: 1 } },
  { kind: 'upgrade', steps: 3 },
  { kind: 'upgrade', steps: 3 },
  { kind: 'trade', cost: { y: 2 }, gain: { r: 2 } },
  { kind: 'trade', cost: { y: 2 }, gain: { g: 1 } },
  { kind: 'trade', cost: { y: 3 }, gain: { g: 1, r: 1 } },
  { kind: 'trade', cost: { y: 3 }, gain: { b: 1 } },
  { kind: 'trade', cost: { y: 4 }, gain: { b: 1, r: 1 } },
  { kind: 'trade', cost: { y: 4 }, gain: { g: 2 } },
  { kind: 'trade', cost: { y: 5 }, gain: { b: 2 } },
  { kind: 'trade', cost: { y: 3 }, gain: { r: 3 } },
  { kind: 'trade', cost: { y: 5 }, gain: { g: 3 } },
  { kind: 'trade', cost: { r: 1 }, gain: { y: 3 } },
  { kind: 'trade', cost: { r: 2 }, gain: { g: 2 } },
  { kind: 'trade', cost: { r: 2 }, gain: { b: 1, y: 2 } },
  { kind: 'trade', cost: { r: 2 }, gain: { b: 1, r: 1 } },
  { kind: 'trade', cost: { r: 3 }, gain: { b: 2 } },
  { kind: 'trade', cost: { r: 3 }, gain: { g: 3 } },
  { kind: 'trade', cost: { r: 3 }, gain: { g: 2, y: 2 } },
  { kind: 'trade', cost: { r: 2 }, gain: { g: 1, y: 3 } },
  { kind: 'trade', cost: { g: 1 }, gain: { r: 2, y: 1 } },
  { kind: 'trade', cost: { g: 1 }, gain: { r: 1, y: 2 } },
  { kind: 'trade', cost: { g: 1 }, gain: { y: 4 } },
  { kind: 'trade', cost: { g: 2 }, gain: { b: 2 } },
  { kind: 'trade', cost: { g: 2 }, gain: { b: 1, r: 2 } },
  { kind: 'trade', cost: { g: 2 }, gain: { r: 3, y: 2 } },
  { kind: 'trade', cost: { g: 2 }, gain: { b: 1, y: 3 } },
  { kind: 'trade', cost: { g: 3 }, gain: { b: 3 } },
  { kind: 'trade', cost: { b: 1 }, gain: { g: 1, r: 1 } },
  { kind: 'trade', cost: { b: 1 }, gain: { g: 2 } },
  { kind: 'trade', cost: { b: 1 }, gain: { r: 3 } },
  { kind: 'trade', cost: { b: 1 }, gain: { g: 1, y: 3 } },
  { kind: 'trade', cost: { b: 1 }, gain: { r: 2, y: 2 } },
  { kind: 'trade', cost: { b: 2 }, gain: { g: 3, y: 2 } },
  { kind: 'trade', cost: { b: 2 }, gain: { g: 2, r: 3 } },
  { kind: 'trade', cost: { b: 1, y: 1 }, gain: { g: 2, r: 1 } }
];

/* ---------- 36 Point Cards ---------- */
const POINT_SPECS = [
  { pts: 6,  cost: { y: 2, r: 2 } },
  { pts: 7,  cost: { y: 3, r: 2 } },
  { pts: 8,  cost: { r: 2, g: 2 } },
  { pts: 8,  cost: { y: 2, g: 2 } },
  { pts: 9,  cost: { y: 2, r: 3 } },
  { pts: 9,  cost: { y: 3, g: 2 } },
  { pts: 9,  cost: { y: 2, b: 2 } },
  { pts: 10, cost: { g: 2, r: 2 } },
  { pts: 10, cost: { y: 2, g: 1, r: 2 } },
  { pts: 10, cost: { y: 1, b: 2 } },
  { pts: 11, cost: { y: 3, b: 2 } },
  { pts: 11, cost: { y: 2, r: 2, g: 1 } },
  { pts: 12, cost: { r: 4 } },
  { pts: 12, cost: { g: 2, b: 2 } },
  { pts: 12, cost: { y: 1, r: 1, g: 1, b: 1 } },
  { pts: 12, cost: { r: 2, b: 2 } },
  { pts: 13, cost: { y: 2, r: 1, b: 2 } },
  { pts: 13, cost: { y: 3, r: 2, g: 1 } },
  { pts: 14, cost: { g: 2, b: 2, r: 1 } },
  { pts: 14, cost: { r: 3, g: 2 } },
  { pts: 14, cost: { y: 2, g: 2, b: 1 } },
  { pts: 15, cost: { y: 2, r: 2, b: 2 } },
  { pts: 15, cost: { g: 3, b: 1 } },
  { pts: 15, cost: { r: 2, g: 3 } },
  { pts: 16, cost: { b: 4 } },
  { pts: 16, cost: { y: 1, r: 2, g: 1, b: 2 } },
  { pts: 16, cost: { r: 2, g: 2, b: 2 } },
  { pts: 17, cost: { r: 3, b: 2 } },
  { pts: 17, cost: { y: 2, g: 3, b: 1 } },
  { pts: 18, cost: { g: 3, b: 2 } },
  { pts: 18, cost: { r: 2, g: 1, b: 3 } },
  { pts: 18, cost: { g: 5 } },
  { pts: 19, cost: { r: 1, g: 2, b: 3 } },
  { pts: 19, cost: { y: 2, r: 1, g: 1, b: 3 } },
  { pts: 20, cost: { b: 5 } },
  { pts: 20, cost: { r: 2, g: 2, b: 3 } }
];

export function buildMerchantDeck() {
  return MERCHANT_SPECS.map((spec, i) => ({
    id: `m${i}`,
    kind: spec.kind,
    gain: spec.gain ? addSpices(emptySpices(), spec.gain) : null,
    cost: spec.cost ? addSpices(emptySpices(), spec.cost) : null,
    steps: spec.steps || 0,
    starter: false
  }));
}

export function buildStarterPair(seat) {
  return [
    { id: `s${seat}_p`, kind: 'produce', gain: { y: 2, r: 0, g: 0, b: 0 }, cost: null, steps: 0, starter: true },
    { id: `s${seat}_u`, kind: 'upgrade', gain: null, cost: null, steps: 2, starter: true }
  ];
}

export function buildPointDeck() {
  return POINT_SPECS.map((spec, i) => ({
    id: `p${i}`,
    pts: spec.pts,
    cost: addSpices(emptySpices(), spec.cost)
  }));
}

function defaultRng() { return Math.random(); }
function shuffle(arr, rng = defaultRng) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor((typeof rng === 'function' ? rng() : rng.next()) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function maxTradeTimes(spices, cost) {
  let times = 99;
  for (const k of SPICES) {
    if ((cost[k] || 0) > 0) times = Math.min(times, Math.floor((spices[k] || 0) / cost[k]));
  }
  return times === 99 ? 0 : times;
}

export function applyUpgradePlan(spices, plan) {
  const next = cloneSpices(spices);
  for (const k of plan) {
    if (!UP_NEXT[k] || next[k] <= 0) return null;
    next[k] -= 1;
    next[UP_NEXT[k]] += 1;
  }
  return next;
}

export function playerScore(player) {
  const cardPts = player.claimed.reduce((sum, c) => sum + c.pts, 0);
  const coinPts = (player.gold || 0) * 3 + (player.silver || 0) * 1;
  const cubePts = nonYellowSpices(player.spices);
  return { cardPts, coinPts, cubePts, total: cardPts + coinPts + cubePts };
}

export const targetPointCards = n => (n <= 3 ? 6 : 5);

export function newGame({
  players = [{ name: '나', isBot: false }, { name: 'AI 알리', isBot: true }],
  options = {},
  rng = defaultRng
} = {}) {
  const count = Math.max(2, Math.min(5, players.length));
  const merchantDeck = shuffle(buildMerchantDeck(), rng);
  const pointDeck = shuffle(buildPointDeck(), rng);
  const market = merchantDeck.splice(0, 6).map(card => ({ card, spices: emptySpices() }));
  const pointMarket = pointDeck.splice(0, 5);

  const seats = players.slice(0, count).map((p, i) => {
    const sp = emptySpices();
    if (i === 0) sp.y = 3;
    else if (i <= 2) sp.y = 4;
    else { sp.y = 3; sp.r = 1; }
    return {
      seat: i,
      name: p?.name || (p?.human || (p?.human == null && i === 0) ? '나' : `AI ${i}`),
      isBot: p?.isBot ?? (typeof p?.human === 'boolean' ? !p.human : i !== 0),
      characterId: p?.characterId || null,
      color: p?.color || '#8c5a32',
      initial: p?.initial || (p?.name || 'P').slice(0, 1),
      traits: p?.traits || null,
      lines: p?.lines || null,
      standingUrl: p?.standingUrl || null,
      spices: sp,
      hand: buildStarterPair(i),
      played: [],
      claimed: [],
      gold: 0,
      silver: 0
    };
  });

  return {
    rev: 0,
    round: 1,
    targetCards: options.targetCards || targetPointCards(count),
    players: seats,
    merchantDeck,
    market,
    pointDeck,
    pointMarket,
    goldCoins: count * 2,
    silverCoins: count * 2,
    turn: 0,
    phase: 'action',
    endTriggered: false,
    winner: null,
    lastEvent: null,
    log: [{ rev: 0, text: `${count}인 실크로드 교역 시작! (목표 점수 카드 ${targetPointCards(count)}장)` }]
  };
}

export const currentSeat = s => (s.phase === 'game_over' ? -1 : s.turn);
export const isOver = s => s.phase === 'game_over';

function advanceAfterAction(s) {
  const p = s.players[s.turn];
  if (totalSpices(p.spices) > CARAVAN_LIMIT) {
    s.phase = 'discard_overflow';
    return;
  }
  if (p.claimed.length >= s.targetCards && !s.endTriggered) {
    s.endTriggered = true;
    s.log.push({ rev: s.rev, text: `${p.name}: 목표 ${s.targetCards}장 달성! 이번 라운드로 종료합니다.` });
  }
  const nextSeat = (s.turn + 1) % s.players.length;
  if (nextSeat === 0) {
    if (s.endTriggered) {
      finishGame(s);
      return;
    }
    s.round += 1;
  }
  s.turn = nextSeat;
  s.phase = 'action';
}

function finishGame(s) {
  s.phase = 'game_over';
  const ranked = s.players.map(p => ({ seat: p.seat, name: p.name, ...playerScore(p) }))
    .sort((a, b) => (b.total !== a.total ? b.total - a.total : b.seat - a.seat));
  s.winner = ranked[0].seat;
  s.lastEvent = { id: `ev-${s.rev}`, kind: 'win', seat: s.winner };
  s.log.push({ rev: s.rev, text: `${ranked[0].name} 최종 승리! (${ranked[0].total}점)` });
}

function autoUpgradePlan(spices, steps) {
  const plan = [];
  const sim = cloneSpices(spices);
  for (let i = 0; i < steps; i++) {
    const pick = sim.y > 0 ? 'y' : sim.r > 0 ? 'r' : sim.g > 0 ? 'g' : null;
    if (!pick) break;
    sim[pick] -= 1; sim[UP_NEXT[pick]] += 1;
    plan.push(pick);
  }
  return plan;
}

function autoSkipPayment(spices, count) {
  const pay = [];
  const sim = cloneSpices(spices);
  for (let i = 0; i < count; i++) {
    const pick = SPICES.find(k => sim[k] > 0);
    if (!pick) return null;
    sim[pick] -= 1; pay.push(pick);
  }
  return pay;
}

export function legalMoves(s) {
  if (s.phase === 'game_over') return [];
  const p = s.players[s.turn];
  if (s.phase === 'discard_overflow') {
    return SPICES.filter(k => p.spices[k] > 0).map(k => ({ type: 'discard_cube', spice: k }));
  }
  const moves = [];
  for (const card of p.hand) {
    if (card.kind === 'produce') moves.push({ type: 'play', cardId: card.id });
    else if (card.kind === 'upgrade') moves.push({ type: 'play', cardId: card.id, plan: autoUpgradePlan(p.spices, card.steps) });
    else if (card.kind === 'trade') {
      const mt = maxTradeTimes(p.spices, card.cost);
      for (let t = 1; t <= mt; t++) moves.push({ type: 'play', cardId: card.id, times: t });
    }
  }
  const haveTotal = totalSpices(p.spices);
  for (let i = 0; i < s.market.length; i++) {
    if (haveTotal >= i) moves.push({ type: 'acquire', index: i, pay: autoSkipPayment(p.spices, i) });
  }
  for (let i = 0; i < s.pointMarket.length; i++) {
    if (canPay(p.spices, s.pointMarket[i].cost)) moves.push({ type: 'claim', index: i });
  }
  if (p.played.length > 0) moves.push({ type: 'rest' });
  return moves;
}

export function applyMove(state, move) {
  const s = state;
  s.rev += 1;
  const p = s.players[s.turn];

  if (move.type === 'discard_cube' && s.phase === 'discard_overflow') {
    if (p.spices[move.spice] > 0) {
      p.spices[move.spice] -= 1;
      s.lastEvent = { id: `ev-${s.rev}`, kind: 'loss', seat: s.turn, spice: move.spice };
    }
    if (totalSpices(p.spices) <= CARAVAN_LIMIT) {
      s.phase = 'action';
      advanceAfterAction(s);
    }
    return s;
  }

  if (move.type === 'play') {
    const idx = p.hand.findIndex(c => c.id === move.cardId);
    if (idx === -1) return s;
    const card = p.hand.splice(idx, 1)[0];
    p.played.push(card);
    if (card.kind === 'produce') {
      p.spices = addSpices(p.spices, card.gain);
      s.lastEvent = { id: `ev-${s.rev}`, kind: 'gain', seat: s.turn, cardId: card.id };
      s.log.push({ rev: s.rev, text: `${p.name}: 생산 카드 사용` });
    } else if (card.kind === 'upgrade') {
      const plan = Array.isArray(move.plan) ? move.plan.slice(0, card.steps) : autoUpgradePlan(p.spices, card.steps);
      const next = applyUpgradePlan(p.spices, plan);
      if (next) p.spices = next;
      s.lastEvent = { id: `ev-${s.rev}`, kind: 'powerUp', seat: s.turn, cardId: card.id };
      s.log.push({ rev: s.rev, text: `${p.name}: 업그레이드 ${plan.length}회` });
    } else if (card.kind === 'trade') {
      const maxT = maxTradeTimes(p.spices, card.cost);
      const times = Math.max(1, Math.min(move.times || 1, maxT));
      if (times >= 1 && canPay(p.spices, card.cost, times)) {
        p.spices = addSpices(subSpices(p.spices, card.cost, times), card.gain, times);
        s.lastEvent = { id: `ev-${s.rev}`, kind: 'combo', seat: s.turn, cardId: card.id };
        s.log.push({ rev: s.rev, text: `${p.name}: 교환 ${times}회` });
      }
    }
    advanceAfterAction(s);
    return s;
  }

  if (move.type === 'acquire') {
    const i = move.index;
    if (i < 0 || i >= s.market.length) return s;
    const payList = i === 0 ? [] : (Array.isArray(move.pay) && move.pay.length === i ? move.pay : autoSkipPayment(p.spices, i));
    if (!payList) return s;
    const temp = cloneSpices(p.spices);
    for (let j = 0; j < i; j++) {
      const k = payList[j];
      if (!temp[k] || temp[k] <= 0) return s;
      temp[k] -= 1;
    }
    p.spices = temp;
    for (let j = 0; j < i; j++) s.market[j].spices[payList[j]] += 1;
    const taken = s.market.splice(i, 1)[0];
    p.hand.push(taken.card);
    p.spices = addSpices(p.spices, taken.spices);
    if (s.merchantDeck.length > 0) s.market.push({ card: s.merchantDeck.pop(), spices: emptySpices() });
    s.lastEvent = { id: `ev-${s.rev}`, kind: 'draw', seat: s.turn, cardId: taken.card.id };
    s.log.push({ rev: s.rev, text: `${p.name}: 상인 시장 ${i + 1}번 카드 획득` });
    advanceAfterAction(s);
    return s;
  }

  if (move.type === 'claim') {
    const i = move.index;
    const card = s.pointMarket[i];
    if (!card || !canPay(p.spices, card.cost)) return s;
    p.spices = subSpices(p.spices, card.cost);
    p.claimed.push(card);
    let bonusMsg = '';
    if (i === 0) {
      if (s.goldCoins > 0) { p.gold += 1; s.goldCoins -= 1; bonusMsg = ' (+금화 3점)'; }
      else if (s.silverCoins > 0) { p.silver += 1; s.silverCoins -= 1; bonusMsg = ' (+은화 1점)'; }
    } else if (i === 1 && s.goldCoins > 0 && s.silverCoins > 0) {
      p.silver += 1; s.silverCoins -= 1; bonusMsg = ' (+은화 1점)';
    }
    s.pointMarket.splice(i, 1);
    if (s.pointDeck.length > 0) s.pointMarket.push(s.pointDeck.pop());
    s.lastEvent = { id: `ev-${s.rev}`, kind: 'score', seat: s.turn, pts: card.pts, cardId: card.id };
    s.log.push({ rev: s.rev, text: `${p.name}: 점수 카드 ${card.pts}점 획득${bonusMsg}` });
    advanceAfterAction(s);
    return s;
  }

  if (move.type === 'rest') {
    if (p.played.length === 0) return s;
    p.hand = [...p.hand, ...p.played];
    p.played = [];
    s.lastEvent = { id: `ev-${s.rev}`, kind: 'turnStart', seat: s.turn };
    s.log.push({ rev: s.rev, text: `${p.name}: 휴식 (카드 회수)` });
    advanceAfterAction(s);
    return s;
  }

  return s;
}

export function result(s) {
  if (s.phase !== 'game_over') return null;
  const ranking = s.players.map(p => ({ seat: p.seat, name: p.name, ...playerScore(p) }))
    .sort((a, b) => (b.total !== a.total ? b.total - a.total : b.seat - a.seat))
    .map((r, idx) => ({ ...r, score: r.total, rank: idx + 1 }));
  return { winner: s.winner, ranking, ranks: ranking };
}

export function viewFor(s, seat) {
  return {
    rev: s.rev, round: s.round, targetCards: s.targetCards, turn: s.turn, phase: s.phase,
    endTriggered: s.endTriggered, goldCoins: s.goldCoins, silverCoins: s.silverCoins,
    pointDeckCount: s.pointDeck.length, merchantDeckCount: s.merchantDeck.length,
    pointMarket: s.pointMarket, market: s.market,
    players: s.players.map(p => ({
      seat: p.seat, name: p.name, isBot: p.isBot, spices: p.spices,
      claimedCount: p.claimed.length, gold: p.gold, silver: p.silver,
      score: playerScore(p), handCount: p.hand.length, playedCount: p.played.length,
      hand: p.seat === seat ? p.hand : null, played: p.seat === seat ? p.played : null
    }))
  };
}

function spiceDeficit(have, cost) {
  let d = 0;
  for (const k of SPICES) { const n = (cost[k] || 0) - (have[k] || 0); if (n > 0) d += n; }
  return d;
}
function tradeDeltaValue(card, times = 1) { return (spiceValue(card.gain) - spiceValue(card.cost)) * times; }
function chooseBotGoal(s, p) {
  let best = s.pointMarket[0], bestScore = -999;
  for (let i = 0; i < s.pointMarket.length; i++) {
    const c = s.pointMarket[i];
    const bonus = i === 0 ? (s.goldCoins > 0 ? 3 : s.silverCoins > 0 ? 1 : 0) : i === 1 && s.goldCoins > 0 && s.silverCoins > 0 ? 1 : 0;
    const val = (c.pts + bonus) - spiceDeficit(p.spices, c.cost) * 3.8;
    if (val > bestScore) { bestScore = val; best = c; }
  }
  return best;
}
function targetedUpgradePlan(spices, steps, goalCost) {
  const plan = [], sim = cloneSpices(spices);
  for (let i = 0; i < steps; i++) {
    let pick = ['y', 'r', 'g'].find(k => sim[k] > (goalCost[k] || 0) && sim[UP_NEXT[k]] < (goalCost[UP_NEXT[k]] || 0));
    if (!pick) pick = ['g', 'r', 'y'].find(k => sim[k] > (goalCost[k] || 0));
    if (!pick) break;
    sim[pick] -= 1; sim[UP_NEXT[pick]] += 1; plan.push(pick);
  }
  return plan;
}

export function botChoose(s) {
  const p = s.players[s.turn];
  const tr = p.traits || { skill: 5, aggression: 5, risk: 5, patience: 5 };
  const goal = chooseBotGoal(s, p);
  if (s.phase === 'discard_overflow') {
    const surplus = SPICES.filter(k => p.spices[k] > (goal?.cost?.[k] || 0));
    return surplus.length > 0 ? { type: 'discard_cube', spice: surplus[0] }
      : (SPICES.find(k => p.spices[k] > 0) ? { type: 'discard_cube', spice: SPICES.find(k => p.spices[k] > 0) } : null);
  }
  const moves = legalMoves(s);
  if (moves.length === 0) return null;
  const claimMoves = moves.filter(m => m.type === 'claim');
  if (claimMoves.length > 0) {
    claimMoves.sort((a, b) => {
      const coinBias = 1 + (tr.aggression - 5) * 0.1;
      const ptBias = 1 + (tr.patience - 5) * 0.06;
      const ca = s.pointMarket[a.index].pts * ptBias + (a.index === 0 ? (s.goldCoins > 0 ? 3 : s.silverCoins > 0 ? 1 : 0) : a.index === 1 && s.goldCoins > 0 && s.silverCoins > 0 ? 1 : 0) * coinBias;
      const cb = s.pointMarket[b.index].pts * ptBias + (b.index === 0 ? (s.goldCoins > 0 ? 3 : s.silverCoins > 0 ? 1 : 0) : b.index === 1 && s.goldCoins > 0 && s.silverCoins > 0 ? 1 : 0) * coinBias;
      return cb - ca;
    });
    return claimMoves[0];
  }
  const curDef = goal ? spiceDeficit(p.spices, goal.cost) : 99;
  let bestMove = null, bestScore = -999;
  for (const m of moves) {
    if (m.type !== 'play') continue;
    const card = p.hand.find(c => c.id === m.cardId);
    if (!card) continue;
    let sim = cloneSpices(p.spices), candidate = m;
    if (card.kind === 'produce') sim = addSpices(sim, card.gain);
    else if (card.kind === 'upgrade') {
      const plan = goal ? targetedUpgradePlan(p.spices, card.steps, goal.cost) : autoUpgradePlan(p.spices, card.steps);
      if (plan.length === 0) continue;
      const next = applyUpgradePlan(p.spices, plan);
      if (!next) continue;
      sim = next; candidate = { ...m, plan };
    } else if (card.kind === 'trade') {
      sim = addSpices(subSpices(sim, card.cost, m.times || 1), card.gain, m.times || 1);
    }
    const deltaDef = curDef - (goal ? spiceDeficit(sim, goal.cost) : 99);
    const deltaVal = spiceValue(sim) - spiceValue(p.spices);
    const overflowPen = totalSpices(sim) > CARAVAN_LIMIT ? (totalSpices(sim) - CARAVAN_LIMIT) * 2.5 : 0;
    const skillMult = 0.8 + (tr.skill / 10) * 0.6;
    const upgBonus = card.kind === 'upgrade' ? (tr.patience - 5) * 0.25 : 0;
    const sc = deltaDef * 6 + deltaVal * (1.1 * skillMult) + upgBonus - overflowPen;
    if (sc > bestScore) { bestScore = sc; bestMove = candidate; }
  }
  if (bestMove && bestScore > 0.2) return bestMove;
  if (p.hand.length + p.played.length < 5) {
    const maxSkip = tr.risk >= 7 ? 3 : 2;
    const skipPen = Math.max(0.8, 1.4 - (tr.risk - 5) * 0.1);
    const acq = moves.filter(m => m.type === 'acquire' && m.index <= maxSkip);
    if (acq.length > 0) {
      acq.sort((a, b) => {
        const ma = s.market[a.index], mb = s.market[b.index];
        const sa = spiceValue(ma.spices) * 1.2 + (ma.card.kind === 'produce' ? spiceValue(ma.card.gain) : ma.card.kind === 'upgrade' ? ma.card.steps : Math.max(0, tradeDeltaValue(ma.card))) - a.index * skipPen;
        const sb = spiceValue(mb.spices) * 1.2 + (mb.card.kind === 'produce' ? spiceValue(mb.card.gain) : mb.card.kind === 'upgrade' ? mb.card.steps : Math.max(0, tradeDeltaValue(mb.card))) - b.index * skipPen;
        return sb - sa;
      });
      return acq[0];
    }
  }
  return moves.find(m => m.type === 'rest') || moves.find(m => m.type === 'acquire' && m.index === 0) || moves[0];
}

/* ---------- UI CSS (.g-century-spice-road 격리) ---------- */
const CSR_CSS = `
.g-century-spice-road {
  position: relative; width: 100%; height: 100%; min-height: 580px;
  display: flex; flex-direction: column; overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, "Pretendard", "Noto Sans KR", sans-serif;
  color: #fbf4e4;
  background:
    radial-gradient(ellipse at 50% 0%, rgba(255,214,130,0.16), transparent 55%),
    repeating-linear-gradient(90deg, rgba(0,0,0,0.06) 0 2px, transparent 2px 18px),
    linear-gradient(180deg, #5a3824 0%, #442819 42%, #311c11 100%);
  user-select: none; -webkit-user-select: none;
}
.g-century-spice-road * { box-sizing: border-box; }
.g-century-spice-road .ba-card-zone { position: relative; width: 100%; height: 100%; }
.g-century-spice-road .ba-card-stage { position: relative; margin: 0 auto; }
.g-century-spice-road .ba-card {
  position: absolute; padding: 0; border: none; background: transparent; cursor: pointer;
  transform-origin: center bottom; transition: transform 140ms ease, filter 140ms ease;
  -webkit-tap-highlight-color: transparent; touch-action: manipulation;
}
.g-century-spice-road .ba-card:active { transform: translateY(-2px) scale(0.97); }
.g-century-spice-road .ba-card-body {
  position: relative; display: block; width: 100%; height: 100%; overflow: hidden;
  border-radius: 9%; container-type: inline-size; background: #3b2016;
}
.g-century-spice-road .ba-card-bg-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.g-century-spice-road .ba-card-layer {
  position: absolute; display: flex; align-items: center; justify-content: center;
  pointer-events: none; line-height: 1 !important; font-weight: 900; padding: 0;
}
.g-century-spice-road .ba-card-layer img { width: 100%; height: 100%; display: block; }
.g-century-spice-road .ba-card-zone-empty {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  padding: 2px; font-size: 10px; opacity: .55; color: #e8d2ad;
}
.g-century-spice-road .ba-card-zone-header { display: none !important; }
.g-century-spice-road .ba-card-zone-empty { padding: 2px; font-size: 9px; opacity: .55; color: #e8d2ad; }
.g-century-spice-road .ba-card-hand { overflow: visible !important; }
.g-century-spice-road .ba-card-body {
  border: 2px solid #d5ab5a;
  box-shadow: 0 3px 8px rgba(0,0,0,0.45), inset 0 0 0 1px rgba(255,244,214,0.45);
  border-radius: 9%;
}
.g-century-spice-road .ba-card-layer { line-height: 1 !important; font-weight: 900; padding: 0; }
.g-century-spice-road .ba-card-layer img { filter: drop-shadow(0 1px 1.5px rgba(0,0,0,0.45)); }
.g-century-spice-road .ba-card-layer-text { font-size: clamp(7px, 16cqw, 14px) !important; word-break: keep-all; overflow-wrap: normal !important; }
.g-century-spice-road .ba-card-layer-number { font-size: clamp(12px, 34cqw, 26px) !important; text-shadow: 0 1px 0 rgba(255,255,255,0.6); }
.g-century-spice-road .ba-card-fallback { font-size: clamp(8px, 16cqw, 15px) !important; }

/* Top Ornamental Plaque */
.g-century-spice-road .csr-head {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  padding: 5px 10px 6px; flex-shrink: 0; gap: 2px;
  background: linear-gradient(180deg, #2d1428 0%, #1d0d1d 100%);
  border-bottom: 2px solid #d5ab5a;
  box-shadow: 0 4px 10px rgba(0,0,0,0.45);
}
.g-century-spice-road .csr-title {
  font-size: 14px; font-weight: 900; letter-spacing: 0.6px; color: #f8e3a8;
  line-height: 1.1;
}
.g-century-spice-road .csr-sub {
  font-size: 10px; font-weight: 700; color: #d8c29a;
  background: rgba(45,20,40,0.9); border: 1px solid #d5ab5a88;
  border-radius: 999px; padding: 1px 10px;
}

/* Opponent Badge Row */
.g-century-spice-road .csr-opps {
  display: flex; gap: 6px; padding: 6px 8px 2px; flex-shrink: 0;
  overflow-x: auto; -webkit-overflow-scrolling: touch; align-items: stretch;
}
.g-century-spice-road .csr-opp {
  flex: 1 0 206px; height: 64px; display: flex; align-items: center; gap: 7px;
  min-width: 206px; max-width: 100%; padding: 5px 9px 5px 6px; border-radius: 10px;
  background: linear-gradient(180deg, rgba(36,18,12,0.94), rgba(20,10,8,0.96));
  border: 1.5px solid #d5ab5a99; font-size: 11px; overflow: hidden;
  box-shadow: 0 3px 10px rgba(0,0,0,0.52);
}
.g-century-spice-road .csr-opps.csr-many .csr-opp {
  flex: 0 0 210px; width: 210px;
}
.g-century-spice-road .csr-opp-stand {
  flex: 0 0 42px; width: 42px; height: 50px; border-radius: 8px;
  position: relative; overflow: hidden;
  display: flex; align-items: center; justify-content: center;
  border: 1.5px solid #e6c16d;
  box-shadow: inset 0 0 12px rgba(0,0,0,0.45);
  color: #fff6dc; font-size: 14px; font-weight: 900; letter-spacing: -0.5px;
  white-space: nowrap; text-shadow: 0 2px 4px rgba(0,0,0,0.75);
}
.g-century-spice-road .csr-opp-stand img {
  width: 100%; height: 100%; object-fit: contain; object-position: bottom center; display: block;
}
.g-century-spice-road .csr-opp-body {
  flex: 1; min-width: 0; height: 100%; display: flex; flex-direction: column; gap: 2px; justify-content: center; overflow: hidden;
}
.g-century-spice-road .csr-opp-line {
  font-size: 9.5px; font-weight: 700; color: #f6dfa8; line-height: 1.2;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  opacity: 0.92;
}
.g-century-spice-road .csr-res-quote {
  font-size: 11px; font-style: italic; color: #ffe8a6;
  text-align: center; padding: 4px 8px; opacity: 0.95;
}
.g-century-spice-road .csr-badge-dot {
  display: inline-flex; align-items: center; justify-content: center;
  width: 18px; height: 18px; border-radius: 50%; margin-right: 4px;
  font-size: 10px; font-weight: 900; color: #fff;
  border: 1px solid #f0d08a; vertical-align: middle;
}
.g-century-spice-road .csr-opp.active { border-color: #ffe28a; box-shadow: 0 0 0 2px rgba(255,226,138,.55), 0 0 16px rgba(255,204,96,0.38), 0 3px 10px rgba(0,0,0,0.55); }
.g-century-spice-road .csr-opp-top {
  display: flex; justify-content: space-between; align-items: center; gap: 6px;
  font-weight: 900; color: #ffe9a8; font-size: 11.5px; white-space: nowrap;
}
.g-century-spice-road .csr-opp-name {
  flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.g-century-spice-road .csr-opp-stat {
  flex: 0 0 auto; font-size: 9.5px; font-weight: 800; color: #f2dfb6; white-space: nowrap;
}
.g-century-spice-road .csr-opp-cubes {
  display: flex; gap: 6px; align-items: center; font-weight: 800; font-size: 10.5px; color: #fff3d6; white-space: nowrap;
}
.g-century-spice-road .csr-opp-cube-chip {
  display: inline-flex; align-items: center; gap: 2px; line-height: 1; white-space: nowrap;
}
.g-century-spice-road .csr-opp-cube-img {
  width: 12px; height: 12px; object-fit: contain; display: block; flex-shrink: 0;
  filter: drop-shadow(0 1px 1px rgba(0,0,0,0.75));
}
.g-century-spice-road .csr-dot { display: inline-block; width: 9px; height: 9px; border-radius: 2px; border: 1px solid rgba(255,255,255,0.45); vertical-align: middle; margin-right: 1px; }

/* Status Pill */
.g-century-spice-road .csr-status {
  margin: 2px 10px 4px; padding: 3px 10px; text-align: center; flex-shrink: 0;
  border-radius: 999px; background: rgba(24,11,22,0.72); border: 1px solid #d5ab5a55;
  font-size: 10px; font-weight: 700; color: #f5e2ba;
}

/* Silk Road Runner */
.g-century-spice-road .csr-runner {
  position: relative; margin: 0 2px; padding: 6px 4px 8px; border-radius: 12px; flex-shrink: 0;
  background:
    repeating-linear-gradient(45deg, rgba(213,171,90,0.09) 0 8px, transparent 8px 16px),
    repeating-linear-gradient(-45deg, rgba(25,35,68,0.28) 0 8px, transparent 8px 16px),
    linear-gradient(180deg, #7d292a 0%, #5e1d23 50%, #732325 100%);
  border-top: 2px solid #d5ab5a; border-bottom: 2px solid #d5ab5a;
  box-shadow: inset 0 0 18px rgba(0,0,0,0.4), 0 4px 12px rgba(0,0,0,0.45);
  display: flex; flex-direction: column; gap: 4px;
}
.g-century-spice-road .csr-plaque-row {
  position: relative; display: flex; justify-content: center; align-items: center; min-height: 20px; z-index: 3;
}
.g-century-spice-road .csr-plaque {
  padding: 2px 14px; border-radius: 999px;
  background: linear-gradient(180deg, #3c2115 0%, #24120b 100%);
  border: 1.5px solid #d5ab5a; color: #f8e3a8;
  font-size: 11px; font-weight: 900; letter-spacing: 0.3px;
  box-shadow: 0 2px 5px rgba(0,0,0,0.45);
}
.g-century-spice-road .csr-plaque-meta {
  position: absolute; right: 2px; font-size: 9px; font-weight: 800; color: #ffe8a6;
  text-shadow: 0 1px 3px rgba(0,0,0,0.85);
}

/* Zone containers with exact heights so cards never overlap plaques */
.g-century-spice-road .csr-zone-wrap { position: relative; width: 100%; }
.g-century-spice-road .csr-zone { position: relative; width: 100%; overflow: visible; flex-shrink: 0; }
.g-century-spice-road .csr-z-points { height: 118px; }
.g-century-spice-road .csr-z-market { height: 102px; }
.g-century-spice-road .csr-z-played { height: 56px; flex: 1; min-width: 0; width: auto; overflow-x: auto; overflow-y: hidden; }
.g-century-spice-road .csr-z-hand   { flex: 1; width: 100%; min-width: 0; height: 170px; display: flex; align-items: center; overflow-x: auto !important; overflow-y: hidden !important; -webkit-overflow-scrolling: touch; }

/* Overlay coins on point market slots 0 & 1 */
.g-century-spice-road .csr-coin-bar {
  position: absolute; top: -7px; left: 0; right: 0; z-index: 12; pointer-events: none;
  display: grid; grid-template-columns: repeat(5, 1fr); padding: 0 2px;
}
.g-century-spice-road .csr-coin-badge {
  justify-self: center; font-size: 9px; font-weight: 900; padding: 1px 5px; border-radius: 999px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.55); border: 1px solid rgba(255,255,255,0.7);
}
.g-century-spice-road .csr-coin-gold { background: linear-gradient(180deg, #ffe27a, #c7901f); color: #2b180e; }
.g-century-spice-road .csr-coin-silver { background: linear-gradient(180deg, #f3f6fa, #9ea8b4); color: #1e242c; }

/* Overlay skip cubes on merchant market slots */
.g-century-spice-road .csr-skip-bar {
  position: absolute; top: -6px; left: 0; right: 0; z-index: 12; pointer-events: none;
  display: grid; grid-template-columns: repeat(6, 1fr); padding: 0 2px;
}
.g-century-spice-road .csr-skip-slot { display: flex; justify-content: center; gap: 1px; flex-wrap: wrap; }
.g-century-spice-road .csr-skip-cube {
  width: 10px; height: 10px; border-radius: 2px;
  border: 1px solid rgba(255,255,255,0.75); box-shadow: 0 1px 3px rgba(0,0,0,0.65);
}

/* My Caravan 10-slot Wooden Tray */
.g-century-spice-road .csr-tray-head {
  display: flex; justify-content: space-between; align-items: center;
  padding: 6px 10px 2px; flex-shrink: 0;
}
.g-century-spice-road .csr-tray-title {
  font-size: 11px; font-weight: 900; color: #f8e3a8;
  background: linear-gradient(180deg, #3c2115, #24120b);
  border: 1.5px solid #d5ab5a; border-radius: 999px; padding: 1px 12px;
}
.g-century-spice-road .csr-tray-meta {
  font-size: 10px; font-weight: 800; color: #ffe8a6;
  background: rgba(34,18,11,0.85); border: 1px solid #d5ab5a88; border-radius: 999px; padding: 1px 9px;
}
.g-century-spice-road .csr-tray {
  margin: 0 10px; padding: 5px; border-radius: 10px; flex-shrink: 0;
  background: linear-gradient(180deg, #4b2d1c 0%, #2f1a0f 100%);
  border: 2px solid #c69a52; box-shadow: inset 0 2px 6px rgba(0,0,0,0.65), 0 3px 8px rgba(0,0,0,0.45);
  display: grid; grid-template-columns: repeat(10, 1fr); gap: 3px;
}
.g-century-spice-road .csr-slot {
  aspect-ratio: 1; border-radius: 4px; background: rgba(16,8,4,0.62);
  box-shadow: inset 0 1px 3px rgba(0,0,0,0.8);
  display: flex; align-items: center; justify-content: center;
}
.g-century-spice-road .csr-cube {
  width: 78%; height: 78%; border-radius: 3px;
  border: 1px solid rgba(255,255,255,0.55);
  box-shadow: inset 0 -2px 2px rgba(0,0,0,0.35), inset 0 1px 1px rgba(255,255,255,0.35), 0 1px 3px rgba(0,0,0,0.5);
}

/* Compact Played Strip */
.g-century-spice-road .csr-played-row {
  display: flex; align-items: center; gap: 6px; margin: 4px 6px 0; padding: 3px 8px; flex-shrink: 0; width: calc(100% - 12px); overflow: visible;
  border-radius: 10px; background: rgba(20,10,6,0.52); border: 1px solid rgba(213,171,90,0.34);
}
.g-century-spice-road .csr-played-tag {
  font-size: 10px; font-weight: 900; color: #f0d7a0; white-space: nowrap; flex-shrink: 0;
}

/* Bottom Hand + Rest Button Row (matches 1798032571635.png) */
.g-century-spice-road .csr-bottom {
  flex: 1; min-height: 176px; display: flex; align-items: center; justify-content: center;
  margin: 4px 2px 6px; padding: 4px 2px 6px; position: relative;
  border-radius: 12px; background: rgba(18,9,6,0.38); border: 1px solid rgba(213,171,90,0.22);
}
.g-century-spice-road .csr-rest {
  flex: 0 0 auto; position: relative; z-index: 6; width: 76px; height: 40px; margin-left: 4px;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px;
  border: 2px solid #f0c973; border-radius: 999px;
  background: linear-gradient(180deg, #6e3670 0%, #441c48 100%);
  color: #fff6dc; font-size: 13px; font-weight: 900; cursor: pointer;
  box-shadow: 0 4px 14px rgba(0,0,0,0.55), 0 0 12px rgba(240,201,115,0.35);
}
.g-century-spice-road .csr-rest small { font-size: 9px; font-weight: 700; color: #f6df9d; }
.g-century-spice-road .csr-rest:disabled { opacity: .42; box-shadow: none; cursor: default; }

/* Modals */
.g-century-spice-road .csr-modal-bg {
  position: absolute; inset: 0; background: rgba(15,8,6,0.72); z-index: 60;
  display: flex; align-items: center; justify-content: center; padding: 14px;
}
.g-century-spice-road .csr-modal {
  width: 100%; max-width: 340px; padding: 14px; border-radius: 14px;
  background: linear-gradient(180deg, #3c2116, #24130c); border: 2px solid #d5ab5a;
  color: #fbf4e4; text-align: center; box-shadow: 0 16px 40px rgba(0,0,0,0.65);
}
.g-century-spice-road .csr-btn-row { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; justify-content: center; }
.g-century-spice-road .csr-btn {
  border: 1.5px solid #d5ab5a; border-radius: 10px; padding: 8px 12px;
  background: linear-gradient(180deg, #622d68, #441c48); color: #fff6dc;
  font-weight: 800; font-size: 12px; cursor: pointer;
}
.g-century-spice-road .csr-btn.ghost { background: #3b2419; color: #e8d2ad; }

/* ---------- Living Board FX & Juice ---------- */
.g-century-spice-road .csr-motes {
  position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 1;
}
.g-century-spice-road .csr-mote {
  position: absolute; width: 4px; height: 4px; border-radius: 50%;
  background: radial-gradient(circle, rgba(255,228,148,0.85), rgba(255,196,90,0));
  animation: csrMoteFloat linear infinite;
  opacity: 0.45;
}
@keyframes csrMoteFloat {
  0%   { transform: translateY(18px) translateX(0px) scale(0.6); opacity: 0; }
  20%  { opacity: 0.55; }
  80%  { opacity: 0.4; }
  100% { transform: translateY(-90px) translateX(18px) scale(1.1); opacity: 0; }
}
.g-century-spice-road .csr-head,
.g-century-spice-road .csr-opps,
.g-century-spice-road .csr-status,
.g-century-spice-road .csr-runner,
.g-century-spice-road .csr-tray-head,
.g-century-spice-road .csr-tray,
.g-century-spice-road .csr-played-row,
.g-century-spice-road .csr-bottom { position: relative; z-index: 2; }

/* Breathing glow on affordable/playable cards */
.g-century-spice-road button.ba-card-hand-item:not(:disabled) .ba-card-body {
  animation: csrCardBreath 2.1s ease-in-out infinite;
  transition: transform 150ms cubic-bezier(.2,.9,.3,1.2), box-shadow 150ms ease;
}
.g-century-spice-road button.ba-card-hand-item:not(:disabled):active .ba-card-body {
  transform: translate(-50%, -56%) scale(1.09) !important;
  box-shadow: 0 10px 22px rgba(0,0,0,0.6), 0 0 16px rgba(255,222,120,0.75) !important;
}
@keyframes csrCardBreath {
  0%, 100% { box-shadow: 0 3px 8px rgba(0,0,0,0.45), 0 0 0 0 rgba(255,222,120,0); }
  50% { box-shadow: 0 4px 12px rgba(0,0,0,0.5), 0 0 12px 1px rgba(255,222,120,0.52); }
}

/* Living Rest Button glow when ready */
.g-century-spice-road .csr-rest:not(:disabled) {
  animation: csrRestPulse 1.8s ease-in-out infinite;
  transition: transform 120ms ease;
}
.g-century-spice-road .csr-rest:not(:disabled):active { transform: scale(0.93); }
@keyframes csrRestPulse {
  0%, 100% { box-shadow: 0 4px 14px rgba(0,0,0,0.55), 0 0 10px rgba(240,201,115,0.35); }
  50% { box-shadow: 0 4px 16px rgba(0,0,0,0.6), 0 0 22px rgba(255,226,138,0.85); }
}

/* Turn status flash */
.g-century-spice-road .csr-status.csr-flash {
  animation: csrStatusFlash 420ms cubic-bezier(.2,.9,.3,1.2);
}
@keyframes csrStatusFlash {
  0% { transform: scale(0.94); background: rgba(213,171,90,0.55); color: #fff; }
  100% { transform: scale(1); }
}

/* Caravan tray slot pop when spice lands */
.g-century-spice-road .csr-slot.csr-pop {
  animation: csrSlotPop 380ms cubic-bezier(.2,1.2,.3,1);
}
@keyframes csrSlotPop {
  0% { transform: scale(1); box-shadow: inset 0 1px 3px rgba(0,0,0,0.8), 0 0 0 0 rgba(255,226,138,0.9); }
  45% { transform: scale(1.32); box-shadow: 0 0 14px 3px rgba(255,226,138,0.95); }
  100% { transform: scale(1); }
}

/* Micro screen-shake on point claim / big combo */
.g-century-spice-road.csr-shake {
  animation: csrShake 280ms ease-in-out;
}
@keyframes csrShake {
  0%, 100% { transform: translate(0, 0); }
  20% { transform: translate(-4px, 2px); }
  40% { transform: translate(4px, -2px); }
  60% { transform: translate(-2px, 1px); }
  80% { transform: translate(2px, -1px); }
}

/* Flying spice cube & coin particles */
.csr-fx-cube {
  position: fixed; z-index: 12000; pointer-events: none;
  width: 14px; height: 14px; border-radius: 3px;
  border: 1.5px solid rgba(255,255,255,0.85);
  box-shadow: 0 4px 10px rgba(0,0,0,0.55), inset 0 -2px 2px rgba(0,0,0,0.3);
}
.csr-fx-coin {
  position: fixed; z-index: 12500; pointer-events: none;
  width: 24px; height: 24px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 10px; font-weight: 900; color: #2b180e;
  border: 2px solid #fff6dc;
  box-shadow: 0 4px 14px rgba(0,0,0,0.6), 0 0 14px rgba(255,226,120,0.8);
}
.csr-fx-spark {
  position: fixed; z-index: 12200; pointer-events: none;
  width: 7px; height: 7px; border-radius: 50%;
  box-shadow: 0 0 8px currentColor;
}
.csr-fx-float {
  position: fixed; z-index: 13000; pointer-events: none;
  font-weight: 900; font-size: 16px; color: #ffe88a;
  text-shadow: 0 2px 6px rgba(0,0,0,0.95), 0 0 10px rgba(255,190,60,0.6);
  transform: translate(-50%, -50%);
  white-space: nowrap;
}
.csr-fx-ring {
  position: fixed; z-index: 11500; pointer-events: none;
  width: 24px; height: 24px; border-radius: 50%;
  border: 3px solid rgba(255,226,138,0.95);
  transform: translate(-50%, -50%);
}

/* ---------- Painted Art Slot Overrides ---------- */
.g-century-spice-road.has-bg {
  background-size: cover !important;
  background-position: center !important;
  background-repeat: no-repeat !important;
}
.g-century-spice-road .csr-head.has-art {
  background-color: transparent !important;
  background-size: 96% auto !important;
  background-repeat: no-repeat !important;
  background-position: center !important;
  border-bottom: none !important;
  box-shadow: none !important;
  min-height: 46px;
  padding: 4px 20px 3px;
}
.g-century-spice-road .csr-head.has-art .csr-title {
  font-size: 11px; text-shadow: 0 1px 3px rgba(0,0,0,0.9);
}
.g-century-spice-road .csr-head.has-art .csr-sub {
  font-size: 9px; padding: 0 8px; background: rgba(24,10,20,0.82);
}
.g-century-spice-road .csr-runner.has-art {
  background-color: transparent !important;
  background-size: 100% 100% !important;
  background-repeat: no-repeat !important;
  background-position: center !important;
  border: none !important;
  box-shadow: none !important;
  padding: 8px 6px 10px;
}
.g-century-spice-road .csr-plaque-img {
  height: 24px; width: auto; object-fit: contain; display: block;
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.65));
}
.g-century-spice-road .csr-tray.has-art {
  background-color: transparent !important;
  background-size: 100% 100% !important;
  background-repeat: no-repeat !important;
  border: none !important;
  box-shadow: none !important;
  padding: 1.7% 2.0%;
  gap: 0;
  aspect-ratio: 739 / 104;
  align-items: center;
  justify-items: center;
}
.g-century-spice-road .csr-tray.has-art .csr-slot {
  background: transparent !important;
  box-shadow: none !important;
  width: 100%; height: 100%;
  aspect-ratio: auto;
  overflow: visible;
  display: flex; align-items: center; justify-content: center;
}
.g-century-spice-road .csr-cube-img {
  width: 76%; height: 76%; max-width: 100%; max-height: 100%; object-fit: contain; display: block;
  filter: drop-shadow(0 1px 2px rgba(0,0,0,0.55));
}
.g-century-spice-road .csr-order-pill {
  display: inline-flex; align-items: center; gap: 3px;
  padding: 2px 7px; border-radius: 999px;
  background: rgba(28,14,10,0.86); border: 1px solid #d5ab5a99;
  font-size: 10px; font-weight: 900; color: #f6df9d; line-height: 1;
}
.g-century-spice-road .csr-order-pill img {
  width: 12px; height: 12px; object-fit: contain; display: block;
  filter: drop-shadow(0 1px 1px rgba(0,0,0,0.65));
}
.g-century-spice-road .csr-order-pill .csr-ord-sep {
  color: #e6c16d; font-size: 11px; margin: 0 1px;
}
/* Pure Card Zoom Overlay (zero text popup!) */
.g-century-spice-road .csr-zoom-bg {
  position: absolute; inset: 0; z-index: 80;
  background: rgba(12,6,4,0.84); backdrop-filter: blur(3px);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 14px;
  cursor: pointer;
}
.g-century-spice-road .csr-zoom-panel {
  width: min(88vw, 350px); padding: 10px 12px; border-radius: 12px;
  background: linear-gradient(180deg, rgba(44,24,16,0.96) 0%, rgba(28,14,10,0.98) 100%);
  border: 2px solid #d5ab5a; box-shadow: 0 12px 30px rgba(0,0,0,0.75);
  color: #f8e8c2; display: flex; flex-direction: column; gap: 7px; cursor: default;
}
.g-century-spice-road .csr-zoom-row {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 12px; font-weight: 800; line-height: 1.3;
}
.g-century-spice-road .csr-zoom-cubes {
  display: inline-flex; align-items: center; gap: 3px; flex-wrap: wrap;
}
.g-century-spice-road .csr-zoom-cube {
  width: 18px; height: 18px; object-fit: contain; display: block;
  filter: drop-shadow(0 1px 2px rgba(0,0,0,0.7));
}
.g-century-spice-road .csr-zoom-warn {
  font-size: 12px; font-weight: 800; color: #ffb3a6;
  background: rgba(120,24,20,0.55); border: 1px solid #d86d60;
  border-radius: 8px; padding: 5px 8px; text-align: center;
}
.g-century-spice-road .csr-zoom-ok {
  font-size: 12px; font-weight: 800; color: #c9f7a8;
  background: rgba(34,88,38,0.55); border: 1px solid #78c96c;
  border-radius: 8px; padding: 5px 8px; text-align: center;
}
.g-century-spice-road .csr-zoom-actions {
  display: flex; gap: 8px; justify-content: center; margin-top: 2px;
}
.g-century-spice-road .csr-zoom-btn {
  flex: 1; padding: 9px 12px; border-radius: 10px; border: 1.5px solid #f0c973;
  background: linear-gradient(180deg, #7c3b82 0%, #4d1f54 100%);
  color: #fff6dc; font-size: 13px; font-weight: 900; cursor: pointer;
  box-shadow: 0 4px 12px rgba(0,0,0,0.45);
}
.g-century-spice-road .csr-zoom-btn.gold {
  background: linear-gradient(180deg, #f3cd72 0%, #b98223 100%);
  color: #2c170b; border-color: #fff0b8;
}
/* Final Score Breakdown Result Board */
.g-century-spice-road .csr-res-bg {
  position: absolute; inset: 0; z-index: 90;
  background: rgba(12,6,4,0.82); backdrop-filter: blur(3px);
  display: flex; align-items: center; justify-content: center; padding: 14px;
}
.g-century-spice-road .csr-res-card {
  width: min(92vw, 370px); border-radius: 16px; padding: 16px 14px 14px;
  background: linear-gradient(180deg, #3c2116 0%, #20110b 100%);
  border: 2px solid #e6c16d;
  box-shadow: 0 22px 54px rgba(0,0,0,0.82), inset 0 0 24px rgba(230,193,109,0.12);
  color: #fbf4e4; display: flex; flex-direction: column; gap: 10px;
}
.g-century-spice-road .csr-res-title {
  text-align: center; font-size: 18px; font-weight: 900; color: #ffe590;
  text-shadow: 0 2px 6px rgba(0,0,0,0.8);
}
.g-century-spice-road .csr-res-sub {
  text-align: center; font-size: 12px; font-weight: 800; color: #f5dfb0;
  background: rgba(24,11,8,0.65); border: 1px solid #d5ab5a66;
  border-radius: 10px; padding: 6px 10px; line-height: 1.4;
}
.g-century-spice-road .csr-res-table {
  width: 100%; border-collapse: collapse; font-size: 11px;
  background: rgba(18,9,6,0.58); border-radius: 10px; overflow: hidden;
  border: 1px solid #d5ab5a55;
}
.g-century-spice-road .csr-res-table th {
  padding: 6px 4px; font-weight: 900; color: #f0d08a; font-size: 10px;
  background: rgba(68,36,20,0.78); border-bottom: 1px solid #d5ab5a55;
}
.g-century-spice-road .csr-res-table td {
  padding: 7px 4px; text-align: center; font-weight: 800; color: #f7ebd2;
  border-bottom: 1px solid rgba(213,171,90,0.18);
}
.g-century-spice-road .csr-res-table tr:last-child td { border-bottom: none; }
.g-century-spice-road .csr-res-table tr.win td {
  background: rgba(213,171,90,0.2); color: #fff1b8;
}
.g-century-spice-road .csr-res-table td.name { text-align: left; padding-left: 8px; }
.g-century-spice-road .csr-res-table td.tot { font-size: 14px; font-weight: 900; color: #ffe58a; }
.g-century-spice-road .csr-res-note {
  font-size: 10px; color: #d8c29a; text-align: center; opacity: 0.9;
}
.g-century-spice-road .csr-status.clickable { cursor: pointer; border-color: #ffe28a; }
.g-century-spice-road .csr-zoom-btn.close {
  flex: 0 0 auto; padding: 9px 14px;
  background: rgba(60,36,24,0.9); color: #e8d2ad; border-color: #a47e49;
}
.g-century-spice-road .csr-zoom-card {
  position: relative; width: min(88vw, 350px); aspect-ratio: 2 / 3;
  border-radius: 12px; overflow: hidden;
  box-shadow: 0 22px 54px rgba(0,0,0,0.85), 0 0 0 2px #d5ab5a;
  transform: scale(1);
  animation: csrZoomIn 180ms cubic-bezier(.2,.9,.3,1.15);
}
@keyframes csrZoomIn {
  0% { transform: scale(0.72); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}
.g-century-spice-road .csr-zoom-card > img.csr-zoom-bg-art {
  position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block;
}
.g-century-spice-road .csr-zoom-layer {
  position: absolute; display: flex; align-items: center; justify-content: center;
  pointer-events: none;
}
.g-century-spice-road .csr-zoom-layer img { width: 100%; height: 100%; object-fit: contain; }
.g-century-spice-road .csr-skip-cube-img {
  width: 13px; height: 13px; object-fit: contain; display: block;
  filter: drop-shadow(0 1px 2px rgba(0,0,0,0.85));
}
.g-century-spice-road .csr-coin-img-wrap {
  justify-self: center; position: relative; display: flex; align-items: center; justify-content: center;
  width: 28px; height: 28px;
}
.g-century-spice-road .csr-coin-img-wrap img {
  width: 100%; height: 100%; object-fit: contain;
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.7));
}
.g-century-spice-road .csr-coin-count {
  position: absolute; right: -8px; bottom: -2px;
  font-size: 8px; font-weight: 900; color: #fff;
  background: rgba(34,18,10,0.92); border: 1px solid #d5ab5a;
  border-radius: 999px; padding: 0 3px; line-height: 1.25;
}
.g-century-spice-road .csr-rest.has-art {
  background-color: transparent !important;
  background-size: 100% 100% !important;
  background-repeat: no-repeat !important;
  background-position: center !important;
  border: none !important;
  width: 92px; height: 42px;
  padding-top: 18px;
  box-shadow: none !important;
  filter: drop-shadow(0 4px 10px rgba(0,0,0,0.65));
}
.g-century-spice-road .csr-rest.has-art small {
  background: rgba(28,12,26,0.86); padding: 0 6px; border-radius: 999px;
  border: 1px solid #d5ab5a88; font-size: 8.5px; color: #ffe8a6;
}
.g-century-spice-road .ba-card-layer-art img {
  width: 100%; height: 100%; object-fit: cover; border-radius: inherit;
}
.g-century-spice-road .ba-card-body {
  border-width: 1.5px;
  border-color: #d5ab5aaa;
}
.g-century-spice-road .ba-card-layer-number {
  font-size: clamp(11px, 28cqw, 20px) !important;
  color: #fff6dc !important;
  text-shadow: 0 1px 3px rgba(0,0,0,0.85) !important;
  background: radial-gradient(circle, #7d2e22 0%, #5a1d17 100%);
  border: 1.5px solid #e6c16d;
  border-radius: 999px;
}
.g-century-spice-road .ba-card-layer-text {
  font-size: clamp(7px, 14cqw, 12px) !important;
}
.csr-fx-cube-img {
  position: fixed; z-index: 12000; pointer-events: none;
  width: 18px; height: 18px; object-fit: contain;
  filter: drop-shadow(0 4px 8px rgba(0,0,0,0.6));
}
.csr-fx-coin-img {
  position: fixed; z-index: 12500; pointer-events: none;
  width: 28px; height: 28px; object-fit: contain;
  filter: drop-shadow(0 4px 10px rgba(0,0,0,0.65));
}

/* ---------- Diegetic Zero-Popup Direct Tray UX ---------- */
.g-century-spice-road .csr-tray.csr-mode-acquire {
  box-shadow: 0 0 0 2.5px #ffe27a, 0 0 20px rgba(255,226,122,0.7) !important;
  animation: csrTrayGoldPulse 1.1s ease-in-out infinite;
}
.g-century-spice-road .csr-tray.csr-mode-upgrade {
  box-shadow: 0 0 0 2.5px #d88aff, 0 0 20px rgba(216,138,255,0.75) !important;
  animation: csrTrayPurplePulse 1.1s ease-in-out infinite;
}
.g-century-spice-road .csr-tray.csr-mode-discard {
  box-shadow: 0 0 0 2.5px #ff6e5a, 0 0 22px rgba(255,110,90,0.85) !important;
  animation: csrTrayRedPulse 0.85s ease-in-out infinite;
}
@keyframes csrTrayGoldPulse {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.16); }
}
@keyframes csrTrayPurplePulse {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.18); }
}
@keyframes csrTrayRedPulse {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.2); }
}
.g-century-spice-road .csr-slot.csr-tappable {
  cursor: pointer;
  animation: csrCubeHop 0.9s ease-in-out infinite;
}
.g-century-spice-road .csr-slot.csr-tappable:active {
  transform: scale(0.84) !important;
}
@keyframes csrCubeHop {
  0%, 100% { transform: translateY(0) scale(1); }
  50% { transform: translateY(-3px) scale(1.1); }
}
.g-century-spice-road .csr-inline-chips {
  display: flex; align-items: center; justify-content: center; gap: 6px;
  padding: 2px 10px; min-height: 0; flex-shrink: 0; z-index: 15;
}
.g-century-spice-road .csr-inline-chips:empty { display: none; }
.g-century-spice-road .csr-chip {
  display: inline-flex; align-items: center; justify-content: center; gap: 3px;
  padding: 3px 11px; border-radius: 999px;
  border: 1.5px solid #f0c973;
  background: linear-gradient(180deg, #5d2960, #39153c);
  color: #fff6dc; font-size: 11px; font-weight: 900; cursor: pointer;
  box-shadow: 0 3px 8px rgba(0,0,0,0.55);
  transition: transform 110ms ease;
}
.g-century-spice-road .csr-chip:active { transform: scale(0.92); }
.g-century-spice-road .csr-chip.warn {
  background: linear-gradient(180deg, #8b2e26, #5e1b17);
  border-color: #ff9d8a;
}
.g-century-spice-road .csr-chip.ok {
  background: linear-gradient(180deg, #2d7d4c, #1c5432);
  border-color: #9ff0bc;
}
.g-century-spice-road .csr-chip.cancel {
  background: rgba(42,24,16,0.92);
  border-color: #d5ab5a99;
  color: #e8d2ad;
}
.g-century-spice-road .csr-skip-slot.csr-skip-target::after {
  content: ''; width: 12px; height: 12px; border-radius: 3px;
  border: 2px dashed #ffe27a; background: rgba(255,226,122,0.22);
  animation: csrTargetBlink 0.75s ease-in-out infinite;
}
@keyframes csrTargetBlink {
  0%, 100% { transform: scale(0.92); opacity: 0.65; }
  50% { transform: scale(1.18); opacity: 1; }
}
`;


/* ---- Embedded local FX & number motion (self-contained, no shared host engine) ---- */
function createEmbeddedFx(root, win, doc) {
  let released = false;
  let on = true;
  const timers = new Set();
  const nodes = new Set();
  const reduced = () => {
    try { return !!win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches; } catch { return false; }
  };
  const play = (kind) => {
    if (released || reduced()) return Promise.resolve();
    const clsMap = {
      gain: 'csr-fx-evt-gain',
      loss: 'csr-fx-evt-loss',
      powerUp: 'csr-fx-evt-powerup',
      combo: 'csr-fx-evt-combo',
      score: 'csr-fx-evt-score',
      win: 'csr-fx-evt-win',
    };
    const cls = clsMap[kind];
    if (!cls || !root) return Promise.resolve();
    root.classList.remove(cls);
    try { void root.offsetWidth; } catch {}
    root.classList.add(cls);
    const t = setTimeout(() => {
      timers.delete(t);
      if (!released) root.classList.remove(cls);
    }, kind === 'win' ? 750 : 420);
    timers.add(t);
    return Promise.resolve();
  };
  const popup = (anchorEl, value) => {
    if (released || !root || !anchorEl || value == null) return Promise.resolve();
    const num = Number(value);
    const text = Number.isFinite(num) ? (num >= 0 ? `+${num}` : `${num}`) : String(value);
    try {
      const aRect = anchorEl.getBoundingClientRect?.();
      if (!aRect) return Promise.resolve();
      const el = doc.createElement('div');
      el.className = 'csr-num-popup';
      el.textContent = text;
      el.style.position = 'fixed';
      el.style.left = `${aRect.left + aRect.width / 2}px`;
      el.style.top = `${Math.max(12, aRect.top + 8)}px`;
      el.style.transform = 'translate(-50%, 0) scale(0.9)';
      el.style.pointerEvents = 'none';
      el.style.zIndex = '9999';
      el.style.fontWeight = '900';
      el.style.fontSize = '18px';
      el.style.color = '#ffe88a';
      el.style.textShadow = '0 2px 6px rgba(0,0,0,0.85), 0 0 10px rgba(228,182,68,0.65)';
      el.style.opacity = '1';
      el.style.transition = reduced() ? 'opacity 0.2s linear' : 'transform 0.65s cubic-bezier(0.22,1,0.36,1), opacity 0.65s ease-out';
      root.appendChild(el);
      nodes.add(el);
      const t1 = setTimeout(() => {
        timers.delete(t1);
        if (released) return;
        el.style.transform = reduced() ? 'translate(-50%, 0)' : 'translate(-50%, -34px) scale(1.18)';
        el.style.opacity = '0';
      }, 16);
      timers.add(t1);
      const t2 = setTimeout(() => {
        timers.delete(t2);
        nodes.delete(el);
        try { el.remove(); } catch {}
      }, reduced() ? 240 : 720);
      timers.add(t2);
    } catch {}
    return Promise.resolve();
  };
  return {
    get on() { return on && !released; },
    set on(v) { on = !!v; },
    play,
    popup,
    rect: (el) => { try { return el?.getBoundingClientRect?.() || null; } catch { return null; } },
    releaseScope() {
      released = true;
      timers.forEach(t => clearTimeout(t));
      timers.clear();
      nodes.forEach(n => { try { n.remove(); } catch {} });
      nodes.clear();
    }
  };
}

export function mount(container, ctx = {}) {
  const doc = container.ownerDocument || document;
  const win = doc.defaultView || window;
  const root = doc.createElement('div');
  root.className = 'g-century-spice-road';
  container.innerHTML = '';
  container.appendChild(root);

  const styleEl = doc.createElement('style');
  styleEl.textContent = CSR_CSS;
  root.appendChild(styleEl);

  const art = (group, slot = 1) => {
    if (!Number.isInteger(slot) || slot < 1) return null;
    try {
      if (typeof ctx.artAt === 'function') {
        const arr = ctx.artAt(group);
        return (Array.isArray(arr) ? arr[slot - 1] : null) ?? null;
      }
      if (typeof ctx.art === 'function') return ctx.art(group, slot) ?? null;
    } catch {}
    return null;
  };

  const bgUrl = art('bg', 1);
  const runnerUrl = art('runner', 1);
  const trayUrl = art('tray', 1);
  const uiHeaderUrl = art('ui', 1);
  const uiPointsUrl = art('ui', 2);
  const uiMarketUrl = art('ui', 3);
  const uiRestUrl = art('ui', 4);
  const coinGoldUrl = art('coin', 1);
  const coinSilverUrl = art('coin', 2);
  const cubeUrls = {
    y: art('cube', 1),
    r: art('cube', 2),
    g: art('cube', 3),
    b: art('cube', 4)
  };
  const digitUrls = Array.from({ length: 10 }, (_, d) => art('digit', d + 1));
  const hasDigits = digitUrls.every(Boolean);
  const hasIcons = !!art('icon', 1) && !!art('icon', 2);
  if (bgUrl) {
    root.classList.add('has-bg');
    root.style.backgroundImage = `url("${bgUrl}")`;
  }

  const fx = createEmbeddedFx(root, win, doc);

  const rng = ctx.rng || defaultRng;
  const playersInput = ctx.players || [{ name: '나', isBot: false }, { name: 'AI 알리', isBot: true }];
  const state = newGame({ players: playersInput, rng });
  const meSeat = Math.max(0, state.players.findIndex(p => !p.isBot));
  const lastMood = {};

  /* ---- Build static shell (matches approved Silk Road mockup) ---- */
  const headEl = doc.createElement('div'); headEl.className = 'csr-head';
  const oppsEl = doc.createElement('div'); oppsEl.className = 'csr-opps';
  const statusEl = doc.createElement('div'); statusEl.className = 'csr-status';
  statusEl.addEventListener('click', () => { if (state.phase === 'game_over') showResultBoard(); });

  const runnerEl = doc.createElement('div'); runnerEl.className = 'csr-runner';
  const ptLabel = doc.createElement('div'); ptLabel.className = 'csr-plaque-row';
  const ptWrap = doc.createElement('div'); ptWrap.className = 'csr-zone-wrap';
  const coinBar = doc.createElement('div'); coinBar.className = 'csr-coin-bar';
  const ptHost = doc.createElement('div'); ptHost.className = 'csr-zone csr-z-points';
  ptWrap.append(coinBar, ptHost);

  const mLabel = doc.createElement('div'); mLabel.className = 'csr-plaque-row';
  const mWrap = doc.createElement('div'); mWrap.className = 'csr-zone-wrap';
  const skipBar = doc.createElement('div'); skipBar.className = 'csr-skip-bar';
  const mHost = doc.createElement('div'); mHost.className = 'csr-zone csr-z-market';
  mWrap.append(skipBar, mHost);
  runnerEl.append(ptLabel, ptWrap, mLabel, mWrap);

  const trayLabel = doc.createElement('div'); trayLabel.className = 'csr-tray-head';
  const trayEl = doc.createElement('div'); trayEl.className = 'csr-tray';

  const playedRow = doc.createElement('div'); playedRow.className = 'csr-played-row';
  const handLabel = doc.createElement('span'); handLabel.className = 'csr-played-tag';
  const playedHost = doc.createElement('div'); playedHost.className = 'csr-zone csr-z-played';
  const restBtn = doc.createElement('button'); restBtn.type = 'button'; restBtn.className = 'csr-rest';
  playedRow.append(handLabel, playedHost, restBtn);

  const bottomRow = doc.createElement('div'); bottomRow.className = 'csr-bottom';
  const handHost = doc.createElement('div'); handHost.className = 'csr-zone csr-z-hand';
  bottomRow.append(handHost);

  const modalLayer = doc.createElement('div');
  const motesEl = doc.createElement('div'); motesEl.className = 'csr-motes';
  for (let i = 0; i < 14; i++) {
    const m = doc.createElement('span');
    m.className = 'csr-mote';
    m.style.left = `${(i * 7.3 + 4) % 96}%`;
    m.style.top = `${15 + (i * 19) % 78}%`;
    m.style.animationDuration = `${4.5 + (i % 5) * 1.1}s`;
    m.style.animationDelay = `${(i * 0.43) % 4}s`;
    motesEl.appendChild(m);
  }
  if (uiHeaderUrl) { headEl.classList.add('has-art'); headEl.style.backgroundImage = `url("${uiHeaderUrl}")`; }
  if (runnerUrl) { runnerEl.classList.add('has-art'); runnerEl.style.backgroundImage = `url("${runnerUrl}")`; }
  if (trayUrl) { trayEl.classList.add('has-art'); trayEl.style.backgroundImage = `url("${trayUrl}")`; }
  if (uiRestUrl) { restBtn.classList.add('has-art'); restBtn.style.backgroundImage = `url("${uiRestUrl}")`; }
  const chipBar = doc.createElement('div'); chipBar.className = 'csr-inline-chips';
  root.append(motesEl, headEl, oppsEl, statusEl, runnerEl, trayLabel, trayEl, chipBar, playedRow, bottomRow, modalLayer);

  /* ---- Helper DOM card builders for createCardKit factories ---- */
  function cubeEls(sp) {
    const frag = doc.createDocumentFragment();
    if (!sp) return frag;
    for (const k of SPICES) {
      for (let i = 0; i < (sp[k] || 0); i++) {
        const c = doc.createElement('span');
        c.className = 'csr-cube';
        c.style.background = SPICE_INFO[k].hex;
        frag.appendChild(c);
      }
    }
    return frag;
  }

  function makeMerchantEl(card) {
    const el = doc.createElement('div'); el.className = 'csr-card';
    const tag = doc.createElement('span'); tag.className = 'csr-tag';
    tag.textContent = card.kind === 'produce' ? '생산' : card.kind === 'upgrade' ? '업글' : '교환';
    el.appendChild(tag);
    if (card.kind === 'produce') {
      const box = doc.createElement('div'); box.className = 'csr-cubes'; box.append(cubeEls(card.gain));
      el.appendChild(box);
    } else if (card.kind === 'upgrade') {
      const up = doc.createElement('strong'); up.style.cssText = 'font-size:20px;color:#4d2552;';
      up.textContent = `${card.steps}↑`;
      el.appendChild(up);
    } else {
      const c1 = doc.createElement('div'); c1.className = 'csr-cubes'; c1.style.height = '20px'; c1.append(cubeEls(card.cost));
      const ar = doc.createElement('span'); ar.textContent = '↓'; ar.style.cssText = 'font-size:10px;font-weight:900;line-height:1;';
      const c2 = doc.createElement('div'); c2.className = 'csr-cubes'; c2.style.height = '20px'; c2.append(cubeEls(card.gain));
      el.append(c1, ar, c2);
    }
    const foot = doc.createElement('span'); foot.style.cssText = 'font-size:8px;opacity:.65;font-weight:700;';
    foot.textContent = card.starter ? '시작' : '상인';
    el.appendChild(foot);
    return el;
  }

  function makePointEl(card) {
    const el = doc.createElement('div'); el.className = 'csr-card point';
    const sh = doc.createElement('div'); sh.className = 'csr-shield'; sh.textContent = String(card.pts);
    const box = doc.createElement('div'); box.className = 'csr-cubes'; box.append(cubeEls(card.cost));
    const foot = doc.createElement('span'); foot.style.cssText = 'font-size:8px;opacity:.65;font-weight:700;';
    foot.textContent = '점수';
    el.append(sh, box, foot);
    return el;
  }

  /* ---- Register ALL card definitions for createCardKit ---- */
  const definitions = [];
  const factories = {};
  const allMerchantDefs = [
    ...buildMerchantDeck(),
    ...state.players.flatMap(p => buildStarterPair(p.seat))
  ];
  const spiceSlot = { y: 1, r: 2, g: 3, b: 4 };
  const cubeLayers = (prefix, sp, y, h) => {
    const out = [];
    if (!sp) return out;
    const list = [];
    for (const k of SPICES) for (let i = 0; i < (sp[k] || 0); i++) list.push(k);
    const n = list.length;
    if (!n) return out;
    const cellW = Math.min(0.21, 0.84 / n);
    const startX = (1 - cellW * n) / 2;
    list.forEach((k, i) => {
      if (cubeUrls[k]) {
        out.push({ id: `${prefix}${i}`, kind: 'art', rect: [startX + i * cellW + 0.01, y, cellW - 0.02, h], art: { group: 'cube', slot: spiceSlot[k] }, fit: 'contain' });
      } else {
        out.push({ id: `${prefix}${i}`, kind: 'text', rect: [startX + i * cellW, y, cellW, h], text: '■', color: SPICE_INFO[k].hex });
      }
    });
    return out;
  };
  for (const c of allMerchantDefs) {
    const title = c.kind === 'produce' ? '생산' : c.kind === 'upgrade' ? '업글' : '교환';
    const cidHash = [...String(c.id)].reduce((a, ch) => a + ch.charCodeAt(0), 0);
    const mSlot = c.kind === 'produce' ? ([1, 4][cidHash % 2]) : c.kind === 'upgrade' ? 2 : ([3, 5, 6][cidHash % 3]);
    const mSlotFinal = art('merchant', mSlot) ? mSlot : (c.kind === 'produce' ? 1 : c.kind === 'upgrade' ? 2 : 3);
    const hasArt = !!art('merchant', mSlotFinal);
    const layers = [];
    const rowCubeLayers = (prefix, sp, x0, x1, y, h) => {
      const out = [];
      if (!sp) return out;
      const list = [];
      for (const k of SPICES) for (let i = 0; i < (sp[k] || 0); i++) list.push(k);
      const n = list.length;
      if (!n) return out;
      const span = x1 - x0;
      const step = Math.min(h * 0.78, span / n);
      const startX = x0 + (span - step * n) / 2;
      const gap = step * 0.08;
      list.forEach((k, i) => {
        if (cubeUrls[k]) {
          out.push({ id: `${prefix}${i}`, kind: 'art', rect: [startX + i * step + gap, y, Math.max(0.05, step - gap * 2), h], art: { group: 'cube', slot: spiceSlot[k] }, fit: 'contain' });
        } else {
          out.push({ id: `${prefix}${i}`, kind: 'text', rect: [startX + i * step, y, step, h], text: '■', color: SPICE_INFO[k].hex });
        }
      });
      return out;
    };
    if (hasArt) {
      layers.push({ id: 'bg', kind: 'art', rect: [0, 0, 1, 1], art: { group: 'merchant', slot: mSlotFinal }, fit: 'cover' });
      if (c.kind === 'produce') {
        layers.push(...rowCubeLayers('g', c.gain, 0.08, 0.92, 0.75, 0.148));
      } else if (c.kind === 'upgrade') {
        if (hasDigits && hasIcons) {
          layers.push({ id: 'sdg', kind: 'art', rect: [0.30, 0.755, 0.19, 0.145], art: { group: 'digit', slot: c.steps + 1 }, fit: 'contain' });
          layers.push({ id: 'sup', kind: 'art', rect: [0.50, 0.755, 0.20, 0.145], art: { group: 'icon', slot: 2 }, fit: 'contain' });
        } else {
          layers.push({ id: 'steps', kind: 'text', rect: [0.16, 0.75, 0.68, 0.16], text: `${c.steps}↑`, color: '#4d2552' });
        }
      } else {
        // Strict horizontal [COST] → [GAIN] inside the cream bottom box (zero overflow onto art!)
        layers.push(...rowCubeLayers('c', c.cost, 0.08, 0.44, 0.768, 0.122));
        if (hasIcons) {
          layers.push({ id: 'arrow', kind: 'art', rect: [0.44, 0.772, 0.12, 0.115], art: { group: 'icon', slot: 1 }, fit: 'contain' });
        } else {
          layers.push({ id: 'arrow', kind: 'text', rect: [0.44, 0.768, 0.12, 0.122], text: '→', color: '#4d2552' });
        }
        layers.push(...rowCubeLayers('g', c.gain, 0.56, 0.92, 0.768, 0.122));
      }
    } else {
      layers.push({ id: 'tag', kind: 'text', rect: [0.06, 0.06, 0.88, 0.18], text: title, color: '#4d2552' });
      if (c.kind === 'produce') layers.push(...cubeLayers('g', c.gain, 0.36, 0.28));
      else if (c.kind === 'upgrade') layers.push({ id: 'steps', kind: 'text', rect: [0.06, 0.31, 0.88, 0.38], text: `${c.steps}↑`, color: '#4d2552' });
      else {
        layers.push(...cubeLayers('c', c.cost, 0.26, 0.2));
        layers.push({ id: 'arrow', kind: 'text', rect: [0.06, 0.46, 0.88, 0.14], text: '↓', color: '#4d2552' });
        layers.push(...cubeLayers('g', c.gain, 0.6, 0.2));
      }
      layers.push({ id: 'foot', kind: 'text', rect: [0.06, 0.82, 0.88, 0.13], text: c.starter ? '시작' : '상인', color: '#7a5d47' });
    }
    definitions.push({
      id: c.id,
      label: c.kind === 'produce' ? '향신료 생산' : c.kind === 'upgrade' ? `업그레이드 ${c.steps}` : '향신료 교환',
      aspect: { width: 2, height: 3 },
      renderer: 'layers',
      material: 'glare',
      layers,
      fallback: { label: title, color: '#f3e5c8' }
    });
  }
  const hasPtArt = !!art('point', 1);
  const digitLayers = (num, y, h) => {
    const s = String(num);
    if (!hasDigits) return [{ id: 'pts', kind: 'number', rect: [0.30, y, 0.40, h], value: num, color: '#fff6dc' }];
    const n = s.length;
    const dw = n === 1 ? 0.25 : 0.23;
    const totalW = dw * n;
    const startX = (1 - totalW) / 2;
    return [...s].map((ch, i) => ({
      id: `dg${i}`, kind: 'art', rect: [startX + i * dw, y, dw, h],
      art: { group: 'digit', slot: Number(ch) + 1 }, fit: 'contain'
    }));
  };
  for (const c of buildPointDeck()) {
    const ptHash = [...String(c.id)].reduce((a, ch) => a + ch.charCodeAt(0), 0);
    const ptSlot = [1, 2, 3][ptHash % 3];
    const ptSlotFinal = art('point', ptSlot) ? ptSlot : 1;
    const layers = hasPtArt
      ? [
          { id: 'bg', kind: 'art', rect: [0, 0, 1, 1], art: { group: 'point', slot: ptSlotFinal }, fit: 'cover' },
          ...digitLayers(c.pts, 0.525, 0.18),
          ...cubeLayers('p', c.cost, 0.775, 0.132)
        ]
      : [
          { id: 'pts', kind: 'number', rect: [0.1, 0.12, 0.8, 0.38], value: c.pts, color: '#7d2e22' },
          ...cubeLayers('p', c.cost, 0.56, 0.22),
          { id: 'foot', kind: 'text', rect: [0.06, 0.82, 0.88, 0.13], text: '점수', color: '#8a5a2b' }
        ];
    definitions.push({
      id: c.id,
      label: `${c.pts}점 주문 카드`,
      aspect: { width: 2, height: 3 },
      renderer: 'layers',
      material: 'glare',
      layers,
      fallback: { label: `${c.pts}점`, color: '#fff3da' }
    });
  }
  const backs = [
    { id: 'merchant', label: '상인 카드 뒷면', aspect: { width: 2, height: 3 }, color: '#4d2552', art: art('back', 1) ? { group: 'back', slot: 1 } : null },
    { id: 'point', label: '점수 카드 뒷면', aspect: { width: 2, height: 3 }, color: '#7d3326', art: art('back', 2) ? { group: 'back', slot: 2 } : null }
  ];

  let activeModal = null;
  let disposed = false;
  let botTimer = null;
  let cardRev = 0;
  let lastZonesKey = '';
  let resizeObs = null;

  const defsById = new Map(definitions.map(d => [d.id, d]));
  function makeCubeStrip(spObj) {
    const wrap = doc.createElement('span');
    wrap.className = 'csr-zoom-cubes';
    for (const k of SPICES) {
      const cnt = spObj?.[k] || 0;
      for (let i = 0; i < cnt; i++) {
        if (cubeUrls[k]) {
          const im = doc.createElement('img');
          im.className = 'csr-zoom-cube';
          im.src = cubeUrls[k];
          im.alt = SPICE_INFO[k].name;
          wrap.appendChild(im);
        } else {
          const dot = doc.createElement('span');
          dot.textContent = '■';
          dot.style.color = SPICE_INFO[k].hex;
          wrap.appendChild(dot);
        }
      }
    }
    return wrap;
  }
  function missingSpices(have, cost) {
    const miss = {};
    let total = 0;
    for (const k of SPICES) {
      const d = (cost?.[k] || 0) - (have?.[k] || 0);
      if (d > 0) { miss[k] = d; total += d; }
    }
    return { miss, total };
  }
  function showCardZoom(cid, info = null) {
    const def = defsById.get(cid);
    if (!def) return;
    modalLayer.querySelectorAll('.csr-zoom-bg').forEach(n => n.remove());
    const bg = doc.createElement('div');
    bg.className = 'csr-zoom-bg';
    const card = doc.createElement('div');
    card.className = 'csr-zoom-card';
    for (const l of (def.layers || [])) {
      const [x, y, w, h] = l.rect;
      if (l.kind === 'art') {
        const url = art(l.art.group, l.art.slot);
        if (!url) continue;
        if (l.id === 'bg') {
          const im = doc.createElement('img');
          im.className = 'csr-zoom-bg-art';
          im.src = url;
          card.appendChild(im);
        } else {
          const box = doc.createElement('div');
          box.className = 'csr-zoom-layer';
          Object.assign(box.style, { left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%' });
          const im = doc.createElement('img');
          im.src = url;
          box.appendChild(im);
          card.appendChild(box);
        }
      } else if (l.kind === 'number') {
        const box = doc.createElement('div');
        box.className = 'csr-zoom-layer';
        Object.assign(box.style, {
          left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%',
          color: '#fff6dc', fontSize: '42px', fontWeight: '900',
          background: 'radial-gradient(circle, #7d2e22 0%, #5a1d17 100%)',
          border: '3px solid #e6c16d', borderRadius: '999px',
          textShadow: '0 2px 4px rgba(0,0,0,0.8)'
        });
        box.textContent = String(l.value);
        card.appendChild(box);
      } else if (l.kind === 'text') {
        const box = doc.createElement('div');
        box.className = 'csr-zoom-layer';
        Object.assign(box.style, {
          left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%',
          color: l.color || '#4d2552', fontSize: l.text === '→' ? '26px' : '38px', fontWeight: '900'
        });
        box.textContent = l.text;
        card.appendChild(box);
      }
    }
    bg.appendChild(card);

    if (info) {
      const panel = doc.createElement('div');
      panel.className = 'csr-zoom-panel';
      panel.addEventListener('click', e => e.stopPropagation());
      const me = state.players[meSeat];
      const myTurn = state.turn === meSeat && state.phase === 'action';
      const haveTotal = totalSpices(me.spices);

      if (info.kind === 'market') {
        const idx = info.index;
        const slot = state.market[idx];
        const row1 = doc.createElement('div');
        row1.className = 'csr-zoom-row';
        row1.innerHTML = `<span>상인 시장 ${idx + 1}번째 카드</span><span>내 큐브 ${haveTotal}/10</span>`;
        panel.appendChild(row1);

        if (slot && totalSpices(slot.spices) > 0) {
          const bRow = doc.createElement('div');
          bRow.className = 'csr-zoom-row';
          const lbl = doc.createElement('span');
          lbl.textContent = '놓여 있는 보너스 큐브';
          bRow.appendChild(lbl);
          bRow.appendChild(makeCubeStrip(slot.spices));
          panel.appendChild(bRow);
        }

        if (!myTurn) {
          const w = doc.createElement('div');
          w.className = 'csr-zoom-warn';
          w.textContent = state.phase === 'over' ? '게임이 종료되었습니다' : '지금은 내 차례가 아닙니다';
          panel.appendChild(w);
        } else if (idx === 0) {
          const ok = doc.createElement('div');
          ok.className = 'csr-zoom-ok';
          ok.textContent = '맨 앞 카드라 큐브 지불 없이 무료로 가져옵니다!';
          panel.appendChild(ok);
        } else if (haveTotal >= idx) {
          const ok = doc.createElement('div');
          ok.className = 'csr-zoom-ok';
          ok.textContent = `앞선 카드 ${idx}장 건너뛰기: 아무 큐브 ${idx}개를 지불하면 획득`;
          panel.appendChild(ok);
        } else {
          const w = doc.createElement('div');
          w.className = 'csr-zoom-warn';
          w.textContent = `가져올 수 없음: 큐브 ${idx}개 필요 (현재 ${haveTotal}개 · ${idx - haveTotal}개 부족)`;
          panel.appendChild(w);
        }

        const acts = doc.createElement('div');
        acts.className = 'csr-zoom-actions';
        if (myTurn && haveTotal >= idx) {
          const buy = doc.createElement('button');
          buy.className = 'csr-zoom-btn gold';
          buy.textContent = idx === 0 ? '무료로 가져오기' : `큐브 ${idx}개 고르고 가져오기`;
          buy.addEventListener('click', () => {
            bg.remove();
            if (idx === 0) { activeModal = null; performMove({ type: 'acquire', index: 0, pay: [] }); }
            else { activeModal = { kind: 'acquire', index: idx, pay: [], sim: cloneSpices(me.spices) }; render(); }
          });
          acts.appendChild(buy);
        }
        const close = doc.createElement('button');
        close.className = 'csr-zoom-btn close';
        close.textContent = '닫기';
        close.addEventListener('click', () => bg.remove());
        acts.appendChild(close);
        panel.appendChild(acts);
      } else if (info.kind === 'points') {
        const idx = info.index;
        const pcard = state.pointMarket[idx];
        const row1 = doc.createElement('div');
        row1.className = 'csr-zoom-row';
        const coinTxt = idx === 0 && state.goldCoins > 0 ? ' · 금화 +3점' : idx === 1 && state.silverCoins > 0 ? ' · 은화 +1점' : '';
        row1.innerHTML = `<span>${pcard.pts}점 주문 카드${coinTxt}</span>`;
        row1.appendChild(makeCubeStrip(pcard.cost));
        panel.appendChild(row1);

        const { miss, total: missTotal } = missingSpices(me.spices, pcard.cost);
        if (!myTurn) {
          const w = doc.createElement('div');
          w.className = 'csr-zoom-warn';
          w.textContent = state.phase === 'over' ? '게임이 종료되었습니다' : '지금은 내 차례가 아닙니다';
          panel.appendChild(w);
        } else if (missTotal === 0) {
          const ok = doc.createElement('div');
          ok.className = 'csr-zoom-ok';
          ok.textContent = '필요한 향신료가 모두 준비되었습니다!';
          panel.appendChild(ok);
        } else {
          const w = doc.createElement('div');
          w.className = 'csr-zoom-warn';
          w.style.display = 'flex';
          w.style.alignItems = 'center';
          w.style.justifyContent = 'center';
          w.style.gap = '6px';
          const lbl = doc.createElement('span');
          lbl.textContent = `부족한 큐브 (${missTotal}개):`;
          w.appendChild(lbl);
          w.appendChild(makeCubeStrip(miss));
          panel.appendChild(w);
        }

        const acts = doc.createElement('div');
        acts.className = 'csr-zoom-actions';
        if (myTurn && missTotal === 0) {
          const buy = doc.createElement('button');
          buy.className = 'csr-zoom-btn gold';
          buy.textContent = `${pcard.pts}점 획득하기`;
          buy.addEventListener('click', () => {
            bg.remove();
            performMove({ type: 'claim', index: idx });
          });
          acts.appendChild(buy);
        }
        const close = doc.createElement('button');
        close.className = 'csr-zoom-btn close';
        close.textContent = '닫기';
        close.addEventListener('click', () => bg.remove());
        acts.appendChild(close);
        panel.appendChild(acts);
      } else if (info.kind === 'trade_fail') {
        const { miss, total: missTotal } = missingSpices(me.spices, info.card.cost);
        const w = doc.createElement('div');
        w.className = 'csr-zoom-warn';
        w.style.display = 'flex';
        w.style.alignItems = 'center';
        w.style.justifyContent = 'center';
        w.style.gap = '6px';
        const lbl = doc.createElement('span');
        lbl.textContent = `교환 불가 · 부족한 큐브 (${missTotal}개):`;
        w.appendChild(lbl);
        w.appendChild(makeCubeStrip(miss));
        panel.appendChild(w);
        const acts = doc.createElement('div');
        acts.className = 'csr-zoom-actions';
        const close = doc.createElement('button');
        close.className = 'csr-zoom-btn close';
        close.textContent = '닫기';
        close.addEventListener('click', () => bg.remove());
        acts.appendChild(close);
        panel.appendChild(acts);
      }

      bg.appendChild(panel);
    }

    bg.addEventListener('click', () => bg.remove());
    modalLayer.appendChild(bg);
  }

  /* ---- Mount embedded card kit (zero external SDK / host FX dependency) ---- */
  const kit = createEmbeddedCardKit({
    root,
    definitions,
    backs,
    resolveArt: ref => art(ref.group, ref.slot),
    factories,
    onIntent: intent => {
      if (intent.type !== 'activate') return;
      const z = intent.zoneId;
      const cid = intent.cardIds[0];
      const myTurn = state.turn === meSeat && state.phase === 'action';
      if (z === 'points') {
        const idx = state.pointMarket.findIndex(c => c.id === cid);
        if (idx >= 0) showCardZoom(cid, { kind: 'points', index: idx });
        else showCardZoom(cid);
      } else if (z === 'market') {
        const idx = state.market.findIndex(m => m.card.id === cid);
        if (idx >= 0) showCardZoom(cid, { kind: 'market', index: idx });
        else showCardZoom(cid);
      } else if (z === 'hand') {
        const card = state.players[meSeat].hand.find(c => c.id === cid);
        if (!card) return;
        if (!myTurn) { showCardZoom(cid); return; }
        if (card.kind === 'produce') performMove({ type: 'play', cardId: cid });
        else if (card.kind === 'upgrade') {
          activeModal = { kind: 'upgrade', card, left: card.steps, sim: cloneSpices(state.players[meSeat].spices) };
          render();
        } else if (card.kind === 'trade') {
          const mt = maxTradeTimes(state.players[meSeat].spices, card.cost);
          if (mt === 1) performMove({ type: 'play', cardId: cid, times: 1 });
          else if (mt > 1) { activeModal = { kind: 'trade', card }; render(); }
          else showCardZoom(cid, { kind: 'trade_fail', card });
        }
      } else {
        showCardZoom(cid);
      }
    },
    onError: e => console.warn('Century cardKit', e)
  });

  kit.mountZone(ptHost, { id: 'points', heightLimit: () => Math.max(40, ptHost.clientHeight - 2) });
  kit.mountZone(mHost, { id: 'market', heightLimit: () => Math.max(40, mHost.clientHeight - 2) });
  kit.mountZone(playedHost, { id: 'played', heightLimit: () => Math.max(30, playedHost.clientHeight - 2) });
  kit.mountZone(handHost, { id: 'hand', heightLimit: () => Math.max(48, handHost.clientHeight - 2) });

  function syncCardZones() {
    const me = state.players[meSeat];
    const myTurn = state.turn === meSeat && state.phase === 'action';
    const zones = [
      {
        id: 'points', role: 'market', layout: 'grid', columns: 5, selection: 'single', order: 'locked', inspect: 'front',
        minCardPx: 44, preferredCardPx: 82, minHitPx: 32, gap: 3, padding: 1, lift: 4,
        cards: state.pointMarket.map(c => ({ id: c.id, definitionId: c.id, face: 'front', selectable: myTurn && canPay(me.spices, c.cost) }))
      },
      {
        id: 'market', role: 'market', layout: 'grid', columns: 6, selection: 'single', order: 'locked', inspect: 'front',
        minCardPx: 38, preferredCardPx: 68, minHitPx: 28, gap: 3, padding: 1, lift: 4,
        cards: state.market.map((m, i) => ({ id: m.card.id, definitionId: m.card.id, face: 'front', selectable: myTurn && totalSpices(me.spices) >= i }))
      },
      {
        id: 'played', role: 'tableau', layout: 'overlap', overlap: 0.36, selection: 'none', order: 'display', inspect: 'front',
        minCardPx: 28, preferredCardPx: 40, minHitPx: 24, gap: 2, padding: 1, lift: 0,
        cards: me.played.map(c => ({ id: c.id, definitionId: c.id, face: 'front', selectable: false }))
      },
      {
        id: 'hand', role: 'hand', layout: 'row', fanAngle: 0, overlap: 1,
        selection: 'single', order: 'display', inspect: 'front',
        minCardPx: 68, preferredCardPx: 108, minHitPx: 36, gap: 6, padding: 2, lift: 8,
        cards: me.hand.map(c => ({ id: c.id, definitionId: c.id, face: 'front', selectable: myTurn && (c.kind !== 'trade' || maxTradeTimes(me.spices, c.cost) >= 1) }))
      }
    ];

    const key = JSON.stringify(zones);
    if (key === lastZonesKey) return;

    const prev = kit.getView();
    const oldLoc = new Map((prev?.zones ?? []).flatMap(z => z.cards.map(c => [c.id, z.id])));
    const events = [];
    for (const z of zones) {
      for (const c of z.cards) {
        const fromZone = oldLoc.get(c.id);
        if (fromZone && fromZone !== z.id) {
          const type = z.id === 'played' ? 'play' : z.id === 'hand' ? 'draw' : 'transfer';
          events.push({ id: `csr-${state.rev}-${type}-${c.id}`, type, fromZone, toZone: z.id, cardIds: [c.id] });
        }
      }
    }
    kit.setView({ revision: ++cardRev, zones, events, fullSync: !prev || events.length === 0 });
    lastZonesKey = key;
  }

  function renderModal() {
    modalLayer.innerHTML = '';
    chipBar.innerHTML = '';
    trayEl.classList.remove('csr-mode-acquire', 'csr-mode-upgrade', 'csr-mode-discard');
    const me = state.players[meSeat];

    // 1) Discard overflow: pulse tray red, tap cube directly in tray to discard!
    if (state.phase === 'discard_overflow' && state.turn === meSeat) {
      trayEl.classList.add('csr-mode-discard');
      const over = totalSpices(me.spices) - 10;
      chipBar.innerHTML = `<span class="csr-chip warn">-${over} 탭</span>`;
      return;
    }
    if (!activeModal) return;

    // 2) Acquire market card: pulse tray gold, tap cube directly in tray to pay onto skipped card!
    if (activeModal.kind === 'acquire') {
      trayEl.classList.add('csr-mode-acquire');
      const need = activeModal.index - activeModal.pay.length;
      chipBar.innerHTML = `<span class="csr-chip">큐브 ${need}개 탭</span><button type="button" class="csr-chip cancel" data-cancel>✕</button>`;
      chipBar.querySelector('[data-cancel]')?.addEventListener('click', () => { activeModal = null; render(); });
      return;
    }

    // 3) Upgrade: pulse tray purple, tap cube directly in tray to evolve y->r->g->b!
    if (activeModal.kind === 'upgrade') {
      trayEl.classList.add('csr-mode-upgrade');
      chipBar.innerHTML = `<span class="csr-chip">↑${activeModal.left}</span><button type="button" class="csr-chip ok" data-ok>✓</button><button type="button" class="csr-chip cancel" data-cancel>✕</button>`;
      chipBar.querySelector('[data-ok]')?.addEventListener('click', () => {
        const card = activeModal.card;
        const plan = [];
        for (const k of ['y', 'r', 'g']) {
          const diff = me.spices[k] - activeModal.sim[k];
          if (diff > 0) for (let i = 0; i < diff; i++) plan.push(k);
        }
        activeModal = null;
        performMove({ type: 'play', cardId: card.id, plan });
      });
      chipBar.querySelector('[data-cancel]')?.addEventListener('click', () => { activeModal = null; render(); });
      return;
    }

    // 4) Trade multi-use: compact inline ×1 / ×2 / ×3 gold chips (no dimmed modal!)
    if (activeModal.kind === 'trade') {
      const mt = maxTradeTimes(me.spices, activeModal.card.cost);
      chipBar.innerHTML = Array.from({ length: mt }, (_, i) => `<button type="button" class="csr-chip" data-tr="${i + 1}">×${i + 1}</button>`).join('') + `<button type="button" class="csr-chip cancel" data-cancel>✕</button>`;
      chipBar.querySelectorAll('[data-tr]').forEach(b => b.addEventListener('click', () => {
        const mv = { type: 'play', cardId: activeModal.card.id, times: Number(b.dataset.tr) };
        activeModal = null;
        performMove(mv);
      }));
      chipBar.querySelector('[data-cancel]')?.addEventListener('click', () => { activeModal = null; render(); });
    }
  }

  function render() {
    const me = state.players[meSeat];
    headEl.innerHTML = `<div class="csr-title">CENTURY: SPICE ROAD · 센추리: 향신료의 길</div><div class="csr-sub">${state.players.length}인 · R${state.round} · 목표 ${state.targetCards}장</div>`;
    oppsEl.classList.toggle('csr-many', state.players.length >= 4);
    oppsEl.innerHTML = state.players.filter(o => o.seat !== meSeat).map(o => {
      const standUrl = (ctx.standingArt && o.characterId ? ctx.standingArt(o.characterId) : null) || o.standingUrl || (ctx.characterStanding && o.characterId ? ctx.characterStanding(o.characterId) : null);
      const initTxt = String(o.initial || o.name.slice(0, 1)).trim().slice(0, 2);
      const standHtml = standUrl
        ? `<img src="${standUrl}" alt="${o.name}" />`
        : `<span>${initTxt}</span>`;
      const qKey = state.phase === 'game_over' ? (state.winner === o.seat ? 'win' : 'lose') : (lastMood[o.seat] || 'start');
      const lineArr = o.lines?.[qKey] || [];
      const lineTxt = lineArr.length ? lineArr[0] : '';
      return `<div class="csr-opp ${state.turn === o.seat ? 'active' : ''}"><div class="csr-opp-stand" data-char-slot="${o.characterId || ''}" style="background:linear-gradient(180deg, ${o.color || '#6a3e28'} 0%, #24140e 100%);">${standHtml}</div><div class="csr-opp-body"><div class="csr-opp-top"><span class="csr-opp-name">${state.turn === o.seat ? '▸ ' : ''}${o.name}</span><span class="csr-opp-stat">${o.claimed.length}/${state.targetCards}장 금${o.gold} 은${o.silver}</span></div><div class="csr-opp-cubes">${SPICES.map(k => `<span class="csr-opp-cube-chip">${cubeUrls[k] ? `<img class="csr-opp-cube-img" src="${cubeUrls[k]}" alt="${SPICE_INFO[k].name}" />` : `<i class="csr-dot" style="background:${SPICE_INFO[k].hex};"></i>`}${o.spices[k]}</span>`).join('')}</div>${lineTxt ? `<div class="csr-opp-line">"${lineTxt}"</div>` : ''}</div></div>`;
    }).join('');
    const cur = state.players[state.turn];
    statusEl.classList.toggle('clickable', state.phase === 'game_over');
    statusEl.textContent = state.phase === 'game_over'
      ? `🏆 ${state.players[state.winner].name} 최종 승리! (눌러서 결과판 보기)`
      : state.phase === 'discard_overflow'
        ? (cur?.isBot ? `${cur.name}: 초과 큐브 정리 중...` : `캐러밴 10칸 초과! 버릴 큐브 선택`)
        : (state.log[state.log.length - 1]?.text || '내 차례 — 카드를 눌러 행동하세요');
    ptLabel.innerHTML = uiPointsUrl ? `<img class="csr-plaque-img" src="${uiPointsUrl}" alt="점수 카드" /><span class="csr-plaque-meta">금${state.goldCoins} · 은${state.silverCoins}</span>` : `<span class="csr-plaque">점수 카드</span><span class="csr-plaque-meta">금${state.goldCoins} · 은${state.silverCoins}</span>`;
    coinBar.innerHTML = [0, 1, 2, 3, 4].map(i => {
      if (i === 0 && state.goldCoins > 0) return coinGoldUrl ? `<span class="csr-coin-img-wrap"><img src="${coinGoldUrl}" alt="금화" /><span class="csr-coin-count">${state.goldCoins}</span></span>` : `<span class="csr-coin-badge csr-coin-gold">금+3 (${state.goldCoins})</span>`;
      if (i === 1 && state.silverCoins > 0) return coinSilverUrl ? `<span class="csr-coin-img-wrap"><img src="${coinSilverUrl}" alt="은화" /><span class="csr-coin-count">${state.silverCoins}</span></span>` : `<span class="csr-coin-badge csr-coin-silver">은+1 (${state.silverCoins})</span>`;
      return `<span></span>`;
    }).join('');
    mLabel.innerHTML = uiMarketUrl ? `<img class="csr-plaque-img" src="${uiMarketUrl}" alt="상인 시장" /><span class="csr-plaque-meta">1번 무료</span>` : `<span class="csr-plaque">상인 시장</span><span class="csr-plaque-meta">1번 무료</span>`;
    skipBar.innerHTML = state.market.map((m, idx) => {
      const list = [];
      for (const k of SPICES) for (let i = 0; i < (m.spices[k] || 0); i++) list.push(k);
      const isTarget = activeModal?.kind === 'acquire' && idx < activeModal.index;
      return `<div class="csr-skip-slot ${isTarget ? 'csr-skip-target' : ''}">${list.map(k => cubeUrls[k] ? `<img class="csr-skip-cube-img" src="${cubeUrls[k]}" alt="${SPICE_INFO[k].name}" />` : `<span class="csr-skip-cube" style="background:${SPICE_INFO[k].hex};"></span>`).join('')}</div>`;
    }).join('');
    const orderHtml = SPICES.map(k => cubeUrls[k] ? `<img src="${cubeUrls[k]}" alt="${SPICE_INFO[k].name}" />` : `<span style="color:${SPICE_INFO[k].hex};">■</span>`).join('<span class="csr-ord-sep">‹</span>');
    trayLabel.innerHTML = `<span class="csr-tray-title">나의 캐러밴 ${totalSpices(me.spices)}/10</span><span class="csr-order-pill" title="향신료 가치·업그레이드 순서 (오른쪽이 더 비쌈)">${orderHtml}</span><span class="csr-tray-meta">${me.claimed.length}/${state.targetCards}장 · 금${me.gold} 은${me.silver}</span>`;
    const displaySpices = (activeModal && activeModal.sim) ? activeModal.sim : me.spices;
    const cubes = [];
    for (const k of SPICES) for (let i = 0; i < (displaySpices[k] || 0); i++) cubes.push(k);
    const inDiscard = state.phase === 'discard_overflow' && state.turn === meSeat;
    const inAcquire = activeModal?.kind === 'acquire';
    const inUpgrade = activeModal?.kind === 'upgrade' && activeModal.left > 0;
    trayEl.innerHTML = Array.from({ length: 10 }, (_, i) => {
      const k = cubes[i];
      const tappable = k && (inDiscard || inAcquire || (inUpgrade && k !== 'b'));
      const inner = k ? (cubeUrls[k] ? `<img class="csr-cube-img" src="${cubeUrls[k]}" alt="${SPICE_INFO[k].name}" />` : `<span class="csr-cube" style="background:${SPICE_INFO[k].hex};"></span>`) : '';
      return `<div class="csr-slot ${tappable ? 'csr-tappable' : ''}" ${tappable ? `data-cube="${k}"` : ''}>${inner}</div>`;
    }).join('');
    trayEl.querySelectorAll('[data-cube]').forEach(slotEl => {
      slotEl.addEventListener('click', () => {
        const k = slotEl.dataset.cube;
        const fromR = rectOf(slotEl);
        if (inDiscard) {
          playSfx('play');
          if (fromR) burstSparks(fromR.left + fromR.width / 2, fromR.top + fromR.height / 2, '#ff8a75', 8);
          performMove({ type: 'discard_cube', spice: k });
        } else if (inAcquire) {
          const mR = rectOf(mHost);
          if (fromR && mR) flyCubeFx(fromR, mR, k, 0);
          playSfx('cube');
          activeModal.sim[k] -= 1;
          activeModal.pay.push(k);
          if (activeModal.pay.length === activeModal.index) {
            const mv = { type: 'acquire', index: activeModal.index, pay: activeModal.pay };
            activeModal = null;
            performMove(mv);
          } else {
            render();
          }
        } else if (inUpgrade && k !== 'b') {
          const nk = UP_NEXT[k];
          activeModal.sim[k] -= 1;
          activeModal.sim[nk] += 1;
          activeModal.left -= 1;
          if (fromR) {
            burstSparks(fromR.left + fromR.width / 2, fromR.top + fromR.height / 2, SPICE_INFO[nk].hex, 10);
            floatText(fromR.left + fromR.width / 2, fromR.top, '↑', SPICE_INFO[nk].hex, 18);
          }
          playSfx('upgrade');
          if (activeModal.left === 0) {
            const card = activeModal.card;
            const plan = [];
            for (const sp of ['y', 'r', 'g']) {
              const diff = me.spices[sp] - activeModal.sim[sp];
              if (diff > 0) for (let j = 0; j < diff; j++) plan.push(sp);
            }
            activeModal = null;
            performMove({ type: 'play', cardId: card.id, plan });
          } else {
            render();
          }
        }
      });
    });
    handLabel.textContent = `회수 대기 ${me.played.length}장`;
    restBtn.innerHTML = uiRestUrl ? `<small>회수 ${me.played.length}장</small>` : `<span>휴식</span><small>(회수 ${me.played.length}장)</small>`;
    restBtn.disabled = !(state.turn === meSeat && state.phase === 'action' && me.played.length > 0);
    syncCardZones();
    renderModal();
  }

  function rectOf(el) {
    if (!el || !el.getBoundingClientRect) return null;
    const r = el.getBoundingClientRect();
    return (r.width > 0 && r.height > 0) ? r : null;
  }

  function burstSparks(x, y, color = '#ffe27a', count = 14) {
    if (!doc.body) return;
    for (let i = 0; i < count; i++) {
      const sp = doc.createElement('div');
      sp.className = 'csr-fx-spark';
      sp.style.left = `${x}px`;
      sp.style.top = `${y}px`;
      sp.style.color = color;
      sp.style.background = color;
      doc.body.appendChild(sp);
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const dist = 28 + Math.random() * 44;
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist - 10;
      if (typeof sp.animate === 'function') {
        sp.animate([
          { transform: 'translate(-50%,-50%) scale(1.2)', opacity: 1 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.2)`, opacity: 0 }
        ], { duration: 480 + Math.random() * 200, easing: 'cubic-bezier(.15,.85,.3,1)', fill: 'forwards' })
          .finished.finally(() => sp.remove());
      } else {
        setTimeout(() => sp.remove(), 500);
      }
    }
  }

  function shockRing(x, y, color = '#ffe27a', maxScale = 4.5) {
    if (!doc.body) return;
    const ring = doc.createElement('div');
    ring.className = 'csr-fx-ring';
    ring.style.left = `${x}px`;
    ring.style.top = `${y}px`;
    ring.style.borderColor = color;
    doc.body.appendChild(ring);
    if (typeof ring.animate === 'function') {
      ring.animate([
        { transform: 'translate(-50%,-50%) scale(0.6)', opacity: 0.95 },
        { transform: `translate(-50%,-50%) scale(${maxScale})`, opacity: 0 }
      ], { duration: 460, easing: 'ease-out', fill: 'forwards' })
        .finished.finally(() => ring.remove());
    } else {
      setTimeout(() => ring.remove(), 460);
    }
  }

  function floatText(x, y, text, color = '#ffe88a', size = 16) {
    if (!doc.body) return;
    const el = doc.createElement('div');
    el.className = 'csr-fx-float';
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    el.style.fontSize = `${size}px`;
    doc.body.appendChild(el);
    if (typeof el.animate === 'function') {
      el.animate([
        { transform: 'translate(-50%,-20%) scale(0.65)', opacity: 0 },
        { transform: 'translate(-50%,-95%) scale(1.2)', opacity: 1, offset: 0.25 },
        { transform: 'translate(-50%,-220%) scale(0.95)', opacity: 0 }
      ], { duration: 860, easing: 'cubic-bezier(.2,.85,.3,1)', fill: 'forwards' })
        .finished.finally(() => el.remove());
    } else {
      setTimeout(() => el.remove(), 860);
    }
  }

  function flyCubeFx(fromRect, toRect, spiceKey, delayMs = 0) {
    if (!doc.body || !fromRect || !toRect) return;
    const c = cubeUrls[spiceKey] ? doc.createElement('img') : doc.createElement('div');
    c.className = cubeUrls[spiceKey] ? 'csr-fx-cube-img' : 'csr-fx-cube';
    if (cubeUrls[spiceKey]) c.src = cubeUrls[spiceKey];
    else c.style.background = SPICE_INFO[spiceKey]?.hex || '#e6b422';
    const sx = fromRect.left + fromRect.width / 2 - 9;
    const sy = fromRect.top + fromRect.height / 2 - 9;
    const ex = toRect.left + toRect.width / 2 - 9;
    const ey = toRect.top + toRect.height / 2 - 9;
    c.style.left = `${sx}px`;
    c.style.top = `${sy}px`;
    doc.body.appendChild(c);
    const dx = ex - sx, dy = ey - sy;
    const lift = Math.max(26, Math.hypot(dx, dy) * 0.28);
    if (typeof c.animate === 'function') {
      c.animate([
        { transform: 'translate(0,0) scale(0.6) rotate(0deg)', opacity: 0.9 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - lift}px) scale(1.35) rotate(140deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(1) rotate(270deg)`, opacity: 0.95 }
      ], { duration: 380, delay: delayMs, easing: 'cubic-bezier(.2,.85,.3,1.1)', fill: 'forwards' })
        .finished.finally(() => {
          burstSparks(ex + 7, ey + 7, SPICE_INFO[spiceKey]?.hex || '#ffe27a', 5);
          c.remove();
        });
    } else {
      setTimeout(() => c.remove(), 420 + delayMs);
    }
  }

  function flyCoinFx(fromRect, toRect, isGold) {
    if (!doc.body || !fromRect || !toRect) return;
    const cUrl = isGold ? coinGoldUrl : coinSilverUrl;
    const cn = cUrl ? doc.createElement('img') : doc.createElement('div');
    cn.className = cUrl ? 'csr-fx-coin-img' : 'csr-fx-coin';
    if (cUrl) { cn.src = cUrl; } else {
      cn.textContent = isGold ? '+3' : '+1';
      cn.style.background = isGold ? 'linear-gradient(180deg, #ffe27a, #c7901f)' : 'linear-gradient(180deg, #f3f6fa, #9ea8b4)';
    }
    const sx = fromRect.left + fromRect.width / 2 - 12;
    const sy = fromRect.top + fromRect.height / 2 - 12;
    const ex = toRect.left + toRect.width / 2 - 12;
    const ey = toRect.top + toRect.height / 2 - 12;
    cn.style.left = `${sx}px`;
    cn.style.top = `${sy}px`;
    doc.body.appendChild(cn);
    const dx = ex - sx, dy = ey - sy;
    if (typeof cn.animate === 'function') {
      cn.animate([
        { transform: 'translate(0,0) scale(0.7) rotateY(0deg)', opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 52}px) scale(1.45) rotateY(360deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.95) rotateY(720deg)`, opacity: 0.9 }
      ], { duration: 540, easing: 'cubic-bezier(.2,.85,.3,1.1)', fill: 'forwards' })
        .finished.finally(() => {
          burstSparks(ex + 12, ey + 12, isGold ? '#ffe27a' : '#e6eef8', 10);
          cn.remove();
        });
    } else {
      setTimeout(() => cn.remove(), 560);
    }
  }

  function pulseTraySlots(spicesDiff) {
    const slots = trayEl.querySelectorAll('.csr-slot');
    let count = 0;
    for (const k of SPICES) count += Math.max(0, spicesDiff[k] || 0);
    if (!slots.length) return;
    const start = Math.max(0, slots.length - Math.min(slots.length, count));
    for (let i = start; i < slots.length; i++) {
      slots[i].classList.remove('csr-pop');
      void slots[i].offsetWidth;
      slots[i].classList.add('csr-pop');
    }
  }

  function shakeBoard() {
    root.classList.remove('csr-shake');
    void root.offsetWidth;
    root.classList.add('csr-shake');
  }

  function playSfx(kind) {
    try {
      const AC = win.AudioContext || win.webkitAudioContext;
      if (!AC || !fx.on) return;
      if (!win.__csrAudio) win.__csrAudio = new AC();
      const ac = win.__csrAudio;
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      const now = ac.currentTime;
      const tone = (freq, dur, type = 'triangle', gain = 0.08, delay = 0) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type; o.frequency.setValueAtTime(freq, now + delay);
        g.gain.setValueAtTime(0.001, now + delay);
        g.gain.exponentialRampToValueAtTime(gain, now + delay + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
        o.connect(g); g.connect(ac.destination);
        o.start(now + delay); o.stop(now + delay + dur + 0.02);
      };
      if (kind === 'cube') { tone(520, 0.09, 'sine', 0.07); tone(660, 0.08, 'sine', 0.05, 0.04); }
      else if (kind === 'play') { tone(240, 0.11, 'triangle', 0.09); tone(320, 0.07, 'sine', 0.04, 0.03); }
      else if (kind === 'upgrade') { tone(440, 0.12, 'triangle', 0.07); tone(587, 0.12, 'triangle', 0.07, 0.06); tone(784, 0.18, 'sine', 0.08, 0.12); }
      else if (kind === 'rest') { tone(392, 0.12, 'sine', 0.06); tone(330, 0.14, 'sine', 0.05, 0.05); tone(262, 0.18, 'sine', 0.05, 0.1); }
      else if (kind === 'score') { tone(523, 0.18, 'triangle', 0.09); tone(659, 0.18, 'triangle', 0.09, 0.07); tone(784, 0.24, 'triangle', 0.1, 0.14); tone(1047, 0.34, 'sine', 0.11, 0.21); }
    } catch (_) {}
  }

  function performMove(move) {
    if (disposed || !move) return;
    const actor = state.players[state.turn];
    const beforeSp = cloneSpices(actor.spices);
    const beforeGold = actor.gold, beforeSilver = actor.silver;
    const isMe = state.turn === meSeat;
    const trayRect = rectOf(trayEl);
    const mRect = rectOf(mHost);
    const ptRect = rectOf(ptHost);
    const handRect = rectOf(handHost);
    const restRect = rectOf(restBtn);
    const coinRect = rectOf(coinBar);
    const oppRect = rectOf(oppsEl);

    applyMove(state, move);
    const ev = state.lastEvent;
    const afterSp = actor.spices;
    const diff = {};
    for (const k of SPICES) diff[k] = (afterSp[k] || 0) - (beforeSp[k] || 0);

    const targetRect = isMe ? trayRect : oppRect;
    if (move.type === 'play') {
      const gained = [];
      for (const k of SPICES) for (let i = 0; i < Math.max(0, diff[k]); i++) gained.push(k);
      if (gained.length && handRect && targetRect) {
        gained.slice(0, 6).forEach((k, i) => flyCubeFx(isMe ? handRect : oppRect, targetRect, k, i * 55));
        playSfx('cube');
      } else if (ev?.kind === 'powerUp') {
        if (targetRect) {
          shockRing(targetRect.left + targetRect.width / 2, targetRect.top + targetRect.height / 2, '#d88aff', 4.2);
          burstSparks(targetRect.left + targetRect.width / 2, targetRect.top + targetRect.height / 2, '#ffe27a', 14);
          floatText(targetRect.left + targetRect.width / 2, targetRect.top + targetRect.height / 2, '▲ 업그레이드!', '#f0b8ff', 15);
        }
        playSfx('upgrade');
      } else {
        playSfx('play');
      }
      if (isMe && trayRect) pulseTraySlots(afterSp);
    } else if (move.type === 'acquire') {
      const gained = [];
      for (const k of SPICES) for (let i = 0; i < Math.max(0, diff[k]); i++) gained.push(k);
      if (gained.length && mRect && targetRect) {
        gained.slice(0, 6).forEach((k, i) => flyCubeFx(mRect, targetRect, k, i * 50));
      }
      if (move.pay?.length && mRect && targetRect) {
        move.pay.forEach((k, i) => flyCubeFx(targetRect, mRect, k, i * 45));
      }
      playSfx('play');
    } else if (move.type === 'claim') {
      const pts = ev?.pts || 0;
      const fxX = ptRect ? ptRect.left + ptRect.width / 2 : 200;
      const fxY = ptRect ? ptRect.top + ptRect.height / 2 : 220;
      shockRing(fxX, fxY, '#ffe27a', 5.2);
      burstSparks(fxX, fxY, '#ffe27a', 22);
      floatText(fxX, fxY, `+${pts}점!`, '#ffe88a', 22);
      shakeBoard();
      if (actor.gold > beforeGold && coinRect && targetRect) flyCoinFx(coinRect, targetRect, true);
      if (actor.silver > beforeSilver && coinRect && targetRect) flyCoinFx(coinRect, targetRect, false);
      playSfx('score');
      if (targetRect) fx.popup(isMe ? trayEl : oppsEl, pts, { eventId: ev?.id });
    } else if (move.type === 'rest') {
      if (restRect) {
        shockRing(restRect.left + restRect.width / 2, restRect.top + restRect.height / 2, '#d88aff', 4.8);
        burstSparks(restRect.left + restRect.width / 2, restRect.top + restRect.height / 2, '#f6df9d', 12);
        floatText(restRect.left + restRect.width / 2, restRect.top, '회수 완료!', '#f6df9d', 14);
      }
      playSfx('rest');
    } else if (move.type === 'discard_cube') {
      if (targetRect) floatText(targetRect.left + targetRect.width / 2, targetRect.top, `${SPICE_INFO[move.spice].name} 정리`, '#ffb89e', 13);
      playSfx('play');
    }

    if (ev && ev.seat != null) {
      const mKey = (ev.kind === 'win') ? 'win' : (ev.kind === 'loss') ? 'bad' : (ev.kind === 'score' || ev.kind === 'gain' || ev.kind === 'powerUp') ? 'good' : null;
      if (mKey) {
        lastMood[ev.seat] = mKey;
        try {
          const pSay = state.players[ev.seat];
          const fb = pSay?.lines?.[mKey]?.[0] || '';
          if (pSay?.isBot && ctx.dialogue?.say) ctx.dialogue.say(ev.seat, mKey, { eventId: ev.id, fallback: fb });
        } catch {}
      }
    }
    if (ev && fx.play) {
      const map = { gain: 'gain', loss: 'loss', powerUp: 'powerUp', combo: 'combo', score: 'score', win: 'win' };
      if (map[ev.kind]) fx.play(map[ev.kind], { eventId: ev.id, numberPresented: ev.kind === 'score' });
    }
    statusEl.classList.remove('csr-flash');
    void statusEl.offsetWidth;
    statusEl.classList.add('csr-flash');
    render();
    if (state.phase === 'game_over' && ctx.finish) {
      burstSparks(200, 320, '#ffe27a', 36);
      shockRing(200, 320, '#ffe27a', 7);
      shakeBoard();
      playSfx('score');
      showResultBoard();
      ctx.finish(result(state));
      return;
    }
    scheduleBot();
  }

  function showResultBoard() {
    if (state.phase !== 'game_over') return;
    modalLayer.querySelectorAll('.csr-res-bg').forEach(n => n.remove());
    const ranked = state.players.map(p => ({
      seat: p.seat, name: p.name, claimedCount: p.claimed.length,
      gold: p.gold || 0, silver: p.silver || 0,
      ...playerScore(p)
    })).sort((a, b) => (b.total !== a.total ? b.total - a.total : b.seat - a.seat));
    const winner = ranked[0];
    const meRow = ranked.find(r => r.seat === meSeat) || ranked[0];
    const cmp = winner.seat === meSeat ? (ranked[1] || winner) : winner;
    const dCard = meRow.cardPts - cmp.cardPts;
    const dCoin = meRow.coinPts - cmp.coinPts;
    const dCube = meRow.cubePts - cmp.cubePts;
    const diffTotal = meRow.total - cmp.total;

    const reasons = [];
    const entries = [
      { label: '주문 카드 점수', diff: dCard },
      { label: '금·은화 보너스', diff: dCoin },
      { label: '남은 향신료(빨/초/갈)', diff: dCube }
    ].sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
    const top = entries[0];
    if (winner.seat === meSeat) {
      if (diffTotal === 0) reasons.push('동점 타이브레이커 승부!');
      else reasons.push(`${cmp.name}보다 +${diffTotal}점 차 승리!`);
      if (top.diff > 0) reasons.push(`핵심 승리 요인: ${top.label} +${top.diff}점 우세`);
    } else {
      reasons.push(`${winner.name}에게 ${Math.abs(diffTotal)}점 차 패배`);
      if (top.diff < 0) reasons.push(`핵심 패인: ${top.label} ${top.diff}점 열세`);
    }

    const bg = doc.createElement('div');
    bg.className = 'csr-res-bg';
    const card = doc.createElement('div');
    card.className = 'csr-res-card';
    card.addEventListener('click', e => e.stopPropagation());

    const rowsHtml = ranked.map((r, i) => `
      <tr class="${i === 0 ? 'win' : ''}">
        <td>${i === 0 ? '👑' : `${i + 1}위`}</td>
        <td class="name"><span class="csr-badge-dot" style="background:${state.players[r.seat]?.color || '#8c5a32'};">${state.players[r.seat]?.initial || r.name.slice(0,1)}</span>${r.name}${r.seat === meSeat ? ' (나)' : ''}</td>
        <td>${r.cardPts}<br><span style="font-size:9px;opacity:.75;">(${r.claimedCount}장)</span></td>
        <td>${r.coinPts}<br><span style="font-size:9px;opacity:.75;">금${r.gold}·은${r.silver}</span></td>
        <td>${r.cubePts}</td>
        <td class="tot">${r.total}</td>
      </tr>
    `).join('');

    card.innerHTML = `
      <div class="csr-res-title">🏆 ${winner.name} 최종 승리!</div>
      <div class="csr-res-sub">${reasons.join('<br>')}</div>
      ${(() => {
        const opp = state.players.find(p => p.seat !== meSeat && p.lines);
        if (!opp) return '';
        const q = (state.winner === opp.seat ? opp.lines.win : opp.lines.lose)?.[0];
        return q ? `<div class="csr-res-quote">${opp.name}: "${q}"</div>` : '';
      })()}
      <table class="csr-res-table">
        <thead><tr><th>순위</th><th>플레이어</th><th>주문 카드</th><th>금·은화</th><th>잔여 큐브</th><th>총점</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="csr-res-note">계산식: 주문 카드 점수 + 금화×3 + 은화×1 + 남은 빨·초·갈 큐브 각 1점</div>
      <div class="csr-zoom-actions">
        <button type="button" class="csr-zoom-btn close" data-close-res>보드 보기</button>
        <button type="button" class="csr-zoom-btn gold" data-new-res>새 게임</button>
      </div>
    `;
    card.querySelector('[data-close-res]')?.addEventListener('click', () => bg.remove());
    card.querySelector('[data-new-res]')?.addEventListener('click', () => {
      bg.remove();
      const hostNew = doc.querySelector('#newBtn, [data-new-game], .host-new-btn');
      if (hostNew) hostNew.click();
      else if (typeof ctx.onRestart === 'function') ctx.onRestart();
    });
    bg.addEventListener('click', () => bg.remove());
    bg.appendChild(card);
    modalLayer.appendChild(bg);
  }

  function scheduleBot() {
    if (botTimer) clearTimeout(botTimer);
    if (disposed || state.phase === 'game_over') return;
    if (state.players[state.turn]?.isBot) {
      botTimer = setTimeout(() => {
        if (disposed) return;
        const m = botChoose(state);
        if (m) performMove(m);
      }, 600);
    }
  }

  restBtn.addEventListener('click', () => {
    if (state.turn === meSeat && state.phase === 'action' && state.players[meSeat].played.length > 0) {
      performMove({ type: 'rest' });
    }
  });

  if (win.ResizeObserver) {
    resizeObs = new win.ResizeObserver(() => kit.refreshLayout());
    resizeObs.observe(root);
  }

  render();
  scheduleBot();

  return {
    destroy() {
      disposed = true;
      if (botTimer) clearTimeout(botTimer);
      resizeObs?.disconnect();
      kit.dispose();
      fx.releaseScope?.();
      root.remove();
    }
  };
}

// SDK adapter: expose both existing upgrade choices, including the exact
// targeted plan returned by the original AI. No change to the rule engine.
function sdkLegalMoves(s) {
  const moves = legalMoves(s);
  if (s.phase !== 'action') return moves;
  const p = s.players[s.turn], goal = chooseBotGoal(s, p);
  if (!goal) return moves;
  for (const m of moves.slice()) {
    if (m.type !== 'play' || !Array.isArray(m.plan)) continue;
    const card = p.hand.find(c => c.id === m.cardId);
    const plan = targetedUpgradePlan(p.spices, card.steps, goal.cost);
    if (plan.length && JSON.stringify(plan) !== JSON.stringify(m.plan)) moves.push({ ...m, plan });
  }
  return moves;
}
const sdkBotChoose = (s, traits) => ({ move: botChoose(s, traits), reason: 'game-policy' });
export default { meta, newGame, currentSeat, isOver, legalMoves: sdkLegalMoves, applyMove, botChoose: sdkBotChoose, result, viewFor, mount };
