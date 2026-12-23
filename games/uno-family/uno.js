import {attachCardUiPreset} from '../../sdk/src/card-ui-presets.js';
import {BoardDrag} from '../../sdk/src/board-drag.js';
import {createButtonArtFX} from '../../sdk/src/button-art-fx.js';
// 우노 — 정식 게임(2026-12-01 이식). 옛 개인용 패키지 v1.0(통짜 HTML)의 규칙·봇을 그대로 옮겼다.
// 클래식 108장: 색마다 0 1장 · 1~9 2장씩 · 스킵·리버스·+2 2장씩, 와일드 4 · 와일드 +4 4.
// 한 판(라운드) = 한 게임. 이긴 사람은 남들 손패 점수 합을 얻는다(숫자 = 그 수, 행동 20, 와일드 50).
// 규칙(v1.0과 같음): 첫 카드가 +4면 다시 섞음 · 와일드면 첫 사람이 색 선택 · 리버스/스킵/+2는 첫 카드에도 적용.
// 뽑은 카드가 낼 수 있으면 그 카드만 내거나 턴 종료. +4는 이전 색 카드를 갖고 있어도 낼 수 있지만(블러핑) 이의 제기를 받으면 4장.
// 이의 제기 성공: 낸 사람 +4 · 실패: 이의 제기한 사람 +6. 마지막 한 장 남기며 'UNO'를 안 외치면 다음 행동 전까지 누구든 적발(+2).

export const COLORS = ['red', 'yellow', 'green', 'blue'];
export const CN = { red: '빨강', yellow: '노랑', green: '초록', blue: '파랑' };
const KN = { skip: '스킵', reverse: '리버스', draw2: '+2', wild: '와일드', wild4: '+4' };
export const CARDS = (() => {
  const a = [], add = (color, kind, k) => { for (let i = 0; i < k; i++) a.push({ id: a.length, color, kind }); };
  for (const c of COLORS) { add(c, '0', 1); for (let i = 1; i <= 9; i++) add(c, '' + i, 2); for (const k of ['skip', 'reverse', 'draw2']) add(c, k, 2); }
  add(null, 'wild', 4); add(null, 'wild4', 4);
  return a;
})();
export const nameCard = id => { const c = CARDS[id]; return (c.color ? CN[c.color] + ' ' : '') + (KN[c.kind] ?? c.kind); };
export const valueOf = id => { const c = CARDS[id]; return c.color ? (isNaN(+c.kind) ? 20 : +c.kind) : 50; };
const MAX_MOVES = 1600;   // 아무도 못 내고 덱도 바닥난 판이 끝없이 돌지 않게(실제로는 거의 안 생김)

// ---------- 규칙 ----------
const next = (s, p, k = 1) => (p + s.dir * k + s.n * 4) % s.n;
const ev = (s, e) => s.ev.push(e);
const top = s => CARDS[s.dis[s.dis.length - 1]];
const matches = (s, id) => { const c = CARDS[id], t = top(s); return !c.color || c.color === s.color || c.kind === t.kind; };
export const honest = (s, p, id) => matches(s, id) && (CARDS[id].kind !== 'wild4' || !s.hands[p].some(x => CARDS[x].color === s.color));
function take(s, p, k, rng) {
  const got = [];
  for (let i = 0; i < k; i++) {
    if (!s.deck.length) {
      if (s.dis.length <= 1) break;
      const t = s.dis.pop(); s.deck = rng.shuffle(s.dis); s.dis = [t];
      ev(s, { k: 'recycle' });
    }
    const id = s.deck.pop(); s.hands[p].push(id); got.push(id);
  }
  if (got.length) ev(s, { k: 'draw', seat: p, ids: got });
  return got;
}
const advance = (s, p) => { s.turn = p; s.phase = 'play'; s.drawn = null; };
function finishRound(s, p) {
  s.phase = 'over'; s.winner = p; s.uno = null; s.pending = null;
  s.gain = s.hands.reduce((sum, h, i) => sum + (i === p ? 0 : h.reduce((v, id) => v + valueOf(id), 0)), 0);
  ev(s, { k: 'win', seat: p, gain: s.gain });
}

function newGame({ players, rng }) {
  const n = players.length;
  if (n < 2 || n > 4) throw new Error('우노는 2~4인');
  // 딜러 정하기: 한 장씩 뽑아 숫자가 가장 큰 사람(v1.0과 같음)
  const probe = rng.shuffle(CARDS.map(c => c.id)).slice(0, n);
  const dealer = probe.reduce((b, id, i) => ((+CARDS[id].kind || 0) > (+CARDS[probe[b]].kind || 0) ? i : b), 0);
  const s = { v: 1, n, humanSeat: players.findIndex(p => p.human), hands: players.map(() => []), deck: rng.shuffle(CARDS.map(c => c.id)), dis: [], color: null, dir: 1,
    dealer, turn: 0, phase: 'play', drawn: null, pending: null, uno: null, winner: null, gain: 0, moves: 0, ev: [] };
  s.turn = next(s, dealer);
  for (let j = 0; j < 7; j++) for (let i = 0; i < n; i++) s.hands[i].push(s.deck.pop());
  let c = s.deck.pop();
  while (CARDS[c].kind === 'wild4') { s.deck.unshift(c); s.deck = rng.shuffle(s.deck); c = s.deck.pop(); }
  s.dis.push(c); s.color = CARDS[c].color;
  ev(s, { k: 'start', seat: s.turn, id: c });
  const k = CARDS[c].kind;
  if (k === 'wild') s.phase = 'initialColor';
  else if (k === 'reverse') { s.dir = -1; s.turn = dealer; ev(s, { k: 'reverse', seat: s.turn, dir: -1 }); }
  else if (k === 'skip') { ev(s, { k: 'skip', seat: s.turn }); s.turn = next(s, s.turn); }
  else if (k === 'draw2') { take(s, s.turn, 2, rng); ev(s, { k: 'skip', seat: s.turn }); s.turn = next(s, s.turn); }
  check(s);
  return s;
}

