import {attachCardUiPreset} from '../../sdk/src/card-ui-presets.js';
import {reconcileVisibleCardNodes} from '../../sdk/src/card-hand.js';
// 폭발 고양이 — 정식 게임(2026-12-01 이식). 옛 개인용 패키지 v0.8(통짜 HTML)의 규칙·봇을 그대로 옮겼다.
// 카드 56장: 폭발 고양이 4 · 해체 6 · 공격 4 · 건너뛰기 4 · 섞기 4 · 미래 보기 5 · 무효화 5 · 부탁 4 · 고양이 5종 × 4.
// 준비: 각자 해체 1장 + 7장을 나눈 뒤 남은 해체 2장과 폭발 고양이 (인원-1)장을 덱에 섞고 나머지는 제외(원작 규칙).
// 그림(원작 카드 그림)은 저장소에 없다 → 자산 JSON(그림 그룹 card-<종류>, back, bg). 없으면 기본 카드 모양.

// ---------- 카드 ----------
export const TYPES = {
  exploding_kitten: { name: '폭발 고양이', count: 4, icon: '💣', color: '#e66a55', desc: '뽑으면 폭발!' },
  defuse: { name: '폭탄 해체', count: 6, icon: '🧯', color: '#88b971', desc: '폭탄을 해체해 생존' },
  attack: { name: '공격', count: 4, icon: '⚔️', color: '#ed9848', desc: '다음 사람에게 2턴' },
  skip: { name: '건너뛰기', count: 4, icon: '⏭️', color: '#609ed9', desc: '안 뽑고 턴 종료' },
  shuffle: { name: '섞기', count: 4, icon: '🔀', color: '#9484b8', desc: '뽑기 더미 섞기' },
  see_future: { name: '미래 보기', count: 5, icon: '🔮', color: '#d88db9', desc: '맨 위 3장 확인' },
  nope: { name: '무효화', count: 5, icon: '🛑', color: '#d96469', desc: '행동 하나 취소' },
  favor: { name: '부탁', count: 4, icon: '🎁', color: '#a5a0a8', desc: '상대가 1장 줌' },
  taco_cat: { name: '타코 고양이', count: 4, icon: '🌮', color: '#e4be6a', desc: '같은 카드 조합' },
  watermelon_cat: { name: '수박 고양이', count: 4, icon: '🍉', color: '#82ba99', desc: '같은 카드 조합' },
  potato_cat: { name: '감자 고양이', count: 4, icon: '🥔', color: '#c4a17a', desc: '같은 카드 조합' },
  rainbow_cat: { name: '무지개 고양이', count: 4, icon: '🌈', color: '#a9a2e5', desc: '같은 카드 조합' },
  beard_cat: { name: '수염 고양이', count: 4, icon: '🧔', color: '#b0a7a0', desc: '같은 카드 조합' }
};
export const TYPE_IDS = Object.keys(TYPES);
const DETAIL = {
  exploding_kitten: '이 카드를 뽑으면 폭발해. 해체 카드가 없으면 게임에서 탈락해.',
  defuse: '폭발 고양이를 뽑았을 때 자동으로 한 장 사용해. 살아남으면 폭발 고양이를 덱의 원하는 위치에 비밀리에 다시 넣어.',
  attack: '카드를 뽑지 않고 차례를 끝내. 다음 사람은 2턴을 해야 해. 공격받은 상태에서 다시 공격하면 남은 턴에 2턴을 더해서 넘겨.',
  skip: '카드를 뽑지 않고 현재 1턴을 끝내. 공격으로 여러 턴을 받았다면 한 턴만 줄어들어.',
  shuffle: '뽑기 더미를 무작위로 섞어. 카드 순서는 누구도 볼 수 없어.',
  see_future: '뽑기 더미 맨 위의 카드 3장(또는 남아 있는 카드 전부)을 혼자 확인해. 순서는 바뀌지 않아.',
  nope: '다른 행동 카드나 조합을 취소해. 무효화도 다시 무효화할 수 있어. 폭발과 해체는 취소할 수 없어.',
  favor: '상대 한 명을 골라. 그 사람이 자기 손패에서 줄 카드 한 장을 선택해.'
};
const CAT_DETAIL = '혼자서는 효과가 없어. 같은 이름의 카드 2장 또는 3장을 모아서 사용해.';
export const detailOf = t => DETAIL[t] || CAT_DETAIL;
export const typeOf = id => id.slice(0, id.lastIndexOf('_'));
export const numOf = id => +id.slice(id.lastIndexOf('_') + 1);
export const fullDeck = () => TYPE_IDS.flatMap(t => Array.from({ length: TYPES[t].count }, (_, i) => `${t}_${String(i + 1).padStart(2, '0')}`));
const ACTIONS = ['attack', 'skip', 'shuffle', 'see_future', 'favor'];
const comboName = n => `${n}장 조합`;
export const artGroup = t => 'card-' + t.replace(/_/g, '-');   // 그림 그룹 id(영구): card-exploding-kitten …
export const actionName = t => (t === 'combo2' ? comboName(2) : t === 'combo3' ? comboName(3) : TYPES[t] ? TYPES[t].name : t);

// ---------- 규칙 ----------
const P = (s, seat) => s.players[seat];
const aliveSeats = s => s.players.map((p, i) => (p.alive ? i : -1)).filter(i => i >= 0);
const nextAlive = (s, seat) => { do seat = (seat + 1) % s.n; while (!s.players[seat].alive); return seat; };
const countType = (hand, t) => hand.reduce((k, id) => k + (typeOf(id) === t ? 1 : 0), 0);
const takeType = (hand, t) => { const i = hand.findIndex(id => typeOf(id) === t); return i < 0 ? null : hand.splice(i, 1)[0]; };
export const targetsOf = s => aliveSeats(s).filter(i => i !== s.current && s.players[i].hand.length > 0);
const ev = (s, e) => s.ev.push(e);

function newGame({ players, rng }) {
  const n = players.length;
  if (n < 2 || n > 4) throw new Error('폭발 고양이는 2~4인');
  const all = fullDeck();
  const bombs = all.filter(id => typeOf(id) === 'exploding_kitten');
  const def = all.filter(id => typeOf(id) === 'defuse');
  let other = all.filter(id => !['exploding_kitten', 'defuse'].includes(typeOf(id)));
  const ps = players.map(() => ({ alive: true, hand: [def.shift()] }));
  other = rng.shuffle(other);
  for (const p of ps) p.hand.push(...other.splice(0, 7));
  other.push(...def.splice(0, 2), ...bombs.splice(0, n - 1));   // 원작 규칙대로 나눠 준 뒤에 해체 2장·폭탄을 덱에(v0.8은 해체를 먼저 섞어 손에 2장이 갈 수 있었음)
  const removed = [...def];
  removed.push(...bombs);
  const s = {
    v: 1, n, humanSeat: players.findIndex(p => p.human),
    players: ps, deck: rng.shuffle(other), discard: [], removed,
    pending: null, phase: 'turn', current: rng.int(n), turnsLeft: 1, attacked: false, turn: 1,
    action: null, peek: null, gift: null,
    memory: players.map(() => []),      // 자리마다 "내가 아는 덱 맨 위부터의 카드 종류"(null = 모름)
    out: [], winner: null, moves: 0, ev: []
  };
  check(s);
  return s;
}

function finishTurn(s, dead = false) {
  const alive = aliveSeats(s);
  if (alive.length === 1) { s.winner = alive[0]; s.phase = 'over'; ev(s, { k: 'win', seat: alive[0] }); return; }
  if (!dead && s.turnsLeft > 1) { s.turnsLeft--; s.turn++; ev(s, { k: 'again', seat: s.current, left: s.turnsLeft }); return; }
  s.current = nextAlive(s, s.current);
  s.turnsLeft = 1; s.attacked = false; s.turn++; s.phase = 'turn';
  ev(s, { k: 'turn', seat: s.current });
}

function doDraw(s) {
  const seat = s.current, p = P(s, seat), id = s.deck.shift();
  if (!id) throw new Error('덱이 비었음');
  for (const m of s.memory) m.shift();
  if (typeOf(id) !== 'exploding_kitten') { p.hand.push(id); ev(s, { k: 'draw', seat, id }); finishTurn(s); return; }
  ev(s, { k: 'bomb', seat, id });
  const d = takeType(p.hand, 'defuse');
  if (d) { s.discard.push(d); s.pending = id; s.phase = 'insert'; ev(s, { k: 'defuse', seat, id: d }); return; }
  s.discard.push(...p.hand.splice(0), id); p.alive = false; s.out.push(seat);
  ev(s, { k: 'out', seat });
  finishTurn(s, true);
}

function doInsert(s, pos) {
  const seat = s.current;
  s.deck.splice(pos, 0, s.pending);
  s.memory = s.memory.map((m, i) => {
    if (i !== seat) return [];
    while (m.length < pos) m.push(null);
    m.splice(pos, 0, 'exploding_kitten');
    return m;
  });
  s.pending = null; s.phase = 'turn';
  ev(s, { k: 'insert', seat });
  finishTurn(s);
}

function startAction(s, a) {
  s.action = { ...a, actor: s.current, respond: nextAlive(s, s.current), passes: 0, nopes: 0 };
  s.phase = 'react';
}

function resolveAction(s, rng) {
  const a = s.action;
  s.action = null; s.phase = 'turn';
  if (a.nopes % 2) { ev(s, { k: 'cancel', seat: a.actor, type: a.type }); return; }
  switch (a.type) {
    case 'attack': {
      const turns = s.attacked ? s.turnsLeft + 2 : 2;
      s.current = nextAlive(s, s.current); s.turnsLeft = turns; s.attacked = true; s.turn++;
      ev(s, { k: 'attack', seat: a.actor, to: s.current, turns }); break;
    }
    case 'skip': ev(s, { k: 'skip', seat: a.actor }); finishTurn(s); break;
    case 'shuffle': s.deck = rng.shuffle(s.deck); s.memory = s.memory.map(() => []); ev(s, { k: 'shuffle', seat: a.actor }); break;
    case 'see_future': s.peek = s.deck.slice(0, 3); s.memory[a.actor] = s.peek.map(typeOf); s.phase = 'peek'; ev(s, { k: 'peek', seat: a.actor }); break;
    case 'favor':
      if (!P(s, a.target).hand.length) { ev(s, { k: 'nothing', seat: a.actor, from: a.target }); break; }
      s.gift = { from: a.target, to: a.actor }; s.phase = 'gift'; break;
    case 'combo2': case 'combo3': {
      const from = P(s, a.target), to = P(s, a.actor);
      const ix = a.type === 'combo2' ? (from.hand.length ? rng.int(from.hand.length) : -1) : from.hand.findIndex(id => typeOf(id) === a.wanted);
      if (ix >= 0) { const id = from.hand.splice(ix, 1)[0]; to.hand.push(id); ev(s, { k: 'steal', seat: a.actor, from: a.target, id, named: a.type === 'combo3' }); }
      else ev(s, { k: 'nothing', seat: a.actor, from: a.target, wanted: a.wanted });
      break;
    }
    default: throw new Error('모르는 행동');
  }
}

function legalMoves(s) {
  if (s.phase === 'over') return [];
  const seat = currentSeat(s), p = P(s, seat);
  if (s.phase === 'insert') return Array.from({ length: s.deck.length + 1 }, (_, pos) => ({ t: 'insert', pos }));
  if (s.phase === 'peek') return [{ t: 'peekDone' }];
  if (s.phase === 'gift') return [...new Set(p.hand.map(typeOf))].map(type => ({ t: 'give', type }));
  if (s.phase === 'react') return countType(p.hand, 'nope') ? [{ t: 'react', nope: false }, { t: 'react', nope: true }] : [{ t: 'react', nope: false }];
  const out = [{ t: 'draw' }], targets = targetsOf(s), have = new Set(p.hand.map(typeOf));
  for (const type of ACTIONS) {
    if (!have.has(type)) continue;
    if (type === 'favor') targets.forEach(target => out.push({ t: 'play', type, target }));
    else out.push({ t: 'play', type });
  }
  for (const type of have) {
    const k = countType(p.hand, type);
    if (k >= 2) for (const target of targets) {
      out.push({ t: 'combo', type, n: 2, target });
      if (k >= 3) for (const wanted of TYPE_IDS) if (wanted !== 'exploding_kitten') out.push({ t: 'combo', type, n: 3, target, wanted });
    }
  }
  return out;
}