const mk = (id, color, uno) => ({ t: 'play', id, color, uno });
function legalMoves(s) {
  if (s.phase === 'over') return [];
  const p = s.turn, out = [];
  if (s.uno && s.uno.p !== p) out.push({ t: 'catch', by: p });
  if (s.phase === 'initialColor') return [...out, ...COLORS.map(color => ({ t: 'color', color }))];
  if (s.phase === 'challenge') return [...out, { t: 'challenge', yes: false }, { t: 'challenge', yes: true }];
  const last2 = s.hands[p].length === 2;
  for (const id of s.hands[p]) {
    if (s.phase === 'drawn' && id !== s.drawn) continue;
    if (!matches(s, id)) continue;
    for (const color of CARDS[id].color ? [null] : COLORS) { out.push(mk(id, color, false)); if (last2) out.push(mk(id, color, true)); }
  }
  out.push(s.phase === 'drawn' ? { t: 'pass' } : { t: 'draw' });
  return out;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// 적발(catch)은 차례가 아니어도 할 수 있다(사람이 아무 때나 버튼으로). 나머지는 지금 차례의 합법 수만.
export function canCatch(s, by) { return !!s.uno && s.uno.p !== by && s.phase !== 'over'; }
function applyMove(s, m, rng) {
  if (s.phase === 'over') throw new Error('끝난 게임');
  if (m.t === 'catch' ? !canCatch(s, m.by) : !legalMoves(s).some(x => same(x, m))) throw new Error('규칙에 맞지 않는 수: ' + JSON.stringify(m));
  s.ev = []; s.moves++;
  const p = s.turn;
  switch (m.t) {
    case 'catch': { const target = s.uno.p; s.uno = null; ev(s, { k: 'catch', seat: m.by, target }); take(s, target, 2, rng); break; }
    case 'color': s.color = m.color; s.phase = 'play'; ev(s, { k: 'color', seat: p, color: m.color }); break;
    case 'play': {
      s.uno = null;
      const c = CARDS[m.id], old = s.color, illegal = c.kind === 'wild4' && s.hands[p].some(x => CARDS[x].color === old);
      s.hands[p] = s.hands[p].filter(x => x !== m.id); s.dis.push(m.id); s.color = c.color || m.color; s.drawn = null;
      ev(s, { k: 'play', seat: p, id: m.id, color: s.color });
      if (s.hands[p].length === 1) { if (m.uno) ev(s, { k: 'uno', seat: p }); else s.uno = { p }; }
      let target = next(s, p);
      if (c.kind === 'wild4') { s.pending = { p, target, illegal, empty: !s.hands[p].length, old }; s.turn = target; s.phase = 'challenge'; break; }
      if (c.kind === 'draw2') { take(s, target, 2, rng); ev(s, { k: 'skip', seat: target, plus: 2 }); target = next(s, target); }
      else if (c.kind === 'skip') { ev(s, { k: 'skip', seat: target }); target = next(s, target); }
      else if (c.kind === 'reverse') { s.dir *= -1; ev(s, { k: 'reverse', seat: p, dir: s.dir }); target = s.n === 2 ? p : next(s, p); }
      if (!s.hands[p].length) finishRound(s, p); else advance(s, target);
      break;
    }
    case 'challenge': {
      s.uno = null;
      const q = s.pending; s.pending = null;
      const guilty = m.yes && q.illegal;
      ev(s, { k: 'challenge', seat: p, target: q.p, yes: m.yes, guilty, hand: m.yes ? s.hands[q.p].slice() : null });
      if (guilty) { take(s, q.p, 4, rng); advance(s, p); }
      else { take(s, p, m.yes ? 6 : 4, rng); if (q.empty) finishRound(s, q.p); else advance(s, next(s, p)); }
      break;
    }
    case 'draw': {
      s.uno = null;
      const got = take(s, p, 1, rng);
      if (got.length && matches(s, got[0])) { s.phase = 'drawn'; s.drawn = got[0]; }
      else { ev(s, { k: 'pass', seat: p }); advance(s, next(s, p)); }
      break;
    }
    case 'pass': ev(s, { k: 'pass', seat: p }); advance(s, next(s, p)); break;
  }
  // 아주 드문 교착(덱·버림 더미가 다 손에 묶임): 손패 점수가 가장 낮은 사람이 이긴 것으로 끝낸다
  if (s.phase !== 'over' && s.moves >= MAX_MOVES) {
    const v = s.hands.map(h => h.reduce((a, id) => a + valueOf(id), 0));
    finishRound(s, v.indexOf(Math.min(...v)));
  }
  check(s);
}
function check(s) {
  const all = [...s.deck, ...s.dis, ...s.hands.flat()];
  if (all.length !== 108 || new Set(all).size !== 108) throw new Error('카드 보존 위반');
  if (s.turn < 0 || s.turn >= s.n) throw new Error('차례 오류');
  if (s.phase === 'challenge' && !s.pending) throw new Error('이의 제기 상태 오류');
  if (s.phase === 'drawn' && !s.hands[s.turn].includes(s.drawn)) throw new Error('뽑은 카드 오류');
}

// ---------- 봇 (v1.0 두뇌 그대로, 실력·성향은 캐릭터 traits에서) ----------
// 봇은 자기 손패와 공개 정보(버림 더미 맨 위·색·남의 손패 장수)만 본다. +4는 정직하게만 낸다.
export function levelOf(tr = {}) { const sk = tr.skill ?? 5; return sk <= 3 ? 'easy' : sk >= 8 ? 'hard' : 'normal'; }
const bestColor = (s, p) => [...COLORS].sort((a, b) => s.hands[p].filter(x => CARDS[x].color === b).length - s.hands[p].filter(x => CARDS[x].color === a).length)[0];
function botChoose(s, traits={}, rng, info) {
  const p = s.turn, lv = levelOf(traits), r = () => rng.next(), ag = (traits.aggression??5)/10, skill=Math.max(1,Math.min(10,Math.round(traits.skill??5))),pat=(traits.patience??5)/10;
  if(traits.random||skill===1)return {move:rng.pick(legalMoves(s)),reason:'random'};
  const colorChoice=()=>skill<=3&&r()<(4-skill)*.18?rng.pick(COLORS):bestColor(s,p);
  if (canCatch(s, p) && r() < Math.min(.98,.32+skill*.065+pat*.08)) return { move: { t: 'catch', by: p }, reason: 'catch' };
  if (s.phase === 'initialColor') return { move: { t: 'color', color: colorChoice() }, reason: 'color' };
  if (s.phase === 'challenge') return { move: { t: 'challenge', yes: r() < Math.min(.45,.035+skill*.012+(traits.risk??5)*.014) }, reason: 'challenge' };
  const opts = s.hands[p].filter(id => (s.phase !== 'drawn' || id === s.drawn) && honest(s, p, id));
  if (!opts.length) return { move: s.phase === 'drawn' ? { t: 'pass' } : { t: 'draw' }, reason: 'none' };
  const counts = Object.fromEntries(COLORS.map(c => [c, s.hands[p].filter(x => CARDS[x].color === c).length]));
  const risk = s.hands[next(s, p)].length <= 2;
  const score = id => {
    if (s.hands[p].length === 1) return 999;
    const c = CARDS[id];
    const v = (c.color ? counts[c.color] * 2 : -5) + (['draw2', 'skip'].includes(c.kind) ? (risk ? 11 : 3 + ag * 2) : 0) + (c.kind === 'wild4' ? (risk ? 11 : 0) : 0) + (c.kind === 'reverse' && s.n === 2 ? 4 : 0);
    if(skill<=3)return (c.color===s.color?2:0)+(['skip','draw2','reverse'].includes(c.kind)?ag*2:0)+(c.color?0:-.8)+r()*2;
    return v + r()*(1+(10-skill)*.3);
  };
  const pool=skill>=8?opts:rng.shuffle(opts).slice(0,skill);
  const id=pool.map(x=>[x,score(x)]).sort((a,b)=>b[1]-a[1])[0][0];
  const declare=s.hands[p].length===2&&r()>Math.max(.015,.19-skill*.017-pat*.025);
  return {move:mk(id,CARDS[id].color?null:colorChoice(),declare),reason:lv};
}

// 이긴 사람 1위(점수 = 얻은 점수), 나머지는 남은 손패 점수가 낮은 순(점수 = -남은 점수)
function result(s) {
  const v = s.hands.map(h => h.reduce((a, id) => a + valueOf(id), 0));
  const rows = s.hands.map((h, seat) => ({ seat, v: seat === s.winner ? -1 : v[seat] })).sort((a, b) => a.v - b.v || a.seat - b.seat);
  let rank = 0;
  const ranking = rows.map((r, i) => { const q = rows[i - 1]; if (!q || q.v !== r.v) rank = i + 1; return { seat: r.seat, rank, score: r.seat === s.winner ? s.gain : -r.v }; });
  return { ranking, summary: `+${s.gain}점 · 남은 카드 ${s.hands.reduce((a, h) => a + h.length, 0)}장`, detail: { gain: s.gain, left: v } };
}

// ---------- 멀티플레이 대전: 그 자리에서 보이는 것만 ----------
// 남의 손패·덱은 장수만(-1로 채움), 남이 뽑은 카드 id도 가림. +4가 반칙이었는지는 이의 제기 전까지 비밀.
// 이의 제기 때 공개되는 손패는 이의를 제기한 사람에게만.
const HID = -1;
function viewFor(s, seat) {
  const v = JSON.parse(JSON.stringify(s));
  v.view = true; v.humanSeat = seat;
  v.hands = v.hands.map((h, i) => (i === seat ? h : h.map(() => HID)));
  v.deck = v.deck.map(() => HID);
  if (v.drawn != null && v.turn !== seat) v.drawn = HID;
  if (v.pending) v.pending = { p: v.pending.p, target: v.pending.target, empty: v.pending.empty, old: v.pending.old };
  v.ev = (v.ev || []).map(e => {
    if (e.k === 'draw' && e.seat !== seat) return { ...e, ids: e.ids.map(() => HID) };
    if (e.k === 'challenge' && e.seat !== seat) return { ...e, hand: null };
    return e;
  });
  return v;
}

const game = {
  meta: { id: 'uno', name: '우노', version: '1.1.2', players: { min: 2, max: 4 }, minutes: 10, campaign: null, autosave: { schema: 1 }, net: { guests: 1 } },
  viewFor,
  _t: { CARDS, honest, canCatch, levelOf, check, valueOf },
  newGame,
  currentSeat: s => s.turn,
  isOver: s => s.phase === 'over',
  legalMoves,
  applyMove,
  botChoose,
  result,
  mount(container, ctx) { return mountUno(this, container, ctx); }
};
export default game;

/*__UI__*/
import {createCardKit} from '../../sdk/src/card-kit.js';
import {UNO_CARD_PILOT_CSS} from './uno-card-pilot-style.js';
import {iconSVG,backSVG,unoGlyphMarkup} from './uno-family-art.js';

// ---------- 화면: "초록 펠트 카드 테이블" ----------
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PAL = { red: '#e83c43', yellow: '#f5bd29', green: '#26985e', blue: '#3279dc' };
const SYM = { skip: '⊘', reverse: '⇄', draw2: '+2', wild: '', wild4: '+4' };
const ART_KEYS = [...COLORS.map(c => 'frame-' + c), 'frame-wild', ...Array.from({length:10},(_,i)=>'num-'+i), 'num-plus', 'num-times', ...Object.keys(SYM).map(k=>'icon-'+k), 'back'];
// Printed card faces: 5:7 blank frame, one central pictogram, mirrored corner
// marks. Card names remain accessible metadata, never painted as action codes.
export function cardSVG(id,cls=''){return cardWithArt(id,{},cls);}
export function cardWithArt(id,art={},cls=''){
 const image=(u,x,y,w,h)=>'<image href="'+esc(u)+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="xMidYMid meet"/>';
 const nested=(xml,x,y,w,h)=>xml?xml.replace(/^<svg[^>]*>/,'<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="0 0 100 100">'):'';
 const glyph=(value,x,y,w,h)=>unoGlyphMarkup(value,x,y,w,h,key=>art[key]);
 const pictogram=(kind,x,y,w,h)=>art['icon-'+kind]?image(art['icon-'+kind],x,y,w,h):nested(iconSVG(kind),x,y,w,h);
 if(id==null)return '<span class="un-card back'+cls+'" role="img" aria-label="뒷면">'+(art.back?'<svg viewBox="0 0 100 140">'+image(art.back,0,0,100,140)+'</svg>':backSVG('classic'))+'</span>';
 const c=CARDS[id],k=c.kind,numeric=/^\d+$/.test(k),clr=PAL[c.color]||'#171b20',frame=art['frame-'+(c.color||'wild')];
 const face=frame?image(frame,0,0,100,140):'<rect width="100" height="140" rx="9" fill="#fffdf7"/><rect x="5" y="5" width="90" height="130" rx="6" fill="'+clr+'"/><ellipse cx="50" cy="70" rx="34" ry="49" fill="#fffaf1" transform="rotate(26 50 70)"/>';
 const mid=numeric?glyph(k,12,28,76,84):pictogram(k,12,28,76,84);
 const amount=k==='draw2'?'+2':k==='wild4'?'+4':null;
 const corner=numeric?glyph(k,5.5,3.5,25,25.2):amount?glyph(amount,5.5,3.5,25,25.2):pictogram(k,5.5,3.5,25,25.2);
 return '<span class="un-card'+cls+'" role="img" aria-label="'+esc(nameCard(id))+'"><svg viewBox="0 0 100 140">'+face+mid+corner+'<g transform="rotate(180 50 70)">'+corner+'</g></svg></span>';
}
// base64를 매번 DOM에 복제하지 않도록 게임 진입 시 자산당 한 번만 Blob URL 생성.
function loadUnoArt(ctx) {
  const art = {}, urls = [];
  for (const key of ART_KEYS) {
    const u = ctx.art?.(key)?.[0];
    if (typeof u !== 'string') continue;
    const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(u);
    if (!m) continue;
    try {
      const bin = atob(m[2]), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([bytes], { type: m[1] }));
      urls.push(url); art[key] = url;
    } catch { art[key] = u; }
  }
  return { art, release() { urls.forEach(u => URL.revokeObjectURL(u)); } };
}
function validState(st, n) { try { return !!st && st.v === 1 && st.n === n && Array.isArray(st.hands) && st.hands.length === n && (check(st), true); } catch { return false; } }

function mountUno(self, container, ctx) {
  const rng = ctx.rng, th = ctx.theme || {}, n = ctx.players.length;
  const timers = new Set(), speech = {}, logs = [];
  let dead = false, finished = false, busy = false, armed = false, sorted = true;
  // 멀티플레이: 방장(host)은 손님 자리 차례에 봇 대신 손님의 수를 기다리고, 상태가 바뀔 때마다 손님에게 보낸다.
  //        손님(guest)은 방장이 보낸 화면(viewFor)으로 그리고, 수는 방장에게 보낸다.
  const net = ctx.net || null, guest = !!net && net.role === 'guest', host = !!net && net.role === 'host';
  const remote = seat => host && net.isRemote(seat);
  const offs = [];
  let waiting = false, endRes = null, wantFinish = false, queued = null;
  const resumed = !net && validState(ctx.resumeState, n) && ctx.players[ctx.resumeState.humanSeat] && ctx.players[ctx.resumeState.humanSeat].human;
  const s = guest ? net.view : resumed ? ctx.resumeState : self.newGame({ players: ctx.players.map(p => ({ ...p, human: !!p.human })), rng });
  const hs = guest ? net.seat : s.humanSeat;
  const bg = ctx.art ? ctx.art('bg') : [];
  const skin = loadUnoArt(ctx);
  const renderCard = (id, cls = '') => cardWithArt(id, skin.art, cls);
  const stage5Css="\n/* CLASSIC stage 5: game-scoped layout guards; card artwork stays independent. */\n[data-ui-theme] .g-uno [data-ui-role][hidden]{display:none!important}\n[data-ui-theme] .g-uno .un-av[data-ui-role]{position:relative;display:grid;place-items:center;box-sizing:border-box;flex:none;border-radius:50%;padding:4px;overflow:visible;aspect-ratio:1}\n[data-ui-theme] .g-uno .un-av[data-ui-role]>.av{width:100%!important;height:100%!important;min-width:0;min-height:0;margin:0!important;border-radius:50%;overflow:hidden}\n[data-ui-theme] .g-uno .un-ring[data-ui-role]:not(#_):not(#_){min-width:0;max-width:100%;isolation:auto}\n[data-ui-theme] .g-uno [data-ui-role=\"panel-player\"]:not(#_):not(#_){min-width:0;isolation:auto}\n[data-ui-theme] .g-uno [data-ui-role=\"counter-score\"]:not(#_):not(#_),[data-ui-theme] .g-uno [data-ui-role=\"counter-resource\"]:not(#_):not(#_){padding:3px 6px;min-height:24px;max-width:100%;font-variant-numeric:tabular-nums}\n[data-ui-theme] .g-uno [data-ui-role^=\"button-\"]:not(#_):not(#_){padding:5px 9px;min-height:44px;max-width:100%}\n[data-ui-theme] .g-uno [data-ui-role=\"panel-modal\"]:not(#_):not(#_){max-width:100%;overflow:auto}\n[data-ui-theme] .g-uno .un-opp.on[data-ui-role],[data-ui-theme] .g-uno .un-handbox.on[data-ui-role]{outline:2px solid var(--acc);outline-offset:-2px}\n[data-ui-theme] .g-uno .un-say[data-ui-role]:not(#_):not(#_){position:absolute;left:6px;right:6px;top:calc(100% + 4px);z-index:6;color:var(--uik-light);padding:5px 7px;pointer-events:auto}\n[data-ui-theme] .g-uno .un-say[data-ui-role]::before{display:none}\n[data-ui-theme] .g-uno .un-tools{flex-wrap:wrap;min-width:0}\n[data-ui-theme] .g-uno .un-hh{flex-wrap:wrap;min-width:0}\n@media(max-width:599px){[data-ui-theme] .g-uno .un-opp[data-ui-role]:not(#_):not(#_){padding:4px;gap:4px}[data-ui-theme] .g-uno .un-av[data-ui-role]{width:30px;height:30px;padding:3px}[data-ui-theme] .g-uno .un-tools [data-ui-role^=\"button-\"]:not(#_):not(#_){font-size:12px;padding:4px 6px}[data-ui-theme] .g-uno .un-ring[data-ui-role]:not(#_):not(#_){padding:6px}}\n[data-ui-theme] .g-uno .un-btn.uno.on[data-ui-role]{outline:2px solid #fff4b0;outline-offset:-3px}\n";
  container.innerHTML = `<style>${CSS}${UI_RETRO}${stage5Css}${UNO_CARD_PILOT_CSS}${MOBILE_UNO_CSS}${UNO_STANDING_CSS}${UNO_OPEN_TABLE_CSS}${UNO_TABLE_STAGE_CSS}${UNO_PRESET_TWO_CSS}${UNO_PRESET_TWO_PARITY_CSS}${bg.length ? `.g-uno.has-bg{background-image:url("${bg[0]}")}` : ''}</style>
    <div class="g-uno${bg.length ? ' has-bg' : ''}" style="--acc:${th.accent || '#ffd451'};--tb:${th.table || '#245840'};--tb2:${th.table2 || '#112b20'}">
      <div class="un-top"><span class="un-pill"></span><span class="un-tb"><button data-ui-role="button-secondary" data-skin="button" data-uno-surface data-a="log">기록</button><button data-ui-role="button-secondary" data-skin="button" data-uno-surface data-a="rules">규칙</button></span></div>
      <div class="un-opps"></div>
      <div class="un-table"></div>
      <div data-ui-role="panel-player" class="un-handbox" data-skin="panel"></div>
      <div class="un-ov" hidden></div>
    </div>`;
  const q = x => container.querySelector(x);
  const root = q('.g-uno'), pill = q('.un-pill'), oppBox = q('.un-opps'), table = q('.un-table'), handBox = q('.un-handbox'), ov = q('.un-ov');
  const fx = ctx.fx ? ctx.fx.scope(root) : new Proxy({}, { get: (t, k) => (k === 'on' ? false : k === 'scenes' ? [] : k === 'rect' || k === 'union' ? () => null : k === 'lock' || k === 'material' ? () => () => {} : () => Promise.resolve()) });
  // UNO owns the card flight scope. A body portal keeps viewport-coordinate FX outside transformed/clipped game panels.
  const flightHost=document.createElement('div');flightHost.className='uno-flight-portal';flightHost.setAttribute('aria-hidden','true');document.body.append(flightHost);
  const flight=ctx.fx?.scope(flightHost)||fx;
  const buttonFX=createButtonArtFX(ctx,fx,root.ownerDocument);
  // Shared card kit owns hand, deck and discard presentation.
  const handHost=document.createElement('div'),deckHost=document.createElement('div'),discardHost=document.createElement('div');
  for(const el of [handHost,deckHost,discardHost])el.className='uno-preview-slot';
  const definitions=[],factories=Object.create(null),types=new Set();
  const typeOf=id=>{const c=CARDS[id];return (c.color||'wild')+'-'+c.kind;};
  for(const c of CARDS){const id=typeOf(c.id);if(types.has(id))continue;types.add(id);definitions.push({id,aspect:{width:5,height:7},renderer:'custom',label:nameCard(c.id),material:'glare'});factories[id]=()=>{const t=document.createElement('template');t.innerHTML=renderCard(c.id);return document.importNode(t.content.firstElementChild,true);};}
  const cardKit=createCardKit({root,definitions,backs:[{id:'common',aspect:{width:5,height:7},label:'뒷면'}],numbers:ctx.numbers,numberMotion:ctx.numberMotion,fx:ctx.fx,fxOwner:'game',factories,onError:e=>console.error('CARD SDK',e)});
  let mounted=false,cardRevision=0,inspectMode=false;
  // Keep the previous public discard visible until the incoming flight lands.
  let discardDuringFlight=null;
  const captureDiscard=()=>({cards:s.dis.slice(-5),count:s.dis.length,color:s.color});
  function holdDiscard(before,events){discardDuringFlight=events?.some(e=>e.k==='play')?before:null;}
  function settleDiscard(){if(!discardDuringFlight)return;discardDuringFlight=null;if(!dead)draw();}
  function syncCards(list,can){
    if(!mounted){cardKit.mountZone(handHost,{id:'hand',heightLimit:()=>innerHeight<560?112:Math.min(208,Math.max(112,innerHeight*.22))});cardKit.mountZone(deckHost,{id:'deck'});cardKit.mountZone(discardHost,{id:'discard'});mounted=true;}
    const party=root.dataset.cardUiPreset==='2',mode=list.length<=8?'fan':'overlap',size=innerHeight<560?52:Math.max(56,Math.min(party?140:104,innerWidth*(party?.24:.19))),pileSize=innerHeight<560?54:Math.max(56,Math.min(party?146:142,innerWidth*(party?.32:.23),party?innerHeight*.19:Infinity));
    const front=(id,selectable)=>({id:'u'+id,face:'front',definitionId:typeOf(id),selectable});
    const ownVisible=new Set(list);
    const visibleDiscard=(discardDuringFlight?discardDuringFlight.cards:s.dis.slice(-5)).filter(id=>!ownVisible.has(id));
    const ok=cardKit.setView({revision:++cardRevision,zones:[
      {id:'hand',role:'hand',layout:mode,selection:'single',order:'locked',inspect:'front',cards:list.map(id=>front(id,can.has(id))),minCardPx:48,preferredCardPx:size,minHitPx:44,overlap:.64,fanAngle:11,gap:5,padding:7},
      {id:'deck',role:'deck',count:s.deck.length,layout:'stack',minCardPx:48,preferredCardPx:pileSize,backKey:'common'},
      {id:'discard',role:'discard',layout:'scatter-stack',count:discardDuringFlight?.count??s.dis.length,cards:visibleDiscard.map(id=>front(id,false)),minCardPx:32,preferredCardPx:pileSize,padding:2,lift:0,inspect:'front'}
    ]});
    if(!ok)throw new Error('UNO preview view rejected');
    const back=deckHost.querySelector('.ba-card[data-face=back] .ba-card-body');
    if(back&&!back.querySelector('.un-card')){const t=document.createElement('template');t.innerHTML=renderCard(null);back.append(t.content.firstElementChild);back.querySelector('.ba-card-fallback').hidden=true;}
    for(const id of list){const el=cardKit.getAnchor('hand','u'+id);if(!el)continue;el.dataset.id=String(id);el.classList.toggle('ok',can.has(id));el.classList.toggle('risky',can.has(id)&&!honest(s,hs,id));}
  }
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms); timers.add(id); return id; };
  const wait = ms => new Promise(res => later(res, ctx.delay(ms)));
  const nameOf = seat => (seat === hs ? '나' : ctx.players[seat].name);
  const josa = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b); };
  const seatEl = seat => (seat === hs ? handBox : oppBox.querySelector(`.un-opp[data-seat="${seat}"]`));
  const deckEl = () => table.querySelector('.un-deck');
  const discEl = () => table.querySelector('.un-disc');
  const myTurn = () => !busy && !waiting && !finished && s.phase !== 'over' && s.turn === hs;
  function log(t, cls = '') { logs.push({ t, cls }); if (logs.length > 150) logs.shift(); }
  function say(seat, key, text) {
    if (seat === hs || ctx.players[seat].human || ctx.players[seat].remote || speech[seat]) return;
    const t = text || ctx.say(seat, key); if (!t) return;
    if (host) net.note('say', { seat, t });   // 손님 화면에도 같은 말풍선
    speech[seat] = t; log(`「${nameOf(seat)}」 ${t}`, 'say'); drawOpps();
    later(() => { delete speech[seat]; drawOpps(); }, ctx.readMs(t));
  }

  // ----- 그리기 -----
  let lastStandingTurn=null;
  function drawOpps() {
    // Public turn only; speech reactions remain visible on repeated renders.
    const turn=s.phase==='over'?null:s.turn;
    if(turn!==lastStandingTurn){if(lastStandingTurn!==null&&!speech[lastStandingTurn])ctx.standingAvatars?.set(lastStandingTurn,0);lastStandingTurn=turn;if(turn!==null&&!speech[turn])ctx.standingAvatars?.set(turn,2);}
    // 앉은 순서대로(나 다음 사람부터) — 방향 화살표와 함께 보면 다음 차례를 알 수 있다
    const order = Array.from({ length: n - 1 }, (_, i) => (hs + 1 + i) % n);
    oppBox.style.setProperty('--k', n - 1);oppBox.dataset.opponents=String(n-1);
    oppBox.innerHTML = order.map((seat,index) => {
      const k = s.hands[seat].length, on = s.phase !== 'over' && s.turn === seat;
      return `<div data-ui-role="panel-player" class="un-opp${on ? ' on' : ''}${s.winner === seat ? ' win' : ''}" data-seat="${seat}" style="--pc:${ctx.players[seat].color || '#888'};--seat-drop:${n===2?0:Math.abs(2*index/(n-2)-1)}">
        <span class="un-preset-watermark" aria-hidden="true"></span><span data-ui-role="${on?'avatar-active':'avatar-inactive'}" class="un-av" data-av="${seat}"></span>
        <div class="un-oi"><b>${esc(nameOf(seat))}</b><span class="un-fan" role="img" aria-label="손패 ${k}장" style="--spread:${Math.max(0,k-1)*7}px">${Array.from({length:k},(_,i)=>'<i aria-hidden="true" style="--pos:'+ (k>1?i/(k-1):0) +';--tilt:'+ (k>1?(i/(k-1)-.5)*12:0) +'deg">'+renderCard(null)+'</i>').join('')}</span>${k>12?'<small class="un-many">'+k+'장</small>':''}${k === 1 ? '<u>UNO</u>' : ''}</div>
        ${speech[seat] ? `<div data-ui-role="bubble-speech" data-uno-surface class="un-say" data-say="${seat}">${esc(speech[seat])}</div>` : ''}</div>`;
    }).join('');
    oppBox.querySelectorAll('[data-av]').forEach(e => {const avatar=ctx.avatar(+e.dataset.av,'css');if(avatar){e.append(avatar);const mark=e.parentElement.querySelector('.un-preset-watermark');if(mark)mark.style.backgroundImage=avatar.style.backgroundImage||'';}});
  }
  function statusText() {
    if (s.phase === 'over') return `${josa(nameOf(s.winner), '이', '가')} 이겼다! +${s.gain}점`;
    const who = nameOf(s.turn);
    if (s.phase === 'challenge') return s.turn === hs ? '+4를 받았어 · 수락하거나 이의 제기' : `${who} · +4 대응 중`;
    if (s.phase === 'initialColor') return s.turn === hs ? '시작 카드가 와일드야 · 색을 골라' : `${who} · 시작 색 고르는 중`;
    if (s.turn === hs) return s.phase === 'drawn' ? '뽑은 카드를 내거나 턴 종료' : '내 차례 · 카드를 내거나 덱에서 뽑기';
    return `${josa(who, '의', '의')} 차례`;
  }
  function drawTable() {
    const can = myTurn() && s.phase === 'play';
    const L = logs.filter(l => l.cls !== 'say').slice(-1)[0];
    const shownColor=discardDuringFlight?discardDuringFlight.color:s.color;
    deckHost.remove();discardHost.remove();
    table.innerHTML = `<div data-ui-role="panel-standard" class="un-ring" data-skin="panel">
      <div class="un-piles">
        <svg class="un-route${s.dir===1?'':' ccw'}" viewBox="0 0 320 200" preserveAspectRatio="none" aria-hidden="true"><path d="M42 122 Q16 66 74 32 M100 22 Q174 1 242 32 M270 50 Q308 93 278 148 M244 170 Q158 198 76 169" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M61 27 L77 30 68 45 M229 22 L245 33 227 37 M278 131 L276 151 292 140 M94 160 L73 169 93 177" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <div class="un-deck" role="button" tabindex="${can?0:-1}" data-a="draw" aria-label="카드 뽑기" aria-disabled="${!can}"${can ? '' : ' disabled'}><div class="uno-deck-mount"></div><small>덱 ${s.deck.length}장</small></div>
        <div class="un-dir${s.dir === 1 ? '' : ' ccw'}" title="진행 방향">${s.dir === 1 ? '↻' : '↺'}</div>
        <div class="un-disc"><div class="uno-discard-mount"></div><small class="un-color"><i style="background:${PAL[shownColor] || '#999'}"></i>${CN[shownColor] || '색 선택 전'}</small></div>
      </div>
      <div class="un-status">${esc(statusText())}</div><div class="un-last">${L ? esc(L.t) : '&nbsp;'}</div></div>`;
    table.querySelector(".uno-deck-mount").append(deckHost);table.querySelector(".uno-discard-mount").append(discardHost);
  }
  const sortKey = id => { const c = CARDS[id]; return (c.color ? COLORS.indexOf(c.color) : 4) * 100 + (isNaN(+c.kind) ? 20 + ['skip', 'reverse', 'draw2', 'wild', 'wild4'].indexOf(c.kind) : +c.kind); };
  function drawHand() {
    const me = s.hands[hs], act = myTurn() && (s.phase === 'play' || s.phase === 'drawn');
    const can = new Set(act ? me.filter(id => (s.phase !== 'drawn' || id === s.drawn) && matches(s, id)) : []);
    const list = sorted ? me.slice().sort((a, b) => sortKey(a) - sortKey(b)) : me;
    if (me.length !== 2) armed = false;
    const hint = act ? (me.length === 2 ? '한 장 남기기 전에 UNO! 를 눌러' : s.phase === 'drawn' ? '뽑은 카드만 낼 수 있어' : '빛나는 카드 = 낼 수 있는 카드') : s.phase === 'over' ? '게임 종료' : '상대 차례 · 잠시 기다려';
    const prev = handHost.querySelector('.ba-card-hand'), left = prev ? prev.scrollLeft : 0;
    // Keep the actual hand mounted during header/sort/turn updates.
    // A detached hand loses focus and native scroll position on mobile.
    const next=document.createElement('template');
    next.innerHTML = `<div class="un-hh"><span class="un-preset-watermark" aria-hidden="true"></span><span data-ui-role="avatar-frame" class="un-av me" data-av="${hs}"></span><div class="un-hi"><b>내 손패 · ${me.length}장</b><small>${esc(hint)}</small></div>
      <div class="un-tools"><button data-ui-role="button-danger" data-skin="button" data-uno-surface class="un-btn catch" data-a="catch"${canCatch(s, hs) && !busy ? '' : ' hidden'}>적발!</button>
      <button data-ui-role="button-primary" data-skin="button" class="un-btn uno${armed ? ' on' : ''}" data-a="uno"${act && me.length === 2 ? '' : ' disabled'}>${armed ? 'UNO ✓' : 'UNO!'}</button>
      <button data-ui-role="button-secondary" data-skin="button" data-uno-surface class="un-btn" data-a="pass"${act && s.phase === 'drawn' ? '' : ' disabled'}>턴 종료</button>
      <button data-ui-role="button-secondary" data-skin="button" data-uno-surface class="un-btn" data-a="sort">${sorted ? '정렬 ✓' : '정렬'}</button><button data-ui-role="button-secondary" data-uno-surface class="un-btn" data-a="inspect-mode">${inspectMode?'확대 ✓':'확대'}</button></div></div>
      <div class="un-hand"></div>`;
    const oldHeader=handBox.querySelector('.un-hh'),oldHand=handBox.querySelector('.un-hand');
    if(oldHeader&&oldHand?.contains(handHost))oldHeader.replaceWith(next.content.firstElementChild);
    else{handBox.replaceChildren(next.content);handBox.querySelector('.un-hand').append(handHost);}
    syncCards(list,can);
    const ownAvatar=ctx.avatar(hs,'css');if(ownAvatar){handBox.querySelector('[data-av]').append(ownAvatar);const mark=handBox.querySelector('.un-preset-watermark');if(mark)mark.style.backgroundImage=ownAvatar.style.backgroundImage||'';}
    handBox.classList.toggle('on', act);
    const h = handHost.querySelector('.ba-card-hand'); if(h)h.scrollLeft=left;
  }
  function draw() {
    pill.textContent = s.phase === 'over' ? 'ROUND END' : `UNO · ${n}인 · ${s.dir === 1 ? '시계 방향' : '반시계 방향'}`;
    drawOpps(); drawTable(); drawHand(); prompt();
  }

  // ----- 겹쳐 뜨는 창 -----
  function openOv(html, keep) { ov.innerHTML = `<div data-ui-role="panel-modal" data-uno-surface class="un-sheet" data-skin="panel">${html}${keep ? '' : '<button data-ui-role="button-secondary" data-skin="button" data-uno-surface class="un-btn wide" data-a="close">닫기</button>'}</div>`; ov.hidden = false; ov.dataset.keep = keep || ''; }
  function closeOv() { ov.hidden = true; ov.innerHTML = ''; ov.dataset.keep = ''; }
  function colorPick(id) {
    openOv(`<h3>다음 색 고르기</h3><p>${id == null ? '시작 카드가 와일드야.' : esc(nameCard(id))}</p><div class="un-colors">${COLORS.map(c => `<button data-color="${c}" style="background:${PAL[c]}">${CN[c]}</button>`).join('')}</div>`, id == null ? 'p' : '');
    ov._card = id;
  }
  function prompt() {
    if (busy || finished || s.phase === 'over' || s.turn !== hs) { if (ov.dataset.keep === 'p') closeOv(); return; }
    if (s.phase === 'initialColor' && ov.dataset.keep !== 'p') return colorPick(null);
    if (s.phase === 'challenge' && ov.dataset.keep !== 'p') {
      openOv(`<div class="un-emoji">⚠️</div><h3>와일드 +4 공격!</h3><p>${esc(josa(nameOf(s.pending.p), '이', '가'))} +4를 냈어. 이전 색(${CN[s.pending.old]}) 카드를 갖고 있었다고 의심되면 이의를 제기해.<br><b>성공</b>: 상대 +4 · <b>실패</b>: 나 +6</p>
        <div class="un-row"><button data-ui-role="button-primary" data-skin="button" data-uno-surface class="un-btn go" data-m="accept">4장 뽑기</button><button data-ui-role="button-danger" data-skin="button" data-uno-surface class="un-btn danger" data-m="challenge">이의 제기</button></div>`, 'p');
    }
  }

  // ----- 진행 -----
  const deckCard=()=>deckHost.querySelector('.ba-card')||deckEl();
  const discardCard=()=>{const cards=discardHost.querySelectorAll('.ba-card');return cards[cards.length-1]||discEl();};
  const handCard=id=>cardKit.getAnchor('hand','u'+id)?.querySelector('.ba-card');
  async function flyCard(from,to,id,{draw=false,flip=false,hide=true,dur=470}={}){
    if(!flight.on||dead||!from||!to)return;
    const a=flight.rect(from),b=flight.rect(to);if(!a||!b||!a.w||!a.h||!b.w||!b.h)return;
    const width=Math.max(42,Math.min(150,hide?b.w:Math.min(a.w,74),hide?b.h*5/7:100));
    flight.sfx(draw?'card.draw':'card.slide');
    // Use a clean original face, not a cloned SDK node with absolute layout transforms.
    const backNode=document.createElement('div');backNode.innerHTML=renderCard(id);const ghost=backNode.firstElementChild;ghost.classList.add('uno-flight-card');
    const visibleFace=flip?to.querySelector?.('.un-card'):null;
    // The destination stays mounted; the existing FX engine owns visibility and timing. Avoid cloning the positioned SDK wrapper.
    if(visibleFace){await flight.fly({from:a,to:visibleFace,node:ghost,size:{w:width,h:width*7/5},dur,arc:.22,spin:8,hide,flip:true,land:false,trail:false});}
    else await flight.fly({from:a,to,node:ghost,size:{w:width,h:width*7/5},dur,arc:.22,spin:draw?8:-8,hide,flip:false,land:false,trail:false});
    if(!dead){flight.sfx(draw?'card.flip':'card.slam');if(hide)fx.slam(to,{power:.65});}
  }
  let fxPresentSeq=0;
  async function present(evs, from) {
    const batch=++fxPresentSeq;let ix=0;
    for (const e of evs) {
      const eid='uno:'+batch+':'+ix++,action=(kind,el,text,opts={})=>fx.play('cardAction',{kind,el,text,eventId:eid+':'+kind,...opts});
      if (dead) return;
      const who = nameOf(e.seat), mine = e.seat === hs;
      switch (e.k) {
        case 'play': {
          const c = CARDS[e.id];
          log(`${who} · ${nameCard(e.id)}${c.color ? '' : ' → ' + CN[e.color]}`);
          try{await flyCard(from || seatEl(e.seat),discardCard(),e.id,{dur:460,hide:false});}
          finally{settleDiscard();}
          if(dead)return;
          if(fx.on)fx.slam(discardCard(),{power:.65});
          if (!c.color) fx.play('powerUp', { el: discEl().querySelector('.un-color'), text: CN[e.color], color: PAL[e.color] });
          await wait(fx.on?110:(mine?380:620)); break;
        }
        case 'draw': {
          log(`${who} · ${e.ids.length}장 뽑기`, e.ids.length > 1 ? 'bad' : '');
          if(mine){const els=e.ids.map(handCard).filter(Boolean);await Promise.all(els.slice(0,8).map(async(el,i)=>{if(i)await wait(i*90);if(!dead)await flyCard(deckCard(),el,null,{draw:true,flip:true,dur:470});}));}
          else {await Promise.all(e.ids.slice(0,8).map(async(_,i)=>{if(i)await wait(i*85);if(!dead)await flyCard(deckCard(),seatEl(e.seat),null,{draw:true,hide:false,dur:420});}));}
          if(dead)return;
          if(e.ids.length>1){if(mine)ctx.standingAvatars?.set(hs,3);const el=seatEl(e.seat),popup=ctx.numberMotion?.popup?.(el,e.ids.length,{art:true,suffix:'장',size:36});void action('penalty',el,popup?null:'+'+e.ids.length+'장',{power:e.ids.length>=4?3:2});if(!mine)say(e.seat,'bad');}
          await wait(fx.on?120:(e.ids.length > 1 ? 650 : 300)); break;
        }
        case 'skip': log(`${who} · ${e.plus ? '+2 · ' : ''}턴 건너뛰기`, 'ev'); void action('skip',seatEl(e.seat),'SKIP',{sound:!e.plus}); await wait(450); break;
        case 'reverse': log('방향 전환', 'ev'); void action('reverse',table.querySelector('.un-dir'),'방향 전환',{direction:e.dir||s.dir,color:'#9bdcff'}); await wait(500); break;
        case 'uno': if(mine)ctx.standingAvatars?.set(hs,1);log(`${who} · UNO!`, 'good'); void action('reward',seatEl(e.seat),'UNO!',{color:['#ffd76a','#fff4d0'],power:3}); if (!mine) say(e.seat, 'good'); await wait(650); break;
        case 'catch': if(e.target===hs)ctx.standingAvatars?.set(hs,3);log(`${nameOf(e.target)} · UNO 미선언 적발! 2장 벌칙`, 'bad'); void action('charge',seatEl(e.target),'미선언 적발!',{power:2}); if (e.target !== hs) say(e.target, 'bad'); else if (e.seat !== hs) say(e.seat, 'block'); await wait(650); break;
        case 'challenge': {
          const txt = !e.yes ? '+4 수락' : e.guilty ? '이의 제기 성공 · 상대 +4' : '이의 제기 실패 · +6';
          log(`${who} · ${txt}`, 'ev');
          if(e.yes&&e.guilty)fx.play('block',{to:seatEl(e.seat),text:'이의 제기 성공!'});else if(e.yes)fx.play('alert',{el:seatEl(e.seat),text:'이의 제기 실패'});
          if (e.yes && e.seat === hs) { await new Promise(res => { openOv(`<h3>${e.guilty ? '이의 제기 성공!' : '이의 제기 실패'}</h3><p>${esc(josa(nameOf(e.target), '이', '가'))} +4를 낸 직후의 손패</p><div class="un-reveal">${e.hand.map(id => renderCard(id)).join('') || '남은 카드 없음'}</div><button data-ui-role="button-primary" data-skin="button" data-uno-surface class="un-btn go wide" data-a="close">계속</button>`, 'r'); ov._done = res; }); }
          else await wait(700);
          break;
        }
        case 'color': log(`${who} · ${CN[e.color]} 선택`); fx.play('powerUp', { el: discEl().querySelector('.un-color'), text: CN[e.color], color: PAL[e.color] }); await wait(450); break;
        case 'recycle': log('버린 카드를 다시 섞어 덱으로'); fx.play('shuffle', { el: deckEl() }); await wait(450); break;
        case 'pass': log(`${who} · 턴 종료`); await wait(160); break;
      }
    }
  }
  let lastTurn = -1;
  async function step(move, fromEl) {
    if (s.phase === 'over' || dead) return;
    if (guest) { if (!waiting && net.move(move)) { waiting = true; closeOv(); draw(); } return; }   // 손님: 방장에게 보내고 새 화면을 기다린다
    const from = fromEl ? fx.rect(fromEl.querySelector('.ba-card')||fromEl) : null;
    busy = true; closeOv();
    const beforeDiscard=captureDiscard();
    self.applyMove(s, move, rng);
    holdDiscard(beforeDiscard,s.ev);
    if (host) net.publish(s);
    if (s.phase !== 'over' && ctx.autosave) ctx.autosave(JSON.parse(JSON.stringify(s)));
    draw();
    try { await present(s.ev.slice(), from); } catch (e) { console.error(e); } finally {settleDiscard();}
    busy = false;
    if (dead) return;
    after();
  }
  function after() {
    draw();
    if (s.phase === 'over') return finish();
    if (s.turn !== lastTurn) { lastTurn = s.turn; fx.play('turnStart', { el: seatEl(s.turn), mine: s.turn === hs, text: s.turn === hs ? '내 차례' : null, power: 1 }); }
    if (queued) { const m = queued; queued = null; if (okRemote(m.seat, m.move)) return step(m.move); }
    loop();
  }
  // 방장: 손님 수 검증(적발은 아무 때나, 나머지는 손님 차례의 합법 수만)
  function okRemote(seat, m) {
    if (s.phase === 'over' || !remote(seat) || !m || typeof m.t !== 'string') return false;
    if (m.t === 'catch') return m.by === seat && canCatch(s, seat);
    return s.turn === seat && legalMoves(s).some(x => same(x, m));
  }
  if (host) offs.push(net.onMove((seat, m) => {
    if (!okRemote(seat, m) || queued) return false;
    if (busy) { queued = { seat, move: m }; return true; }   // 연출 중이면 끝난 뒤에 둔다
    step(m); return true;
  }), net.on('lost', seat => { if (queued?.seat === seat) queued = null; if (!busy) loop(); }));      // 손님이 나가면 그 자리는 봇이 이어서
  // 손님: 방장이 보낸 새 화면을 차례로 적용하고 그 사이 일어난 일을 연출한다
  const inbox = [];
  let pumping = false;
  async function pump() {
    if (pumping) return; pumping = true;
    while (inbox.length && !dead) {
      const v = inbox.shift();
      busy = true; waiting = false; closeOv();
      const beforeDiscard=captureDiscard();
      for (const k of Object.keys(s)) delete s[k];
      Object.assign(s, v);
      holdDiscard(beforeDiscard,s.ev);
      draw();
      try { await present((s.ev || []).slice(), null); } catch (e) { console.error(e); } finally {settleDiscard();}
      busy = false;
      if (dead) break;
      after();
    }
    pumping = false;
  }
  if (guest) offs.push(net.on('view', v => { inbox.push(v); pump(); }),
    net.on('reject', () => { waiting = false; draw(); }),
    net.on('note', (type, d) => { if (type === 'say' && d && Number.isInteger(d.seat) && d.seat !== hs && ctx.players[d.seat]) { delete speech[d.seat]; say(d.seat, null, String(d.t || '').slice(0, 200)); } }),
    net.on('end', r => { endRes = r; if (wantFinish) finish(); }),
    net.on('lost', () => { if (!finished && !endRes) { log('방장과 연결이 끊겼어요', 'bad'); draw(); } }));
  function loop(first) {
    if (dead || busy || s.phase === 'over') return;
    const seat = s.turn, p = ctx.players[seat];
    if (seat === hs) { fx.buzz(12); return; }
    if (guest || remote(seat)) return;            // 손님 화면은 봇을 돌리지 않음 / 방장은 손님의 수를 기다림
    const generation=host?net.ownershipVersion?.(seat):null;
    later(() => {
      if (busy || dead || s.turn !== seat || s.phase === 'over' || remote(seat) || (host&&generation!==net.ownershipVersion?.(seat))) return;
      const ch = self.botChoose(s, p.traits, rng, { seat, rivalSeats: p.rivalSeats, allySeats: p.allySeats });
      step(ch.move);
    }, ctx.delay(first ? 1400 : s.phase === 'challenge' ? 700 : 760));
  }
  function finish() {
    if (finished) return;
    if (guest && !endRes) { wantFinish = true; return; }   // 손님: 방장의 결과(순위)를 받은 뒤에
    finished = true;
    if (ctx.clearAutosave) ctx.clearAutosave();
    const res = guest ? endRes : self.result(s), me = res.ranking.find(r => r.seat === hs);
    ctx.standingAvatars?.finish(res);
    if (host) net.end(res);
    log(`${josa(nameOf(s.winner), '이', '가')} 이겼다! +${s.gain}점`, 'good');
    res.ranking.forEach(r => { if (r.seat === hs) return; if (r.rank === 1) say(r.seat, 'win'); else if (r.rank === n) say(r.seat, 'lose'); });
    fx.play(s.winner === hs ? 'win' : 'lose', { el: s.winner === hs ? handBox : seatEl(s.winner), text: s.winner === hs ? 'UNO 승리!' : null });
    later(() => {
      const rows = res.ranking.map(r => `<div class="un-fr${r.rank === 1 ? ' first' : ''}"><i>${r.rank}위</i><span data-ui-role="avatar-frame" class="un-av" data-av="${r.seat}"></span><b>${esc(nameOf(r.seat))}</b><small>${r.seat === s.winner ? `+${s.gain}점` : `남은 ${s.hands[r.seat].length}장 · ${-r.score}점`}</small></div>`).join('');
      openOv(`<h3 class="un-ft">${s.winner === hs ? 'WIN!' : `${me.rank}위`}</h3><p>이긴 사람이 남의 손패 점수를 가져가요 · 나머지는 남은 점수가 적은 순</p>${rows}<button data-ui-role="button-primary" data-skin="button" data-uno-surface class="un-btn go wide" data-a="finish">기록 저장하고 마치기</button>`, 'f');
      ov.querySelectorAll('[data-av]').forEach(e => e.append(ctx.avatar(+e.dataset.av, 'css')));
      ov._res = res;
    }, ctx.delay(1500));
  }
  function humanPlay(id, color) {
    if (!myTurn()) return;
    const m = mk(id, color, armed && s.hands[hs].length === 2);
    if (!legalMoves(s).some(x => same(x, m))) return;
    armed = false;
    step(m, handBox.querySelector(`.un-hand [data-id="${id}"]`));
  }
  function openLog() { openOv(`<h3 class="un-ft">행동 기록</h3><div data-ui-role="panel-log" data-uno-surface class="un-log">${logs.slice().reverse().map(l => `<div class="${l.cls}">${esc(l.t)}</div>`).join('') || '<div>아직 기록이 없어요</div>'}</div>`); }
  function openRules() {
    openOv(`<h3 class="un-ft">규칙</h3><ul class="un-rules">
      <li>버린 더미 맨 위 카드와 <b>색</b>이나 <b>숫자·기호</b>가 같은 카드를 내요. 와일드는 언제나 내고 색을 정해요.</li>
      <li>낼 카드가 없으면 1장 뽑아요. 뽑은 카드가 낼 수 있으면 바로 내도 되고, 아니면 턴 종료.</li>
      <li><b>스킵</b> 다음 사람 건너뛰기 · <b>리버스</b> 방향 바꾸기(2인은 한 번 더) · <b>+2</b> 다음 사람 2장 뽑고 건너뛰기.</li>
      <li><b>와일드 +4</b>: 다음 사람 4장. 이전 색 카드를 갖고 있었다면 반칙 — 이의 제기 성공 시 낸 사람 +4, 실패 시 이의 제기한 사람 +6.</li>
      <li>한 장 남길 때 <b>UNO!</b>를 눌러 외쳐요. 안 외치면 다음 행동 전까지 적발당해 2장.</li>
      <li>손패를 먼저 다 내면 승리 · 남의 손패 점수(숫자 그대로, 행동 20, 와일드 50)를 가져가요.</li></ul>`);
  }

  // ----- 입력 -----
  const dragStyle=document.createElement('style');dragStyle.textContent='.g-uno:not(.uno-inspect-mode) .un-hand button[data-id].ok{touch-action:none;cursor:grab}.g-uno .un-disc.un-drag-target{outline:3px solid #fff1a2;outline-offset:3px;border-radius:8px}';root.append(dragStyle);
  const dragAllowed=()=>!dead&&!(guest&&net.lost)&&!inspectMode&&ov.hidden&&myTurn()&&['play','drawn'].includes(s.phase);
  const playable=id=>dragAllowed()&&s.hands[hs].includes(id)&&legalMoves(s).some(m=>m.t==='play'&&m.id===id);
  const dragMaster=BoardDrag.mount(root,{
   selector:'.un-hand button[data-id]',enabled:dragAllowed,revision:()=>cardRevision,anchor:'center',touchLift:28,
   source:n=>{const id=+n.dataset.id;return playable(id)?{id,label:nameCard(id)}:null},
   ghost:(t,n)=>BoardDrag.visualClone(n.querySelector('.un-card')||n.querySelector('.ba-card')||n),
   ghostSize:t=>{const r=handCard(t.id)?.getBoundingClientRect();return r?{width:r.width,height:r.height}:null},
   target:p=>BoardDrag.hitDOM(root,p,'.un-disc')?{zone:'discard'}:null,targets:()=>[{zone:'discard'}],key:t=>t.zone,
   validate:(t,a)=>a.zone==='discard'&&playable(t.id),
   preview:(t,a,v)=>discEl()?.classList.toggle('un-drag-target',!!a&&v.ok),
   ...BoardDrag.recoveryOptions(net),
   commit:(t,a,{signal})=>{if(a.zone!=='discard'||!playable(t.id))return false;if(!CARDS[t.id].color){colorPick(t.id);return !ov.hidden}const before=s.hands[hs].length,moves=s.moves;if(guest)return BoardDrag.confirmView(net,()=>{humanPlay(t.id,null);return waiting;},v=>v.moves===moves+1&&v.ev?.some(e=>e.k==='play'&&e.seat===hs&&e.id===t.id),signal);humanPlay(t.id,null);return s.hands[hs].length===before-1}
  });
 if(guest)offs.push(BoardDrag.watchRecovery(net,dragMaster));
  root.addEventListener('click', e => {
    if (dead) return;
    const t = e.target;
    const sy = t.closest('[data-say]'); if (sy) { delete speech[+sy.dataset.say]; drawOpps(); return; }
    const col = t.closest('[data-color]');
    if (col) { const id = ov._card; closeOv(); if (!myTurn()) return; if (id == null) step({ t: 'color', color: col.dataset.color }); else humanPlay(id, col.dataset.color); return; }
    const mv = t.closest('[data-m]'); if (mv && myTurn() && s.phase === 'challenge') return step({ t: 'challenge', yes: mv.dataset.m === 'challenge' });
    const a = t.closest('[data-a]');
    if (a && !a.disabled) {
      const k = a.dataset.a;
      // Only local valid UI controls: card actions and color/challenge resolution keep existing FX ownership.
      if(['log','rules','close','sort','inspect-mode'].includes(k))buttonFX.play(a,'tap',e);
      else if(k==='uno'&&!armed)buttonFX.play(a,'confirm',e);
      else if(k==='uno')buttonFX.play(a,'tap',e);
      else if(k==='finish')buttonFX.play(a,'confirm',e);
      if (k === 'log') return openLog();
      if (k === 'rules') return openRules();
      if (k === 'close') { const f = ov._done; ov._done = null; closeOv(); if (f) f(); return; }
      if (k === 'finish') { a.disabled = true; closeOv(); ctx.finish(ov._res || self.result(s)); return; }
      if (k === 'draw') { if (myTurn() && s.phase === 'play') { armed = false; step({ t: 'draw' }); } return; }
      if (k === 'pass') { if (myTurn() && s.phase === 'drawn') { armed = false; step({ t: 'pass' }); } return; }
      if (k === 'uno') { armed = !armed; drawHand(); if (armed) fx.sfx('ui.confirm'); return; }
      if (k === 'sort') { sorted = !sorted; drawHand(); return; }
      if(k==='inspect-mode'){inspectMode=!inspectMode;root.classList.toggle('uno-inspect-mode',inspectMode);drawHand();return;}
      if (k === 'catch') { if (!busy && canCatch(s, hs)) step({ t: 'catch', by: hs }); return; }
      return;
    }
    const hc = t.closest('.un-hand [data-id]');
    if(hc&&inspectMode){cardKit.inspect('hand','u'+hc.dataset.id);return;}
    if (hc && hc.matches('button') && !hc.disabled && myTurn()) { const id = +hc.dataset.id; if (CARDS[id].color) humanPlay(id, null); else colorPick(id); return; }
    if(t.closest('.uno-discard-mount')){if(discardDuringFlight)return;const id=s.dis.at(-1);if(id!=null)cardKit.inspect('discard','u'+id);return;}
    if (t === ov && !ov.dataset.keep) closeOv();
  });

  root.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.un-deck[data-a=draw]')){e.preventDefault();if(myTurn()&&s.phase==='play'){armed=false;step({t:'draw'});}}});
  // ----- 시작 -----
  const first = s.dis[0];
  log(resumed ? '이어서 하기' : `첫 카드: ${nameCard(first)} · ${josa(nameOf(s.turn), '이', '가')} 먼저`);
  draw();
  if (host) net.publish(s);
  if (!resumed) {
    busy=true;draw();const deal=fx.on?Promise.all(s.hands[hs].slice(0,8).map(async(id,i)=>{if(i)await wait(i*75);if(!dead)await flyCard(deckCard(),handCard(id),null,{draw:true,flip:true,dur:420});})):Promise.resolve();
    if (!guest) ctx.players.forEach((p, i) => { if (!p.human && !p.remote) later(() => say(i, 'start'), ctx.delay(300 + i * 500)); });
    if (ctx.autosave) ctx.autosave(JSON.parse(JSON.stringify(s)));
    const evs=(s.ev||[]).filter(e=>e.k!=='start');deal.then(()=>dead?null:present(evs)).catch(console.error).finally(()=>{if(dead)return;busy=false;draw();loop(true);});
  } else loop(true);
  lastTurn = s.turn;
  const cardUi=attachCardUiPreset(root,'uno',{defaultPreset:1,onChange:()=>{if(!dead){drawHand();cardKit.refreshLayout();}}});if(cardUi.current===2)drawHand();cardKit.refreshLayout();
  return { destroy() { dead = true;cardUi.dispose();buttonFX.dispose();dragMaster.destroy();flight?.releaseScope?.();fx?.releaseScope?.();flightHost.remove();cardKit.dispose(); offs.forEach(f => { try { f(); } catch {} }); timers.forEach(clearTimeout); timers.clear(); skin.release(); container.querySelectorAll('.fx-layer').forEach(e => e.remove()); } };
}