function currentSeat(s) {
  if (s.phase === 'react') return s.action.respond;
  if (s.phase === 'gift') return s.gift.from;
  return s.current;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function applyMove(s, m, rng) {
  if (s.phase === 'over') throw new Error('끝난 게임');
  if (!legalMoves(s).some(x => same(x, m))) throw new Error('규칙에 맞지 않는 수: ' + JSON.stringify(m));
  const seat = currentSeat(s), p = P(s, seat);
  s.ev = []; s.moves++;
  switch (m.t) {
      case 'draw': doDraw(s); break;
      case 'insert': doInsert(s, m.pos); break;
      case 'peekDone': s.peek = null; s.phase = 'turn'; break;
      case 'give': {
        const id = takeType(p.hand, m.type); P(s, s.gift.to).hand.push(id);
        ev(s, { k: 'give', seat, to: s.gift.to, id }); s.gift = null; s.phase = 'turn'; break;
      }
      case 'play': {
        const id = takeType(p.hand, m.type); s.discard.push(id);
        startAction(s, { type: m.type, target: m.target == null ? null : m.target, ids: [id] });
        ev(s, { k: 'play', seat, type: m.type, target: s.action.target, ids: [id] }); break;
      }
      case 'combo': {
        const ids = Array.from({ length: m.n }, () => takeType(p.hand, m.type)); s.discard.push(...ids);
        startAction(s, { type: 'combo' + m.n, cat: m.type, target: m.target, wanted: m.n === 3 ? m.wanted : null, ids });
        ev(s, { k: 'combo', seat, type: m.type, n: m.n, target: m.target, wanted: m.n === 3 ? m.wanted : null, ids }); break;
      }
      case 'react': {
        const a = s.action;
        if (m.nope) {
          const id = takeType(p.hand, 'nope'); s.discard.push(id);
          a.nopes++; a.passes = 0;
          ev(s, { k: 'nope', seat, id, nopes: a.nopes, type: a.type, actor: a.actor });
        } else a.passes++;
        if (a.passes >= aliveSeats(s).length) resolveAction(s, rng);   // 무작위(섞기·무작위 1장)는 전달받은 rng로만
        else a.respond = nextAlive(s, seat);
        break;
      }
  }
  check(s);
}

// 카드 보존·폭탄 수·단계 정합성(옛 판의 assert 그대로)
function check(s) {
  const cards = [...s.deck, ...s.discard, ...s.removed, ...s.players.flatMap(p => p.hand), ...(s.pending ? [s.pending] : [])];
  if (cards.length !== 56 || new Set(cards).size !== 56) throw new Error('카드 보존 위반');
  if (s.players.some(p => p.hand.some(id => typeOf(id) === 'exploding_kitten'))) throw new Error('손에 폭탄');
  const alive = aliveSeats(s).length;
  if (s.deck.filter(id => typeOf(id) === 'exploding_kitten').length + (s.pending ? 1 : 0) !== alive - 1) throw new Error('폭탄 수 위반');
  if (s.players.some(p => !p.alive && p.hand.length)) throw new Error('탈락자 손패');
  if (s.phase !== 'over' && !P(s, s.current).alive) throw new Error('탈락자 차례');
  if ((s.phase === 'react') !== !!s.action || (s.phase === 'peek') !== !!s.peek || (s.phase === 'gift') !== !!s.gift || (s.phase === 'insert') !== !!s.pending) throw new Error('단계 불일치');
  if (s.turnsLeft < 1) throw new Error('남은 턴 오류');
}

// ---------- 봇 (v0.8 두뇌 그대로, 성향은 캐릭터 traits에서) ----------
// 봇은 자기 손패 + 자기가 본 덱 위 카드(memory) + 공개 정보만 본다.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function profileOf(tr = {}) {
  const sk = tr.skill ?? 5;
  return {
    risk: clamp(1 - (tr.risk ?? 5) / 10 * 0.9, 0.25, 0.85),     // 높을수록 조심(옛 '겁쟁이' .75)
    aggression: clamp((tr.aggression ?? 5) / 10, 0.2, 0.95),
    patience: clamp((tr.patience ?? 5) / 10, 0.2, 0.95),
    power: clamp(0.5 + sk * 0.065, 0.55, 1.15),                    // 옛 난이도 쉬움 .62 · 보통 1 · 어려움 1.14
    easy: sk <= 3, skill: Math.max(1,Math.min(10,Math.round(sk))), memoryDepth: sk<=3?1:sk<=6?2:3
  };
}
function botTurn(s, seat, pr, r) {
  const hand = P(s, seat).hand, have = t => hand.some(id => typeOf(id) === t), def = countType(hand, 'defuse');
  const known = s.memory[seat].slice(0,pr.memoryDepth), remaining = s.deck.length, bombs = aliveSeats(s).length - 1, turnsLeft = s.turnsLeft;
  const estimated=pr.skill<=3?(remaining<=4?.65:remaining<=10?.35:.12):pr.skill<=5?Math.min(1,Math.ceil(bombs/Math.max(1,remaining)*5)/5):Math.min(1,bombs/Math.max(1,remaining));
  const risk = known[0] === 'exploding_kitten' ? 1 : known[0] ? 0 : estimated;
  const tg = targetsOf(s).map(i => ({ id: i, count: P(s, i).hand.length, distance: (i - seat + s.n) % s.n })).sort((a, b) => b.count - a.count || a.distance - b.distance);
  const target = tg.length ? tg[0].id : null;
  const act = t => (t === 'favor' ? { t: 'play', type: t, target } : { t: 'play', type: t });
  const pick = types => types.find(have);
  if (pr.easy && risk < 1 && r() < 0.22) return { move: { t: 'draw' }, reason: 'easy' };
  // 본 폭탄은 확실한 정보 — 피한다. 섞으면 그 기억도 사라진다.
  if (risk === 1) { const t = pick(pr.aggression > 0.65 ? ['attack', 'skip', 'shuffle'] : ['skip', 'attack', 'shuffle']); if (t) return { move: act(t), reason: 'dodge' }; }
  const groups = {}; for (const id of hand) (groups[typeOf(id)] ??= []).push(id);
  const cats = Object.entries(groups).filter(([t, ids]) => ids.length >= 2 && t.endsWith('_cat'));
  if (target !== null && cats.length) {
    const triple = cats.find(([, ids]) => ids.length >= 3);
    if (pr.skill>=5 && triple && !def && r() < 0.8 * pr.power) return { move: { t: 'combo', type: triple[0], n: 3, target, wanted: 'defuse' }, reason: 'combo3' };
    if (r() < Math.min(0.85, (0.18 + pr.aggression * 0.42 + (def ? 0 : 0.18)) * pr.power)) return { move: { t: 'combo', type: cats[0][0], n: 2, target }, reason: 'combo2' };
  }
  if (risk === 0) {
    if (turnsLeft > 1 && known[1] === 'exploding_kitten' && have('attack') && pr.aggression > 0.6 && r() < 0.45 * pr.power) return { move: act('attack'), reason: 'pass-bomb' };
    return { move: { t: 'draw' }, reason: 'safe' };
  }
  if (!known[0] && have('see_future') && r() < Math.min(0.94, (risk * (1 + pr.patience) + 0.1 * (turnsLeft - 1)) * pr.power)) return { move: act('see_future'), reason: 'peek' };
  const danger = Math.min(1, risk * (def ? 0.65 : 1.65) * (0.65 + pr.risk) + 0.12 * (turnsLeft - 1));
  if (r() < Math.min(0.96, danger * pr.power)) { const t = pick(pr.aggression > 0.6 ? ['attack', 'skip'] : ['skip', 'attack']); if (t) return { move: act(t), reason: 'danger' }; }
  if (target !== null && have('favor') && r() < Math.min(0.7, (def ? 0.12 : 0.32) * pr.power)) return { move: act('favor'), reason: 'favor' };
  if (pr.skill>=6 && target !== null && !def && risk > 0.35) {
    const pair = Object.entries(groups).find(([t, ids]) => ids.length >= 2 && ['favor', 'see_future', 'shuffle', 'nope'].includes(t));
    if (pair && r() < 0.35 * pr.power) return { move: { t: 'combo', type: pair[0], n: 2, target }, reason: 'combo2' };
  }
  if (turnsLeft === 1 && have('attack') && r() < pr.aggression * 0.14 * pr.power) return { move: act('attack'), reason: 'attack' };
  return { move: { t: 'draw' }, reason: 'draw' };
}
function botReact(s, seat, pr, r) {
  const a = s.action, has = countType(P(s, seat).hand, 'nope') > 0, own = a.actor === seat;
  const targeted = ['favor', 'combo2', 'combo3'].includes(a.type) && a.target === seat;
  const attacked = a.type === 'attack' && nextAlive(s, a.actor) === seat;
  const k = pr.easy ? 0.55 : pr.power;
  const use = has && (a.nopes % 2 ? own && r() < 0.65 * k : !own && (attacked || targeted) && r() < Math.min(0.98, (attacked ? 0.83 : a.type === 'combo3' && a.wanted === 'defuse' ? 0.9 : 0.55) * k));
  return { move: { t: 'react', nope: use }, reason: use ? 'nope' : 'pass' };
}
function botGift(s, seat) {
  const hand = P(s, seat).hand;
  const rank = t => (t === 'defuse' ? 100 : t === 'nope' ? 50 : t === 'attack' ? 40 : t === 'skip' ? 35 : t.endsWith('_cat') ? (countType(hand, t) > 1 ? 18 : 0) : 10);
  const t = [...new Set(hand.map(typeOf))].sort((a, b) => rank(a) - rank(b))[0];
  return { move: { t: 'give', type: t }, reason: 'gift' };
}
function botInsert(s, seat, pr, r) {
  const len = s.deck.length;
  let pos;
  if (!len) pos = 0;
  else if (pr.easy) pos = Math.floor(r() * (len + 1));
  else if (s.turnsLeft > 1) pos = len;                       // 아직 내가 더 뽑아야 하면 맨 아래
  else if (pr.aggression > 0.65 || r() < 0.6) pos = 0;      // 바로 다음 사람에게
  else pos = Math.min(len, Math.floor(r() * Math.min(4, len + 1)));
  return { move: { t: 'insert', pos }, reason: pos === 0 ? 'top' : 'hide' };
}
function botChoose(s, traits={}, rng, info) {
  if(traits.random||traits.skill===1)return {move:rng.pick(legalMoves(s)),reason:'random'};
  const seat = info && info.seat != null ? info.seat : currentSeat(s), pr = profileOf(traits), r = () => rng.next();
  if (s.phase === 'react') return botReact(s, seat, pr, r);
  if (s.phase === 'gift') return botGift(s, seat);
  if (s.phase === 'insert') return botInsert(s, seat, pr, r);
  if (s.phase === 'peek') return { move: { t: 'peekDone' }, reason: 'peek' };
  return botTurn(s, seat, pr, r);
}

// 우승자 1위, 나머지는 늦게 탈락할수록 앞. 점수 = 버텨 낸 상대 수.
function result(s) {
  const order = [s.winner, ...s.out.slice().reverse()];
  const ranking = order.map((seat, i) => ({ seat, rank: i + 1, score: s.n - 1 - i }));
  return { ranking, summary: `${s.turn}턴 · ${s.out.length}명 폭발`, detail: { turns: s.turn, out: s.out.slice() } };
}

// 멀티플레이: 각 좌석의 손패/미래 보기/기억만 공개. 비공개 카드 이동 사건도 마스킹.
function viewFor(s, seat) {
  const v = JSON.parse(JSON.stringify(s));
  v.humanSeat = seat;
  v.deck = Array(s.deck.length).fill(null);
  v.removed = Array(s.removed.length).fill(null);
  v.players.forEach((p, i) => { if (i !== seat) p.hand = Array(p.hand.length).fill(null); });
  v.memory = v.memory.map((m, i) => i === seat ? m : []);
  if (s.current !== seat) v.peek = null;
  v.ev = v.ev.map(e => {
    if ((e.k === 'draw' && e.seat !== seat) ||
        (e.k === 'give' && e.seat !== seat && e.to !== seat) ||
        (e.k === 'steal' && e.seat !== seat && e.from !== seat)) return { ...e, id: null };
    return e;
  });
  return v;
}
function remoteMoveOK(s, seat, m) {
  return !!s && s.phase !== 'over' && currentSeat(s) === seat && !!m && legalMoves(s).some(x => same(x, m));
}

const game = {
  meta: { id: 'exploding-kittens', name: '폭발 고양이', version: '1.1.1', players: { min: 2, max: 4 }, minutes: 15, campaign: null, autosave: { schema: 1 }, net: { guests: 1 } },
  viewFor,
  _t: { TYPES, fullDeck, typeOf, profileOf, targetsOf, check, remoteMoveOK },
  newGame,
  currentSeat,
  isOver: s => s.phase === 'over',
  legalMoves,
  applyMove,
  botChoose,
  result,
  mount(container, ctx) { return mountEK(this, container, ctx); }
};
export default game;