const UI_RETRO="\n/* UI-UPGRADE 3 — retro card club */\n.g-uno{font-family:var(--ufk,var(--fk,\"Malgun Gothic\",sans-serif));border-radius:5px;--un-rim:#bc9a61;--un-cream:#f2dec0}\n.g-uno .un-top{border-bottom:3px double #ad925d;padding-bottom:6px}\n.g-uno .un-pill{font-family:var(--ufd,var(--fd,Georgia,serif));font-weight:900;font-size:clamp(14px,1.7vw,25px);background:linear-gradient(#b42d35,#85252a);border:1px solid #efc47d;border-bottom:3px solid #49161b;color:#fff1be;border-radius:4px}\n.g-uno .un-tb button,.g-uno .un-btn{border-radius:4px;border:1px solid #c7ae7b;border-bottom:4px solid #4b583d;background:linear-gradient(#526d55,#294438);box-shadow:0 2px 3px #0005}\n.g-uno .un-opp,.g-uno .un-handbox{border:1px solid #9da37e;border-top:3px solid #bba16b;border-radius:4px;background:linear-gradient(140deg,#31563ded,#142f25ee);box-shadow:0 3px 0 #10271c}\n.g-uno .un-opp.on,.g-uno .un-handbox.on{border-color:#fbd075;box-shadow:0 0 0 1px #fbd075,0 3px 0 #10271c}\n.g-uno .un-av,.g-uno .un-av .av{border-radius:4px}\n.g-uno .un-ring{border-radius:12px;border:2px solid #bd9a61;border-bottom:7px solid #5a452c;background:radial-gradient(ellipse,#356b48cc,#16392bea);box-shadow:inset 0 0 0 4px #204b35,0 5px 15px #0007;max-width:100%;min-width:min(100%,570px)}\n.g-uno .un-dir{color:#e9cd8d;text-shadow:0 2px #163c2a}\n.g-uno .un-status{border-radius:3px;border-left:4px solid #d8b66d;background:#102c21;padding:6px 12px;max-width:100%}\n.g-uno .un-color{border:1px solid #ad9b6c;padding:3px 7px;background:#102a20;border-radius:3px}\n.g-uno .un-card{box-shadow:0 3px 0 #c7b89c,0 5px 0 #394a35,0 7px 9px #0006}\n.g-uno .un-btn.uno{background:linear-gradient(#cc5543,#9a2c2d);border-bottom-color:#641d22;color:#fff3ca}.g-uno .un-btn.uno.on,.g-uno .un-btn.go{background:linear-gradient(#ffe8a0,#e2ad50);color:#302216;border-bottom-color:#876033}\n.g-uno .un-btn.catch,.g-uno .un-btn.danger{background:linear-gradient(#d27758,#a73e35);border-bottom-color:#6b2924}\n.g-uno .un-hh{border-bottom:1px solid #bba16b77;padding-bottom:4px}\n.g-uno .un-sheet{border-radius:5px;border:2px solid #b79a61}.g-uno .un-colors button{border-radius:4px;border-bottom-width:5px}\n.g-uno button:focus-visible{outline:3px solid #fff0ab;outline-offset:2px}\n@media(min-width:1000px){.g-uno .un-ring{width:min(100%,1050px);gap:10px;padding:14px 25px}.g-uno .un-piles{--pw:clamp(115px,min(14vw,22dvh),230px);gap:clamp(35px,7vw,130px)}.g-uno .un-table{min-height:0}.g-uno .un-opp{padding:10px 12px}.g-uno .un-oi b{font-size:clamp(15px,1.2vw,23px)}.g-uno{--cw:clamp(78px,min(8.5vw,15dvh),160px)}}\n@media(max-width:599px){.g-uno{min-height:max(560px,calc(100dvh - 12px));height:auto}.g-uno .un-top{order:0}.g-uno .un-table{order:1;flex:1 1 auto}.g-uno .un-handbox{order:2}.g-uno .un-opps{order:3;grid-template-columns:repeat(var(--k),minmax(0,1fr))}.g-uno .un-ring{width:100%;padding:10px 6px}.g-uno .un-tools{flex-wrap:wrap;justify-content:flex-end}.g-uno .un-tb button{min-height:44px}.g-uno .un-hand.tight button{margin-right:0}.g-uno .un-hi small{white-space:normal}}\n";
const CSS = `
.g-uno{--cw:clamp(56px,17vw,112px);position:relative;box-sizing:border-box;height:calc(100dvh - 12px - env(safe-area-inset-top) - env(safe-area-inset-bottom));min-height:560px;display:flex;flex-direction:column;gap:8px;padding:8px 8px 6px;color:#f6f4ec;font-family:var(--fk);
  background:radial-gradient(ellipse at 50% 43%,var(--tb) 0%,#194738 54%,var(--tb2) 100%);border-radius:14px;overflow:hidden;background-size:cover;background-position:center}
.g-uno>*{position:relative}
.g-uno button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}
.g-uno .un-top{display:flex;align-items:center;gap:8px;padding-right:44px;min-height:36px}
.g-uno .un-pill{font-family:var(--fd);font-size:13px;letter-spacing:.04em;padding:6px 11px;border-radius:99px;background:#0006;border:1px solid #ffffff22;color:#ffe9a8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g-uno .un-tb{margin-left:auto;display:flex;gap:6px}
.g-uno .un-tb button{min-height:36px;padding:4px 12px;border-radius:9px;border:1px solid #ffffff2e;background:#16352bcc;font-size:13px;font-weight:700}
.g-uno .un-opps{display:grid;grid-template-columns:repeat(var(--k),minmax(0,1fr));gap:6px}
.g-uno .un-opp{position:relative;display:flex;align-items:center;gap:7px;padding:7px 8px;border-radius:12px;background:#0d2a22c0;border:1px solid #ffffff18;min-width:0}
.g-uno .un-opp.on{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc),0 0 16px #ffd45155}
.g-uno .un-opp.win{background:#5a4a12c0}
.g-uno .un-av{flex:none;width:40px;height:40px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 2px var(--pc,#888),0 2px 5px #000a;display:block;background:#333}
.g-uno .un-av .av{width:100%;height:100%;margin:0;border-radius:50%;font-size:17px;background-color:var(--c)}
.g-uno .un-av.me{--pc:#2a7de1;width:34px;height:34px}
.g-uno .un-oi{display:flex;flex-direction:column;min-width:0;line-height:1.25;gap:2px}
.g-uno .un-oi b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g-uno .un-oi u{text-decoration:none;font-family:var(--fd);font-size:11px;color:#1f1a08;background:#ffd451;border-radius:6px;padding:0 6px;align-self:flex-start}
.g-uno .un-fan{display:flex;align-items:center;height:16px}
.g-uno .un-fan i{width:10px;height:15px;border-radius:2px;background:#171b20;box-shadow:inset 0 0 0 1.5px #fffdf7,inset 0 0 0 4px #d82e3b;margin-right:-4px}
.g-uno .un-fan em{font-style:normal;font-family:var(--fd);font-size:15px;color:#ffdf7c;margin-left:9px}
.g-uno .un-say{position:absolute;left:6px;right:6px;top:calc(100% + 4px);z-index:6;padding:6px 9px;border-radius:10px;background:#f7fff9;color:#173326;font-size:12px;line-height:1.35;box-shadow:0 4px 12px #0008;cursor:pointer}
.g-uno .un-say:before{content:'';position:absolute;top:-6px;left:18px;border:6px solid transparent;border-top:0;border-bottom-color:#f7fff9}
.g-uno .un-table{flex:1 1 auto;min-height:0;display:grid;place-items:center}
.g-uno .un-ring{display:flex;flex-direction:column;align-items:center;gap:8px;padding:16px 18px 12px;border-radius:48%/42%;border:1px solid #ffffff15;box-shadow:0 0 0 7px #ffffff06,inset 0 0 50px #0005;min-width:min(100%,520px)}
.g-uno .un-piles{display:flex;align-items:center;gap:clamp(12px,5vw,60px);--pw:clamp(78px,23vw,150px)}
.g-uno .un-deck,.g-uno .un-disc{display:flex;flex-direction:column;align-items:center;gap:5px;border:0;background:none;padding:0}
.g-uno .un-deck .un-card,.g-uno .un-disc .un-card{width:var(--pw)}
.g-uno .un-deck .un-card{box-shadow:2px 3px 0 #eee,4px 5px 0 #171c1a,6px 7px 0 #ddd,8px 9px 8px #0008}
.g-uno .un-deck:not(:disabled) .un-card{outline:2px solid #ffdc72;outline-offset:4px}
.g-uno .un-deck:disabled{cursor:default}
.g-uno .un-deck small,.g-uno .un-disc small{font-size:12px;color:#d8e9de;font-weight:700}
.g-uno .un-color{display:flex;align-items:center;gap:5px}
.g-uno .un-color i{width:13px;height:13px;border-radius:50%;border:1px solid #fff8}
.g-uno .un-dir{font-family:var(--fd);font-size:clamp(28px,8vw,56px);color:#93c6ab;line-height:1}
.g-uno .un-status{font-weight:800;font-size:14px;background:#0e2922c8;padding:6px 14px;border-radius:18px;color:#fce5a1;text-align:center}
.g-uno .un-last{font-size:12px;color:#d0e2d8;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.g-uno .un-card{display:block;width:var(--cw);aspect-ratio:5/7;border-radius:9%;overflow:hidden;box-shadow:0 5px 10px #0006;user-select:none;position:relative}
.g-uno .un-card svg{display:block;width:100%;height:100%}
.g-uno .un-card text{font-family:var(--fd)}
.g-uno .un-handbox{flex:none;display:flex;flex-direction:column;gap:6px;padding:8px 8px 6px;border-radius:16px;background:#0c241dd9;border:1px solid #ffffff1c}
.g-uno .un-handbox.on{border-color:var(--acc);box-shadow:0 0 18px #ffd45140}
.g-uno .un-hh{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}
.g-uno .un-hi{flex:1;min-width:120px;display:flex;flex-direction:column;line-height:1.3}
.g-uno .un-hi b{font-size:14px}
.g-uno .un-hi small{font-size:11.5px;color:#cfe3d6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g-uno .un-tools{display:flex;gap:5px;margin-left:auto}
.g-uno .un-btn{min-height:44px;padding:7px 11px;border-radius:11px;border:1px solid #ffffff30;background:#263b34;font-weight:800;font-size:13px;white-space:nowrap}
.g-uno .un-btn.go{background:#ffd451;color:#292111;border-color:#ffd451}
.g-uno .un-btn.danger{background:#b94a3c;border-color:#e98a7d}
.g-uno .un-btn.uno.on{background:#fcce48;color:#222}
.g-uno .un-btn.catch{background:#a54438}
.g-uno .un-btn[hidden]{display:none}
.g-uno .un-btn:disabled{opacity:.4;cursor:default}
.g-uno .un-btn.wide{width:100%;margin-top:10px}
.g-uno .un-hand{display:flex;align-items:flex-end;gap:5px;overflow-x:auto;overflow-y:hidden;padding:10px 4px 4px;scrollbar-width:thin}
.g-uno .un-hand:before,.g-uno .un-hand:after{content:'';flex:1 0 0}
.g-uno .un-hand button{flex:none;border:0;background:none;padding:0;border-radius:9%;min-width:44px;transition:translate .12s}
.g-uno .un-hand.tight button{margin-right:calc(var(--cw)*-.28)}
.g-uno .un-hand button:disabled{cursor:default;filter:brightness(.72) saturate(.8)}
.g-uno .un-hand button.ok{translate:0 -6px}
.g-uno .un-hand button.ok .un-card{outline:2px solid #ffe080;outline-offset:2px;box-shadow:0 0 10px #ffe08099}
.g-uno .un-hand button.risky .un-card{outline-style:dashed;outline-color:#f3b978}
.g-uno .un-ov{position:absolute;inset:0;z-index:30;display:grid;place-items:center;background:#081510c0;backdrop-filter:blur(4px);padding:10px}
.g-uno .un-ov[hidden]{display:none}
.g-uno .un-sheet{width:min(440px,100%);max-height:100%;overflow:auto;padding:18px 16px;border-radius:18px;background:#1a3029;border:1px solid #536b5e;box-shadow:0 20px 80px #000a;text-align:center;--cw:clamp(40px,11vw,60px)}
.g-uno .un-sheet h3{margin:4px 0 8px;font-family:var(--fd);font-size:22px;color:#ffd451}
.g-uno .un-sheet p{margin:4px 0 10px;font-size:13.5px;color:#cfe0d6;line-height:1.55}
.g-uno .un-emoji{font-size:32px}
.g-uno .un-row{display:flex;gap:8px}.g-uno .un-row>*{flex:1}
.g-uno .un-colors{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:12px 0}
.g-uno .un-colors button{height:64px;border:2px solid #ffffffaa;border-radius:12px;font-weight:900;font-size:16px;text-shadow:0 1px 3px #0008}
.g-uno .un-reveal{display:flex;flex-wrap:wrap;justify-content:center;gap:4px}
.g-uno .un-log{text-align:left;max-height:50vh;overflow:auto;font-size:13px;line-height:1.5}
.g-uno .un-log div{padding:3px 0;border-bottom:1px dashed #ffffff18}
.g-uno .un-log .ev{color:#ffe9a8}.g-uno .un-log .bad{color:#ffa08f}.g-uno .un-log .good{color:#9be3a4}.g-uno .un-log .say{color:#c9d7ff}
.g-uno .un-rules{text-align:left;font-size:13.5px;line-height:1.6;padding-left:18px;margin:0}
.g-uno .un-ft{font-size:28px!important}
.g-uno .un-fr{display:flex;align-items:center;gap:10px;padding:8px;border-radius:10px;margin:4px 0;background:#0003;text-align:left}
.g-uno .un-fr.first{background:#ffd45133;box-shadow:inset 0 0 0 1px #ffd451}
.g-uno .un-fr i{font-style:normal;font-family:var(--fd);width:34px}
.g-uno .un-fr b{flex:1}.g-uno .un-fr small{color:#cfe0d6}
@media (max-width:420px){.g-uno .un-tools .un-btn{padding:6px 8px;font-size:12px}.g-uno .un-av{width:34px;height:34px}.g-uno .un-opp{padding:6px;gap:5px}}
@media (min-width:900px){.g-uno{--cw:clamp(90px,7.6vw,140px);padding:12px 16px 10px}.g-uno .un-piles{--pw:clamp(130px,10vw,190px)}
  .g-uno .un-av{width:52px;height:52px}.g-uno .un-oi b{font-size:16px}.g-uno .un-status{font-size:17px}.g-uno .un-last{font-size:14px}
  .g-uno .un-hi b{font-size:16px}.g-uno .un-hi small{font-size:13px}.g-uno .un-sheet{--cw:64px}}
@media (orientation:landscape) and (max-height:560px){.g-uno{min-height:0;--cw:clamp(48px,8vw,74px);gap:5px}.g-uno .un-piles{--pw:clamp(54px,9vw,80px)}.g-uno .un-ring{padding:6px 12px;gap:4px}}
`;

// Mobile UI Reset stage 3: native portrait layout only.
const MOBILE_UNO_CSS = `
@media(max-width:700px) and (orientation:portrait){
.g-uno.g-uno{--cw:clamp(68px,20vw,96px);height:auto;min-height:calc(100dvh - 12px - env(safe-area-inset-top) - env(safe-area-inset-bottom));padding:5px;gap:6px;overflow:visible}
.g-uno.g-uno .un-top{order:0;padding-right:43px;gap:4px;min-height:40px}
.g-uno.g-uno .un-opps{order:1;gap:4px}
.g-uno.g-uno .un-opp{padding:4px!important;gap:4px;flex-wrap:wrap;align-content:start}
.g-uno.g-uno .un-av{width:32px!important;height:32px!important}
.g-uno.g-uno .un-oi{flex:1;min-width:34px}
.g-uno.g-uno .un-say{pointer-events:none!important;max-height:4.2em;overflow:hidden;z-index:20!important}
.g-uno.g-uno .un-table{order:2;flex:1 0 auto;min-height:0;align-items:stretch}
.g-uno.g-uno .un-ring{width:100%;min-width:0;max-width:100%;justify-content:center;padding:8px 5px;gap:8px}
.g-uno.g-uno .un-piles{--pw:clamp(86px,29vw,132px);gap:clamp(8px,3vw,20px)}
.g-uno.g-uno .un-handbox{order:3;gap:4px;padding:5px!important}
.g-uno.g-uno .un-hi{min-width:72px}
.g-uno.g-uno .un-hh{gap:4px}
.g-uno.g-uno .un-hand{padding:8px 3px 4px;gap:4px;max-width:100%}
.g-uno.g-uno .un-tools .un-btn{min-height:44px}
.g-uno.g-uno .un-ov{position:fixed;inset:0;z-index:120}
}
`;