/*__UI__*/
// ---------- 화면: "고양이 술집의 낡은 나무 테이블" ----------
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function validState(st, n) {
  try { return !!st && st.v === 1 && st.n === n && Array.isArray(st.players) && st.players.length === n && (check(st), true); } catch { return false; }
}

function mountEK(self, container, ctx) {
  const rng = ctx.rng, th = ctx.theme || {}, n = ctx.players.length;
  const timers = new Set(), speech = {}, logs = [];
  const net = ctx.net || null, host = net?.role === 'host', guest = net?.role === 'guest';
  const offs = [], remote = seat => host && net.isRemote(seat);
  let dead = false, finished = false, busy = false, token = 0, waiting = false, lost = !!(guest && net.lost), botTimer = null;
  let queued = null, endRes = null, lastRev = guest ? net.rev : -1, pumping = false;
  const inbox = [];
  const resumed = !net && validState(ctx.resumeState, n) && ctx.players[ctx.resumeState.humanSeat] && ctx.players[ctx.resumeState.humanSeat].human;
  let s = guest ? net.view : resumed ? ctx.resumeState : self.newGame({ players: ctx.players, rng });
  const hs = guest ? net.seat : s.humanSeat;
  let sel = [], insertPos = 0, lastDraw = null;

  // 사용자 그림(자산 JSON): 그림마다 CSS 클래스 하나 — 카드 HTML에 데이터 주소를 반복해서 넣지 않는다
  const art = {}; let artCss = '';
  for (const t of [...TYPE_IDS, 'back', 'bg']) {
    const list = ctx.art ? ctx.art(t === 'back' || t === 'bg' ? t : artGroup(t)) : [];
    art[t] = list.length;
    list.forEach((u, k) => { artCss += `.g-exploding-kittens .ek-a-${t}-${k},.ek-flight-portal .ek-a-${t}-${k}{background-image:url("${u}")}`; });
  }
  const artCls = id => { const t = typeOf(id), k = art[t]; return k ? ` has-art ek-a-${t}-${(numOf(id) - 1) % k}` : ''; };

  const stage5Css="\n/* CLASSIC stage 5: game-scoped layout guards; card artwork stays independent. */\n[data-ui-theme] .g-exploding-kittens [data-ui-role][hidden]{display:none!important}\n[data-ui-theme] .g-exploding-kittens .ek-av[data-ui-role]{position:relative;display:grid;place-items:center;box-sizing:border-box;flex:none;border-radius:50%;padding:4px;overflow:visible;aspect-ratio:1}\n[data-ui-theme] .g-exploding-kittens .ek-av[data-ui-role]>.av{width:100%!important;height:100%!important;min-width:0;min-height:0;margin:0!important;border-radius:50%;overflow:hidden}\n[data-ui-theme] .g-exploding-kittens .ek-table[data-ui-role]:not(#_):not(#_){min-width:0;max-width:100%;isolation:auto}\n[data-ui-theme] .g-exploding-kittens [data-ui-role=\"panel-player\"]:not(#_):not(#_){min-width:0;isolation:auto}\n[data-ui-theme] .g-exploding-kittens [data-ui-role=\"counter-score\"]:not(#_):not(#_),[data-ui-theme] .g-exploding-kittens [data-ui-role=\"counter-resource\"]:not(#_):not(#_){padding:3px 6px;min-height:24px;max-width:100%;font-variant-numeric:tabular-nums}\n[data-ui-theme] .g-exploding-kittens [data-ui-role^=\"button-\"]:not(#_):not(#_){padding:5px 9px;min-height:44px;max-width:100%}\n[data-ui-theme] .g-exploding-kittens [data-ui-role=\"panel-modal\"]:not(#_):not(#_){max-width:100%;overflow:auto}\n[data-ui-theme] .g-exploding-kittens .ek-opp.on[data-ui-role],[data-ui-theme] .g-exploding-kittens .ek-handbox.on[data-ui-role]{outline:2px solid var(--acc);outline-offset:-2px}\n[data-ui-theme] .g-exploding-kittens .ek-say[data-ui-role]:not(#_):not(#_){position:absolute;left:6px;right:6px;top:calc(100% + 4px);z-index:6;color:var(--uik-light);padding:5px 7px;pointer-events:auto}\n[data-ui-theme] .g-exploding-kittens .ek-say[data-ui-role]::before{display:none}\n[data-ui-theme] .g-exploding-kittens .ek-tools{flex-wrap:wrap;min-width:0}\n[data-ui-theme] .g-exploding-kittens .ek-hh{flex-wrap:wrap;min-width:0}\n@media(max-width:599px){[data-ui-theme] .g-exploding-kittens .ek-opp[data-ui-role]:not(#_):not(#_){padding:4px;gap:4px}[data-ui-theme] .g-exploding-kittens .ek-av[data-ui-role]{width:30px;height:30px;padding:3px}[data-ui-theme] .g-exploding-kittens .ek-tools [data-ui-role^=\"button-\"]:not(#_):not(#_){font-size:12px;padding:4px 6px}[data-ui-theme] .g-exploding-kittens .ek-table[data-ui-role]:not(#_):not(#_){padding:6px}}\n";
  container.innerHTML = `<style>${CSS}${UI_COMIC}${stage5Css}${MOBILE_PORTRAIT_CSS}${EK_FLIGHT_CSS}${EK_PARTY_CSS}${artCss}</style>
    <div class="g-exploding-kittens${art.bg ? ' ek-a-bg-0 has-bg' : ''}" style="--acc:${th.accent || '#f0b36a'};--tb:${th.table || '#5a2e24'};--tb2:${th.table2 || '#2e1612'}">
      <div class="ek-top"><span class="ek-pill"></span><span class="ek-tb"><button data-ui-role="button-secondary" data-skin="button" data-a="log">기록</button><button data-ui-role="button-secondary" data-skin="button" data-a="rules">규칙</button></span></div>
      <div class="ek-opps"></div>
      <div data-ui-role="panel-standard" class="ek-table" data-skin="panel"></div>
      <div data-ui-role="panel-player" class="ek-handbox" data-skin="panel"></div>
      <div class="ek-act" hidden></div>
      <div class="ek-ov" hidden></div>
    </div>`;
  const q = x => container.querySelector(x);
  const root = q('.g-exploding-kittens'), pill = q('.ek-pill'), oppBox = q('.ek-opps'), table = q('.ek-table'), handBox = q('.ek-handbox'), actBox = q('.ek-act'), ov = q('.ek-ov');
  const fx = ctx.fx ? ctx.fx.scope(root) : new Proxy({}, { get: (t, k) => (k === 'on' ? false : k === 'scenes' ? [] : k === 'rect' || k === 'union' ? () => null : k === 'lock' || k === 'material' ? () => () => {} : () => Promise.resolve()) });
  // Flight is viewport-relative, outside the themed flex/overflow/transform tree.
  // Only fresh card faces enter it; no live button, panel, hand or FX material clone.
  const flightHost=document.createElement('div');flightHost.className='ek-flight-portal';flightHost.setAttribute('aria-hidden','true');document.body.append(flightHost);
  const flight=ctx.fx?.scope(flightHost)||fx;
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms); timers.add(id); return id; };
  const wait = ms => new Promise(res => later(res, ctx.delay(humanOut() ? Math.round(ms * 0.35) : ms)));
  const humanOut = () => !s.players[hs].alive && s.phase !== 'over';
  const nameOf = seat => (seat === hs ? '나' : ctx.players[seat].name);
  const josa = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b); };
  const seatEl = seat => (seat === hs ? handBox : oppBox.querySelector(`.ek-opp[data-seat="${seat}"]`));
  const deckEl = () => table.querySelector('.ek-deck');
  const discEl = () => table.querySelector('.ek-disc');
  const myTurn = () => !busy && !waiting && !lost && !finished && s.phase !== 'over' && currentSeat(s) === hs;

  function cardHTML(id, cls = '') {
    const t = typeOf(id), d = TYPES[t];
    return `<div class="ek-card${artCls(id)}${cls}" data-skin="card" data-type="${t}" style="--ac:${d.color}"><b class="ek-cn">${d.name}</b><i class="ek-ci">${d.icon}</i><small class="ek-cd">${d.desc}</small></div>`;
  }
  const backHTML = (cls = '') => `<div class="ek-card ek-back${art.back ? ' has-art ek-a-back-0' : ''}${cls}" data-skin="card"><i class="ek-ci">🐾</i><small>CAT / BOOM</small></div>`;

  const deckFace=()=>deckEl()?.querySelector('.ek-card');
  const discardFace=()=>discEl()?.querySelector('.ek-card');
  const seatAnchor=seat=>seat===hs?(handBox.querySelector('.ek-hand .ek-card:last-child')||handBox.querySelector('.ek-hh')):(seatEl(seat)?.querySelector('.ek-mini')||seatEl(seat));
  const handFace=id=>handBox.querySelector(`[data-id="${id}"] .ek-card`);
  function flightRect(target){
    if(!target||target.nodeType===1&&!target.isConnected)return null;
    const r=flight.rect(target);if(!r||![r.x,r.y,r.w,r.h].every(Number.isFinite)||r.w<=0||r.h<=0)return null;
    // Off-screen hand cards land at the visible hand edge rather than outside the viewport.
    const hand=target.nodeType===1?target.closest('.ek-hand'):null;
    const clip=hand?.getBoundingClientRect();
    const loX=Math.max(0,clip?.left??0),hiX=Math.min(innerWidth,clip?.right??innerWidth);
    const loY=Math.max(0,clip?.top??0),hiY=Math.min(innerHeight,clip?.bottom??innerHeight);
    if(hiX<=loX||hiY<=loY)return null;
    const cx=Math.min(hiX,Math.max(loX,r.x+r.w/2)),cy=Math.min(hiY,Math.max(loY,r.y+r.h/2));
    return {x:cx-r.w/2,y:cy-r.h/2,w:r.w,h:r.h};
  }
  async function flyCard(from,to,id=null,{kind='move',dur=440}={}){
    if(dead)return;
    flight.sfx(kind==='deal'?'card.deal':kind==='draw'?'card.draw':'card.slide');
    if(!flight.on)return;
    const a=flightRect(from),b=flightRect(to);if(!a||!b)return;
    const targetCard=to?.nodeType===1&&to.classList.contains('ek-card');
    const d=flight.rect(deckFace()),basis=targetCard?b.w:(d?.w||64);
    const w=Math.max(28,Math.min(126,basis,innerWidth*.26,innerHeight*.20));
    const node=document.createElement('div');node.innerHTML=id==null?backHTML():cardHTML(id);
    const ghost=node.firstElementChild;ghost.removeAttribute('data-skin');ghost.style.setProperty('--cw',w+'px');
    // Rect-to-rect explicitly disables SDK auto-hide, clone-on-flip and landing
    // transforms. The board remains painted; only the independent ghost moves.
    try{await flight.fly({from:a,to:b,node:ghost,size:{w,h:w*1.5},dur,arc:.18,spin:kind==='draw'||kind==='deal'?7:-7,hide:false,flip:false,land:false,trail:false});}
    catch(e){if(!dead)console.warn('EK card flight',e);}
    if(!dead&&kind!=='deal')flight.sfx(kind==='draw'?'card.flip':kind==='move'?'tile.place':'card.slam');
  }
  function dealCards(){
    const ids=[...s.players[hs].hand];if(!flight.on)return;
    return Promise.all(ids.map(async(id,i)=>{if(i)await flight.wait(i*85);if(!dead)await flyCard(deckFace(),handFace(id),null,{kind:'deal',dur:420});}));
  }

  function log(t, cls = '') { logs.push({ t, cls }); if (logs.length > 150) logs.shift(); }
  function say(seat, key, relayed = null) {
    if (seat === hs || ctx.players[seat].human || ctx.players[seat].remote || speech[seat]) return;
    const t = relayed || (!guest && ctx.say(seat, key)); if (!t) return;
    if (host) net.note('say', { seat, t });
    speech[seat] = t; log(`「${nameOf(seat)}」 ${t}`, 'say'); drawOpps();
    later(() => { delete speech[seat]; drawOpps(); }, ctx.readMs(t));
  }

  // ----- 그리기 -----
  let standingTurn=null;
  function drawOpps() {
    const turn=s.phase==='over'?null:currentSeat(s);if(turn!==standingTurn){if(standingTurn!==null&&!speech[standingTurn])ctx.standingAvatars?.set(standingTurn,0);standingTurn=turn;if(turn!==null&&!speech[turn])ctx.standingAvatars?.set(turn,2);}
    oppBox.style.setProperty('--k', n - 1);
    oppBox.innerHTML = s.players.map((p, seat) => {
      if (seat === hs) return '';
      const on = s.phase !== 'over' && currentSeat(s) === seat, cur = s.phase !== 'over' && s.current === seat;
      const tag = !p.alive ? '💥 탈락' : s.winner === seat ? '🏆 승리' : cur ? `차례 · ${s.turnsLeft}턴` : on ? '대응 중' : '';
      return `<div data-ui-role="panel-player" class="ek-opp${on ? ' on' : ''}${p.alive ? '' : ' dead'}" data-seat="${seat}" style="--pc:${ctx.players[seat].color || '#888'}">
        <span class="ek-party-mark" aria-hidden="true"></span><span data-ui-role="${on?'avatar-active':'avatar-inactive'}" class="ek-av" data-av="${seat}"></span>
        <div class="ek-oi"><b>${esc(nameOf(seat))}</b><span class="ek-oc"><i class="ek-mini"></i>${p.hand.length}장</span>${tag ? `<em>${tag}</em>` : ''}</div>
        ${speech[seat] ? `<div data-ui-role="bubble-speech" class="ek-say" data-say="${seat}">${esc(speech[seat])}</div>` : ''}</div>`;
    }).join('');
    oppBox.querySelectorAll('[data-av]').forEach(e => {const av=ctx.avatar(+e.dataset.av,'css');if(av){e.append(av);const mark=e.parentElement.querySelector('.ek-party-mark');if(mark){mark.style.backgroundImage=av.style.backgroundImage||'';mark.classList.toggle('standing',av.matches('.ba-profile-standing,[data-ba-standing]'));}}});
  }
  function drawTable() {
    const top = s.discard[s.discard.length - 1], can = myTurn() && s.phase === 'turn';
    const mem = s.memory[hs] || [], knows = mem.slice(0, 3).some(x => x);
    const cur = s.phase === 'over' ? s.winner : s.current;
    const msg = lost && s.phase !== 'over' ? '방장과 연결이 끊겼어요.' : waiting ? '방장 응답 대기 중…' : s.phase === 'over' ? '마지막까지 살아남았다!' : s.phase === 'react' ? `${actionName(s.action.type)} · 무효화 확인 중` : s.phase === 'insert' ? '폭탄 해체 · 다시 넣는 중' : s.phase === 'peek' ? '미래 보기 · 비공개 확인' : s.phase === 'gift' ? '부탁 · 카드 전달 중'
      : s.current === hs ? (s.turnsLeft > 1 ? `카드를 쓰거나 뽑아. 남은 ${s.turnsLeft}턴` : '카드를 쓰거나 한 장 뽑아 차례를 마쳐.') : `${josa(nameOf(s.current), '이', '가')} 차례를 진행 중…`;
    table.innerHTML = `
      <button class="ek-pile ek-deck" data-a="draw"${can ? '' : ' disabled'} aria-label="카드 1장 뽑기">${backHTML()}<b>뽑기 ${s.deck.length}장</b>
        ${knows ? `<span class="ek-know" title="내가 본 맨 위 카드">${mem.slice(0, 3).map(t => (t ? TYPES[t].icon : '?')).join(' ')}</span>` : ''}</button>
      <div class="ek-mid"><h2 class="${s.phase === 'over' ? 'win' : ''}">${s.phase === 'over' ? `🏆 ${esc(nameOf(cur))} 승리` : esc(nameOf(cur))}</h2><p>${esc(msg)}</p>
        ${s.phase === 'over' ? '' : `<button data-ui-role="button-primary" data-skin="button" class="ek-btn go" data-a="draw"${can ? '' : ' disabled'}>카드 뽑기</button>`}</div>
      <button class="ek-pile ek-disc" data-a="disc"${top ? '' : ' disabled'} aria-label="버린 카드">${top ? cardHTML(top) : '<div class="ek-card ek-empty">비어 있음</div>'}<b>버림 ${s.discard.length}장</b></button>`;
  }
  const selTypes = () => sel.map(typeOf);
  const comboOk = () => (sel.length === 2 || sel.length === 3) && selTypes().every(t => t === selTypes()[0]) && targetsOf(s).length > 0;
  const playableType = t => ACTIONS.includes(t) && (t !== 'favor' || targetsOf(s).length > 0);
  function drawHand() {
    const me = s.players[hs], act = myTurn() && s.phase === 'turn';
    sel = sel.filter(id => me.hand.includes(id));
    const t0 = selTypes()[0], one = sel.length === 1, combo = comboOk();
    const note = !me.alive ? '폭발했어… 남은 판은 빠르게 진행돼.' : !act ? (s.phase === 'over' ? '게임 종료' : '상대 행동 중 · 잠시 기다려')
      : sel.length > 1 ? (combo ? `${TYPES[t0].name} ${sel.length}장 · 조합 가능` : '같은 이름의 카드 2장 또는 3장을 골라.')
      : one && !playableType(t0) ? (t0 === 'defuse' ? '폭탄을 뽑으면 자동 사용 · 같은 카드끼리 조합 가능' : t0 === 'nope' ? '상대 행동에 대응 · 같은 카드끼리 조합 가능' : '같은 이름 2장: 무작위 1장 · 3장: 원하는 카드 요청')
      : '카드를 누르면 설명 · 같은 이름 2~3장은 조합';
    const prev = handBox.querySelector('.ek-hand'), left = prev ? prev.scrollLeft : 0;
    const next=document.createElement('template');
    next.innerHTML = `<div class="ek-hh"><span class="ek-party-mark" aria-hidden="true"></span><span data-ui-role="avatar-frame" class="ek-av me" data-av="${hs}"></span><div class="ek-hi"><b>내 손패 · ${me.hand.length}장</b><small>${esc(note)}</small></div>
      <div class="ek-tools"><button data-ui-role="button-primary" data-skin="button" class="ek-btn go" data-a="use"${act && (combo || (one && playableType(t0))) ? '' : ' disabled'}>${combo ? `${sel.length}장 조합` : '사용'}</button>
      <button data-ui-role="button-secondary" data-skin="button" class="ek-btn" data-a="info"${one ? '' : ' disabled'}>설명</button><button data-ui-role="button-secondary" data-skin="button" class="ek-btn" data-a="clear"${sel.length ? '' : ' disabled'}>해제</button></div></div>
      <div class="ek-hand"></div>`;
    const header=handBox.querySelector('.ek-hh');
    if(prev&&header)header.replaceWith(next.content.firstElementChild);else handBox.replaceChildren(next.content);
    const hand=handBox.querySelector('.ek-hand');
    reconcileVisibleCardNodes(hand,me.hand,{key:id=>id,create:id=>{
      const b=document.createElement('button');b.className='ek-hc';b.dataset.id=id;b.setAttribute('aria-label',TYPES[typeOf(id)].name);b.innerHTML=cardHTML(id);return b;
    },update:(b,id)=>{b.classList.toggle('on',sel.includes(id));b.classList.toggle('fresh',lastDraw===id);b.setAttribute('aria-pressed',String(sel.includes(id)));},empty:()=>{const n=document.createElement('p');n.className='ek-dim';n.textContent='손패 없음';return n;}});
    const av=ctx.avatar(hs,'css');if(av){handBox.querySelector('[data-av]').append(av);const mark=handBox.querySelector('.ek-party-mark');if(mark){mark.style.backgroundImage=av.style.backgroundImage||'';mark.classList.toggle('standing',av.matches('.ba-profile-standing,[data-ba-standing]'));}}
    handBox.classList.toggle('on', act);
    const h = handBox.querySelector('.ek-hand'); if (h) h.scrollLeft = left;
    fx.material(handBox.querySelectorAll('.ek-hc .ek-card'), { kind: 'glare' });
  }
  function draw() {
    pill.textContent = s.phase === 'over' ? 'GAME OVER' : `TURN ${s.turn} · 남은 ${s.turnsLeft}턴 · 폭탄 ${s.players.filter(p => p.alive).length - 1}개`;
    drawOpps(); drawTable(); drawHand(); prompt();
  }

  // ----- 사람의 결정 창(무효화·부탁·폭탄 넣기·미래 보기) -----
  function openOv(html, keep) { ov.innerHTML = `<div data-ui-role="panel-modal" class="ek-sheet" data-skin="panel">${html}${keep ? '' : '<button data-ui-role="button-secondary" data-skin="button" class="ek-btn wide" data-a="close">닫기</button>'}</div>`; ov.hidden = false; ov.dataset.keep = keep ? '1' : ''; }
  function closeOv() { ov.hidden = true; ov.innerHTML = ''; ov.dataset.keep = ''; }
  function prompt() {
    if (busy || waiting || lost || finished || s.phase === 'over' || currentSeat(s) !== hs) { if (ov.dataset.keep === 'p') closeOv(); return; }
    const me = s.players[hs];
    if (s.phase === 'react') {
      if (!countType(me.hand, 'nope')) return;
      const a = s.action, tgt = a.target == null ? '' : ` → ${nameOf(a.target)}`;
      const what = a.type === 'combo3' ? ` · ${TYPES[a.wanted].name} 요청` : '';
      openOv(`<div class="ek-emoji">🛑</div><h3>무효화할까?</h3><p>${esc(nameOf(a.actor))}의 <b>${actionName(a.type)}</b>${esc(tgt + what)}<br>지금 ${a.nopes % 2 ? '<b>취소된 상태</b>' : '<b>발동 예정</b>'} · 무효화 ${a.nopes}장</p>
        <div class="ek-row"><button data-ui-role="button-danger" data-skin="button" class="ek-btn danger" data-m="nope">${a.nopes % 2 ? '재무효화 (다시 발동)' : '무효화 (효과 취소)'}</button><button data-ui-role="button-primary" data-skin="button" class="ek-btn go" data-m="pass">통과</button></div>`, 'p');
      ov.dataset.keep = 'p'; return;
    }
    if (s.phase === 'gift') {
      openOv(`<div class="ek-emoji">🎁</div><h3>부탁받음</h3><p>${esc(josa(nameOf(s.gift.to), '에게', '에게'))} 줄 카드 1장을 골라.</p>
        <div class="ek-cards">${me.hand.map(id => `<button class="ek-hc" data-give="${typeOf(id)}">${cardHTML(id)}</button>`).join('')}</div>`, 'p');
      ov.dataset.keep = 'p'; return;
    }
    if (s.phase === 'peek') {
      openOv(`<div class="ek-emoji">🔮</div><h3>미래 보기</h3><p>덱 맨 위부터 순서대로야. 순서는 바뀌지 않아.</p>
        <div class="ek-cards">${s.peek.map((id, i) => `<div class="ek-pk"><small>${i ? `${i + 1}번째` : '맨 위'}</small>${cardHTML(id)}</div>`).join('')}</div>
        <button data-ui-role="button-primary" data-skin="button" class="ek-btn go wide" data-m="peekDone">확인 · 닫기</button>`, 'p');
      ov.dataset.keep = 'p';
      fx.play('reveal', { els: [...ov.querySelectorAll('.ek-pk .ek-card')] });
      return;
    }
    if (s.phase === 'insert') {
      const len = s.deck.length; insertPos = Math.min(insertPos, len);
      openOv(`<div class="ek-emoji">🧯</div><h3>폭탄 해체 성공!</h3><p>폭탄을 넣을 위치를 골라. 다른 사람은 위치를 몰라.</p>
        <div class="ek-pos">${Array.from({ length: len + 1 }, (_, i) => `<button data-ui-role="button-secondary" class="${i === insertPos ? 'on' : ''}" data-pos="${i}">${i === 0 ? '맨 위' : i === len ? '맨 아래' : i + 1}</button>`).join('')}</div>
        <p class="ek-note">선택: 위에서 ${insertPos + 1}번째${insertPos === 0 ? ' · 다음 사람이 바로 뽑아' : ''}</p>
        <button data-ui-role="button-primary" data-skin="button" class="ek-btn go wide" data-m="insert">비밀리에 넣고 턴 종료</button>`, 'p');
      ov.dataset.keep = 'p';
    }
  }
  function detail(id, canUse) {
    const t = typeOf(id), d = TYPES[t];
    openOv(`<div class="ek-detail">${cardHTML(id, ' big')}<div><small class="ek-kick">카드 효과</small><h3>${d.icon} ${d.name}</h3><p>${detailOf(t)}</p>
      <p class="ek-note">${t === 'exploding_kitten' ? '폭발 고양이는 손패에 남지 않아.' : '같은 이름 2장: 무작위 카드 1장 가져오기 · 3장: 원하는 카드 1장 요청'}</p></div></div>
      ${canUse && playableType(t) ? '<button data-ui-role="button-primary" data-skin="button" class="ek-btn go wide" data-a="use1">이 카드 사용</button>' : ''}`);
    fx.material(ov.querySelectorAll('.ek-card.big'), { kind: t === 'exploding_kitten' ? 'foil' : 'holo' });
  }
  function chooseTarget(title, desc, then) {
    openOv(`<div class="ek-emoji">🎯</div><h3>${title}</h3><p>${desc}</p><div class="ek-col">${targetsOf(s).map(i => `<button data-ui-role="button-primary" data-skin="button" class="ek-btn go" data-tg="${i}">${esc(nameOf(i))} · ${s.players[i].hand.length}장</button>`).join('')}</div>`);
    ov._then = then;
  }
  function chooseWanted(then) {
    openOv(`<div class="ek-emoji">🐾</div><h3>요청할 카드</h3><p>상대가 그 카드를 갖고 있으면 1장 가져와. 없으면 빈손이야.</p><div class="ek-want">${TYPE_IDS.filter(t => t !== 'exploding_kitten').map(t => `<button data-ui-role="button-secondary" data-want="${t}">${TYPES[t].icon} ${TYPES[t].name}</button>`).join('')}</div>`);
    ov._then = then;
  }

  // ----- 진행 -----
  function showAct(who, title, desc, ids = [], ms = 1000) {
    actBox.innerHTML = `<div data-ui-role="panel-standard" class="ek-actp" data-skin="panel"><small>${esc(who)}</small><b>${esc(title)}</b>${ids.length ? `<div class="ek-cards">${ids.map(id => cardHTML(id)).join('')}</div>` : ''}${desc ? `<p>${esc(desc)}</p>` : ''}</div>`;
    actBox.hidden = false; actBox.classList.toggle('compact', !ids.length);
    const my = ++token;
    later(() => { if (token === my) actBox.hidden = true; }, ctx.delay(ms + 250));
    return wait(ms);
  }
  let fxPresentSeq=0;
  async function present(evs, from) {
    const batch=++fxPresentSeq;let ix=0;
    for (const e of evs) {
      const eid='ek:'+batch+':'+ix++,action=(kind,el,text,power=2,sound=true)=>fx.play('cardAction',{kind,el,text,power,sound,eventId:eid+':'+kind});
      if (dead) return;
      const who = nameOf(e.seat), mine = e.seat === hs;
      switch (e.k) {
        case 'play': {
          const tgt = e.target == null ? '' : ` → ${nameOf(e.target)}`;
          log(`${who}: ${TYPES[e.type].name}${tgt}`, 'ev');
          void flyCard(from || seatAnchor(e.seat),discardFace(),e.ids[0],{kind:'play'});
          await showAct(who, TYPES[e.type].name + tgt, detailOf(e.type), e.ids, mine ? 900 : 1500); break;
        }
        case 'combo': {
          const tgt = ` → ${nameOf(e.target)}`, w = e.n === 3 ? ` · ${TYPES[e.wanted].name} 요청` : '';
          log(`${who}: ${TYPES[e.type].name} ${e.n}장 조합${tgt}${w}`, 'ev');
          void flyCard(from || seatAnchor(e.seat),discardFace(),e.ids[0],{kind:'play'});
          await showAct(who, `${e.n}장 조합${tgt}`, e.n === 2 ? '상대 카드 한 장을 무작위로 가져와.' : `${TYPES[e.wanted].name} 카드를 요청해.`, e.ids, mine ? 1000 : 1600); break;
        }
        case 'nope': {
          const re = e.nopes % 2 === 0;
          log(`${who}: ${re ? '재무효화!' : '무효화!'} (${e.nopes})`, 'ev');
          await flyCard(seatAnchor(e.seat),discardFace(),e.id,{kind:'play',dur:300}); void action(re?'reverse':'shield',discardFace(),re?'재무효화!':'무효화!');
          if (!mine) say(e.seat, 'block');
          await showAct(who, re ? '재무효화!' : '무효화!', re ? '취소된 효과가 다시 살아나.' : '카드 효과를 취소해.', [e.id], 1300); break;
        }
        case 'cancel': log(`${actionName(e.type)} 취소 · ${josa(nameOf(e.seat), '의', '의')} 차례 계속`, 'ev'); await showAct('효과 판정', '카드 효과 취소', '원래 플레이어의 차례가 계속돼.', [], 900); break;
        case 'attack': {
          log(`${who}: 공격 → ${nameOf(e.to)} ${e.turns}턴`, 'ev');
          ctx.numberMotion?.popup?.(seatEl(e.to),e.turns,{art:true,suffix:'턴',size:36}); void action('penalty',seatAnchor(e.to),null,e.turns>2?3:2);
          if (e.to !== hs) say(e.to, 'bad');
          await showAct(nameOf(e.to), `${e.turns}턴 연속!`, '공격 효과가 발동됐어.', [], 1000); break;
        }
        case 'skip': log(`${who}: 뽑지 않고 1턴 종료`); await showAct(who, '건너뛰기 성공', '카드를 뽑지 않고 차례를 마쳐.', [], 750); break;
        case 'shuffle': log(`${who}: 뽑기 더미를 섞음`); fx.play('shuffle', { el: deckEl() }); await showAct(who, '뽑기 더미 섞기', '카드 순서가 바뀌었어. 미래 보기 기억도 사라져.', [], 850); break;
        case 'peek': log(`${who}: 미래를 비밀리에 확인`); if (!mine) await showAct(who, '미래 확인', '위에서 3장을 비밀리에 확인해.', [], 850); break;
        case 'steal': case 'give': {
          const to = e.k === 'steal' ? e.seat : e.to, fromSeat = e.k === 'steal' ? e.from : e.seat;
          const see = (to === hs || fromSeat === hs) && typeof e.id==='string' && !!e.id, nm = see ? TYPES[typeOf(e.id)].name : '';
          log(`${nameOf(fromSeat)} → ${nameOf(to)}: 카드 1장${see ? ` (${nm})` : ''}`, 'ev');
          await flyCard(seatAnchor(fromSeat),see&&to===hs?(handFace(e.id)||seatAnchor(to)):seatAnchor(to),see?e.id:null,{kind:'move',dur:360}); void action('steal',seatAnchor(to),null,1,false);
          if (fromSeat !== hs && e.k === 'steal') say(fromSeat, 'bad');
          await showAct('카드 이동', `${nameOf(fromSeat)} → ${nameOf(to)}`, see ? (to === hs ? `${josa(nm, '을', '를')} 받았어!` : `${josa(nm, '을', '를')} 넘겨줬어.`) : '가져간 카드는 비공개.', see ? [e.id] : [], 1100); break;
        }
        case 'nothing': log(`${nameOf(e.from)}: ${e.wanted ? '요청한 카드가 없음' : '줄 카드가 없음'}`); await showAct('카드 조합', e.wanted ? '요청한 카드가 없어' : '가져올 카드가 없어', '아무 카드도 가져가지 못했어.', [], 900); break;
        case 'draw':
          log(`${who}: 카드 1장 뽑음`);
          if (mine) { lastDraw = e.id; drawHand(); const el=handFace(e.id); void flyCard(deckFace(),el||seatAnchor(hs),null,{kind:'draw',dur:460}); await showAct('나', `뽑은 카드 · ${TYPES[typeOf(e.id)].name}`, '', [e.id], 800); }
          else { void flyCard(deckFace(),seatAnchor(e.seat),null,{kind:'draw',dur:420}); await wait(420); }
          break;
        case 'bomb': if(mine)ctx.standingAvatars?.set(hs,3);log(`${who}: 폭발 고양이를 뽑았다!`, 'bad'); {const shown=showAct(who,'폭발 고양이!','폭탄을 뽑았어!',[e.id],1400);void action('charge',actBox.querySelector('.ek-card')||seatAnchor(e.seat),'위험!',3);await shown;} break;
        case 'defuse': if(mine)ctx.standingAvatars?.set(hs,1);log(`${who}: 해체 카드 사용!`, 'good'); {const shown=showAct(who,'폭탄 해체!','이번에는 살아남았어.',[e.id],1100);void action('shield',actBox.querySelector('.ek-card')||seatAnchor(e.seat),'해체 성공',3);if(!mine)say(e.seat,'good');await shown;} break;
        case 'insert': log(`${who}: 폭탄을 비밀리에 다시 넣음`); void flyCard(seatAnchor(e.seat),deckFace(),null,{kind:'move',dur:360}); if (!mine) await showAct(who, '폭탄 다시 넣기', '위치는 비밀이야.', [], 800); break;
        case 'out': if(mine)ctx.standingAvatars?.set(hs,4);log(`${who}: 폭발하여 탈락`, 'bad'); {const shown=showAct(who,'💥 폭발 · 탈락','해체 카드가 없어 탈락했어.',[],1500);void action('blast',actBox.querySelector('.ek-actp')||seatAnchor(e.seat),'폭발!',3);if(!mine)say(e.seat,'lose');await shown;} break;
        case 'turn': fx.play('turnStart', { el: seatEl(e.seat), mine, text: mine ? '내 차례' : null, power: 1 }); break;
        case 'win': log(`${who} 승리!`, 'good'); break;
      }
    }
  }
  async function step(move, fromEl) {
    if (s.phase === 'over' || dead || busy) return;
    if (guest) {
      if (!myTurn() || !remoteMoveOK(s, hs, move)) return;
      waiting = true; closeOv();
      if (!net.move(move)) { waiting = false; log('행동을 보내지 못했어요.', 'bad'); }
      draw(); return;
    }
    const from = fromEl ? fx.rect(fromEl) : null;
    busy = true; closeOv(); lastDraw = null;
    self.applyMove(s, move, rng);
    if (host) net.publish(s);
    sel = [];
    if (s.phase !== 'over' && ctx.autosave) ctx.autosave(JSON.parse(JSON.stringify(s)));
    draw();
    const evs = s.ev.slice();
    try { await present(evs, from); } catch (e) { console.error(e); }
    busy = false;
    if (dead) return;
    draw();
    if (s.phase === 'over') return finish();
    if (queued) {
      const q = queued; queued = null;
      if (remote(q.seat) && remoteMoveOK(s, q.seat, q.move)) return step(q.move);
    }
    loop();
  }
  function loop(first) {
    if (dead || busy || waiting || lost || botTimer != null || s.phase === 'over') return;
    const seat = currentSeat(s), p = ctx.players[seat];
    if (seat === hs) {
      if (s.phase === 'react' && !countType(s.players[hs].hand, 'nope')) {
        botTimer = later(() => { botTimer = null; if (myTurn() && s.phase === 'react') step({ t: 'react', nope: false }); }, ctx.delay(90));
      } else if (s.phase === 'turn') fx.buzz(12);
      return;
    }
    if (guest || remote(seat)) return;
    const ms = first ? 1500 : s.phase === 'react' ? 160 : s.phase === 'turn' ? 650 : 500;
    botTimer = later(() => {
      botTimer = null;
      if (busy || dead || s.phase === 'over' || currentSeat(s) !== seat || remote(seat)) return;
      const ch = self.botChoose(s, p.traits, rng, { seat, rivalSeats: p.rivalSeats, allySeats: p.allySeats });
      step(ch.move);
    }, ctx.delay(humanOut() ? 120 : ms));
  }
  // 방장 연출 중 먼저 도착한 손님의 수는 한 개만 보관한다.
  if (host) offs.push(net.onMove((seat, move) => {
    if (!remote(seat) || !remoteMoveOK(s, seat, move) || queued) return false;
    if (busy) { queued = { seat, move }; return true; }
    step(move); return true;
  }), net.on('lost', seat => { if (queued?.seat === seat) queued = null; if (!busy) loop(); }));

  // 손님은 공개 뷰를 rev 순서대로 연출하고, 자신의 차례만 조작한다.
  async function pump() {
    if (pumping || dead) return;
    pumping = true;
    while (inbox.length && !dead) {
      const {v, rev} = inbox.shift();
      if (rev <= lastRev) continue;
      const consecutive = rev === lastRev + 1 && v.moves === s.moves + 1;
      lastRev = rev; waiting = false; busy = true;
      closeOv(); lastDraw = null; sel = []; ov._then = null;
      s = v; draw();
      try { if (consecutive) await present(s.ev.slice(), null); } catch (e) { console.error(e); }
    }
    pumping = false; busy = false;
    if (dead) return;
    draw();
    if (s.phase === 'over') finish(); else loop();
  }
  if (guest) offs.push(net.on('view', (v, rev) => { if (rev > lastRev) { inbox.push({v, rev}); pump(); } }),
    net.on('reject', () => { waiting = false; if (!busy) { draw(); loop(); } }),
    net.on('note', (type, d) => { if (type === 'say' && d && Number.isInteger(d.seat) && ctx.players[d.seat]) { delete speech[d.seat]; say(d.seat, null, String(d.t || '').slice(0, 200)); } }),
    net.on('end', r => { endRes = r; if (!busy && s.phase === 'over') finish(); }),
    net.on('lost', () => { waiting = false; lost = true; if (s.phase !== 'over') { closeOv(); draw(); } }));
  function finish() {
    if (finished) return; finished = true;
    if (ctx.clearAutosave) ctx.clearAutosave();
    const res = guest && endRes ? endRes : self.result(s), me = res.ranking.find(r => r.seat === hs);ctx.standingAvatars?.finish(res);
    if (host) net.end(res);
    res.ranking.forEach(r => { if (r.seat !== hs && r.rank === 1) say(r.seat, 'win'); });
    fx.play(me.rank === 1 ? 'win' : 'lose', { el: me.rank === 1 ? handBox : seatEl(s.winner), text: me.rank === 1 ? '살아남았다!' : null });
    later(() => {
      const rows = res.ranking.map(r => `<div class="ek-fr${r.rank === 1 ? ' first' : ''}"><i>${r.rank}위</i><span data-ui-role="avatar-frame" class="ek-av" data-av="${r.seat}"></span><b>${esc(nameOf(r.seat))}</b><small>${r.rank === 1 ? '생존' : '폭발'}</small></div>`).join('');
      openOv(`<h3 class="ek-ft">${me.rank === 1 ? '살아남았다!' : `${me.rank}위`}</h3><p>${s.turn}턴 · 늦게 폭발할수록 순위가 높아요</p>${rows}<button data-ui-role="button-primary" data-skin="button" class="ek-btn go wide" data-a="finish">${guest ? '마치기' : '기록 저장하고 마치기'}</button>`, true);
      ov.querySelectorAll('[data-av]').forEach(e => e.append(ctx.avatar(+e.dataset.av, 'css')));
      ov._res = res;
    }, ctx.delay(1600));
  }
  function humanMove(m, fromEl) {
    if (!myTurn() || !legalMoves(s).some(x => same(x, m))) return;
    step(m, fromEl);
  }
  function useSelected() {
    if (!myTurn() || s.phase !== 'turn') return;
    const from = handBox.querySelector(`[data-id="${sel[0]}"]`);
    if (comboOk()) {
      const type = selTypes()[0], k = sel.length;
      chooseTarget(`${k}장 조합`, k === 2 ? '상대 손패에서 무작위로 한 장 가져와.' : '상대와 원하는 카드 이름을 지정해.', target => {
        if (k === 2) return humanMove({ t: 'combo', type, n: 2, target }, from);
        chooseWanted(wanted => humanMove({ t: 'combo', type, n: 3, target, wanted }, from));
      });
      return;
    }
    if (sel.length !== 1) return;
    const t = typeOf(sel[0]);
    if (!playableType(t)) return;
    if (t === 'favor') return chooseTarget('부탁할 상대', '상대가 자기 손패에서 줄 카드를 골라.', target => humanMove({ t: 'play', type: t, target }, from));
    humanMove({ t: 'play', type: t }, from);
  }
  function openLog() { openOv(`<h3 class="ek-ft">공개 게임 기록</h3><div data-ui-role="panel-log" class="ek-log">${logs.slice().reverse().map(l => `<div class="${l.cls}">${esc(l.t)}</div>`).join('') || '<div>아직 기록이 없어요</div>'}</div><p class="ek-note">제외 카드 ${s.removed.length}장 · 남의 손패와 덱 순서는 비공개</p>`); }
  function openRules() {
    openOv(`<h3 class="ek-ft">규칙</h3><ul class="ek-rules">
      <li>내 차례에 행동 카드를 원하는 만큼 쓰고, 마지막에 <b>카드 1장을 뽑으면</b> 차례가 끝나요.</li>
      <li><b>폭발 고양이</b>를 뽑으면 해체 카드로 살아남고, 폭탄을 덱 원하는 위치에 몰래 다시 넣어요. 해체가 없으면 탈락.</li>
      <li><b>공격</b>: 안 뽑고 끝내고 다음 사람이 2턴. 공격받은 상태에서 공격하면 남은 턴 + 2턴을 넘겨요. <b>건너뛰기</b>: 안 뽑고 1턴 끝.</li>
      <li><b>미래 보기</b>: 맨 위 3장 몰래 보기 · <b>섞기</b>: 덱 섞기 · <b>부탁</b>: 상대가 고른 1장 받기.</li>
      <li><b>무효화</b>: 누구든 행동 하나를 취소(폭발·해체는 못 막음). 무효화도 무효화할 수 있어요.</li>
      <li>같은 이름 2장: 상대 카드 무작위 1장 · 3장: 원하는 카드 이름을 말해 있으면 1장.</li>
      <li>각자 해체 1장 + 7장으로 시작, 덱에는 해체 2장과 폭탄 (인원−1)장. 마지막 생존자가 승리!</li></ul>`);
  }

  // ----- 입력 -----
  // This hand is a horizontal scrolling list, not a drag-to-play surface.
  // Native touch scrolling owns the gesture; mouse dragging scrolls the list.
  // A moved/cancelled pointer cannot fall through into a card or action click.
  const handInput=new AbortController();
  const listenHand=(el,name,fn,opts={})=>el.addEventListener(name,fn,{...opts,signal:handInput.signal});
  let swipe=null, suppressSwipeClick=false;
  listenHand(root,'pointerdown',e=>{
    if(e.isPrimary===false||e.button!==0)return;
    suppressSwipeClick=false;swipe=null;
    const hand=e.target.closest('.ek-hand');if(!hand||!handBox.contains(hand))return;
    swipe={id:e.pointerId,x:e.clientX,y:e.clientY,left:hand.scrollLeft,hand,mouse:e.pointerType==='mouse',moved:false,horizontal:false};
  },{capture:true,passive:true});
  listenHand(window,'pointermove',e=>{
    const p=swipe;if(!p||p.id!==e.pointerId)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(!p.moved&&Math.hypot(dx,dy)>=8){p.moved=true;p.horizontal=Math.abs(dx)>Math.abs(dy);suppressSwipeClick=true;}
    if(p.mouse&&p.horizontal&&p.moved&&p.hand.isConnected){p.hand.scrollLeft=p.left-dx;if(e.cancelable)e.preventDefault();}
  },{passive:false});
  function endSwipe(e){if(!swipe||swipe.id!==e.pointerId)return;if(swipe.moved||e.type==='pointercancel')suppressSwipeClick=true;swipe=null;}
  listenHand(window,'pointerup',endSwipe,{passive:true});
  listenHand(window,'pointercancel',endSwipe,{passive:true});
  listenHand(window,'blur',()=>{if(swipe?.moved)suppressSwipeClick=true;swipe=null;});
  listenHand(root,'click',e=>{
    if(suppressSwipeClick&&e.detail!==0){suppressSwipeClick=false;e.preventDefault();e.stopImmediatePropagation();}
  },{capture:true});
  listenHand(handBox,'dragstart',e=>{if(e.target.closest('.ek-hand'))e.preventDefault();});
  root.addEventListener('click', e => {
    if (dead) return;
    const t = e.target;
    const sy = t.closest('[data-say]'); if (sy) { delete speech[+sy.dataset.say]; drawOpps(); return; }
    const tg = t.closest('[data-tg]'); if (tg) { const f = ov._then; ov._then = null; closeOv(); if (f) f(+tg.dataset.tg); return; }
    const wt = t.closest('[data-want]'); if (wt) { const f = ov._then; ov._then = null; closeOv(); if (f) f(wt.dataset.want); return; }
    const ps = t.closest('[data-pos]'); if (ps) { insertPos = +ps.dataset.pos; prompt(); return; }
    const gv = t.closest('[data-give]'); if (gv) { if (myTurn()) humanMove({ t: 'give', type: gv.dataset.give }); return; }
    const mv = t.closest('[data-m]');
    if (mv && myTurn()) { const k = mv.dataset.m; return humanMove(k === 'nope' ? { t: 'react', nope: true } : k === 'pass' ? { t: 'react', nope: false } : k === 'insert' ? { t: 'insert', pos: insertPos } : { t: 'peekDone' }); }
    const a = t.closest('[data-a]');
    if (a && !a.disabled) {
      const k = a.dataset.a;
      if (k === 'log') return openLog();
      if (k === 'rules') return openRules();
      if (k === 'close') return closeOv();
      if (k === 'finish') { a.disabled = true; closeOv(); ctx.finish(ov._res || self.result(s)); return; }
      if (k === 'draw') return humanMove({ t: 'draw' }, null);
      if (k === 'disc') { const top = s.discard[s.discard.length - 1]; if (top) detail(top, false); return; }
      if (k === 'use' || k === 'use1') { closeOv(); return useSelected(); }
      if (k === 'info') { if (sel.length === 1) detail(sel[0], myTurn() && s.phase === 'turn'); return; }
      if (k === 'clear') { sel = []; drawHand(); return; }
      return;
    }
    const hc = t.closest('.ek-hand [data-id]');
    if (hc) {
      const id = hc.dataset.id, first = !sel.length;
      if (sel.includes(id)) sel = sel.filter(x => x !== id);
      else if (sel.length < 3) sel.push(id);
      else sel = [id];
      lastDraw = null; drawHand();
      if (first && sel.includes(id)) detail(id, myTurn() && s.phase === 'turn');
      return;
    }
    if (t === ov && ov.dataset.keep !== 'p' && ov.dataset.keep !== '1') closeOv();
  });

  // ----- 시작 -----
  log(resumed ? `이어서 하기 · ${s.turn}턴` : `${n}인 게임 시작 · 각자 8장 · ${josa(nameOf(s.current), '이', '가')} 먼저`, 'ev');
  draw();
  if (host) net.publish(s);
  if (!resumed) {
    void dealCards();
    if (!guest) ctx.players.forEach((p, i) => { if (!p.human && !p.remote) later(() => say(i, 'start'), ctx.delay(300 + i * 500)); });
    if (!guest && ctx.autosave) ctx.autosave(JSON.parse(JSON.stringify(s)));
  }
  if (s.phase === 'over') finish(); else loop(true);
  const cardUi=attachCardUiPreset(root,'exploding-kittens',{defaultPreset:1});
  return { destroy() { dead = true; cardUi.dispose(); flight?.releaseScope?.(); fx?.releaseScope?.(); flightHost.remove(); handInput.abort(); swipe=null; offs.forEach(f => { try { f(); } catch {} }); timers.forEach(clearTimeout); timers.clear(); container.querySelectorAll('.fx-layer').forEach(e => e.remove()); } };
}