// Character stage: portrait silhouettes have reserved space, never overlap cards or controls.
// Only the UNO opponent zone changes; other seats and the card layout keep their existing roles.
const UNO_STANDING_CSS = `
.g-uno.g-uno .un-opps:has(.ba-profile-standing,.av[data-ba-standing]){align-items:stretch;isolation:isolate}
.g-uno.g-uno .un-opp:has(>.un-av>.ba-profile-standing,>.un-av>.av[data-ba-standing]){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:4px;min-height:88px;overflow:visible}
.g-uno.g-uno .un-opp:has(>.un-av>.ba-profile-standing,>.un-av>.av[data-ba-standing])>.un-av{width:100%!important;height:84px!important;min-width:0!important;max-width:100%!important;aspect-ratio:auto!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:none!important;overflow:visible!important}
[data-ui-theme] .g-uno.g-uno .un-opp>.un-av[data-ui-role]:has(>.ba-profile-standing,>.av[data-ba-standing]){background:none!important;border:0!important;box-shadow:none!important;border-radius:0!important;padding:0!important}
.g-uno.g-uno .un-opp>.un-av:has(>.ba-profile-standing,>.av[data-ba-standing])::before,.g-uno.g-uno .un-opp>.un-av:has(>.ba-profile-standing,>.av[data-ba-standing])::after{display:none!important}
.g-uno.g-uno .un-opp>.un-av>.av:is(.ba-profile-standing,[data-ba-standing]){width:100%!important;height:100%!important;border-radius:0!important;background-color:transparent!important;background-size:contain!important;background-position:center bottom!important;background-repeat:no-repeat!important;box-shadow:none!important;filter:drop-shadow(0 2px 2px #0006);pointer-events:none}
.g-uno.g-uno .un-opp .un-oi{min-width:0}
.g-uno.g-uno .un-opp .un-oi b{white-space:normal;overflow-wrap:anywhere;line-height:1.15}
@media(max-width:700px) and (orientation:portrait){
.g-uno.g-uno .un-opps:has(.ba-profile-standing,.av[data-ba-standing]) .un-opp{min-height:104px}
.g-uno.g-uno .un-opps:has(.ba-profile-standing,.av[data-ba-standing]) .un-opp:has(>.un-av>.ba-profile-standing,>.un-av>.av[data-ba-standing]){grid-template-columns:minmax(0,1fr);grid-template-rows:76px auto;align-content:start;justify-items:center;gap:1px}
.g-uno.g-uno .un-opp:has(>.un-av>.ba-profile-standing,>.un-av>.av[data-ba-standing])>.un-av{height:76px!important}
.g-uno.g-uno .un-opp:has(>.un-av>.ba-profile-standing,>.un-av>.av[data-ba-standing])>.un-oi{width:100%;min-width:0;align-items:center;text-align:center;gap:1px}
.g-uno.g-uno .un-opp .un-oi b{font-size:11px}
.g-uno.g-uno .un-opp .un-fan{height:15px;max-width:100%}
.g-uno.g-uno .un-opp .un-fan i{width:8px;height:12px;margin-right:-4px}
}
@media(min-width:900px){.g-uno.g-uno .un-opp:has(>.un-av>.ba-profile-standing,>.un-av>.av[data-ba-standing]){grid-template-columns:minmax(0,100px) minmax(0,1fr);min-height:112px}.g-uno.g-uno .un-opp:has(>.un-av>.ba-profile-standing,>.un-av>.av[data-ba-standing])>.un-av{height:104px!important}}
@media(orientation:landscape) and (max-height:560px){.g-uno.g-uno .un-opp:has(>.un-av>.ba-profile-standing,>.un-av>.av[data-ba-standing]){min-height:64px}.g-uno.g-uno .un-opp:has(>.un-av>.ba-profile-standing,>.un-av>.av[data-ba-standing])>.un-av{height:60px!important}}

`;