const UI_COMIC="\n/* UI-UPGRADE 3 — comic danger table */\n.g-exploding-kittens{font-family:var(--ufk,var(--fk,\"Malgun Gothic\",sans-serif));border-radius:4px;--ek-ink:#2a160f;--ek-edge:#ba8056}\n.g-exploding-kittens .ek-top{border-bottom:3px double var(--ek-edge);padding-bottom:6px}\n.g-exploding-kittens .ek-pill{font:900 clamp(14px,1.5vw,24px)/1.2 var(--ufd,var(--fd,Georgia,serif));border-radius:3px;border:1px solid #eab67d;border-bottom:4px solid #56241b;background:linear-gradient(#ab4b35,#702a22);color:#ffedce}\n.g-exploding-kittens .ek-tb button,.g-exploding-kittens .ek-btn{border-radius:4px;border:1px solid #ca9a72;border-bottom:4px solid #3f2117;background:linear-gradient(#69452f,#42261b);box-shadow:0 2px 3px #0005}\n.g-exploding-kittens .ek-opp,.g-exploding-kittens .ek-handbox{border:1px solid #a97656;border-top:3px solid #d08b5b;background:linear-gradient(145deg,#593827ee,#291710f5);border-radius:5px;box-shadow:0 3px 0 #25130d}\n.g-exploding-kittens .ek-opp.on,.g-exploding-kittens .ek-handbox.on{border-color:#f6bc73;box-shadow:0 0 0 1px #f6bc73,0 3px 0 #25130d}\n.g-exploding-kittens .ek-av,.g-exploding-kittens .ek-av .av{border-radius:4px}\n.g-exploding-kittens .ek-table{border:2px solid #c18b5e;border-bottom:6px solid #4f2c20;border-radius:8px;background:radial-gradient(ellipse,#744431d9,#301c15f2);box-shadow:inset 0 0 0 4px #4a2d20,0 4px 10px #0006}\n.g-exploding-kittens .ek-mid{padding:8px;border:1px solid #be8a60;background:#27160eb5;box-shadow:0 3px 0 #23130e}\n.g-exploding-kittens .ek-mid h2{font-family:var(--ufd,var(--fd,Georgia,serif));text-shadow:0 2px #391b10;white-space:normal}\n.g-exploding-kittens .ek-btn.go{background:linear-gradient(#ffd68b,#e6984d);border-color:#ffdfac;border-bottom-color:#9b5428;color:#301b10}\n.g-exploding-kittens .ek-btn.danger{background:linear-gradient(#e77767,#a83d31);border-bottom-color:#6f2b24;color:#fff4dc}\n.g-exploding-kittens .ek-hh{border-bottom:1px solid #bf895f77;padding-bottom:5px}\n.g-exploding-kittens .ek-card{box-shadow:0 3px 0 #c8a37e,0 5px 0 #573a2a,0 7px 9px #0006}\n.g-exploding-kittens .ek-sheet,.g-exploding-kittens .ek-actp{border-radius:5px;border:2px solid #d59b64}.g-exploding-kittens .ek-actp b{font-family:var(--ufd,var(--fd,Georgia,serif))}\n.g-exploding-kittens button:focus-visible{outline:3px solid #fff0b3;outline-offset:2px}\n@media(min-width:1000px){.g-exploding-kittens{--cw:clamp(90px,min(9vw,15dvh),160px)}.g-exploding-kittens .ek-table{grid-template-columns:minmax(120px,1fr) minmax(0,1.5fr) minmax(120px,1fr);justify-items:center;gap:clamp(12px,3vw,45px)}.g-exploding-kittens .ek-pile{--cw:clamp(125px,min(14vw,22dvh),230px)}.g-exploding-kittens .ek-mid{width:100%;max-width:520px}.g-exploding-kittens .ek-opp{padding:10px 12px}}\n@media(max-width:599px){.g-exploding-kittens{height:auto;min-height:max(560px,calc(100dvh - 12px))}.g-exploding-kittens .ek-top{order:0}.g-exploding-kittens .ek-table{order:1;grid-template-columns:auto minmax(0,1fr) auto;gap:5px;padding:6px}.g-exploding-kittens .ek-handbox{order:2}.g-exploding-kittens .ek-opps{order:3}.g-exploding-kittens .ek-pile{--cw:clamp(58px,18vw,90px)}.g-exploding-kittens .ek-mid{padding:5px}.g-exploding-kittens .ek-mid h2{font-size:18px}.g-exploding-kittens .ek-mid p{font-size:11px}.g-exploding-kittens .ek-mid .ek-btn{padding:5px 7px;font-size:12px}.g-exploding-kittens .ek-hi small{white-space:normal}.g-exploding-kittens .ek-hh{flex-wrap:wrap}.g-exploding-kittens .ek-tools{margin-left:auto}.g-exploding-kittens .ek-tb button{min-height:44px}}\n@media(prefers-reduced-motion:reduce){.g-exploding-kittens .ek-actp{animation:none}.g-exploding-kittens .ek-hc{transition:none}}\n";
const CSS = `
.g-exploding-kittens{--cw:clamp(64px,20vw,118px);position:relative;box-sizing:border-box;height:calc(100dvh - 12px - env(safe-area-inset-top) - env(safe-area-inset-bottom));min-height:560px;display:flex;flex-direction:column;gap:8px;padding:8px 8px 6px;color:#fff4df;font-family:var(--fk);
  background:radial-gradient(120% 80% at 50% 38%,var(--tb),var(--tb2));border-radius:14px;overflow:hidden}
.g-exploding-kittens.has-bg{background-size:cover;background-position:center}
.g-exploding-kittens.has-bg:before{content:'';position:absolute;inset:0;background:#0007;pointer-events:none}
.g-exploding-kittens>:not(.fx-layer){position:relative}
.g-exploding-kittens button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}
.g-exploding-kittens .ek-top{display:flex;align-items:center;gap:8px;padding-right:44px;min-height:36px}
.g-exploding-kittens .ek-pill{font-family:var(--fd);font-size:13px;letter-spacing:.04em;padding:6px 11px;border-radius:99px;background:#0006;border:1px solid #ffffff22;color:#ffd9a0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g-exploding-kittens .ek-tb{margin-left:auto;display:flex;gap:6px}
.g-exploding-kittens .ek-tb button{min-height:36px;padding:4px 12px;border-radius:9px;border:1px solid #ffffff2e;background:#2b1712cc;font-size:13px;font-weight:700}
.g-exploding-kittens .ek-opps{display:grid;grid-template-columns:repeat(var(--k),minmax(0,1fr));gap:6px}
.g-exploding-kittens .ek-opp{position:relative;display:flex;align-items:center;gap:7px;padding:7px 8px;border-radius:12px;background:#1c0f0bb8;border:1px solid #ffffff18;min-width:0;transition:box-shadow .2s,border-color .2s}
.g-exploding-kittens .ek-opp.on{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc),0 0 16px #f0b36a55}
.g-exploding-kittens .ek-opp.dead{filter:grayscale(1) brightness(.6)}
.g-exploding-kittens .ek-av{flex:none;width:40px;height:40px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 2px var(--pc,#888),0 2px 5px #000a;display:block;background:#333}
.g-exploding-kittens .ek-av .av{width:100%;height:100%;margin:0;border-radius:50%;font-size:17px;background-color:var(--c)}
.g-exploding-kittens .ek-av.me{--pc:#2a7de1;width:34px;height:34px}
.g-exploding-kittens .ek-oi{display:flex;flex-direction:column;min-width:0;line-height:1.25}
.g-exploding-kittens .ek-oi b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g-exploding-kittens .ek-oc{font-size:12px;color:#e9cfae;display:flex;align-items:center;gap:4px}
.g-exploding-kittens .ek-mini{width:9px;height:13px;border-radius:2px;background:#7c3a2a;box-shadow:2px 1px 0 #4d2219,0 0 0 1px #ffd2a055}
.g-exploding-kittens .ek-oi em{font-style:normal;font-size:11px;color:#ffd071;font-weight:800}
.g-exploding-kittens .ek-say{position:absolute;left:6px;right:6px;top:calc(100% + 4px);z-index:6;padding:6px 9px;border-radius:10px;background:#fff7e8;color:#3b2117;font-size:12px;line-height:1.35;box-shadow:0 4px 12px #0008;cursor:pointer}
.g-exploding-kittens .ek-say:before{content:'';position:absolute;top:-6px;left:18px;border:6px solid transparent;border-top:0;border-bottom-color:#fff7e8}
.g-exploding-kittens .ek-table{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;padding:10px;border-radius:16px;
  background:repeating-linear-gradient(90deg,#00000010 0 2px,transparent 2px 34px),linear-gradient(#6b3a26cc,#45231acc);border:1px solid #ffffff1c;box-shadow:inset 0 0 40px #0008}
.g-exploding-kittens .ek-pile{display:flex;flex-direction:column;align-items:center;gap:5px;border:0;background:none;padding:2px;--cw:clamp(70px,21vw,132px)}
.g-exploding-kittens .ek-pile b{font-size:12px;color:#ffe2bf}
.g-exploding-kittens .ek-pile:disabled{cursor:default}
.g-exploding-kittens .ek-deck .ek-card{box-shadow:2px 2px 0 #3b1d14,4px 4px 0 #6d3a27,6px 6px 10px #000a}
.g-exploding-kittens .ek-deck:not(:disabled) .ek-card{outline:2px solid var(--acc);outline-offset:3px}
.g-exploding-kittens .ek-know{font-size:13px;padding:2px 8px;border-radius:99px;background:#000a;color:#fff}
.g-exploding-kittens .ek-mid{text-align:center;min-width:0}
.g-exploding-kittens .ek-mid h2{margin:0 0 4px;font-family:var(--fd);font-size:clamp(18px,5vw,30px);color:#ffe7c2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.g-exploding-kittens .ek-mid h2.win{color:#ffd45a}
.g-exploding-kittens .ek-mid p{margin:0 0 8px;font-size:13px;color:#f1d7bd;line-height:1.4}
.g-exploding-kittens .ek-btn{min-height:44px;padding:8px 14px;border-radius:11px;border:1px solid #ffffff30;background:#3b2219;font-weight:800;font-size:14px}
.g-exploding-kittens .ek-btn.go{background:linear-gradient(#ffc56d,#ee9945);color:#2b150b;border-color:#ffd38e}
.g-exploding-kittens .ek-btn.danger{background:linear-gradient(#f0776c,#c24538);color:#fff;border-color:#ff9a8f}
.g-exploding-kittens .ek-btn:disabled{opacity:.4;cursor:default}
.g-exploding-kittens .ek-btn.wide{width:100%;margin-top:10px}
.g-exploding-kittens .ek-card{position:relative;width:var(--cw);aspect-ratio:2/3;border-radius:9px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:6% 5%;text-align:center;overflow:hidden;
  background:radial-gradient(90% 60% at 50% 45%,#fffaf0,#f3e2c8);color:#2f1a10;border:3px solid var(--ac,#999);box-shadow:0 3px 8px #0009;background-size:cover;background-position:center}
.g-exploding-kittens .ek-cn{font-family:var(--fd);font-size:calc(var(--cw)*.13);line-height:1.1;color:var(--ac);filter:brightness(.7);word-break:keep-all}
.g-exploding-kittens .ek-ci{font-style:normal;font-size:calc(var(--cw)*.36);line-height:1}
.g-exploding-kittens .ek-cd{font-size:calc(var(--cw)*.095);line-height:1.15;color:#5b3b2a;word-break:keep-all}
.g-exploding-kittens .ek-card.has-art{border-color:#fff;background-color:#fff}
.g-exploding-kittens .ek-card.has-art>*{visibility:hidden}
.g-exploding-kittens .ek-back{background:radial-gradient(70% 55% at 50% 45%,#b4523a,#5e241a);border-color:#2a110c;color:#ffd7a8;justify-content:center;gap:6%}
.g-exploding-kittens .ek-back small{font-size:calc(var(--cw)*.09);letter-spacing:.1em;font-weight:800}
.g-exploding-kittens .ek-empty{background:#0003;border:2px dashed #ffffff40;color:#fff8;justify-content:center;font-size:12px;box-shadow:none}
.g-exploding-kittens .ek-handbox{flex:none;display:flex;flex-direction:column;gap:6px;padding:8px 8px 6px;border-radius:16px;background:#1a0e0ad9;border:1px solid #ffffff1c}
.g-exploding-kittens .ek-handbox.on{border-color:var(--acc);box-shadow:0 0 18px #f0b36a40}
.g-exploding-kittens .ek-hh{display:flex;align-items:center;gap:8px;min-width:0}
.g-exploding-kittens .ek-hi{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.3}
.g-exploding-kittens .ek-hi b{font-size:14px}
.g-exploding-kittens .ek-hi small{font-size:11.5px;color:#e9c79f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g-exploding-kittens .ek-tools{display:flex;gap:5px;flex:none}
.g-exploding-kittens .ek-tools .ek-btn{padding:6px 10px;font-size:13px}
.g-exploding-kittens .ek-hand{display:flex;gap:6px;overflow-x:auto;overflow-y:hidden;padding:8px 4px 6px;scrollbar-width:thin;touch-action:pan-x pan-y pinch-zoom;overscroll-behavior-x:contain;user-select:none;-webkit-user-select:none}
.g-exploding-kittens .ek-hand:before,.g-exploding-kittens .ek-hand:after{content:'';flex:1 0 0}
.g-exploding-kittens .ek-hc{flex:none;border:0;background:none;padding:0;border-radius:10px;transition:translate .12s;touch-action:pan-x pan-y pinch-zoom;user-select:none;-webkit-user-select:none}
.g-exploding-kittens .ek-hc.on{translate:0 -7px}
.g-exploding-kittens .ek-hc.on .ek-card{outline:3px solid #ffe08a;outline-offset:2px;box-shadow:0 0 16px #ffd36a99}
.g-exploding-kittens .ek-hc.fresh .ek-card{box-shadow:0 0 0 3px #8ee49b,0 0 14px #8ee49b88}
.g-exploding-kittens .ek-dim{color:#fff8;font-size:13px;margin:10px auto}
.g-exploding-kittens .ek-act{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;z-index:20}
.g-exploding-kittens .ek-actp{min-width:min(300px,84%);max-width:92%;text-align:center;padding:14px 16px;border-radius:16px;background:#22120ded;border:1px solid var(--acc);box-shadow:0 10px 40px #000c;animation:ek-pop .18s ease-out;--cw:clamp(64px,19vw,104px)}
.g-exploding-kittens .ek-act.compact .ek-actp{padding:10px 16px}
.g-exploding-kittens .ek-actp small{display:block;color:#ffd071;font-size:12px;font-weight:800;letter-spacing:.03em}
.g-exploding-kittens .ek-actp b{display:block;font-family:var(--fd);font-size:clamp(20px,5.5vw,30px);margin:2px 0 6px}
.g-exploding-kittens .ek-actp p{margin:6px 0 0;font-size:13px;color:#f1d7bd;line-height:1.45}
@keyframes ek-pop{from{opacity:0;scale:.9}to{opacity:1;scale:1}}
.g-exploding-kittens .ek-cards{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:6px 0}
.g-exploding-kittens .ek-ov{position:absolute;inset:0;z-index:30;display:grid;place-items:center;background:#0b0503b0;backdrop-filter:blur(3px);padding:10px}
.g-exploding-kittens .ek-ov[hidden],.g-exploding-kittens .ek-act[hidden]{display:none}
.g-exploding-kittens .ek-sheet{width:min(460px,100%);max-height:100%;overflow:auto;padding:18px 16px;border-radius:18px;background:#2a1710;border:1px solid #ffffff2a;box-shadow:0 20px 70px #000c;text-align:center;--cw:clamp(66px,20vw,110px)}
.g-exploding-kittens .ek-sheet h3{margin:4px 0 6px;font-family:var(--fd);font-size:22px;color:#ffe2b8}
.g-exploding-kittens .ek-sheet p{margin:4px 0 10px;font-size:13.5px;color:#f1d7bd;line-height:1.55}
.g-exploding-kittens .ek-emoji{font-size:34px}
.g-exploding-kittens .ek-row{display:flex;gap:8px}.g-exploding-kittens .ek-row>*{flex:1}
.g-exploding-kittens .ek-col{display:flex;flex-direction:column;gap:8px}
.g-exploding-kittens .ek-note{font-size:12px!important;color:#ffc777!important}
.g-exploding-kittens .ek-pk{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:11px;color:#ffd9a0}
.g-exploding-kittens .ek-pos{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:5px;max-height:38vh;overflow:auto;padding:2px}
.g-exploding-kittens .ek-pos button,.g-exploding-kittens .ek-want button{min-height:44px;border-radius:9px;border:1px solid #ffffff2a;background:#3b2219;font-size:13px;font-weight:700}
.g-exploding-kittens .ek-pos button.on{background:#ffc56d;color:#2b150b}
.g-exploding-kittens .ek-want{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}
.g-exploding-kittens .ek-detail{display:flex;gap:14px;align-items:center;text-align:left}
.g-exploding-kittens .ek-detail .ek-card.big{--cw:clamp(110px,34vw,170px);flex:none}
.g-exploding-kittens .ek-kick{color:#ffd071;font-size:11px;font-weight:800}
.g-exploding-kittens .ek-log{text-align:left;max-height:50vh;overflow:auto;font-size:13px;line-height:1.5}
.g-exploding-kittens .ek-log div{padding:3px 0;border-bottom:1px dashed #ffffff18}
.g-exploding-kittens .ek-log .ev{color:#ffe1b0}.g-exploding-kittens .ek-log .bad{color:#ff9a86}.g-exploding-kittens .ek-log .good{color:#9be3a4}.g-exploding-kittens .ek-log .say{color:#c9d7ff}
.g-exploding-kittens .ek-rules{text-align:left;font-size:13.5px;line-height:1.6;padding-left:18px;margin:0}
.g-exploding-kittens .ek-ft{font-size:26px!important}
.g-exploding-kittens .ek-fr{display:flex;align-items:center;gap:10px;padding:8px;border-radius:10px;margin:4px 0;background:#0003;text-align:left}
.g-exploding-kittens .ek-fr.first{background:#ffc56d33;box-shadow:inset 0 0 0 1px #ffc56d}
.g-exploding-kittens .ek-fr i{font-style:normal;font-family:var(--fd);width:34px}
.g-exploding-kittens .ek-fr b{flex:1}.g-exploding-kittens .ek-fr small{color:#e9c79f}
@media (max-width:420px){.g-exploding-kittens .ek-tools .ek-btn{padding:6px 8px}.g-exploding-kittens .ek-av{width:34px;height:34px}.g-exploding-kittens .ek-opp{padding:6px;gap:5px}}
@media (min-width:900px){.g-exploding-kittens{--cw:clamp(96px,8.2vw,150px);padding:12px 16px 10px}
  .g-exploding-kittens .ek-pile{--cw:clamp(120px,9.5vw,175px)}.g-exploding-kittens .ek-av{width:52px;height:52px}
  .g-exploding-kittens .ek-oi b{font-size:16px}.g-exploding-kittens .ek-oc{font-size:14px}.g-exploding-kittens .ek-table{gap:30px;padding:16px 40px}
  .g-exploding-kittens .ek-mid p{font-size:16px}.g-exploding-kittens .ek-hi b{font-size:16px}.g-exploding-kittens .ek-hi small{font-size:13px}}
@media (orientation:landscape) and (max-height:560px){.g-exploding-kittens{min-height:0;--cw:clamp(54px,9vw,80px);gap:5px}.g-exploding-kittens .ek-pile{--cw:clamp(50px,8vw,74px)}.g-exploding-kittens .ek-hand{padding-top:5px}}
`;

// MOBILE UI RESET stage 4: native portrait layout only.
const MOBILE_PORTRAIT_CSS = `
@media(max-width:700px) and (orientation:portrait){
.g-exploding-kittens.g-exploding-kittens{--cw:clamp(70px,21vw,96px);height:auto;min-height:calc(100dvh - 12px - env(safe-area-inset-bottom) - env(safe-area-inset-top));padding:5px;gap:5px;overflow:visible}
.g-exploding-kittens.g-exploding-kittens .ek-top{order:0;padding-right:43px;min-height:36px;gap:4px}
.g-exploding-kittens.g-exploding-kittens .ek-opps{order:1;gap:4px}
.g-exploding-kittens.g-exploding-kittens .ek-opp{padding:4px!important;gap:4px;flex-wrap:wrap}
.g-exploding-kittens.g-exploding-kittens .ek-av{width:30px!important;height:30px!important}
.g-exploding-kittens.g-exploding-kittens .ek-say{pointer-events:none!important;max-height:4.2em;overflow:hidden;z-index:20!important}
.g-exploding-kittens.g-exploding-kittens .ek-table{order:2;flex:1 0 auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:center;justify-items:center;gap:5px;padding:6px!important}
.g-exploding-kittens.g-exploding-kittens .ek-mid{grid-column:1/-1;grid-row:2;width:100%;padding:5px}
.g-exploding-kittens.g-exploding-kittens .ek-pile{--cw:clamp(85px,min(29vw,14dvh),126px)}
.g-exploding-kittens.g-exploding-kittens .ek-handbox{order:3;padding:5px!important;gap:4px}
.g-exploding-kittens.g-exploding-kittens .ek-hand{gap:4px;padding:5px 2px}
.g-exploding-kittens.g-exploding-kittens .ek-tools button{min-height:44px}
.g-exploding-kittens.g-exploding-kittens .ek-ov{position:fixed;inset:0;z-index:120}
}
`;