const UNO_OPEN_TABLE_CSS = `
/* Open table: game scenery is the only large background; keep geometry and control roles. */
.g-uno.g-uno :is(.un-opp,.un-ring,.un-handbox):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:transparent!important;background-image:none!important;border-color:transparent!important;border-image:none!important;box-shadow:none!important;outline:none!important}
.g-uno.g-uno :is(.un-opp,.un-ring,.un-handbox):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_)::before,.g-uno.g-uno :is(.un-opp,.un-ring,.un-handbox):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_)::after{content:none!important;display:none!important}
.g-uno.g-uno .un-opp>.un-av:has(.ba-profile-standing,[data-ba-standing]):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:transparent!important;border-color:transparent!important;border-image:none!important;box-shadow:none!important;outline:none!important}
.g-uno.g-uno .un-opp>.un-av:has(.ba-profile-standing,[data-ba-standing]):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_)::before,.g-uno.g-uno .un-opp>.un-av:has(.ba-profile-standing,[data-ba-standing]):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_)::after{content:none!important;display:none!important}
.g-uno.g-uno :is(.un-opp .un-oi,.un-hh .un-hi,.un-status,.un-last,.un-deck>small,.un-color){text-shadow:0 1px 3px #000,0 0 7px #000b}
.g-uno.g-uno .un-opp.on .un-oi b,.g-uno.g-uno .un-handbox.on .un-hi b,.g-uno.g-uno .un-opp.win .un-oi b{color:#ffe18b!important}
.g-uno.g-uno .un-opp.on .un-oi b::before,.g-uno.g-uno .un-handbox.on .un-hi b::before{content:'▸ ';color:#ffe18b}
.g-uno.g-uno :is(.un-status,.un-color){background:transparent;border-color:transparent;box-shadow:none}
.g-uno.g-uno :is(.un-top,.un-hh){border-color:transparent}
`;