/* Keep even non-card scene layers out of the game flex layout. Card ghosts
   use the body portal; theme transforms cannot change their coordinate system. */
const EK_FLIGHT_CSS=`
.g-exploding-kittens>.fx-layer{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;margin:0!important;padding:0!important;pointer-events:none!important;overflow:hidden!important;z-index:9000!important;flex:none!important}
.ek-flight-portal{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;margin:0!important;padding:0!important;z-index:12000!important;pointer-events:none!important;overflow:hidden!important;transform:none!important;filter:none!important;contain:none!important}
.ek-flight-portal .fx-layer{position:fixed!important;inset:0!important;pointer-events:none!important;overflow:hidden!important}
.ek-flight-portal .fx-ghost{position:fixed!important;left:0!important;top:0!important;margin:0!important;translate:none!important;pointer-events:none!important;outline:0!important}
.ek-flight-portal .ek-card{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:space-between;border-radius:9px;padding:calc(var(--cw)*.06) calc(var(--cw)*.05);text-align:center;overflow:hidden;background:radial-gradient(90% 60% at 50% 45%,#fffaf0,#f3e2c8);color:#2f1a10;border:3px solid var(--ac,#999);box-shadow:0 3px 8px #0009;background-size:cover;background-position:center;flex:none}
.ek-flight-portal .ek-cn{font-family:var(--fd,serif);font-size:calc(var(--cw)*.13);line-height:1.1;color:var(--ac);filter:brightness(.7);word-break:keep-all}
.ek-flight-portal .ek-ci{font-style:normal;font-size:calc(var(--cw)*.36);line-height:1}
.ek-flight-portal .ek-cd{font-size:calc(var(--cw)*.095);line-height:1.15;color:#5b3b2a;word-break:keep-all}
.ek-flight-portal .ek-back{background:radial-gradient(70% 55% at 50% 45%,#b4523a,#5e241a);border-color:#2a110c;color:#ffd7a8;justify-content:center;gap:6%}
.ek-flight-portal .ek-back small{font-size:calc(var(--cw)*.09);letter-spacing:.1em;font-weight:800}
.ek-flight-portal .ek-card.has-art{border-color:#fff;background-color:#fff}
.ek-flight-portal .ek-card.has-art>*{visibility:hidden}
`;