const UNO_TABLE_STAGE_CSS = `
/* Image-first table scene. No generated tabletop geometry. */
.g-uno.g-uno{isolation:isolate}
.g-uno.g-uno :is(.un-top,.un-opps,.un-table,.un-handbox){position:relative}
.g-uno.g-uno .un-opps{padding-block:4px 0;align-items:start;gap:4px}
.g-uno.g-uno .un-opp{align-self:start;justify-items:center;text-align:center;margin-top:calc(var(--seat-drop,0)*clamp(12px,4dvh,36px));overflow:visible}
.g-uno.g-uno .un-opp>.un-av>.av{filter:drop-shadow(0 3px 3px #0007)}
.g-uno.g-uno .un-opp>.un-oi{align-items:center;overflow:visible}
.g-uno.g-uno .un-opp .un-oi b{font-weight:850;color:#fff6df;text-shadow:0 1px 3px #000,0 0 5px #0009}
.g-uno.g-uno .un-opp .un-fan{height:36px;justify-content:center;max-width:100%;padding-left:5px}
.g-uno.g-uno .un-opp .un-fan i{width:clamp(16px,5vw,27px);height:clamp(23px,7vw,37px);margin-right:-8px;flex:none;box-shadow:0 2px 4px #0008;transform:rotate(-8deg);border:1px solid #fff9;border-radius:3px}
.g-uno.g-uno .un-opp .un-fan em{margin-left:11px;color:#fff2be;text-shadow:0 1px 4px #000;font-size:13px}
.g-uno.g-uno .un-opp.on>.un-av>.av{filter:drop-shadow(0 0 5px #ffd76d) drop-shadow(0 0 9px #ffbd4a88)!important}
.g-uno.g-uno .un-piles{position:relative;isolation:isolate;--pw:clamp(62px,min(26vw,15dvh),142px);gap:clamp(12px,6vw,64px);padding:10px 4px}
.g-uno.g-uno .un-route{position:absolute;inset:-16% -11%;width:122%;height:132%;z-index:-1;pointer-events:none;color:#ffe298a6;filter:drop-shadow(0 2px 3px #704117a6)}
.g-uno.g-uno .un-route.ccw{transform:scaleX(-1)}
.g-uno.g-uno .un-dir{font-size:clamp(18px,5vw,30px);color:#fff2c3;opacity:.85}
.g-uno.g-uno :is(.un-deck,.un-disc){width:var(--pw);flex:0 0 var(--pw)}
.g-uno.g-uno :is(.un-deck,.un-disc) .ba-card-zone-decor{padding:2px 4px 10px}
.g-uno.g-uno :is(.un-deck,.un-disc) .ba-card{max-width:100%;filter:drop-shadow(0 6px 5px #39221388)}
.g-uno.g-uno .un-deck:not([disabled]) .ba-card{outline:0;filter:drop-shadow(0 0 4px #ffd77d) drop-shadow(0 6px 5px #39221388)}
.g-uno.g-uno .un-status{background:#573921c9!important;border:1px solid #e4b476!important;border-radius:12px!important;color:#fff6dc!important;padding:5px 10px!important}
.g-uno.g-uno .un-tools .un-btn.uno:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){border-radius:50%!important;min-width:56px;width:56px;height:56px;border:3px solid #e7b556!important;border-image:none!important;background:radial-gradient(circle at 36% 25%,#ff7861,#c52d31 57%,#831e28)!important;color:#fff4d5!important;box-shadow:0 4px 0 #713920,0 5px 7px #0007,inset 0 2px 3px #ffdf9e88!important;padding:0!important;text-shadow:0 1px 2px #581414}
.g-uno.g-uno .un-tools .un-btn.uno.on:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){box-shadow:0 0 12px #ffd55b,0 4px 0 #713920!important}
.g-uno.g-uno .un-tools .un-btn.uno:disabled{opacity:.58}
.g-uno.g-uno .un-hand .ba-card-hand-item>.ba-card{filter:drop-shadow(0 3px 3px #0007)}
.g-uno.g-uno .un-hand .ba-card-hand-item.ok>.ba-card{filter:drop-shadow(0 0 3px #ffdf83) drop-shadow(0 3px 3px #0006)}
@media(max-width:700px) and (orientation:portrait){
.g-uno.g-uno .un-opps{min-height:clamp(135px,21dvh,185px)}
.g-uno.g-uno .un-opp{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:clamp(62px,10dvh,94px) auto;align-content:start;justify-items:center;gap:0}
.g-uno.g-uno .un-opp>.un-av:has(.ba-profile-standing,[data-ba-standing]){height:clamp(62px,10dvh,94px)!important}
.g-uno.g-uno .un-opp>.un-av:not(:has(.ba-profile-standing,[data-ba-standing])){align-self:center;width:44px!important;height:44px!important}
.g-uno.g-uno .un-opp>.un-oi{width:100%;min-width:0}
.g-uno.g-uno .un-opp .un-fan{height:30px}
.g-uno.g-uno .un-opp .un-fan i{width:clamp(13px,4.2vw,22px);height:clamp(19px,5.8vw,31px);margin-right:-6px}
.g-uno.g-uno .un-opp .un-fan em{margin-left:8px;font-size:12px}
.g-uno.g-uno .un-piles{--pw:clamp(72px,min(26vw,15dvh),126px);gap:clamp(10px,4vw,24px)}
.g-uno.g-uno .un-handbox{gap:3px}
.g-uno.g-uno .un-tools{align-items:center;gap:3px}
.g-uno.g-uno .un-hi small{white-space:normal}
}
@media(orientation:landscape) and (max-height:560px){
.g-uno.g-uno .un-opp{margin-top:0}
.g-uno.g-uno .un-opp .un-fan{height:19px}
.g-uno.g-uno .un-opp .un-fan i{height:17px;width:12px}
.g-uno.g-uno .un-piles{--pw:clamp(48px,10vw,76px);padding:0}
.g-uno.g-uno .un-tools .un-btn.uno:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){height:44px;width:44px;min-width:44px}
}

/* P0 image registration points: background is an independent layer.
   Future table art uses these adjustable anchors; game controls remain in flow. */
.g-uno.g-uno{--scene-bg-x:50%;--scene-bg-y:50%;--scene-bg-size:cover;--scene-seat-drop:clamp(12px,4dvh,36px);--scene-opp-shift:0px;--scene-pile-shift:0px;--scene-hand-shift:0px;background-position:var(--scene-bg-x) var(--scene-bg-y);background-size:var(--scene-bg-size)}
.g-uno.g-uno .un-opps{translate:0 var(--scene-opp-shift)}
.g-uno.g-uno .un-opp{margin-top:calc(var(--seat-drop,0)*var(--scene-seat-drop))}
.g-uno.g-uno .un-piles{translate:0 var(--scene-pile-shift)}
.g-uno.g-uno .un-handbox{translate:0 var(--scene-hand-shift)}
.g-uno.g-uno .un-opp .un-fan{position:relative;display:block;flex:none;--back-w:clamp(14px,5.5vw,27px);width:min(100%,calc(var(--back-w) + var(--spread,0px)));height:calc(var(--back-w)*1.4 + 5px);padding:0;overflow:visible}
.g-uno.g-uno .un-opp .un-fan i{position:absolute;display:block;left:calc((100% - var(--back-w))*var(--pos,0));top:2px;width:var(--back-w);height:auto;aspect-ratio:5/7;margin:0;transform:rotate(var(--tilt,0deg));background:none;box-shadow:none;border:0}
.g-uno.g-uno .un-opp .un-fan i .un-card{display:block;width:100%;height:100%;box-shadow:0 1px 3px #0009;pointer-events:none}
.g-uno.g-uno .un-opp .un-many{font-size:10px;line-height:1;color:#fff2be}
.g-uno.g-uno .un-opp .un-oi{position:relative;z-index:2}
.g-uno.g-uno .un-opp .un-say{pointer-events:none!important;z-index:20!important}
.g-uno.g-uno .uno-discard-mount .ba-card-hand{overflow:hidden}
.g-uno.g-uno .uno-discard-mount .ba-card-body{box-shadow:0 2px 5px #0008}
@media(orientation:landscape) and (max-height:560px){.g-uno.g-uno{--scene-seat-drop:0px}.g-uno.g-uno .un-opp .un-fan{--back-w:13px}}

/* Local chosen character is a participant, not a tiny framed account badge. */
.g-uno.g-uno .un-hh>.un-av.me:has(.ba-profile-standing,[data-ba-standing]):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){width:58px!important;height:76px!important;min-width:58px!important;aspect-ratio:auto!important;padding:0!important;border:0!important;border-image:none!important;border-radius:0!important;box-shadow:none!important;outline:none!important;background:none!important;overflow:visible!important}
.g-uno.g-uno .un-hh>.un-av.me:has(.ba-profile-standing,[data-ba-standing]):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_)::before,.g-uno.g-uno .un-hh>.un-av.me:has(.ba-profile-standing,[data-ba-standing]):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_)::after{content:none!important;display:none!important}
.g-uno.g-uno .un-hh>.un-av.me>.av:is(.ba-profile-standing,[data-ba-standing]){width:100%!important;height:100%!important;border-radius:0!important;background-color:transparent!important;background-size:contain!important;background-position:center bottom!important;background-repeat:no-repeat!important;box-shadow:none!important;filter:drop-shadow(0 3px 3px #0007)}
.g-uno.g-uno .un-handbox.on .un-hh>.un-av.me>.av:is(.ba-profile-standing,[data-ba-standing]){filter:drop-shadow(0 0 5px #ffd76d) drop-shadow(0 0 9px #ffbd4a88)!important}
@media(min-width:900px){.g-uno.g-uno .un-hh>.un-av.me:has(.ba-profile-standing,[data-ba-standing]):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){width:78px!important;height:104px!important;min-width:78px!important}}
@media(orientation:landscape) and (max-height:560px){.g-uno.g-uno .un-hh>.un-av.me:has(.ba-profile-standing,[data-ba-standing]):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){width:42px!important;height:54px!important;min-width:42px!important}}
`;

const UNO_PRESET_TWO_CSS=`
/* UI 2: party-style translucent seats, watermark portraits and central open playing area. */
.g-uno.g-uno[data-card-ui-preset="2"] :is(.un-opp,.un-handbox){isolation:isolate;background:linear-gradient(155deg,#ffffff20,#142b3029 54%,#09171c50)!important;box-shadow:inset 0 1px 1px #ffffff29,0 2px 5px #0004!important;border:0!important;border-radius:9px}
.g-uno.g-uno[data-card-ui-preset="2"] :is(.un-opp,.un-handbox).on{background:linear-gradient(155deg,#ffdb8f35,#142b3029 54%,#09171c50)!important}
.g-uno .un-preset-watermark{display:none}
.g-uno.g-uno[data-card-ui-preset="2"] .un-preset-watermark{display:block;position:absolute;inset:1px 1px 1px auto;width:70%;background-size:contain;background-position:center top;background-repeat:no-repeat;mask-image:linear-gradient(90deg,transparent,#000 35%);opacity:.22;pointer-events:none;z-index:-1}
.g-uno.g-uno[data-card-ui-preset="2"] .un-ring{background:radial-gradient(ellipse,#ffffff08,#12292628)!important;border:0!important;box-shadow:none!important}
.g-uno.g-uno[data-card-ui-preset="2"] .un-route{opacity:.30}
@media(orientation:portrait){
 .g-uno.g-uno[data-card-ui-preset="2"] .un-opps{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));min-height:0;translate:none;gap:4px}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-opp{margin-top:0;grid-column:span 2;min-height:0!important;align-self:stretch}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-opps[data-opponents="1"] .un-opp{grid-column:2/6}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-opps[data-opponents="2"] .un-opp,.g-uno.g-uno[data-card-ui-preset="2"] .un-opps[data-opponents="4"] .un-opp{grid-column:span 3}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-opps[data-opponents="5"] .un-opp:nth-child(n+4){grid-column:span 3}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-opp:has(>.un-av>.ba-profile-standing,>.un-av>.av[data-ba-standing]){grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);grid-template-rows:1fr;align-items:center;gap:2px}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-opp:has(>.un-av>.ba-profile-standing,>.un-av>.av[data-ba-standing])>.un-av{height:clamp(40px,8dvh,66px)!important}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-opps .un-oi{align-items:center;text-align:center}
}
`;

// UI 2 parity pass: defeat the existing high-specificity transparent-surface reset.
const UNO_PRESET_TWO_PARITY_CSS=`
.g-uno.g-uno[data-card-ui-preset="2"] :is(.un-opp,.un-hh):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){position:relative;isolation:isolate;background:linear-gradient(155deg,#ffffff18,#142b3029 54%,#09171c50)!important;border:0!important;border-image:none!important;box-shadow:inset 0 1px 1px #ffffff29,0 2px 0 #071b222f,0 3px 5px #0003!important;border-radius:9px!important}
.g-uno.g-uno[data-card-ui-preset="2"] .un-opp.on:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_),.g-uno.g-uno[data-card-ui-preset="2"] .un-handbox.on .un-hh:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:linear-gradient(155deg,#ffdb8f26,#142b3029 54%,#09171c50)!important;box-shadow:inset 0 1px 1px #ffe7aa55,0 2px 0 #071b2230,0 3px 5px #0003!important}
.g-uno.g-uno[data-card-ui-preset="2"] .un-handbox:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_),.g-uno.g-uno[data-card-ui-preset="2"] .un-ring:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:transparent!important;border:0!important;box-shadow:none!important;outline:none!important}
.g-uno.g-uno[data-card-ui-preset="2"] .un-opp .un-preset-watermark,.g-uno.g-uno[data-card-ui-preset="2"] .un-hh .un-preset-watermark{opacity:.22;background-size:contain;background-position:center top;z-index:-1}
.g-uno.g-uno[data-card-ui-preset="2"] .un-opp:has(.ba-profile-standing) .un-preset-watermark,.g-uno.g-uno[data-card-ui-preset="2"] .un-hh:has(.ba-profile-standing) .un-preset-watermark{background-size:auto 145%}
.g-uno.g-uno[data-card-ui-preset="2"] .un-status:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:transparent!important;border:0!important;box-shadow:none!important;text-shadow:0 1px 3px #000;color:#fff0d2!important}
.g-uno.g-uno[data-card-ui-preset="2"] .un-last{color:#fff0d2;text-shadow:0 1px 3px #000}
@media(orientation:portrait) and (max-width:700px){
 body.playing:has(.g-uno.g-uno[data-card-ui-preset="2"]) #app{min-height:0!important;padding-bottom:calc(4px + env(safe-area-inset-bottom))!important}
 .g-uno.g-uno[data-card-ui-preset="2"]{height:calc(100dvh - 12px - env(safe-area-inset-top) - env(safe-area-inset-bottom));min-height:0!important;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:40px minmax(64px,13%) minmax(0,1fr) minmax(145px,36%);gap:5px;padding:4px;overflow:visible}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-top{grid-row:1;min-height:0}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-opps{grid-row:2;min-height:0;align-items:stretch;padding:0}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-opp:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){display:grid;grid-template-columns:minmax(24px,39%) minmax(0,1fr);grid-template-rows:minmax(0,1fr);align-content:center;align-items:center;justify-items:stretch;padding:3px!important;min-height:0!important}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-opp>.un-av:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){width:100%!important;max-width:100%!important;height:100%!important;max-height:85px!important;min-width:0!important;aspect-ratio:auto!important;padding:0!important}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-opp>.un-av>.av{object-fit:contain}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-opp>.un-oi{align-items:center;justify-content:center;min-width:0;gap:2px}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-opp .un-oi b{font-size:clamp(10px,2.8vw,14px);line-height:1.1}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-opp .un-fan{--back-w:clamp(12px,4vw,20px);height:calc(var(--back-w)*1.4 + 5px)}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-table{grid-row:3;min-height:0;align-items:stretch;justify-items:stretch}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-ring:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){display:grid;grid-template-rows:minmax(28px,auto) minmax(0,1fr) minmax(15px,auto);align-items:center;justify-items:center;width:100%;height:100%;min-height:0;padding:3px!important;gap:4px}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-status{grid-row:1;font-size:13px;padding:2px 4px!important}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-piles{grid-row:2;--pw:clamp(48px,min(32vw,19dvh),146px);gap:clamp(4px,3vw,16px);padding:0;max-width:100%;min-height:0}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-route{opacity:.18}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-last{grid-row:3;font-size:11px;min-width:0}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-handbox{grid-row:4;display:grid;grid-template-rows:auto minmax(0,1fr);align-content:stretch;padding:0!important;min-height:0}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-hh:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){display:grid;grid-template-columns:44px minmax(0,1fr);grid-template-rows:auto auto;gap:2px 4px;padding:3px!important;min-height:0}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-hh>.un-av.me:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){grid-column:1;grid-row:1;width:44px!important;height:44px!important;min-width:0!important}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-hh>.un-hi{grid-column:2;grid-row:1;min-width:0}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-hh>.un-tools{grid-column:1/-1;grid-row:2;justify-content:center;flex-wrap:wrap;margin:0;gap:3px}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-tools .un-btn{min-height:44px;font-size:11px;padding:3px 5px}
 .g-uno.g-uno[data-card-ui-preset="2"] .un-hand{min-height:0;align-items:center;padding:4px 0 2px}
}
`;