const EK_PARTY_CSS=`
.g-exploding-kittens .ek-party-mark{display:none}

.g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] :is(.ek-opp,.ek-hh):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){position:relative;isolation:isolate;background:linear-gradient(155deg,#ffffff18,#142b3029 54%,#09171c50)!important;border:0!important;border-image:none!important;border-radius:9px!important;box-shadow:inset 0 1px 1px #ffffff29,0 2px 0 #071b222f,0 3px 5px #0003!important}
.g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-opp.on:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:linear-gradient(155deg,#ffdb8f26,#142b3029 54%,#09171c50)!important;box-shadow:inset 0 1px 1px #ffe7aa55,0 2px 0 #071b2230,0 3px 5px #0003!important}
.g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-table:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:transparent!important;border:0!important;border-image:none!important;box-shadow:none!important}
.g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-party-mark{display:block;position:absolute;inset:1px 1px 1px auto;width:70%;background-size:contain;background-position:center top;background-repeat:no-repeat;opacity:.2;mask-image:linear-gradient(90deg,transparent,#000 35%);z-index:-1;pointer-events:none}
.g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-party-mark.standing{background-size:auto 145%}

.g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-handbox:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:transparent!important;border:0!important;box-shadow:none!important}
.g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-mid:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:none!important;border:0!important;box-shadow:none!important}
@media(max-width:700px) and (orientation:portrait){
 .g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"]{height:calc(100dvh - 12px - env(safe-area-inset-bottom) - env(safe-area-inset-top));min-height:0!important;display:grid;grid-template-rows:36px minmax(56px,12%) minmax(0,1fr) minmax(130px,34%);gap:5px;padding:4px}
 .g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-top{grid-row:1;min-height:0}
 .g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-opps{grid-row:2;gap:4px;align-items:stretch}
 .g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-opp{display:grid;grid-template-columns:minmax(24px,39%) minmax(0,1fr);align-items:center;gap:3px;padding:3px!important;min-height:0}
 .g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-opp>.ek-av:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){width:100%!important;height:100%!important;max-height:70px!important;min-width:0;padding:0!important;border:0!important;background:none!important}
 .g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-av>.av:is(.ba-profile-standing,[data-ba-standing]){background-size:contain!important;background-position:center bottom!important;border-radius:0!important}
 .g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-table{grid-row:3;grid-template-rows:minmax(0,1fr) auto;min-height:0;gap:4px;padding:3px!important}
 .g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-pile{--cw:clamp(70px,min(32vw,18dvh),146px)}
 .g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-mid{padding:2px!important}
 .g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-handbox{grid-row:4;display:grid;grid-template-rows:auto minmax(0,1fr);min-height:0;padding:0!important}
 .g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-hh{padding:3px!important;gap:3px}
 .g-exploding-kittens.g-exploding-kittens[data-card-ui-preset="2"] .ek-hand{min-height:0;align-items:center}
}
`;
