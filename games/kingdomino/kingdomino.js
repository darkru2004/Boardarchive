// 킹도미노 (개정판 규칙 기준) — 2~4인. 도미노 타일을 골라 내 왕국(5×5, 2인 대결전은 7×7)에 이어 붙인다.
// 점수 = 같은 지형으로 이어진 땅의 칸 수 × 그 땅의 왕관 수. 규칙은 이 파일의 엔진이 전담하고, 봇은 합법 수 안에서만 고른다.
// 지형 그림은 전부 이 파일 안에서 새로 그린 SVG다(원작 그림을 쓰지 않음).

import { attachCardUiPreset } from '../../sdk/src/card-ui-presets.js';
import { BoardSpace } from '../../sdk/core/board-space.js';
import { fxPrefs } from '../../sdk/src/fx.js';
import { BoardDrag } from '../../sdk/src/board-drag.js';

// ---------- 타일 마스터 (48장) : [지형A, 왕관A, 지형B, 왕관B] ----------
// 지형: 1 밀밭 · 2 숲 · 3 호수 · 4 초원 · 5 늪 · 6 광산   (7 = 성)
// 검수 기준(공식 규칙의 지형 합계): 밀밭 26칸(왕관 5) · 숲 22(6) · 호수 18(6) · 초원 14(1×2, 2×2) · 늪 10(1×2, 2×2) · 광산 6(0·1·2·2·2·3)
const TILES = [null,
  [1, 0, 1, 0], [1, 0, 1, 0], [2, 0, 2, 0], [2, 0, 2, 0], [2, 0, 2, 0], [2, 0, 2, 0],
  [3, 0, 3, 0], [3, 0, 3, 0], [3, 0, 3, 0], [4, 0, 4, 0], [4, 0, 4, 0], [5, 0, 5, 0],
  [1, 0, 2, 0], [1, 0, 3, 0], [1, 0, 4, 0], [1, 0, 5, 0], [2, 0, 3, 0], [2, 0, 4, 0],
  [1, 1, 2, 0], [1, 1, 3, 0], [1, 1, 4, 0], [1, 1, 5, 0], [1, 1, 6, 0],
  [2, 1, 1, 0], [2, 1, 1, 0], [2, 1, 1, 0], [2, 1, 1, 0], [2, 1, 3, 0], [2, 1, 4, 0],
  [3, 1, 1, 0], [3, 1, 1, 0], [3, 1, 2, 0], [3, 1, 2, 0], [3, 1, 2, 0], [3, 1, 2, 0],
  [1, 0, 4, 1], [3, 0, 4, 1], [1, 0, 5, 1], [4, 0, 5, 1], [6, 1, 1, 0],
  [1, 0, 4, 2], [3, 0, 4, 2], [1, 0, 5, 2], [4, 0, 5, 2], [6, 2, 1, 0],
  [5, 0, 6, 2], [5, 0, 6, 2], [1, 0, 6, 3]];
const TNAME = ['', '밀밭', '숲', '호수', '초원', '늪', '광산'];
const CASTLE = 7;
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
const code = (t, c, v) => t | (c << 3) | (v << 5);      // 칸 하나 = 지형 | 왕관<<3 | 그림 종류<<5
const variantOf = (id, half) => (id + half) % 3;

function mkBoard(size) {
  const W = 2 * size - 1, c = size - 1, g = new Array(W * W).fill(0);
  g[c * W + c] = CASTLE;
  return { g, x0: c, x1: c, y0: c, y1: c, n: 0, disc: 0 };
}
const cloneBoard = b => ({ g: b.g.slice(), x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, n: b.n, disc: b.disc });

function touches(g, W, x, y, t, ex, ey) {
  for (let d = 0; d < 4; d++) {
    const nx = x + DX[d], ny = y + DY[d];
    if (nx < 0 || ny < 0 || nx >= W || ny >= W || (nx === ex && ny === ey)) continue;
    const k = g[ny * W + nx];
    if (k && ((k & 7) === CASTLE || (k & 7) === t)) return true;
  }
  return false;
}

// 한 타일을 놓을 수 있는 모든 자리. {t:'place', x, y, d}: A쪽 칸이 (x,y), B쪽 칸이 d 방향(0 오른쪽·1 아래·2 왼쪽·3 위).
function placements(b, size, id) {
  const [ta, ca, tb, cb] = TILES[id], W = 2 * size - 1, g = b.g, out = [];
  const sym = ta === tb && ca === cb;
  const fx0 = Math.max(0, b.x1 - size + 1), fx1 = Math.min(W - 1, b.x0 + size - 1);
  const fy0 = Math.max(0, b.y1 - size + 1), fy1 = Math.min(W - 1, b.y0 + size - 1);
  for (let y = fy0; y <= fy1; y++) for (let x = fx0; x <= fx1; x++) {
    if (g[y * W + x]) continue;
    for (let d = 0; d < (sym ? 2 : 4); d++) {
      const x2 = x + DX[d], y2 = y + DY[d];
      if (x2 < fx0 || x2 > fx1 || y2 < fy0 || y2 > fy1 || g[y2 * W + x2]) continue;
      if (touches(g, W, x, y, ta, x2, y2) || touches(g, W, x2, y2, tb, x, y)) out.push({ t: 'place', x, y, d });
    }
  }
  return out;
}

function applyPlace(b, size, id, m) {
  const [ta, ca, tb, cb] = TILES[id], W = 2 * size - 1, x2 = m.x + DX[m.d], y2 = m.y + DY[m.d];
  b.g[m.y * W + m.x] = code(ta, ca, variantOf(id, 0));
  b.g[y2 * W + x2] = code(tb, cb, variantOf(id, 1));
  b.x0 = Math.min(b.x0, m.x, x2); b.x1 = Math.max(b.x1, m.x, x2);
  b.y0 = Math.min(b.y0, m.y, y2); b.y1 = Math.max(b.y1, m.y, y2);
  b.n += 2;
}

// 정확한 점수 계산 (게임 결과·화면 표시용)
function scoreBoard(b, size, opts) {
  const W = 2 * size - 1, g = b.g, seen = new Uint8Array(W * W), terrs = [];
  let base = 0, maxTerr = 0, crowns = 0;
  for (let i = 0; i < g.length; i++) {
    const k = g[i]; if (!k || seen[i] || (k & 7) === CASTLE) continue;
    const t = k & 7, st = [i], cells = []; seen[i] = 1; let c = 0;
    while (st.length) {
      const j = st.pop(); cells.push(j); c += (g[j] >> 3) & 3;
      const x = j % W, y = (j - x) / W;
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= W || ny >= W) continue;
        const q = ny * W + nx; if (!seen[q] && g[q] && (g[q] & 7) === t) { seen[q] = 1; st.push(q); }
      }
    }
    terrs.push({ t, size: cells.length, crowns: c, pts: cells.length * c, cells });
    base += cells.length * c; crowns += c; if (cells.length > maxTerr) maxTerr = cells.length;
  }
  terrs.sort((a, b2) => b2.pts - a.pts || b2.size - a.size);
  const c0 = size - 1, half = (size - 1) / 2;
  const centered = c0 - b.x0 <= half && b.x1 - c0 <= half && c0 - b.y0 <= half && b.y1 - c0 <= half;
  const complete = b.n === size * size - 1 && b.disc === 0;
  const mk = opts && opts.mk && centered ? 10 : 0, harmony = opts && opts.harmony && complete ? 5 : 0;
  return { total: base + mk + harmony, base, mk, harmony, terrs, maxTerr, crowns, centered, complete };
}

// ---------- 봇: 판 평가 ----------
// 평가 = 지금 점수 + 앞으로 기대되는 점수(왕관 있는 땅이 더 커질 여지, 왕관을 기다리는 큰 땅) − 메울 수 없는 구멍 + 변형 규칙 보너스.
// 남은 타일(아직 안 나온 타일)의 지형·왕관 수를 세어서 기대값을 구한다. 이미 다 나온 왕관은 기다리지 않는다.
const DEF = { hole: 2.6, grow: 1.3, growCap: 0.6, fit: 0, odd: 0, ord: 0.9, look: 0.9, disc: 3, specK: 0.55, flex: 0, mc: 0, mcW: 0.7, mcPick: 0, K: 0 };   // fit·odd·mcPick은 실험 결과 효과가 없어 꺼 둠
const VIS = new Int32Array(200), MRK = new Int32Array(200), STK = new Int32Array(200), SPEC = new Float64Array(8);
let VSTAMP = 1, MSTAMP = 1;
function evalBoard(b, E) {
  const size = E.size, W = E.W, g = b.g;
  const fx0 = Math.max(0, b.x1 - size + 1), fx1 = Math.min(W - 1, b.x0 + size - 1);
  const fy0 = Math.max(0, b.y1 - size + 1), fy1 = Math.min(W - 1, b.y0 + size - 1);
  const left = size * size - 1 - b.n - 2 * b.disc;        // 앞으로 내가 채울 칸 수
  const vs = ++VSTAMP, P = E.P;
  let score = 0, pot = 0;
  SPEC.fill(0);
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) {
    const i = y * W + x, k = g[i];
    if (!k || VIS[i] === vs) continue;
    const t = k & 7; if (t === CASTLE) continue;
    const ms = ++MSTAMP; let sp = 0, z = 0, c = 0, o = 0;
    STK[sp++] = i; VIS[i] = vs;
    while (sp) {
      const j = STK[--sp]; z++; c += (g[j] >> 3) & 3;
      const jx = j % W, jy = (j - jx) / W;
      for (let d = 0; d < 4; d++) {
        const nx = jx + DX[d], ny = jy + DY[d];
        if (nx < fx0 || nx > fx1 || ny < fy0 || ny > fy1) continue;
        const q = ny * W + nx, kq = g[q];
        if (!kq) { if (MRK[q] !== ms) { MRK[q] = ms; o++; } }
        else if ((kq & 7) === t && VIS[q] !== vs) { VIS[q] = vs; STK[sp++] = q; }
      }
    }
    score += z * c;
    if (o && left) {
      const grow = Math.min(o * P.grow, E.rs[t], left * P.growCap);
      pot += c * grow * E.wPot;
      const sv = z + grow * 0.5; if (sv > SPEC[t]) SPEC[t] = sv;
    }
  }
  let pen = 0, holes = 0, mask = 0;
  if (left) {
    for (let t = 1; t <= 6; t++) if (SPEC[t]) pot += E.rc[t] * SPEC[t] * E.wSpec;
    // 메울 수 없는 구멍: 빈 칸인데 옆에 빈 칸이 하나도 없으면 도미노(2칸)가 들어갈 수 없다 → 나중에 타일 하나를 버리게 된다
    for (let y = fy0; y <= fy1; y++) for (let x = fx0; x <= fx1; x++) {
      if (g[y * W + x]) continue;
      let e = 0;
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d], ny = y + DY[d];
        if (nx < fx0 || nx > fx1 || ny < fy0 || ny > fy1) continue;
        if (!g[ny * W + nx]) { e = 1; break; }
      }
      if (!e) { holes++; continue; }
      if (P.fit) {
        for (let d = 0; d < 4; d++) {
          const nx = x + DX[d], ny = y + DY[d];
          if (nx < 0 || ny < 0 || nx >= W || ny >= W) continue;
          const kq = g[ny * W + nx]; if (kq) mask |= (kq & 7) === CASTLE ? 63 : 1 << ((kq & 7) - 1);
        }
      }
    }
    pen = holes * P.hole;
    if (P.fit) pen += (left / 2) * (1 - E.fit[mask]) * P.fit;
    if (P.odd && b.x1 - b.x0 + 1 === size && b.y1 - b.y0 + 1 === size) {
      // 틀이 확정된 뒤: 빈 칸 덩어리의 칸 수가 홀수면 한 칸은 반드시 남는다
      const es = ++VSTAMP; let odd = 0;
      for (let y = fy0; y <= fy1; y++) for (let x = fx0; x <= fx1; x++) {
        const i = y * W + x; if (g[i] || VIS[i] === es) continue;
        let sp = 0, z = 0; STK[sp++] = i; VIS[i] = es;
        while (sp) {
          const j = STK[--sp]; z++; const jx = j % W, jy = (j - jx) / W;
          for (let d = 0; d < 4; d++) { const nx = jx + DX[d], ny = jy + DY[d]; if (nx < fx0 || nx > fx1 || ny < fy0 || ny > fy1) continue; const q = ny * W + nx; if (!g[q] && VIS[q] !== es) { VIS[q] = es; STK[sp++] = q; } }
        }
        if (z > 1 && (z & 1)) odd++;
      }
      pen += odd * P.odd;
    }
  }
  let bonus = 0;
  if (E.opts.harmony) bonus += left ? (b.disc === 0 && holes === 0 ? 3.5 : 0) : (b.n === size * size - 1 && b.disc === 0 ? 5 : 0);
  if (E.opts.mk) {
    const c0 = size - 1, half = (size - 1) / 2;
    if (c0 - b.x0 <= half && b.x1 - c0 <= half && c0 - b.y0 <= half && b.y1 - c0 <= half) bonus += 10;
  }
  return score + pot - pen + bonus;
}

function tryEval(b, id, m, E) {
  const [ta, ca, tb, cb] = TILES[id], W = E.W, g = b.g;
  const x2 = m.x + DX[m.d], y2 = m.y + DY[m.d], i1 = m.y * W + m.x, i2 = y2 * W + x2;
  const ox0 = b.x0, ox1 = b.x1, oy0 = b.y0, oy1 = b.y1;
  g[i1] = code(ta, ca, 0); g[i2] = code(tb, cb, 0);
  b.x0 = Math.min(ox0, m.x, x2); b.x1 = Math.max(ox1, m.x, x2); b.y0 = Math.min(oy0, m.y, y2); b.y1 = Math.max(oy1, m.y, y2); b.n += 2;
  const v = evalBoard(b, E);
  g[i1] = 0; g[i2] = 0; b.x0 = ox0; b.x1 = ox1; b.y0 = oy0; b.y1 = oy1; b.n -= 2;
  return v;
}
function bestPlace(b, id, E) {
  const ms = placements(b, E.size, id);
  let best = null, bv = -1e9;
  for (const m of ms) { const v = tryEval(b, id, m, E); if (v > bv) { bv = v; best = m; } }
  return best ? { m: best, v: bv } : null;
}
// 이 타일을 가져오면 내 판 평가가 얼마나 오르나 (놓을 곳이 없으면 버려야 하므로 손해)
function gainOf(b, id, E, base) {
  const r = bestPlace(b, id, E);
  if (r) return r.v - base;
  b.disc++; const v = evalBoard(b, E); b.disc--;
  return v - base - E.P.disc;
}
// 이미 내 것으로 정해진 타일들을 순서대로 가장 좋은 자리에 놓아 본 판 (앞을 내다볼 때 사용)
function settle(b, ids, E) {
  if (!ids.length) return b;
  const bb = cloneBoard(b);
  for (const id of ids) { const r = bestPlace(bb, id, E); if (r) applyPlace(bb, E.size, id, r.m); else bb.disc++; }
  return bb;
}

// 가상 진행(몬테카를로): 아직 안 나온 타일을 무작위로 뽑아 끝까지 놓아 보고 최종 점수를 본다.
// 매 라운드 2장 중 더 나은 쪽을 고른다고 가정(고를 수 있다는 점을 흉내). pool은 미리 섞어 둔 타일 번호 배열.
function rollout(b0, E, pool) {
  const b = cloneBoard(b0), size = E.size;
  let left = size * size - 1 - b.n - 2 * b.disc, k = 0;
  while (left > 0 && k < pool.length) {
    const a = pool[k++], c = k < pool.length ? pool[k++] : 0;
    const base = evalBoard(b, E), ra = bestPlace(b, a, E), rc = c ? bestPlace(b, c, E) : null;
    const pick = rc && (!ra || rc.v > ra.v) ? [c, rc] : [a, ra];
    if (pick[1]) applyPlace(b, size, pick[0], pick[1].m); else b.disc++;
    left -= 2;
  }
  return scoreBoard(b, size, E.opts).total;
}
function makePools(s, E, rng, R) {
  const seen = new Uint8Array(49); for (const id of s.seen) seen[id] = 1;
  const un = []; for (let id = 1; id <= 48; id++) if (!seen[id]) un.push(id);
  return Array.from({ length: R }, () => rng.shuffle(un));
}

function makeEnv(s, traits) {
  const seen = new Uint8Array(49); for (const id of s.seen) seen[id] = 1;
  const sq = [0, 0, 0, 0, 0, 0, 0], cr = [0, 0, 0, 0, 0, 0, 0];
  let unseen = 0;
  for (let id = 1; id <= 48; id++) if (!seen[id]) { const [ta, ca, tb, cb] = TILES[id]; sq[ta]++; sq[tb]++; cr[ta] += ca; cr[tb] += cb; unseen++; }
  const scale = unseen ? s.deck.length / unseen : 0;      // 2인 5×5는 24장이 빠져 있다(무엇이 빠졌는지는 모름 → 기대값만)
  const share = (s.n === 2 ? 2 : 1) / 4;
  const sk = traits.skill, late = 1 - s.deck.length / (s.rounds * 4);
  // 실력에 따라 가상 진행 횟수가 달라진다 (실력 8 이상 8회 · 6~7은 5회 · 4~5는 3회 · 그 아래는 눈앞의 판만 봄)
  const P = { ...DEF, mc: sk >= 8 ? 8 : sk >= 6 ? 5 : sk >= 4 ? 3 : 0, ...(traits._p || {}) };
  // 남은 타일 중 '이 지형들 중 하나라도 가진 타일'의 비율 (지형 묶음 64가지) → 앞으로 타일을 못 놓을 위험 계산용
  const fit = new Float64Array(64);
  if (P.fit && unseen) for (let m = 1; m < 64; m++) { let c = 0; for (let id = 1; id <= 48; id++) if (!seen[id] && ((m >> (TILES[id][0] - 1)) & 1 || (m >> (TILES[id][2] - 1)) & 1)) c++; fit[m] = c / unseen; }
  return { P, fit,
    size: s.size, W: 2 * s.size - 1, opts: s.opts, late,
    rs: sq.map(v => v * scale * share * 0.9), rc: cr.map(v => v * scale * share * P.specK),
    wPot: 0.55 + 0.045 * sk, wSpec: (0.5 + 0.06 * traits.risk) * (0.6 + 0.04 * traits.patience)
  };
}
const noiseOf = (traits, rng) => (rng.next() - 0.5) * 2 * Math.max(0, 10 - traits.skill) * 0.45;

function seatNow(s) { return s.init ? s.init[s.step] : s.prev[s.step].seat; }
function freeIdx(s) { const r = []; s.line.forEach((e, i) => { if (e.seat < 0) r.push(i); }); return r; }
function drawLine(s) {
  const ids = s.deck.splice(0, 4).sort((a, b) => a - b);
  s.line = ids.map(id => ({ id, seat: -1 }));
  for (const id of ids) s.seen.push(id);
}
function quickScores(s) { return s.boards.map(b => scoreBoard(b, s.size, s.opts).total); }

// Low-skill players compare a limited set of visible placements rather than
// using the expert's future-terrain and global space-optimization model.
function noviceEnv(s,traits){
  const E=makeEnv(s,traits),zero=Array(7).fill(0);
  return {...E,rs:zero,rc:zero,opts:{},bonusMK:s.opts.mk,P:{...E.P,hole:Math.max(0,(traits.skill-2)*.6),fit:0,odd:0}};
}
function noviceBest(b,id,E,traits,rng,moves=placements(b,E.size,id)){
  if(!moves.length)return null;
  const count=Math.min(moves.length,Math.round(3+traits.skill*2+traits.patience*.3));
  const W=E.W,g=b.g,[ta,,tb]=TILES[id],c0=E.size-1,half=(E.size-1)/2;
  let best=null;
  for(const m of rng.shuffle(moves).slice(0,count)){
    const x2=m.x+DX[m.d],y2=m.y+DY[m.d];
    let links=0,nearCrowns=0;
    for(const [x,y,t,ex,ey] of [[m.x,m.y,ta,x2,y2],[x2,y2,tb,m.x,m.y]]){
      for(let d=0;d<4;d++){
        const nx=x+DX[d],ny=y+DY[d];
        if(nx<0||ny<0||nx>=W||ny>=W||(nx===ex&&ny===ey))continue;
        if((g[ny*W+nx]&7)===t){links++;nearCrowns+=(g[ny*W+nx]>>3)&3;}
      }
    }
    const centered=Math.max(c0-Math.min(b.x0,m.x,x2),Math.max(b.x1,m.x,x2)-c0,c0-Math.min(b.y0,m.y,y2),Math.max(b.y1,m.y,y2)-c0)<=half;
    const base=evalBoard(b,E), exactGain=tryEval(b,id,m,E)-base;
    const v=exactGain*Math.max(.10,(traits.skill-2)*.23+.10)+links*(1.2+.10*traits.patience)+nearCrowns*.5+(centered&&E.bonusMK?(.5+.38*traits.skill):0);
    if(!best||v>best.v)best={m,v};
  }
  return best;
}
function novicePick(s,seat,traits,rng,free){
  const E=noviceEnv(s,traits),board=cloneBoard(s.boards[seat]);
  const pending=(s.init?[]:s.prev.slice(s.step+1).filter(e=>e.seat===seat).map(e=>e.id)).concat(s.line.filter(e=>e.seat===seat).map(e=>e.id));
  for(const id of pending){const p=noviceBest(board,id,E,traits,rng);if(p)applyPlace(board,s.size,id,p.m);else board.disc++;}
  let best=null;
  for(const i of free){
    const id=s.line[i].id,p=noviceBest(board,id,E,traits,rng),crowns=TILES[id][1]+TILES[id][3];
    const v=(p?p.v:-12)+crowns*(.35+.08*traits.risk)+(s.deck.length?(.35+.12*traits.patience)*(3-i):0);
    if(!best||v>best.v)best={i,v};
  }
  return {move:{t:'pick',i:best.i},reason:'normal'};
}

function choosePlace(s, seat, traits, rng) {
  const id = s.prev[s.step].id, b = s.boards[seat];
  const moves = placements(b, s.size, id);
  if (!moves.length) return { move: { t: 'discard' }, reason: 'discard' };
  if (moves.length === 1) return { move: moves[0], reason: 'forced' };
  if (traits.skill < 5) return { move: noviceBest(b,id,noviceEnv(s,traits),traits,rng,moves).m, reason:'normal' };
  const E = makeEnv(s, traits), sk = traits.skill;
  const scored = moves.map(m => ({ m, v: tryEval(b, id, m, E) + noiseOf(traits, rng) })).sort((a, c) => c.v - a.v);
  const K = E.P.K || (sk >= 8 ? 5 : sk >= 6 ? 3 : sk >= 4 ? 2 : 1);
  if (K === 1) return { move: scored[0].m, reason: 'normal' };
  // 앞을 내다보기: 이미 내 것인 타일(2인전의 두 번째 왕)과, 바로 이어서 고를 다음 줄 타일까지 놓아 본다
  const mine = s.prev.slice(s.step + 1).filter(e => e.seat === seat).map(e => e.id).concat(s.line ? s.line.filter(e => e.seat === seat).map(e => e.id) : []);
  const choice = s.line ? s.line.filter(e => e.seat < 0).map(e => e.id) : [];
  if (!mine.length && !choice.length) return { move: scored[0].m, reason: 'normal' };
  let best = scored[0], bv = -1e9;
  const pools = E.P.mc ? makePools(s, E, rng, E.P.mc) : null;
  for (const c of scored.slice(0, K)) {
    const b2 = cloneBoard(b); applyPlace(b2, s.size, id, c.m);
    const b3 = settle(b2, mine, E), base = evalBoard(b3, E);
    let look = base, bj = 0;
    if (choice.length) { let g = -1e9; for (const j of choice) { const gj = gainOf(b3, j, E, base); if (gj > g) { g = gj; bj = j; } } look += g * E.P.look; }
    if (pools) {
      const b4 = bj ? settle(b3, [bj], E) : b3; let sum = 0;
      for (const pl of pools) sum += rollout(b4, E, pl);
      look = look * (1 - E.P.mcW) + (sum / pools.length) * E.P.mcW;
    }
    const v = look + (c.v - tryEval(b, id, c.m, E)) * 0.5;     // 판단 흔들림은 절반만 유지
    if (v > bv) { bv = v; best = c; }
  }
  return { move: best.m, reason: 'normal' };
}

function choosePick(s, seat, traits, rng, info) {
  const free = freeIdx(s);
  if (free.length === 1) return { move: { t: 'pick', i: free[0] }, reason: 'forced' };
  if (traits.skill < 5) return novicePick(s,seat,traits,rng,free);
  const E = makeEnv(s, traits), sk = traits.skill, n = s.n;
  const pendingOf = who => (s.init ? [] : s.prev.slice(s.step + 1).filter(e => e.seat === who).map(e => e.id)).concat(s.line.filter(e => e.seat === who).map(e => e.id));
  const mb = settle(s.boards[seat], pendingOf(seat), E), base = evalBoard(mb, E);
  const hasNext = s.deck.length > 0;
  const wOrd = hasNext ? E.P.ord + 0.05 * traits.patience : 0;
  let own = free.map(i => gainOf(mb, s.line[i].id, E, base));
  if (E.P.mcPick) {
    // 각 타일을 가져왔다고 치고 끝까지 가상 진행 → 최종 점수 기대값의 차이로 타일 가치를 다시 잰다
    const pools = makePools(s, E, rng, E.P.mcPick);
    const fin = free.map(i => { const bj = settle(mb, [s.line[i].id], E); let sum = 0; for (const pl of pools) sum += rollout(bj, E, pl); return sum / pools.length; });
    const mf = fin.reduce((a, c) => a + c, 0) / fin.length, mo = own.reduce((a, c) => a + c, 0) / own.length;
    own = own.map((v, k) => (v - mo) * (1 - E.P.mcW) + (fin[k] - mf) * E.P.mcW);
  }
  // 견제: 내 뒤에 고를 상대가 이 타일로 얼마나 크게 이득을 보는지(그 상대의 차선책 대비) 계산
  const den = free.map(() => 0);
  if (sk >= 5 && traits.aggression > 0) {
    const allies = (info && info.allySeats) || [], rivals = (info && info.rivalSeats) || [];
    const later = [...new Set(s.init ? s.init.slice(s.step + 1) : s.prev.slice(s.step + 1).map(e => e.seat))].filter(o => o !== seat && !allies.includes(o));
    if (later.length) {
      const sc = quickScores(s);
      let leader = -1; sc.forEach((v, o) => { if (o !== seat && (leader < 0 || v > sc[leader])) leader = o; });
      const tm = traits.targetMode;
      const target = tm === 'human' ? s.humanSeat : tm === 'leader' ? leader : tm === 'rival' ? (rivals.length ? rivals[0] : -1) : tm === 'random' ? (seat + 1 + (s.seen[0] % (n - 1))) % n : -1;
      const A = n === 2 ? 0.3 + 0.07 * traits.aggression : (0.15 + 0.085 * traits.aggression) * 0.55;
      for (const o of later) {
        const ob = settle(s.boards[o], pendingOf(o), E), obase = evalBoard(ob, E);
        const g = free.map(i => gainOf(ob, s.line[i].id, E, obase));
        let t1 = -1e9, t2 = -1e9; for (const v of g) { if (v > t1) { t2 = t1; t1 = v; } else if (v > t2) t2 = v; }
        const w = (n === 2 ? 1 : o === target ? 1 : 0.35) * (o === leader ? 1 + 0.5 * E.late : 1);
        g.forEach((v, k) => { if (v === t1 && t1 - t2 > 0) den[k] = Math.max(den[k], (t1 - t2) * w * A); });
      }
    }
  }
  let bi = 0, bv = -1e9, pi = 0, pv = -1e9;
  free.forEach((i, k) => {
    const plain = own[k] + wOrd * (3 - i) + noiseOf(traits, rng), v = plain + den[k];
    if (v > bv) { bv = v; bi = k; }
    if (plain > pv) { pv = plain; pi = k; }
  });
  const topOwn = Math.max(...own);
  const reason = bi !== pi ? 'block' : (bi === 0 && own[bi] < topOwn - 0.5) ? 'order' : 'normal';
  return { move: { t: 'pick', i: free[bi] }, reason };
}

// 멀티플레이: 공개 왕국과 공개 타일만 보낸다. 남은 덱은 장수만 유지한다.
function viewFor(s, seat) {
  if (s.setup) return { setup: true, humanSeat: seat, n: s.n };
  const v = JSON.parse(JSON.stringify(s));
  v.humanSeat = seat;
  v.deck = Array(s.deck.length).fill(null);
  return v;
}
function remoteMoveOK(s, seat, m) {
  if (!s || s.setup || s.over || seatNow(s) !== seat || !m || typeof m !== 'object') return false;
  return game.legalMoves(s).some(q => q.t === m.t &&
    (q.t === 'pick' ? q.i === m.i : q.t === 'place' ? q.x === m.x && q.y === m.y && q.d === m.d : q.t === 'discard'));
}

const game = {
  meta: { id: 'kingdomino', name: '킹도미노', version: '1.3.1', players: { min: 2, max: 4 }, minutes: 15, campaign: null, net: { guests: 1 } },
  viewFor,
  _t: { TILES, TNAME, placements, applyPlace, scoreBoard, evalBoard, makeEnv, mkBoard, cloneBoard, code, bestPlace, remoteMoveOK },

  // options: { duel(2인 7×7 대결전, 기본 켬) · mk(중앙 왕국 +10) · harmony(조화 +5) }
  newGame({ players, options, rng }) {
    const n = players.length, o = options || {};
    const duel = n === 2 && o.duel !== false, size = duel ? 7 : 5;
    let deck = rng.shuffle(Array.from({ length: 48 }, (_, i) => i + 1));
    if (n === 2 && !duel) deck = deck.slice(0, 24);
    const first = rng.int(2);
    const s = {
      v: 1, n, size, opts: { duel, mk: !!o.mk, harmony: !!o.harmony }, humanSeat: players.findIndex(p => p.human),
      deck, prev: null, line: null, step: 0, phase: 'pick',
      init: n === 2 ? [first, 1 - first, 1 - first, first] : rng.shuffle(players.map((_, i) => i)),
      boards: players.map(() => mkBoard(size)), seen: [], round: 1, rounds: deck.length / 4, over: false, last: null
    };
    drawLine(s);
    return s;
  },
  currentSeat: s => seatNow(s),
  isOver: s => s.over,
  legalMoves(s) {
    if (s.over) return [];
    if (s.phase === 'pick') return freeIdx(s).map(i => ({ t: 'pick', i }));
    const ms = placements(s.boards[seatNow(s)], s.size, s.prev[s.step].id);
    return ms.length ? ms : [{ t: 'discard' }];              // 놓을 수 있으면 반드시 놓아야 한다
  },
  applyMove(s, m) {
    if (s.over) throw new Error('끝난 게임');
    const seat = seatNow(s);
    if (s.phase === 'pick') {
      const e = m && m.t === 'pick' ? s.line[m.i] : null;
      if (!e || e.seat >= 0) throw new Error('고를 수 없는 타일');
      e.seat = seat; s.last = { seat, kind: 'pick', id: e.id };
      s.step++;
      if (s.step >= (s.init ? s.init.length : s.prev.length)) {
        s.prev = s.line.filter(x => x.seat >= 0); s.init = null; s.step = 0; s.phase = 'place';   // 3인: 아무도 안 고른 타일은 버려진다
        if (s.deck.length) { drawLine(s); s.round++; } else s.line = null;
      } else if (!s.init) s.phase = 'place';
      return;
    }
    const e = s.prev[s.step], b = s.boards[seat];
    const legal = placements(b, s.size, e.id);
    if (m.t === 'discard') { if (legal.length) throw new Error('놓을 수 있는 타일은 버릴 수 없음'); b.disc++; s.last = { seat, kind: 'discard', id: e.id }; }
    else {
      if (!legal.some(q => q.x === m.x && q.y === m.y && q.d === m.d)) throw new Error('놓을 수 없는 자리');
      applyPlace(b, s.size, e.id, m);
      const W = 2 * s.size - 1;
      s.last = { seat, kind: 'place', id: e.id, cells: [m.y * W + m.x, (m.y + DY[m.d]) * W + m.x + DX[m.d]] };
    }
    if (s.line) s.phase = 'pick';
    else if (++s.step >= s.prev.length) s.over = true;
  },
  botChoose(s, traits, rng, info) {
    const seat = (info && info.seat != null) ? info.seat : seatNow(s);
    return s.phase === 'pick' ? choosePick(s, seat, traits, rng, info) : choosePlace(s, seat, traits, rng);
  },
  // 동점이면 가장 큰 땅 → 왕관 수 순서, 그래도 같으면 공동 순위
  result(s) {
    const rows = s.boards.map((b, seat) => ({ seat, d: scoreBoard(b, s.size, s.opts) }))
      .sort((a, b) => b.d.total - a.d.total || b.d.maxTerr - a.d.maxTerr || b.d.crowns - a.d.crowns || a.seat - b.seat);
    let rank = 0;
    const ranking = rows.map((r, i) => {
      const p = rows[i - 1];
      if (!p || p.d.total !== r.d.total || p.d.maxTerr !== r.d.maxTerr || p.d.crowns !== r.d.crowns) rank = i + 1;
      return { seat: r.seat, rank, score: r.d.total };
    });
    // 기록용 요약(detail): 좌석별 완성 왕국을 작게 담는다. c = 칸마다 2글자(지형 0~7, 왕관 0~3; 7=성, 0=빈칸)를 가로로 이어 붙인 문자열.
    const k = s.boards.map((b, seat) => {
      const W = 2 * s.size - 1; let x0 = W, x1 = -1, y0 = W, y1 = -1;
      for (let i = 0; i < b.g.length; i++) if (b.g[i]) { const x = i % W, y = (i - x) / W; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      let c = ''; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const v = b.g[y * W + x]; c += v ? `${v & 7}${(v >> 3) & 3}` : '00'; }
      const d = rows.find(r => r.seat === seat).d;
      return { seat, w: x1 - x0 + 1, h: y1 - y0 + 1, c, total: d.total, crowns: d.crowns, big: d.maxTerr };
    });
    return { ranking, summary: `최고 ${rows[0].d.total}점`, detail: { size: s.size, k } };
  },

  // ---------- 게임 전용 기록 보드 (기록 > 킹도미노): 최고 점수 TOP 10 + 완성한 왕국 그림 ----------
  recordBoards(records, kit) {
    const { h, fmtDate, modal } = kit, mine = records.filter(r => r.mode !== 'coop' && r.players.some(p => p.human && p.score != null));
    if (!mine.length) return [];
    const me = r => r.players.find(p => p.human);
    const sorted = mine.slice().sort((a, b) => me(b).score - me(a).score || (a.at < b.at ? 1 : -1));
    const scores = mine.map(r => me(r).score), avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    const COL = { 1: '#e3c458', 2: '#2f7a3d', 3: '#3a7fc2', 4: '#9fcf5a', 5: '#7d6a8c', 6: '#5b5149', 7: '#f2e3a3' };
    const svg = (k, px) => {
      const NS = 'http://www.w3.org/2000/svg', el = document.createElementNS(NS, 'svg');
      el.setAttribute('viewBox', `0 0 ${k.w * 10} ${k.h * 10}`); el.setAttribute('width', k.w * px); el.setAttribute('height', k.h * px);
      let m = '';
      for (let i = 0; i < k.w * k.h; i++) {
        const t = +k.c[i * 2], cr = +k.c[i * 2 + 1]; if (!t) continue;
        const x = (i % k.w) * 10, y = Math.floor(i / k.w) * 10;
        m += `<rect x="${x}" y="${y}" width="10" height="10" fill="${COL[t]}" stroke="#0004" stroke-width=".4"/>`;
        if (t === 7) m += `<rect x="${x + 2.5}" y="${y + 2.5}" width="5" height="5" fill="#7a4d2a"/>`;
        for (let j = 0; j < cr; j++) m += `<circle cx="${x + 2.5 + j * 2.5}" cy="${y + 2.2}" r="1.1" fill="#ffe27a" stroke="#6a4a00" stroke-width=".3"/>`;
      }
      el.innerHTML = m; return el;
    };
    const mineK = r => r.detail && r.detail.k && r.detail.k.find(x => x.seat === r.players.findIndex(p => p.human) || x.seat === me(r).seat);
    const rows = sorted.slice(0, 10).map((r, i) => {
      const k = mineK(r), p = me(r);
      const th = h('div', { class: 'kdthumb' }, k ? svg(k, 5) : h('span', { class: 'muted' }, '그림 없음'));
      const open = () => { if (!k) return; const mm = modal(h('div', {}, h('h3', { style: 'margin:0 0 6px' }, `${p.score}점 · ${fmtDate(r.at)}`),
        h('div', { style: 'display:grid;place-items:center;background:#00000018;padding:8px;border-radius:8px' }, svg(k, Math.min(30, Math.floor(300 / Math.max(k.w, k.h))))),
        h('div', { class: 'muted', style: 'margin-top:6px' }, `왕관 ${k.crowns} · 가장 큰 땅 ${k.big}칸 · ${r.players.length}인${r.difficulty ? '' : ''}`),
        h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { class: 'btn go grow', onclick: () => mm.close() }, '닫기')))); };
      return h('div', { class: 'row kdtop', 'data-rank': i + 1, style: 'gap:8px;align-items:center;padding:6px 0;border-bottom:1px dashed #00000020;cursor:' + (k ? 'pointer' : 'default'), onclick: open },
        h('b', { style: 'width:22px;font-family:var(--fd);font-size:18px' }, i + 1), th,
        h('div', { class: 'grow' }, h('b', { style: 'font-size:18px' }, `${p.score}점`), h('div', { class: 'muted', style: 'font-size:12px' }, `${r.players.length}인 · ${p.rank}위${k ? ` · 왕관 ${k.crowns}` : ''}`)),
        h('div', { class: 'muted', style: 'font-size:12px' }, fmtDate(r.at)));
    });
    return [h('h2', {}, 'Best', h('small', {}, '최고 점수 TOP 10')), h('div', { class: 'paper', id: 'kdBoard', style: '--r:.3deg' },
      h('div', { class: 'muted', style: 'margin-bottom:6px' }, `최고 ${sorted.length ? me(sorted[0]).score : 0}점 · 평균 ${avg.toFixed(1)}점 · ${mine.length}판. 눌러서 완성한 왕국을 크게 볼 수 있어요(그림은 새로 한 판부터 저장돼요).`), ...rows)];
  },

  // ---------- 화면: "왕국 지도" 테마 ----------
  mount(container, ctx) {
    const self = this, rng = ctx.rng, th = ctx.theme || {};
    const n = ctx.players.length, timers = new Set(), speech = {};
    const net = ctx.net || null, host = net?.role === 'host', guest = net?.role === 'guest';
    const offs = [], remote = seat => host && net.isRemote(seat);
    let s = null, dead = false, finished = false, humanSeat = -1;
    let waiting = false, lost = !!(guest && net.lost), botTimer = null, lastRev = -1, endRes = null;
    let ui = { cell: -1, opts: [], k: 0, pick: -1 };
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem('kd-options') || '{}') || {}; } catch { saved = {}; }
    const opt = { duel: saved.duel !== false, mk: !!saved.mk, harmony: !!saved.harmony };


    // Indexed art: keep data URLs in shared SVG symbols, never repeat them per cell.
    const artAt = group => (ctx.artAt ? ctx.artAt(group) : ctx.art ? ctx.art(group) : []) || [];
    const safeImage = u => typeof u === 'string' && /^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(u) ? u : '';
    const terrainGroups = ['', 'terrain-wheat', 'terrain-forest', 'terrain-lake', 'terrain-grass', 'terrain-swamp', 'terrain-mine'];
    // Forest alone shifts from yellow-green toward deeper green; crowns remain unfiltered.
    const imageSymbol = (body, u, forest = false) => u ? '<image href="' + u + '" width="100" height="100" preserveAspectRatio="xMidYMid slice"' + (forest ? ' style="filter:hue-rotate(25deg) saturate(1.15) brightness(0.92)"' : '') + '/>' : body;
    let defs = DEFS.replace(/(<symbol id="kd-c([1-6])([0-2])"[^>]*>)([\s\S]*?)(<\/symbol>)/g, (_, open, t, v, body, close) =>
      open + imageSymbol(body, safeImage(artAt(terrainGroups[+t])[+v]), +t === 2) + close);
    // Terrain-only crossfade at confirmed matching edges; crowns and input remain above it.
    defs = defs.replace('</defs>', '<linearGradient id="kd-blend-x"><stop stop-color="white"/><stop offset=".13" stop-color="black"/><stop offset="1" stop-color="black"/></linearGradient><linearGradient id="kd-blend-y" x2="0" y2="1"><stop stop-color="white"/><stop offset=".13" stop-color="black"/><stop offset="1" stop-color="black"/></linearGradient><mask id="kd-seam-x" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#kd-blend-x)"/></mask><mask id="kd-seam-y" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#kd-blend-y)"/></mask></defs>');
    const castleArt = safeImage(artAt('castle')[0]), crownArt = safeImage(artAt('crown')[0]);
    if (castleArt) defs = defs.replace(/(<symbol id="kd-castle"[^>]*>)([\s\S]*?)(<\/symbol>)/, (_, open, body, close) => open + imageSymbol(body, castleArt) + '<rect x="3" y="3" width="94" height="94" rx="5" fill="none" stroke="currentColor" stroke-width="6"/>' + close);
    if (crownArt) defs = defs.replace('</defs>', '<symbol id="kd-art-crown" viewBox="0 0 100 100"><image href="' + crownArt + '" width="100" height="100" preserveAspectRatio="xMidYMid meet"/></symbol></defs>');
    const renderCrowns = (c, x, y) => {
      if (!crownArt || !c) return crownG(c, x, y);
      let out = '<g transform="translate(' + (x+5) + ',' + (y+5) + ')"><rect width="' + (8+c*27) + '" height="31" rx="7" fill="#1d1508" opacity=".88"/>';
      for(let i=0;i<c;i++) out += '<use href="#kd-art-crown" x="' + (4+i*27) + '" y="2" width="27" height="27"/>';
      return out + '</g>';
    };
    container.innerHTML = `<style>${CSS}${MOBILE_KINGDOMINO_CSS}${KINGDOMINO_INTERACTION_CSS}${KD_POLISH_CSS}${KD_TERRITORY_CSS}</style>
      <div class="g-kd" data-ui-role="panel-screen" style="--acc:${th.accent || '#e3b341'};--tb:${th.table || '#2f5d7c'};--tb2:${th.table2 || '#1a3447'}">
        ${defs}
        <div class="kd-setup" data-ui-role="panel-modal"></div>
        <div class="kd-game" hidden>
          <div class="kd-top" data-ui-role="panel-standard"><span class="kd-round"></span><span class="kd-turn-state" aria-live="polite"></span><span class="kd-badges"></span><span class="kd-deck" data-ui-role="counter-resource"><span class="kd-deck-art" aria-hidden="true"></span><b class="kd-deck-n"></b></span></div>
          <div class="kd-opps"></div>
          <div class="kd-draft" data-ui-role="panel-standard">
            <div class="kd-lbl kd-lbl1"></div><div class="kd-line kd-prev"></div>
            <div class="kd-lbl kd-lbl2"></div><div class="kd-line kd-next"></div>
          </div>
          <div class="kd-mine" data-ui-role="panel-player">
            <div class="kd-mhead"><span class="kd-self-av" aria-hidden="true"></span><span class="kd-mname">내 왕국</span><span class="kd-mscore" data-ui-role="counter-score"></span><button class="kd-sbtn" data-ui-role="button-secondary" data-a="detail">점수 내역</button></div>
            <div class="kd-board"><div class="kd-map-view" role="region" aria-label="내 왕국 지도"></div><div class="kd-map-tools" role="group" aria-label="지도 확대 조절"><button type="button" data-map="in" aria-label="지도 확대">+</button><button type="button" data-map="out" aria-label="지도 축소">−</button><button type="button" data-map="reset" aria-label="지도 전체 보기">▣</button></div></div>
          </div>
          <div class="kd-dock" data-ui-role="panel-standard"></div>
          <details class="kd-fold kd-logbox" data-ui-role="panel-log"><summary><span class="kd-sys-icon uik-icon" data-ui-icon="icon-log" aria-hidden="true">≡</span> 진행 기록</summary><div class="kd-log"></div></details>
          <details class="kd-fold" data-ui-role="panel-standard"><summary><span class="kd-sys-icon uik-icon" data-ui-icon="icon-help" aria-hidden="true">?</span> 규칙 보기</summary><ul class="kd-rules">
            <li>내 차례에는 <b>①고른 타일을 왕국에 놓고 → ②다음 줄에서 타일 하나를 고릅니다.</b></li>
            <li>타일은 <b>성 옆</b>(성은 모든 지형과 이어짐)이나, <b>같은 지형이 한 칸 이상 맞닿게</b> 놓습니다.</li>
            <li>왕국은 <b class="kd-sz"></b> 크기를 넘을 수 없습니다. 놓을 곳이 없는 타일은 버립니다(놓을 수 있으면 꼭 놓아야 해요).</li>
            <li><b>번호가 낮은 타일</b>을 고른 사람이 다음 라운드에 <b>먼저</b> 놓고 고릅니다. 번호가 높을수록 좋은 타일이지만 순서가 밀려요.</li>
            <li>점수 = 같은 지형으로 이어진 땅마다 <b>칸 수 × 왕관 수</b>. 왕관이 없는 땅은 0점입니다.</li>
            <li>동점이면 가장 큰 땅 → 왕관 수 순서로 가립니다.</li>
            <li class="kd-vr"></li>
          </ul></details>
        </div>
        <div class="kd-ov" hidden></div>
      </div>`;
    const q = sel => container.querySelector(sel);
    const root = q('.g-kd'), setupBox = q('.kd-setup'), gameBox = q('.kd-game'), ov = q('.kd-ov');
    const bgArt = safeImage(artAt('bg')[0]), backArt = safeImage(artAt('back')[0]);
    if (bgArt) root.style.setProperty('--kd-board-bg', 'url("' + bgArt + '")');
    if (backArt) root.style.setProperty('--kd-back', 'url("' + backArt + '")');
    const oppBox = q('.kd-opps'), prevBox = q('.kd-prev'), nextBox = q('.kd-next'), boardBox = q('.kd-board'), dock = q('.kd-dock'), logBox = q('.kd-log');
    const mapView = q('.kd-map-view'), mapTools = q('.kd-map-tools');
    let inspectedCell=null;
    let camera = null, mapFrame = null, mapManual = false, dragMaster = null, dragDir = 0, dragTurn = '';
    let legalKey = '', legalCache = [];
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text;
      // Visual role only: all original class names, data-action and input handlers are preserved.
      const classes = (cls || '').split(/\s+/);
      const role = tag === 'button' ? (classes.includes('warn') ? 'button-danger' : classes.includes('kd-go') ? 'button-primary' : 'button-secondary')
        : classes.includes('kd-opp') || classes.includes('kd-kp') ? 'panel-player'
        : classes.includes('kd-sheet') ? 'panel-modal'
        : classes.includes('kd-say') ? 'bubble-speech'
        : classes.includes('kd-kt') ? 'counter-score'
        : classes.includes('kd-av') ? 'avatar-frame' : null;
      if (role) e.dataset.uiRole = role;
      return e; };
    const buttonIcon = (button,id) => { if(ctx.ui?.theme)button.prepend(ctx.ui.icon(id)); return button; };
    let shownHuman=-1;
    const drawSelf=(turn)=>{const av=q('.kd-self-av');if(!av)return;
      if(shownHuman!==humanSeat){shownHuman=humanSeat;av.replaceChildren(ctx.avatar(humanSeat,'css'));}
      av.dataset.uiRole=turn===humanSeat?'avatar-active':'avatar-frame';
    };
    // 공통 이펙트(아카이브가 ctx.fx로 줌). 없으면 아무것도 안 하는 대역.
    const fx = ctx.fx ? ctx.fx.scope(root) : new Proxy({}, { get: (t, k) => (k === 'on' ? false : k === 'rect' || k === 'union' ? () => null : () => Promise.resolve()) });
    const GOLD = ['#ffd76a', '#fff3c4', '#e3b341'];
    const seatBox = i => (i === humanSeat ? q('.kd-mine') : oppBox.querySelector(`.kd-opp[data-seat="${i}"]`));
    const boardOf = i => (i === humanSeat ? boardBox : oppBox.querySelector(`.kd-opp[data-seat="${i}"] .kd-mini`));
    // 고르기: 그 사람의 말(아바타)이 타일 위로 '톡'
    function animPick(seat, i, fromR) {
      const t = nextBox.children[i]; if (!t) return;
      const av = (seatBox(seat) && seatBox(seat).querySelector('.kd-av')) || null;
      const node = el('span', 'kd-av'); node.style.cssText = `--pc:${colorOf(seat)};width:30px;height:30px;display:block`; node.append(ctx.avatar(seat, 'css'));
      fx.fly({ from: fromR || av || seatBox(seat), to: t.querySelector('.kd-own') || t, node, size: { w: 30, h: 30 }, dur: 380, arc: 0.4, spin: 0 })
        .then(() => { fx.sfx('pick'); fx.pop(t, 1.12); fx.buzz(8); });
    }
    // 놓기: 지금 줄의 타일이 그 사람 왕국의 놓인 자리로 '탁!' + 점수 튀어오름
    function animPlace(seat, srcR, srcNode, gain, discard) {
      const bd = boardOf(seat); if (!bd) return;
      if (discard) { fx.fly({ from: srcR, to: bd, node: srcNode, size: srcR && { w: srcR.w, h: srcR.h }, dur: 420, spin: 40, scale: 0.4, fade: true }).then(() => { fx.sfx('bad'); fx.shake(seatBox(seat)); fx.float(bd, '버림', { color: '#ff9b8a' }); }); return; }
      const cells = bd.querySelectorAll('.kd-new'), tgt = fx.union(cells) || fx.rect(bd);
      const placed=s.last?.kind==='place'&&s.last.seat===seat?s.last.cells.slice():[];
      const regions=gain>=15&&placed.length?scoreBoard(s.boards[seat],s.size,s.opts).terrs.filter(t=>t.pts>0&&t.cells.some(i=>placed.includes(i))):[];
      const sc = srcR && tgt ? Math.max(0.25, Math.min(1.2, Math.max(tgt.w, tgt.h) / Math.max(srcR.w, srcR.h))) : 0.5;
      fx.sfx('card');
      fx.fly({ from: srcR, to: tgt, node: srcNode, size: srcR && { w: srcR.w, h: srcR.h }, dur: 430, arc: 0.25, spin: -10, scale: sc }).then(() => {
        if(dead)return;
        const anchor=[...cells].filter(e=>e.isConnected);
        if(anchor.length){fx.sfx('tile.place');for(const cell of anchor){void fx.play('cardAction',{el:cell,kind:'tileJoin',sound:false,power:1});}}
        else if(tgt)void fx.play('cardAction',{el:tgt,kind:'tileJoin',power:1});
        if (gain !== 0 && !ctx.numberMotion?.popup?.(bd, gain, {art:true,size:gain>=8?38:26})) fx.float(tgt, `${gain >= 0 ? '+' : ''}${gain}`, { color: gain >= 8 ? '#ffd76a' : gain > 0 ? '#bfe9b5' : '#d9d9d9', size: gain >= 8 ? 26 : 19 });
        if(regions.length&&fx.on&&fx.level>=2)territoryBurst(seat,regions);
        else if (gain >= 8 && tgt) fx.play('cardAction', {el:tgt,kind:'territory',power:2,sound:false});
      });
    }
    // 새 줄이 깔릴 때: 타일이 한 장씩 뒤집혀 '파라락'
    function animDeal() { const els = [...nextBox.children]; if (els.length) fx.play('reveal', {els,power:1}); }
    const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms); timers.add(id); return id; };
    const nameOf = seat => (seat === humanSeat ? '나' : ctx.players[seat].name.split(' ').pop());
    const colorOf = seat => ctx.players[seat].color || '#888';

    function log(text, cls) {
      logBox.append(el('div', cls || '', text));
      while (logBox.childNodes.length > 80) logBox.removeChild(logBox.firstChild);
      logBox.scrollTop = logBox.scrollHeight;
    }
    function say(seat, key, relayed = null) {
      if (seat === humanSeat || ctx.players[seat].human || ctx.players[seat].remote || speech[seat]) return;
      const t = relayed || (!guest && ctx.say(seat, key)); if (!t) return;
      if (host) net.note('say', { seat, t });
      speech[seat] = { t, fresh: true };
      log(`「${nameOf(seat)}」 ${t}`, 'sp');
      drawOpps();
      later(() => { delete speech[seat]; drawOpps(); }, ctx.readMs(t));
    }

    // ----- 시작 전: 규칙 선택 -----
    function drawSetup() {
      const tog = (key, title, desc) => `<button class="kd-opt${opt[key] ? ' on' : ''}" data-ui-role="button-secondary" data-o="${key}"><i></i><span><b>${title}</b><small>${desc}</small></span></button>`;
      setupBox.innerHTML = `<div class="kd-crest"><svg viewBox="-3 -2 24 19">${crownPath(0, 0, 1)}</svg></div>
        <h3>킹도미노</h3><p class="kd-sub">${n}인 · ${n === 2 ? '왕 2개씩' : n === 3 ? '매 라운드 타일 1장은 버려짐' : '타일 48장 전부 사용'}</p>
        ${n === 2 ? `<div class="kd-seg"><button class="${opt.duel ? 'on' : ''}" data-ui-role="button-secondary" data-d="1"><b>7×7 대결전</b><small>타일 48장 · 12라운드</small></button><button class="${opt.duel ? '' : 'on'}" data-ui-role="button-secondary" data-d="0"><b>5×5 기본</b><small>타일 24장 · 6라운드</small></button></div>` : ''}
        <div class="kd-optl">변형 규칙 (선택)</div>
        ${tog('mk', '중앙 왕국 +10점', '성이 왕국 한가운데에 있으면 보너스')}
        ${tog('harmony', '조화 +5점', '타일을 하나도 버리지 않고 왕국을 꽉 채우면 보너스')}
        <button class="kd-go kd-start" data-ui-role="button-primary">왕국 건설 시작</button>`;
    }
    setupBox.onclick = e => {
      if (guest) return;
      const o = e.target.closest('[data-o]'), d = e.target.closest('[data-d]');
      if (o) { opt[o.dataset.o] = !opt[o.dataset.o]; drawSetup(); }
      else if (d) { opt.duel = d.dataset.d === '1'; drawSetup(); }
      else if (e.target.closest('.kd-start')) start();
    };

    function start() {
      if (guest || s) return;
      try { localStorage.setItem('kd-options', JSON.stringify(opt)); } catch { /* 저장 못 해도 진행 */ }
      s = self.newGame({ players: ctx.players, options: opt, rng });
      humanSeat = s.humanSeat;
      startScreen();
      if (host) net.publish(s);
      animDeal();
      ctx.players.forEach((p, i) => { if (!p.human && !p.remote) later(() => say(i, 'start'), ctx.delay(300 + i * 450)); });
      loop(true);
    }
    function startScreen() {
      setupBox.hidden = true; gameBox.hidden = false;
      root.classList.toggle('kd-big', s.size === 7);
      q('.kd-sz').textContent = `${s.size}×${s.size}`;
      q('.kd-vr').textContent = '변형 규칙: ' + ([s.opts.mk ? '중앙 왕국(성이 한가운데면 +10)' : '', s.opts.harmony ? '조화(버린 타일 없이 꽉 채우면 +5)' : ''].filter(Boolean).join(' · ') || '없음');
      log(`새 게임! ${s.size}×${s.size} 왕국, 타일 ${s.rounds * 4}장.` + (s.init ? ` 첫 줄은 ${s.init.map(nameOf).join(' → ')} 순서로 고릅니다.` : ''));
      draw();
    }

    // ----- 그리기 -----
    const viewOf = (b, play) => {
      const size = s.size, W = 2 * size - 1, c = size - 1;
      if (!play) {                       // 상대 판·결과: 항상 size×size 창
        const half = (size - 1) / 2, cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
        return { x0: cl(c - half, b.x1 - size + 1, b.x0), y0: cl(c - half, b.y1 - size + 1, b.y0), cols: size, rows: size };
      }
      const x0 = Math.max(0, b.x1 - size + 1, b.x0 - 2), x1 = Math.min(W - 1, b.x0 + size - 1, b.x1 + 2);
      const y0 = Math.max(0, b.y1 - size + 1, b.y0 - 2), y1 = Math.min(W - 1, b.y0 + size - 1, b.y1 + 2);
      return { x0, y0, cols: x1 - x0 + 1, rows: y1 - y0 + 1 };
    };
    function boardSvg(b, seat, o = {}) {
      const size = s.size, W = 2 * size - 1, g = b.g, v = viewOf(b, o.play);
      const fx0 = b.x1 - size + 1, fx1 = b.x0 + size - 1, fy0 = b.y1 - size + 1, fy1 = b.y0 + size - 1;
      let slots = '', cells = '', edges = '', seams = '', crowns = '', hl = '', taps = '', ghost = '';
      const ghostAt = {}; if (o.ghost) o.ghost.forEach(c => { ghostAt[c.i] = c.k; });
      for (let r = 0; r < v.rows; r++) for (let cx = 0; cx < v.cols; cx++) {
        const x = v.x0 + cx, y = v.y0 + r, i = y * W + x, k = g[i], px = cx * 100, py = r * 100;
        const feas = x >= fx0 && x <= fx1 && y >= fy0 && y <= fy1;
        if (!k) {
          slots += `<rect x="${px + 4}" y="${py + 4}" width="92" height="92" rx="10" class="${feas ? 'kd-slot' : 'kd-slot off'}"/>`;
          if (o.hl && o.hl.has(i) && ghostAt[i] == null) hl += `<rect x="${px + 9}" y="${py + 9}" width="82" height="82" rx="9" class="kd-hl"/>`;
        } else {
          const t = k & 7;
          cells += t === CASTLE ? `<use href="#kd-castle" x="${px}" y="${py}" width="100" height="100" style="color:${colorOf(seat)}"/>`
            : `<use href="#kd-c${t}${k >> 5}" x="${px}" y="${py}" width="100" height="100"${o.fresh && o.fresh.includes(i) ? ' class="kd-new"' : ''}/>`;
          if(t!==CASTLE)crowns += renderCrowns((k >> 3) & 3, px, py);
          const kr = x + 1 < W ? g[i + 1] : 0, kd = y + 1 < W ? g[i + W] : 0, kl = x > 0 ? g[i - 1] : 0, ku = y > 0 ? g[i - W] : 0;
          if(t!==CASTLE&&kr&&(kr&7)===t)seams += `<g transform="translate(${px+100} ${py})"><g mask="url(#kd-seam-x)"><use href="#kd-c${t}${k>>5}" width="100" height="100" transform="translate(100 0) scale(-1 1)"/></g></g>`;
          if(t!==CASTLE&&kd&&(kd&7)===t)seams += `<g transform="translate(${px} ${py+100})"><g mask="url(#kd-seam-y)"><use href="#kd-c${t}${k>>5}" width="100" height="100" transform="translate(0 100) scale(1 -1)"/></g></g>`;
          if (!kr || (kr & 7) !== t) edges += `M${px + 100} ${py}v100`;
          if (!kd || (kd & 7) !== t) edges += `M${px} ${py + 100}h100`;
          if (!kl) edges += `M${px} ${py}v100`;
          if (!ku) edges += `M${px} ${py}h100`;
        }
        if (ghostAt[i] != null) { const gk = ghostAt[i]; ghost += `<g class="kd-ghost"><use href="#kd-c${gk & 7}${gk >> 5}" x="${px}" y="${py}" width="100" height="100"/>${renderCrowns((gk >> 3) & 3, px, py)}<rect x="${px + 3}" y="${py + 3}" width="94" height="94" rx="6" class="kd-gr"/></g>`; }
        if ((o.tap && feas)||(o.play&&k)) taps += `<rect x="${px}" y="${py}" width="100" height="100" fill="transparent" data-i="${i}"/>`;
      }
      return `<svg viewBox="-4 -4 ${v.cols * 100 + 8} ${v.rows * 100 + 8}" class="kd-svg" ${o.play ? `style="--kd-ratio:${(v.cols*100+8)/(v.rows*100+8)}"` : ''}>${slots}${cells}<g pointer-events="none">${seams}</g>${crowns}<path d="${edges}" class="kd-edge"/>${hl}${ghost}${taps}</svg>`;
    }
    const tileSvg = id => {
      const [ta, ca, tb, cb] = TILES[id];
      return `<svg viewBox="0 0 200 100"><use href="#kd-c${ta}${variantOf(id, 0)}" width="100" height="100"/><use href="#kd-c${tb}${variantOf(id, 1)}" x="100" width="100" height="100"/>${renderCrowns(ca, 0, 0)}${renderCrowns(cb, 100, 0)}${ta !== tb ? '<path d="M100 3v94" stroke="#1d150855" stroke-width="2.5"/>' : ''}<rect x="2" y="2" width="196" height="96" rx="7" fill="none" stroke="#1d1508" stroke-width="4"/></svg>`;
    };
    const pairSvg = (id, d) => {
      const [ta, ca, tb, cb] = TILES[id], pa = [[0, 0], [0, 0], [100, 0], [0, 100]][d], pb = [[100, 0], [0, 100], [0, 0], [0, 0]][d], hz = d % 2 === 0;
      return `<svg viewBox="0 0 ${hz ? 200 : 100} ${hz ? 100 : 200}" class="${hz ? 'hz' : 'vt'}"><use href="#kd-c${ta}${variantOf(id, 0)}" x="${pa[0]}" y="${pa[1]}" width="100" height="100"/><use href="#kd-c${tb}${variantOf(id, 1)}" x="${pb[0]}" y="${pb[1]}" width="100" height="100"/>${renderCrowns(ca, pa[0], pa[1])}${renderCrowns(cb, pb[0], pb[1])}<rect x="2" y="2" width="${hz ? 196 : 96}" height="${hz ? 96 : 196}" rx="7" fill="none" stroke="#1d1508" stroke-width="4"/></svg>`;
    };

    function tileEl(e, i, kind) {
      const d = el('div', 'kd-tile');
      d.innerHTML = tileSvg(e.id);
      d.append(el('span', 'kd-num', String(e.id)));
      if (e.seat >= 0) {
        const o = el('span', 'kd-own'); o.style.setProperty('--pc', colorOf(e.seat)); o.append(ctx.avatar(e.seat, 'css')); d.append(o);
        if (e.seat === humanSeat) d.classList.add('mine');
      }
      if (kind === 'next') {
        d.dataset.i = i;
        if (e.seat < 0) d.classList.add('free');
        if (ui.pick === i) d.classList.add('sel');
      } else {
        const done = i < s.step || (i === s.step && s.phase === 'pick');
        if (done) d.classList.add('done');
        else if (i === s.step) {
          d.classList.add('now');
          if (e.seat === humanSeat && !waiting && !lost && !s.over && s.phase === 'place' && myLegal().length) {
            d.dataset.kdDrag = String(e.id); d.tabIndex = 0;
            d.setAttribute('role', 'button'); d.setAttribute('aria-label', e.id + '번 타일 끌어 놓기');
          }
        }
      }
      return d;
    }
    function drawOpps() {
      if (!s) return;
      const sc = quickScores(s);
      const turn = s.over ? -1 : seatNow(s);
      oppBox.className = 'kd-opps n' + (n - 1);
      oppBox.replaceChildren(...ctx.players.filter(p => p.seat !== humanSeat).map(p => {
        const i = p.seat, card = el('div', 'kd-opp' + (turn === i ? ' turn' : ''));
        card.dataset.seat = i;
        const head = el('div', 'kd-oh'), av = el('span', 'kd-av'); av.style.setProperty('--pc', colorOf(i)); av.append(ctx.avatar(i, 'css'));
        const info = el('div', 'kd-oi'); info.append(el('b', '', nameOf(i)), el('span', '', `${sc[i]}점`));
        av.dataset.uiRole = turn === i ? 'avatar-active' : 'avatar-inactive';
        head.append(av, info);
        const mb = el('div', 'kd-mini'); mb.innerHTML = boardSvg(s.boards[i], i, { fresh: s.last && s.last.seat === i && s.last.kind === 'place' ? s.last.cells : null });
        card.append(head, mb);
        const sp = speech[i];
        if (sp) { const bub = el('div', 'kd-say' + (sp.fresh ? ' pop' : ''), sp.t); sp.fresh = false; bub.onclick = ev => { ev.stopPropagation(); delete speech[i]; drawOpps(); }; card.append(bub); }
        return card;
      }));
    }
    function myLegal() {
      if (!s || waiting || lost || s.phase!=='place' || s.over || seatNow(s)!==humanSeat) return [];
      const key=dragRevision();
      if (key!==legalKey) {legalKey=key;legalCache=placements(s.boards[humanSeat],s.size,s.prev[s.step].id);}
      return legalCache;
    }
    const cellsOf = m => { const W = 2 * s.size - 1; return [m.y * W + m.x, (m.y + DY[m.d]) * W + m.x + DX[m.d]]; };

    // Keep the existing terrain SVG as the renderer; the shared camera owns its viewBox.
    function paintCamera() {
      const svg = mapView.querySelector('.kd-svg');
      if (!svg || !camera || !mapFrame) return;
      const a = camera.visible();
      svg.setAttribute('viewBox', [a.x1 - mapFrame.x0 * 100, a.y1 - mapFrame.y0 * 100,
        a.x2 - a.x1, a.y2 - a.y1].join(' '));
    }
    function updateMap(b, markup) {
      const v = viewOf(b, true), bounds = {x: v.x0 * 100 - 4, y: v.y0 * 100 - 4,
        width: v.cols * 100 + 8, height: v.rows * 100 + 8};
      const w = Math.max(1, mapView.clientWidth), h = Math.max(1, mapView.clientHeight);
      if (!camera) camera = BoardSpace.createCamera({bounds, viewportWidth:w, viewportHeight:h, padding:4, maxZoom:5});
      else {
        const c = camera.snapshot();
        if (c.viewportWidth !== w || c.viewportHeight !== h) camera.resize(w,h);
        if (JSON.stringify(c.bounds) !== JSON.stringify(bounds)) camera.setBounds(bounds, {preserveScale:mapManual});
      }
      if (!mapManual) camera.reset();
      mapFrame = v;
      mapView.innerHTML = markup;
      mapView.querySelector('.kd-svg').setAttribute('preserveAspectRatio','none');
      paintCamera();
      refreshTerritoryInfo();
    }
    function territoryMarks(regions,v,W,cls,showCrowns=false,b=null){
      const ns='http://www.w3.org/2000/svg',g=document.createElementNS(ns,'g');g.setAttribute('class',cls);g.setAttribute('pointer-events','none');g.setAttribute('aria-hidden','true');
      for(const t of regions){
        const set=new Set(t.cells);let edges='';
        for(const i of t.cells){
          const x=i%W,y=Math.floor(i/W),px=(x-v.x0)*100,py=(y-v.y0)*100;
          if(x<v.x0||y<v.y0||x>=v.x0+v.cols||y>=v.y0+v.rows)continue;
          const r=document.createElementNS(ns,'rect');r.setAttribute('x',px);r.setAttribute('y',py);r.setAttribute('width',100);r.setAttribute('height',100);r.setAttribute('class','kd-region-fill');g.append(r);
          if(y===0||!set.has(i-W))edges+='M'+px+' '+py+'h100';
          if(y===W-1||!set.has(i+W))edges+='M'+px+' '+(py+100)+'h100';
          if(x===0||!set.has(i-1))edges+='M'+px+' '+py+'v100';
          if(x===W-1||!set.has(i+1))edges+='M'+(px+100)+' '+py+'v100';
          if(showCrowns&&b){const count=(b.g[i]>>3)&3;if(count){const icon=document.createElementNS(ns,'g');icon.setAttribute('class','kd-region-crown');icon.innerHTML=renderCrowns(count,px,py);g.append(icon);}}
        }
        const path=document.createElementNS(ns,'path');path.setAttribute('d',edges);path.setAttribute('class','kd-region-outline');g.append(path);
      }
      return g;
    }
    function clearTerritoryInfo(){
      inspectedCell=null;boardBox.querySelector('.kd-territory-info')?.remove();mapView.querySelector('.kd-region-inspect')?.remove();
    }
    function refreshTerritoryInfo(){
      mapView.querySelector('.kd-region-inspect')?.remove();
      if(inspectedCell===null||!s||!mapFrame)return;
      const b=s.boards[humanSeat],t=scoreBoard(b,s.size,s.opts).terrs.find(t=>t.cells.includes(inspectedCell));
      if(!t){clearTerritoryInfo();return;}
      const svg=mapView.querySelector('.kd-svg');if(!svg)return;
      svg.append(territoryMarks([t],mapFrame,2*s.size-1,'kd-region-inspect'));
      let pop=boardBox.querySelector('.kd-territory-info');
      if(!pop){pop=el('div','kd-territory-info');pop.setAttribute('role','status');const close=el('button','kd-territory-close','×');close.type='button';close.setAttribute('aria-label','영토 점수 닫기');close.onclick=e=>{e.stopPropagation();clearTerritoryInfo();};pop.append(el('div','kd-territory-text'),close);boardBox.append(pop);}
      const txt=pop.querySelector('.kd-territory-text');txt.replaceChildren(el('b','',TNAME[t.t]+' · '+t.pts+'점'),el('small','',t.size+'칸 × 왕관 '+t.crowns+'개'+(t.crowns?'':' · 왕관이 없어 0점')));
    }
    function territoryTap(i){
      if(!s||!ov.hidden||dragMaster?.active)return;
      const k=s.boards[humanSeat]?.g[i];
      if(k){if((k&7)===CASTLE||inspectedCell===i){clearTerritoryInfo();return;}inspectedCell=i;refreshTerritoryInfo();return;}
      clearTerritoryInfo();selectCell(i);
    }
    function territoryBurst(seat,regions){
      if(dead||!s)return;
      const b=s.boards[seat],svg=(seat===humanSeat?mapView:boardOf(seat))?.querySelector('.kd-svg');
      if(!svg)return;const v=seat===humanSeat?mapFrame:viewOf(b,false);if(!v)return;
      const mark=territoryMarks(regions,v,2*s.size-1,'kd-region-burst',true,b);svg.append(mark);
      later(()=>mark.remove(),1000);
    }
    function changeCamera() { if (!camera) return; mapManual = camera.snapshot().zoom > 1.001; paintCamera(); }
    const gestures = BoardSpace.bindGestures(mapView, {
      snapshot:()=>camera.snapshot(), zoomAt:(...args)=>camera.zoomAt(...args), pan:(...args)=>camera.pan(...args)
    }, {
      enabled:()=>!!camera && !dragMaster?.active && !dead,
      onChange:changeCamera,
      onTap:p=>{
        if (!camera || !s) return;
        const W=2*s.size-1, c=BoardSpace.cellAt(camera.screenToWorld(p.x,p.y),{size:100});
        if (c.x>=0 && c.y>=0 && c.x<W && c.y<W) territoryTap(c.y*W+c.x);else clearTerritoryInfo();
      }
    });
    const mapResize = new ResizeObserver(()=>{
      if (dead || !camera || !mapView.clientWidth || !mapView.clientHeight) return;
      camera.resize(mapView.clientWidth,mapView.clientHeight);
      if (!mapManual) camera.reset();
      paintCamera();
    });
    mapResize.observe(mapView);
    mapTools.onclick = e => {
      const a=e.target.closest('[data-map]')?.dataset.map;
      if (!a || !camera || dragMaster?.active) return;
      if (a==='reset') camera.reset();
      else camera.zoomAt(camera.snapshot().zoom*(a==='in'?1.4:1/1.4));
      changeCamera();
    };
    function canDrag() { return !dead && !!s && myLegal().length > 0 && ov.hidden; }
    function dragRevision() { return s ? [s.round,s.step,s.phase,humanSeat,lastRev,waiting,lost,s.over].join('/') : ''; }
    function exactMove(t, legal=myLegal()) {
      if (!t) return null;
      const m=legal.find(m=>m.x===t.x && m.y===t.y && m.d===t.d);
      if (m) return m;
      // Identical halves are canonicalized by the native rules to directions 0 and 1.
      const id=s?.prev?.[s.step]?.id, tile=TILES[id];
      if (tile && tile[0]===tile[2] && tile[1]===tile[3])
        return legal.find(m=>m.x===t.x+DX[t.d] && m.y===t.y+DY[t.d] && m.d===(t.d+2)%4) || null;
      return null;
    }
    function clearDragPreview() { mapView.querySelector('.kd-drag-preview')?.remove(); }
    function dragPreview(data,t,verdict) {
      clearDragPreview();
      const svg=mapView.querySelector('.kd-svg');
      if (!svg || !t || !mapFrame) return;
      const x=(Math.min(t.x,t.x+DX[t.d])-mapFrame.x0)*100, y=(Math.min(t.y,t.y+DY[t.d])-mapFrame.y0)*100;
      const w=t.d%2?100:200, h=t.d%2?200:100;
      const g=document.createElementNS('http://www.w3.org/2000/svg','g');
      g.setAttribute('class','kd-drag-preview'); g.setAttribute('pointer-events','none');
      g.innerHTML=pairSvg(data.id,t.d).replace('<svg ', '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" ');
      const border=document.createElementNS('http://www.w3.org/2000/svg','rect');
      for(const [k,v] of Object.entries({x:x+3,y:y+3,width:w-6,height:h-6,rx:7,fill:'none',stroke:verdict.ok?'#fff5a0':'#ff6d65','stroke-width':6})) border.setAttribute(k,v);
      g.append(border); svg.append(g);
    }
    function mapPoint(p) {
      const r=mapView.getBoundingClientRect();
      if (!camera || !BoardDrag.inside(p,r)) return null;
      return {x:p.x-r.left,y:p.y-r.top};
    }
    dragMaster=BoardDrag.mount(root,{
      selector:'[data-kd-drag]', enabled:canDrag, revision:dragRevision, anchor:'center',touchLift:24,controlSelector:'[data-a="rot"]',
      source:node=>{
        const id=Number(node.dataset.kdDrag);
        if (!canDrag() || id!==s.prev[s.step].id) return null;
        return {id,d:ui.opts[ui.k]?.d??dragDir,label:id+'번 타일',oldDir:dragDir,rev:dragRevision()};
      },
      begin:()=>{if(!canDrag())return false;clearTerritoryInfo();const rot=dock.querySelector('[data-a="rot"]');if(rot)rot.disabled=false;return true;},
      presentation:()=>({scale:1.025,tilt:0}),
      ghost:data=>{const g=el('div','');g.style.cssText='width:100%;height:100%';g.innerHTML=pairSvg(data.id,data.d);g.firstElementChild.style.cssText='display:block;width:100%;height:100%';return g;},
      ghostSize:data=>{const z=(camera?.snapshot().scale||.5)*100;return {width:z*(data.d%2?1:2),height:z*(data.d%2?2:1)};},
      target:(p,data)=>{
        const a=mapPoint(p); if(!a) return null;
        const w=camera.screenToWorld(a.x,a.y);
        return {x:Math.round(w.x/100-.5-DX[data.d]/2),y:Math.round(w.y/100-.5-DY[data.d]/2),d:data.d};
      },
      key:t=>t.x+','+t.y+','+t.d,
      validate:(data,t)=>exactMove(t)?true:{ok:false,reason:'타일을 놓을 수 없는 위치'},
      preview:dragPreview,
      transform:(data,key)=>{if(key!=='r')return false;data.d=(data.d+1)%4;dragDir=data.d;return true;},
      targets:data=>myLegal().filter(m=>m.d===data.d||exactMove({x:m.x+DX[m.d],y:m.y+DY[m.d],d:data.d})===m),
      reveal:t=>{if(camera){camera.focus((t.x+.5+DX[t.d]/2)*100,(t.y+.5+DY[t.d]/2)*100);paintCamera();}},
      autoPan:(data,p,dt)=>{
        const a=mapPoint(p);if(!a||!camera)return;
        const c=camera.snapshot(),v=BoardSpace.edgeVelocity(a,c.viewportWidth,c.viewportHeight);
        if(v.x||v.y){camera.pan(v.x*dt,v.y*dt);paintCamera();}
      },
      commit:(data,t)=>{
        const m=exactMove(t);
        if(!m||!canDrag())return false;
        dragDir=m.d;
        selectCell(cellsOf(m)[0],m);
        return true;
      },
      end:(data,res)=>{if(!res.ok&&res.reason!=='stale'&&res.reason!=='destroy'&&data.rev===dragRevision())dragDir=data.oldDir;clearDragPreview();const rot=dock.querySelector('[data-a="rot"]');if(rot)rot.disabled=!!ui.opts[ui.k]&&ui.opts.length<2;}
    });
    let standingTurn=null;
    function draw() {
      if (!s) return;
      const shownTurn=s.over?null:seatNow(s);if(shownTurn!==standingTurn){if(standingTurn!==null&&!speech[standingTurn])ctx.standingAvatars?.set(standingTurn,0);standingTurn=shownTurn;if(shownTurn!==null&&!speech[shownTurn])ctx.standingAvatars?.set(shownTurn,2);}
      // A remote state change or a redraw must never keep a stale pointer session alive.
      dragMaster?.cancel();
      legalKey='';
      const turnKey=dragRevision();
      if (turnKey!==dragTurn) {dragTurn=turnKey;dragDir=0;}
      const turn = s.over ? -1 : seatNow(s), mine = turn === humanSeat && !waiting && !lost, b = s.boards[humanSeat];
      const now = scoreBoard(b, s.size, s.opts);
      q('.kd-round').textContent = s.over ? '게임 종료' : `라운드 ${s.round} / ${s.rounds}`;
      q('.kd-turn-state').textContent=s.over?'정산':mine?'내 차례':waiting?'응답 대기':lost?'연결 끊김':nameOf(turn)+'의 차례';
      q('.kd-turn-state').classList.toggle('active',mine);
      drawSelf(turn);
      q('.kd-deck-n').textContent = `${s.deck.length}장`;
      q('.kd-badges').textContent = [s.opts.mk ? '중앙 왕국' : '', s.opts.harmony ? '조화' : ''].filter(Boolean).join(' · ');
      drawOpps();
      // 타일 줄
      q('.kd-lbl1').textContent = s.prev ? '지금 놓는 줄 (왼쪽부터 차례)' : '첫 줄 고르기';
      q('.kd-lbl1').hidden = !s.prev; prevBox.hidden = !s.prev;
      if (s.prev) prevBox.replaceChildren(...s.prev.map((e, i) => tileEl(e, i, 'prev')));
      q('.kd-lbl2').textContent = s.line ? (s.prev ? '다음 줄 · 여기서 고르기' : `첫 줄 · 고르는 순서: ${s.init.map(nameOf).join(' → ')}`) : '마지막 라운드 — 남은 타일을 놓으면 끝나요';
      nextBox.hidden = !s.line;
      if (s.line) nextBox.replaceChildren(...s.line.map((e, i) => tileEl(e, i, 'next')));
      nextBox.classList.toggle('can', mine && s.phase === 'pick');
      // 내 판
      const legal = myLegal(), W = 2 * s.size - 1;
      let hl = null, ghost = null, after = null;
      if (legal.length) {
        hl = new Set(); legal.forEach(m => cellsOf(m).forEach(i => hl.add(i)));
        const m = ui.opts[ui.k];
        if (m) {
          const id = s.prev[s.step].id, [ta, ca, tb, cb] = TILES[id], cs = cellsOf(m);
          ghost = [{ i: cs[0], k: code(ta, ca, variantOf(id, 0)) }, { i: cs[1], k: code(tb, cb, variantOf(id, 1)) }];
          const b2 = cloneBoard(b); applyPlace(b2, s.size, id, m); after = scoreBoard(b2, s.size, s.opts);
        }
      }
      updateMap(b, boardSvg(b, humanSeat, { play: true, tap: legal.length > 0, hl, ghost, fresh: s.last && s.last.seat === humanSeat && s.last.kind === 'place' ? s.last.cells : null }));
      const scoreNode=q('.kd-mscore');if(ctx.numberMotion)ctx.numberMotion.bind(scoreNode,'kd-my-score',now.total,{tier:'hero',semanticRole:'score-total',size:20,minDigits:3,suffix:'점',animate:false});else scoreNode.textContent=`${now.total}점`;
      q('.kd-mine').classList.toggle('turn', mine);
      // 조작 영역
      dock.replaceChildren();
      dock.className = 'kd-dock' + (mine ? ' mine' : '');
      if (s.over) { dock.append(el('div', 'kd-dmsg', '게임이 끝났어요.')); return; }
      if (lost || waiting) { dock.append(el('div', 'kd-dmsg', lost ? '방장과 연결이 끊겼어요.' : '방장 응답 대기 중…')); return; }
      if (!mine) { dock.append(el('div', 'kd-dmsg', `${nameOf(turn)} ${s.phase === 'pick' ? '타일 고르는 중…' : '타일 놓는 중…'}`)); return; }
      if (s.phase === 'place') {
        const id = s.prev[s.step].id, m = ui.opts[ui.k];
        const pv = el('div', 'kd-hand'); pv.innerHTML = pairSvg(id, m ? m.d : dragDir);
        if (legal.length) {pv.dataset.kdDrag=String(id);pv.tabIndex=0;pv.setAttribute('role','button');pv.setAttribute('aria-label',id+'번 타일 끌어 놓기');}
        const txt = el('div', 'kd-dtxt');
        if (!legal.length) {
          txt.append(el('b', '', '놓을 수 있는 곳이 없어요'), el('small', '', '이 타일은 버려야 합니다.'));
          const bt = el('button', 'kd-go warn', '타일 버리기'); bt.dataset.a = 'discard'; buttonIcon(bt,'icon-warning');
          dock.append(pv, txt, bt); return;
        }
        if (!m) txt.append(el('b', '', '타일을 끌어 놓거나 빛나는 칸을 누르세요'), el('small', '', '배치 미리보기 · 회전 후 놓기로 확정'));
        else {
          const diff = after.total - now.total;
          txt.append(el('b', '', `${diff > 0 ? '+' + diff : diff === 0 ? '+0' : diff}점  →  합계 ${after.total}점`), el('small', '', ui.opts.length > 1 ? `방향 ${ui.k + 1} / ${ui.opts.length} · 회전 후 놓기` : '이 칸은 이 방향만 가능 · 놓기로 확정'));
        }
        const rot = el('button', 'kd-sbtn kd-rot', ctx.ui?.theme?'회전':'⟳ 회전'); rot.dataset.a = 'rot'; buttonIcon(rot,'icon-restart'); rot.disabled = !!m && ui.opts.length < 2;
        const ok = el('button', 'kd-go', '놓기'); ok.dataset.a = 'place'; buttonIcon(ok,'icon-check'); ok.disabled = !m;
        dock.append(pv, txt, rot);if(m)dock.append(ok);
      } else {
        const txt = el('div', 'kd-dtxt');
        if (ui.pick < 0) { txt.append(el('b', '', '다음 줄에서 가져올 타일을 누르세요'), el('small', '', s.deck.length ? '번호가 낮을수록 다음 라운드에 먼저 합니다.' : '마지막 줄입니다. 순서는 상관없어요.')); dock.append(txt); return; }
        const id = s.line[ui.pick].id, ms = placements(b, s.size, id);
        let best = -1; for (const m of ms) { const b2 = cloneBoard(b); applyPlace(b2, s.size, id, m); best = Math.max(best, scoreBoard(b2, s.size, s.opts).total - now.total); }
        const [ta, , tb] = TILES[id];
        const pv = el('div', 'kd-hand'); pv.innerHTML = pairSvg(id, 0);
        txt.append(el('b', '', `${id}번 · ${ta === tb ? TNAME[ta] : TNAME[ta] + ' + ' + TNAME[tb]}`),
          el('small', ms.length ? '' : 'bad', ms.length ? `지금 왕국 기준 최대 +${best}점 · 다음 순서 ${ui.pick + 1}번째` : '⚠ 지금 왕국에는 놓을 자리가 없어요'));
        const ok = el('button', 'kd-go', '이 타일 선택'); ok.dataset.a = 'pick'; buttonIcon(ok,'icon-check');
        dock.append(txt, ok);
      }
    }

    // ----- 진행 -----
    function step(seat, move, reason) {
      if (dead || !s || s.over || seatNow(s) !== seat) return;
      if(seat===humanSeat)clearTerritoryInfo();
      if (guest) {
        if (!waiting && !lost && seat === humanSeat && remoteMoveOK(s, seat, move)) {
          waiting = true;
          if (!net.move(move)) { waiting = false; log('행동을 보내지 못했어요.', 'bad'); }
          draw();
        }
        return;
      }
      const before = quickScores(s), wasLeader = before.indexOf(Math.max(...before));
      const phase = s.phase, id = phase === 'pick' ? s.line[move.i].id : s.prev[s.step].id;
      const srcEl = phase === 'place' ? prevBox.children[s.step] : null, srcR = srcEl && fx.rect(srcEl), srcNode = srcEl && srcEl.cloneNode(true);
      if (srcNode) srcNode.classList.remove('now', 'done');
      const roundBefore = s.round;
      self.applyMove(s, move);
      if (host) net.publish(s);
      ui = { cell: -1, opts: [], k: 0, pick: -1 };
      const after = quickScores(s), gain = after[seat] - before[seat];
      if (phase === 'pick') {
        log(`${nameOf(seat)}: ${id}번 타일 선택${reason === 'block' ? ' · 상대가 노리던 타일을 가로챔(견제)' : reason === 'order' ? ' · 다음 순서를 위해 낮은 번호' : ''}`);
        if (reason === 'block') say(seat, 'block');
      } else if (move.t === 'discard') {
        log(`${nameOf(seat)}: ${id}번 타일을 놓을 곳이 없어 버림`, 'bad');
        say(seat, 'bad');
      } else {
        log(`${nameOf(seat)}: ${id}번 타일 배치 (${gain >= 0 ? '+' : ''}${gain}점 → ${after[seat]}점)`);
        if (gain >= 8) say(seat, 'good');
        const nl = after.indexOf(Math.max(...after));
        if (nl !== wasLeader && nl === seat && !ctx.players[wasLeader].human && before[wasLeader] > 0) say(wasLeader, 'overtaken');
      }
      draw();
      if (phase === 'pick') animPick(seat, move.i);
      else animPlace(seat, srcR, srcNode, gain, move.t === 'discard');
      if (s.round !== roundBefore && s.line) animDeal();
      if (s.over) return finish();
      loop();
    }
    function loop(first) {
      if (guest || dead || !s || s.over || botTimer != null) return;
      const seat = seatNow(s), p = ctx.players[seat];
      if (p.human || remote(seat)) return;
      botTimer = later(() => {
        botTimer = null;
        if (dead || s.over || seatNow(s) !== seat || remote(seat)) return;
        const ch = self.botChoose(s, p.traits, rng, { seat, rivalSeats: p.rivalSeats, allySeats: p.allySeats });
        step(seat, ch.move, ch.reason);
      }, ctx.delay(first ? 2200 : s.phase === 'pick' ? 750 : 950));
    }

    // 손님은 방장 상태로만 화면을 갱신한다. 같은 rev의 재전송은 다시 연출하지 않는다.
    function receiveView(v, rev) {
      if (dead || !v || rev <= lastRev) return;
      const consecutive = rev === lastRev + 1;
      lastRev = rev; waiting = false;
      if (v.setup) {
        setupBox.innerHTML = '<h3>킹도미노 멀티플레이</h3><p class="kd-sub">방장이 게임 규칙을 고르는 중이에요.</p>';
        return;
      }
      const old = s, oldScores = old && quickScores(old);
      const oldTile = old && !old.over && old.phase === 'place' ? prevBox.children[old.step] : null;
      const srcR = oldTile && fx.rect(oldTile), srcNode = oldTile && oldTile.cloneNode(true);
      s = v; humanSeat = net.seat;
      ui = { cell: -1, opts: [], k: 0, pick: -1 };
      if (!old) { startScreen(); if (!s.over) animDeal(); }
      else {
        draw();
        const a = s.last;
        if (a && consecutive) {
          const gain = quickScores(s)[a.seat] - oldScores[a.seat];
          if (a.kind === 'pick') {
            log(`${nameOf(a.seat)}: ${a.id}번 타일 선택`);
            const i = s.line?.findIndex(e => e.id === a.id && e.seat === a.seat) ?? -1;
            if (i >= 0) animPick(a.seat, i);
          } else if (a.kind === 'discard') {
            log(`${nameOf(a.seat)}: ${a.id}번 타일을 놓을 곳이 없어 버림`, 'bad');
            animPlace(a.seat, srcR, srcNode, gain, true);
          } else {
            log(`${nameOf(a.seat)}: ${a.id}번 타일 배치 (${gain >= 0 ? '+' : ''}${gain}점)`);
            animPlace(a.seat, srcR, srcNode, gain, false);
          }
          if (s.round !== old.round && s.line) animDeal();
        }
      }
      if (s.over) finish();
    }
    if (host) offs.push(net.onMove((seat, move) => {
      if (!remote(seat) || !remoteMoveOK(s, seat, move)) return false;
      step(seat, move, 'remote'); return true;
    }), net.on('lost', () => loop()));
    if (guest) offs.push(net.on('view', receiveView),
      net.on('reject', () => { waiting = false; if (s) draw(); }),
      net.on('note', (type, d) => {
        if (s && type === 'say' && d && Number.isInteger(d.seat) && ctx.players[d.seat]) {
          delete speech[d.seat]; say(d.seat, null, String(d.t || '').slice(0, 200));
        }
      }),
      net.on('end', r => { endRes = r; if (s?.over) finish(); }),
      net.on('lost', () => {
        lost = true; waiting = false;
        if (s && !s.over) { log('방장과 연결이 끊겼어요.', 'bad'); draw(); }
        else if (!s) setupBox.textContent = '방장과 연결이 끊겼어요. 나가기를 눌러 주세요.';
      }));

    function kingdomPanel(seat, title) {
      const d = scoreBoard(s.boards[seat], s.size, s.opts), box = el('div', 'kd-kp');
      const hd = el('div', 'kd-kh'); const av = el('span', 'kd-av'); av.style.setProperty('--pc', colorOf(seat)); av.append(ctx.avatar(seat, 'css'));
      const total=el('span','kd-kt',`${d.total}점`);ctx.numberMotion?.bind(total,'kd-view-score-'+seat,d.total,{tier:'hero',semanticRole:'score-total',size:20,minDigits:3,suffix:'점',animate:false});hd.append(av,el('b','',title||`${nameOf(seat)}의 왕국`),total);
      const bd = el('div', 'kd-kb'); bd.innerHTML = boardSvg(s.boards[seat], seat, {});
      const list = el('div', 'kd-kl');
      d.terrs.filter(t => t.pts > 0).forEach(t => { const r = el('div', 'kd-kr'); r.innerHTML = `<svg viewBox="0 0 100 100"><use href="#kd-c${t.t}0" width="100" height="100"/></svg><span>${TNAME[t.t]} ${t.size}칸 × 왕관 ${t.crowns}</span><b>${t.pts}</b>`; list.append(r); });
      const zero = d.terrs.filter(t => t.pts === 0).reduce((a, t) => a + t.size, 0);
      if (zero) list.append(el('div', 'kd-kr dim', `왕관 없는 땅 ${zero}칸 = 0점`));
      if (s.opts.mk) list.append(el('div', 'kd-kr' + (d.mk ? '' : ' dim'), `중앙 왕국 ${d.mk ? '+10' : (d.centered ? '(아직 가능)' : '실패')}`));
      if (s.opts.harmony) list.append(el('div', 'kd-kr' + (d.harmony ? '' : ' dim'), `조화 ${d.harmony ? '+5' : (s.boards[seat].disc ? '실패 (타일 버림)' : s.over ? '실패 (빈 칸 있음)' : '(아직 가능)')}`));
      if (s.boards[seat].disc) list.append(el('div', 'kd-kr dim', `버린 타일 ${s.boards[seat].disc}장`));
      box.append(hd, bd, list);
      return box;
    }
    function openOv(...nodes) { const sh = el('div', 'kd-sheet'); sh.append(...nodes); ov.replaceChildren(sh); ov.hidden = false; }
    function showKingdom(seat) {
      const close = el('button', 'kd-go', '닫기'); close.dataset.a = 'close'; buttonIcon(close,'icon-close');
      openOv(kingdomPanel(seat, seat === humanSeat ? '내 왕국' : null), close);
    }
    let stopKingdomCut=null;
    async function kingdomCut(res){
      if(dead||!fx.on||fx.level<2||fxPrefs.cutscene==='off'||document.hidden||!Element.prototype.animate)return false;
      const seat=humanSeat,b=s.boards[seat],d=scoreBoard(b,s.size,s.opts),v=viewOf(b,false),W=2*s.size-1;
      const overlay=el('div','kd-final-cut'),stage=el('div','kd-final-stage'),heading=el('h2','','왕국 완성!'),map=el('div','kd-final-map'),caption=el('div','kd-final-caption','영토 점수 계산'),counter=el('div','kd-final-counter'),winner=el('div','kd-final-winner');
      map.innerHTML=boardSvg(b,seat,{});const svg=map.querySelector('svg'),ns='http://www.w3.org/2000/svg',hi=document.createElementNS(ns,'g');hi.setAttribute('class','kd-final-highlight');svg.append(hi);
      const score=val=>{counter.replaceChildren(ctx.numbers?.render?.(String(val),{tier:'hero',image:true,effect:true,size:56,semanticRole:'delta'})||el('span','',String(val)),el('small','','점'));};
      score(0);stage.append(heading,map,caption,counter,winner);overlay.append(stage);overlay.setAttribute('aria-hidden','true');(document.fullscreenElement||document.body).append(overlay);
      const remove=fx.ownPortal?.(overlay),anims=[],clock=[];let stopped=false,resolve;
      const done=new Promise(r=>resolve=r);
      const cleanup=()=>{if(stopped)return;stopped=true;clock.forEach(clearTimeout);for(const a of anims)try{a.cancel()}catch{};remove?.();overlay.remove();document.removeEventListener('visibilitychange',hidden);document.removeEventListener('keydown',key);if(stopKingdomCut===cleanup)stopKingdomCut=null;resolve(true);};
      const hidden=()=>{if(document.hidden)cleanup()},key=e=>{if(e.key==='Escape')cleanup()};stopKingdomCut=cleanup;overlay.addEventListener('pointerdown',e=>{e.stopPropagation();cleanup()},{once:true});document.addEventListener('visibilitychange',hidden);document.addEventListener('keydown',key);
      const animate=(node,frames,ms)=>{const a=node.animate(frames,{duration:ms,fill:'both',easing:'ease-out'});anims.push(a);return a;};
      const at=(ms,fn)=>clock.push(setTimeout(()=>{if(!stopped&&!dead)fn();},ms));
      const steps=d.terrs.filter(t=>t.pts>0).map(t=>({label:TNAME[t.t]+' '+t.size+'칸 × 왕관 '+t.crowns,pts:t.pts,cells:t.cells}));
      const castle=(s.size-1)*W+s.size-1;
      if(d.mk)steps.push({label:'중앙 왕국 달성!',pts:d.mk,cells:[castle]});
      if(d.harmony)steps.push({label:'조화 달성!',pts:d.harmony,cells:b.g.flatMap((k,i)=>k?[i]:[])});
      const gap=Math.max(230,Math.min(520,2800/Math.max(1,steps.length)))/(fx.speed||1),end=600+steps.length*gap,ms=end+1250;
      animate(overlay,[{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.95},{opacity:0}],ms);
      animate(map,[{transform:'scale(.76)',opacity:0},{transform:'scale(1.02)',opacity:1,offset:.65},{transform:'scale(1)',opacity:1}],530);
      let running=0;
      steps.forEach((t,i)=>at(550+i*gap,()=>{
        hi.replaceChildren();for(const cell of t.cells){const x=cell%W-v.x0,y=Math.floor(cell/W)-v.y0;if(x<0||y<0||x>=v.cols||y>=v.rows)continue;const r=document.createElementNS(ns,'rect');r.setAttribute('x',x*100+3);r.setAttribute('y',y*100+3);r.setAttribute('width','94');r.setAttribute('height','94');r.setAttribute('rx','8');hi.append(r);}
        running+=t.pts;caption.textContent=t.label+'  +'+t.pts+'점';score(running);animate(counter,[{transform:'scale(.86)'},{transform:'scale(1.13)',offset:.45},{transform:'scale(1)'}],Math.min(gap,270));
      }));
      at(end,()=>{hi.replaceChildren();caption.textContent='최종 점수';score(d.total);const win=res.ranking.find(r=>r.seat===seat)?.rank===1;winner.textContent=win?'승리!':nameOf(res.ranking[0].seat)+' 승리 · '+res.ranking[0].score+'점';stage.classList.add('kd-final-reveal');fx.sfx?.(win?'win.sting':'res.loss');animate(counter,[{transform:'scale(.85)'},{transform:'scale(1.18)',offset:.35},{transform:'scale(1)'}],450);});
      at(ms,cleanup);return done;
    }
    function finish() {
      if (finished) return; finished = true;
      const res = guest && endRes ? endRes : self.result(s), best = res.ranking[0].score, last = res.ranking[res.ranking.length - 1];
      ctx.standingAvatars?.finish(res);
      if (host) net.end(res);
      res.ranking.forEach(r => { if (guest || ctx.players[r.seat].human || ctx.players[r.seat].remote) return; if (r.rank === 1) say(r.seat, 'win'); else if (r.seat === last.seat) say(r.seat, 'lose'); });
      log(res.ranking[0].seat === humanSeat ? `당신의 승리! ${best}점` : `${nameOf(res.ranking[0].seat)} 승리 · ${best}점`);
      const revealResult=()=>{if(dead)return;
        const title = el('h3', 'kd-ft', res.ranking.find(r => r.seat === humanSeat).rank === 1 ? '왕국 완성 — 승리!' : '왕국 완성');
        const rows = res.ranking.map(r => { const w = el('div', 'kd-fr' + (r.rank === 1 ? ' first' : '')); w.append(el('i', '', `${r.rank}위`), kingdomPanel(r.seat, r.seat === humanSeat ? '내 왕국' : null)); return w; });
        const done = el('button', 'kd-go kd-finish', guest ? '마치기' : '기록 저장하고 마치기'); done.dataset.a = 'finish'; buttonIcon(done,'icon-check');
        const resultGrid=el('div','kd-result-grid');resultGrid.append(...rows);
        openOv(title, resultGrid, done);
        ov._res = res;
      };
      later(()=>{Promise.resolve(kingdomCut(res)).catch(()=>false).then(shown=>{if(dead)return;if(shown)revealResult();else{const won=res.ranking.find(r=>r.seat===humanSeat).rank===1;Promise.resolve(fx.play(won?'win':'lose',{el:seatBox(humanSeat),board:root,text:won?'왕국 완성!':'왕국 완성',sub:'최종 정산'})).catch(()=>{}).then(revealResult);}});},ctx.delay(500));
    }

    // ----- 입력 -----
    function selectCell(i, preferred = null) {
      if (!s || s.over) return;
      const legal = myLegal(); if (!legal.length) return;
      if (!preferred && i === ui.cell && ui.opts.length) { ui.k = (ui.k + 1) % ui.opts.length; return draw(); }
      const b = s.boards[humanSeat], id = s.prev[s.step].id, base = scoreBoard(b, s.size, s.opts).total;
      const here = legal.filter(m => cellsOf(m).includes(i)).map(m => { const b2 = cloneBoard(b); applyPlace(b2, s.size, id, m); return { m, v: scoreBoard(b2, s.size, s.opts).total - base }; });
      if (!here.length) return;
      here.sort((a, c) => c.v - a.v);                  // 점수가 가장 좋은 방향부터 보여 준다
      ui.cell = i; ui.opts = here.map(h => h.m);
      ui.k = preferred ? Math.max(0,ui.opts.findIndex(m=>m.x===preferred.x&&m.y===preferred.y&&m.d===preferred.d)) : 0;
      draw();
    }
    // Programmatic/keyboard activation only. Pointer taps are owned by BoardSpace.
    mapView.onclick = e => {
      if (e.detail!==0) return;
      const t=e.target.closest('[data-i]');if(t)territoryTap(+t.dataset.i);
    };
    nextBox.onclick = e => {
      const t = e.target.closest('.kd-tile.free'); if (!t || !s || s.over || waiting || lost || seatNow(s) !== humanSeat || s.phase !== 'pick') return;
      const i = +t.dataset.i;
      if (ui.pick === i) return step(humanSeat, { t: 'pick', i }, 'human');     // 같은 타일을 한 번 더 누르면 확정
      ui.pick = i; draw();
    };
    let dragRotateAt=-Infinity;
    dock.addEventListener('pointerdown',e=>{const a=e.target.closest('[data-a="rot"]');if(!a||!dragMaster?.dragging||e.pointerType!=='touch')return;e.preventDefault();e.stopPropagation();if(dragMaster.transform('r'))dragRotateAt=performance.now();});
    dock.onclick = e => {
      const a = e.target.closest('[data-a]'); if (!a || a.disabled || !s || s.over || waiting || lost || seatNow(s) !== humanSeat) return;
      const k = a.dataset.a;
      if(k==='rot'&&performance.now()-dragRotateAt<400)return;
      if(k==='rot'&&dragMaster?.dragging){dragMaster.transform('r');return;}
      if (k === 'rot' && myLegal().length) { if (ui.opts.length>1) ui.k=(ui.k+1)%ui.opts.length; else if (!ui.opts.length) dragDir=(dragDir+1)%4; draw(); }
      else if (k === 'place' && ui.opts[ui.k]) step(humanSeat, ui.opts[ui.k], 'human');
      else if (k === 'discard') step(humanSeat, { t: 'discard' }, 'human');
      else if (k === 'pick' && ui.pick >= 0) step(humanSeat, { t: 'pick', i: ui.pick }, 'human');
    };
    oppBox.onclick = e => { const c = e.target.closest('.kd-opp'); if (c && s) showKingdom(+c.dataset.seat); };
    q('[data-a=detail]').onclick = () => { if (s) showKingdom(humanSeat); };
    ov.onclick = e => {
      const a = e.target.closest('[data-a]');
      if (a && a.dataset.a === 'finish') { a.disabled = true; ov.hidden = true; ctx.finish(ov._res); }   // 결과창(앨범)이 위에 뜨도록 내 화면은 닫는다
      else if ((a && a.dataset.a === 'close') || (e.target === ov && !finished)) { ov.hidden = true; ov.replaceChildren(); }
    };

    if (guest) {
      if (lost) setupBox.textContent = '방장과 연결이 끊겼어요. 나가기를 눌러 주세요.';
      else receiveView(net.view, net.rev);
    } else {
      drawSetup();
      // 손님 연결의 첫 화면 제한 시간 전에 규칙 선택 대기 상태부터 보낸다.
      if (host) net.publish({ setup: true, n });
    }
    const cardUi=attachCardUiPreset(root,'kingdomino',{defaultPreset:2,css:KD_FRAMELESS_CSS+KD_GLASS_SEATS_CSS});
    return { destroy() { dead = true; cardUi.dispose(); stopKingdomCut?.(); fx.releaseScope?.(); dragMaster?.destroy(); gestures.destroy(); mapResize.disconnect(); offs.forEach(f => { try { f(); } catch {} }); timers.forEach(clearTimeout); timers.clear(); container.querySelectorAll('.fx-layer').forEach(x => x.remove()); } };
  }
};
export default game;

// ---------- 그림: 지형 6종 × 3가지 + 성 + 왕관 (전부 직접 그린 SVG) ----------
function crownPath(x, y, k = 1) { return `<path transform="translate(${x},${y}) scale(${k})" d="M0 15L-1 3L4.5 8L9 0L13.5 8L19 3L18 15Z" fill="#ffd34d" stroke="#6b4400" stroke-width="1.3" stroke-linejoin="round"/>`; }
function crownG(c, x, y) {
  if (!c) return '';
  let o = `<g transform="translate(${x + 6},${y + 6})"><rect width="${10 + c * 25}" height="30" rx="9" fill="#1d1508" opacity=".8"/>`;
  for (let k = 0; k < c; k++) o += crownPath(8 + k * 25, 7, 1.15);
  return o + '</g>';
}
const stalk = (x, y, h) => `<path d="M${x} ${y}v-${h}" stroke="#8a5a10" stroke-width="2.2"/><path d="M${x} ${y - h}l-5-7M${x} ${y - h}l5-7M${x} ${y - h + 7}l-5-7M${x} ${y - h + 7}l5-7M${x} ${y - h + 14}l-5-7M${x} ${y - h + 14}l5-7M${x} ${y - h}v-8" stroke="#fff1a8" stroke-width="3.6" stroke-linecap="round"/>`;
const furrows = `<path d="M-5 30q30-12 55 0t55 0M-5 55q30-12 55 0t55 0M-5 80q30-12 55 0t55 0" fill="none" stroke="#b9860f" stroke-width="2" opacity=".55"/>`;
const pine = (x, y, k, f) => `<path d="M${x - 2.5 * k} ${y}h${5 * k}v${-7 * k}h${-5 * k}z" fill="#5a3a1c"/><path d="M${x} ${y - 38 * k}l${11 * k} ${15 * k}h${-5 * k}l${8 * k} ${11 * k}h${-5 * k}l${8 * k} ${9 * k}h${-34 * k}l${8 * k} ${-9 * k}h${-5 * k}l${8 * k} ${-11 * k}h${-5 * k}z" fill="${f}" stroke="#12331b" stroke-width="1.5" stroke-linejoin="round"/>`;
const oak = (x, y, k, f) => `<path d="M${x - 2.5 * k} ${y}h${5 * k}v${-14 * k}h${-5 * k}z" fill="#5a3a1c"/><g fill="${f}" stroke="#12331b" stroke-width="1.5"><circle cx="${x - 8 * k}" cy="${y - 18 * k}" r="${9 * k}"/><circle cx="${x + 8 * k}" cy="${y - 18 * k}" r="${9 * k}"/><circle cx="${x}" cy="${y - 27 * k}" r="${11 * k}"/></g>`;
const wave = (x, y) => `<path d="M${x} ${y}q5-6 10 0t10 0t10 0" fill="none" stroke="#d6efff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>`;
const tuft = (x, y) => `<path d="M${x} ${y}l-4-9M${x} ${y}v-11M${x} ${y}l4-9" stroke="#3c7d24" stroke-width="2.2" stroke-linecap="round"/>`;
const flower = (x, y, f) => `<g fill="${f}"><circle cx="${x - 3.2}" cy="${y}" r="3"/><circle cx="${x + 3.2}" cy="${y}" r="3"/><circle cx="${x}" cy="${y - 3.2}" r="3"/><circle cx="${x}" cy="${y + 3.2}" r="3"/></g><circle cx="${x}" cy="${y}" r="2" fill="#ffcf3a"/>`;
const sheep = (x, y) => `<path d="M${x - 6} ${y + 6}v7M${x + 6} ${y + 6}v7" stroke="#2b2b2b" stroke-width="2.4"/><ellipse cx="${x}" cy="${y}" rx="12" ry="8.5" fill="#fbfbf4" stroke="#55604a" stroke-width="1.4"/><circle cx="${x + 12}" cy="${y - 3}" r="5" fill="#2b2b2b"/>`;
const reed = (x, y, h) => `<path d="M${x} ${y}v-${h}" stroke="#3b4a22" stroke-width="2.2"/><rect x="${x - 3}" y="${y - h - 4}" width="6" height="15" rx="3" fill="#4b2a12"/><path d="M${x} ${y}q7-10 10-20" fill="none" stroke="#56682f" stroke-width="2.2" stroke-linecap="round"/>`;
const puddle = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#3b5650" stroke="#a9b48a" stroke-width="1.5" opacity=".95"/><path d="M${x - rx * 0.5} ${y - ry * 0.2}h${rx * 0.6}" stroke="#9fc3b4" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`;
const peak = (x, y, w, h, f) => `<path d="M${x} ${y}l${w / 2} ${-h}l${w / 2} ${h}z" fill="${f}" stroke="#221d28" stroke-width="1.6" stroke-linejoin="round"/><path d="M${x + w / 2} ${y - h}l${w * 0.15} ${h * 0.3}l${-w * 0.1} ${-h * 0.06}l${-w * 0.07} ${h * 0.1}l${-w * 0.13} ${-h * 0.04}z" fill="#f4f2f7"/>`;
const adit = (x, y) => `<path d="M${x - 13} ${y}v-17a13 13 0 0 1 26 0v17z" fill="#15111a"/><path d="M${x - 15} ${y}v-20M${x + 15} ${y}v-20M${x - 18} ${y - 21}h36" stroke="#b47a32" stroke-width="4.5" stroke-linecap="round"/>`;
const gem = (x, y, f) => `<path d="M${x} ${y - 9}l6 6l-6 9l-6-9z" fill="${f}" stroke="#1a1620" stroke-width="1.2"/><path d="M${x - 6} ${y - 3}h12" stroke="#ffffffaa" stroke-width="1"/>`;
const BGC = { 1: ['#f3cb52', '#dca824'], 2: ['#42884c', '#255a30'], 3: ['#5cb0ea', '#2c74bb'], 4: ['#acdc70', '#7cbd4b'], 5: ['#8f8659', '#5d5839'], 6: ['#746c7c', '#423c4a'] };
const ART = {
  1: [
    furrows + stalk(18, 44, 22) + stalk(40, 62, 26) + stalk(62, 46, 22) + stalk(82, 70, 26) + stalk(22, 92, 24) + stalk(58, 94, 22),
    furrows + `<g stroke="#8a5a10" stroke-width="1.8"><path d="M12 66q16-46 32 0z" fill="#f8de7c"/><path d="M52 88q18-52 36 0z" fill="#f8de7c"/><path d="M17 56h22M20 47h16M58 76h24M61 66h18M65 56h10" fill="none" opacity=".7"/></g>` + stalk(74, 40, 20) + stalk(28, 94, 20),
    furrows + `<path d="M44 86l4-40h14l4 40z" fill="#f6efe0" stroke="#5a4320" stroke-width="2"/><path d="M45 47l10-13l10 13z" fill="#b5452c" stroke="#5a2414" stroke-width="1.6"/><rect x="52" y="70" width="7" height="16" fill="#5a4320"/><g transform="rotate(20 55 42)" stroke="#5a4320" stroke-width="1.4" fill="#fff8e6"><rect x="53" y="12" width="5" height="28"/><rect x="53" y="44" width="5" height="28"/><rect x="25" y="40" width="28" height="5"/><rect x="57" y="40" width="28" height="5"/></g><circle cx="55" cy="42" r="3" fill="#5a4320"/>` + stalk(18, 90, 22) + stalk(86, 92, 22)
  ],
  2: [
    pine(26, 52, 0.8, '#2f6e3a') + pine(72, 48, 0.75, '#2f6e3a') + pine(48, 92, 1.15, '#3c8a48') + pine(84, 94, 0.7, '#357b40') + pine(14, 94, 0.7, '#357b40'),
    oak(28, 50, 0.9, '#3f8f4a') + oak(74, 54, 0.85, '#357b40') + oak(50, 94, 1.15, '#4a9d55') + `<circle cx="16" cy="84" r="3" fill="#d8402f"/><circle cx="86" cy="86" r="3" fill="#d8402f"/>`,
    pine(22, 60, 0.95, '#2f6e3a') + oak(68, 50, 0.85, '#4a9d55') + pine(80, 94, 0.95, '#3c8a48') + oak(36, 96, 0.8, '#3f8f4a') + `<path d="M54 90v-6" stroke="#f1e6cf" stroke-width="3"/><path d="M48 84a6 5 0 0 1 12 0z" fill="#d8402f" stroke="#6e1a12" stroke-width="1"/>`
  ],
  3: [
    wave(8, 20) + wave(56, 34) + wave(6, 84) + wave(58, 90) + `<path d="M32 64h36l-7 11h-22z" fill="#8a4f24" stroke="#3c2110" stroke-width="1.8"/><path d="M50 64v-34" stroke="#3c2110" stroke-width="2.4"/><path d="M53 32l19 26h-19z" fill="#fff8ea" stroke="#3c2110" stroke-width="1.6"/><path d="M47 38l-13 20h13z" fill="#f1d9b0" stroke="#3c2110" stroke-width="1.6"/>`,
    wave(52, 18) + wave(6, 40) + wave(54, 86) + `<g stroke="#1f5b2a" stroke-width="1.5"><path d="M24 76a13 9 0 1 0 1-.2l-1 8z" fill="#58b05c"/><path d="M70 58a11 8 0 1 0 1-.2l-1 7z" fill="#6cc06e"/></g><circle cx="30" cy="74" r="4" fill="#ffd1e6" stroke="#b9507f" stroke-width="1.2"/><path d="M22 22q12-10 22 0q-10 10-22 0zM44 22l9-7v14z" fill="#ff9a3c" stroke="#8a4208" stroke-width="1.5" stroke-linejoin="round"/><circle cx="28" cy="20.500" r="1.6" fill="#201204"/>`,
    wave(6, 18) + wave(56, 26) + wave(8, 90) + `<ellipse cx="54" cy="68" rx="30" ry="12" fill="#e9d59a" stroke="#8a7440" stroke-width="1.6"/><path d="M38 64q8-22 26-10q12 8 6 12z" fill="#9aa0a8" stroke="#3d4148" stroke-width="1.6"/><path d="M34 66v-16M30 66v-11" stroke="#2f6a2a" stroke-width="2.4" stroke-linecap="round"/><circle cx="78" cy="46" r="6" fill="none" stroke="#d6efff" stroke-width="1.6" opacity=".7"/>`
  ],
  4: [
    tuft(16, 32) + tuft(72, 24) + tuft(44, 62) + tuft(88, 70) + tuft(14, 86) + flower(36, 28, '#ffffff') + flower(70, 52, '#ff8fb5') + flower(26, 60, '#ffe36b') + flower(60, 86, '#ffffff'),
    tuft(14, 30) + tuft(84, 34) + tuft(50, 92) + sheep(34, 44) + sheep(64, 72) + flower(84, 88, '#ffffff') + flower(14, 74, '#ff8fb5'),
    tuft(18, 88) + tuft(80, 84) + `<g stroke="#5a3a1c" stroke-width="4" stroke-linecap="round"><path d="M12 62v-26M38 62v-26M64 62v-26M90 62v-26"/><path d="M6 44h90M6 54h90" stroke-width="3.4" stroke="#8a5d30"/></g>` + flower(30, 80, '#ffe36b') + flower(58, 84, '#ffffff') + flower(76, 22, '#ff8fb5') + tuft(24, 22)
  ],
  5: [
    puddle(34, 74, 24, 10) + puddle(74, 34, 16, 7) + reed(20, 52, 26) + reed(34, 46, 30) + reed(78, 86, 26) + reed(64, 90, 20),
    puddle(28, 82, 20, 8) + puddle(76, 74, 14, 6) + `<path d="M52 84q-3-26 0-52M52 58l-16-16M52 48l15-18M40 46l-4-12M62 36l10-2" fill="none" stroke="#2f2519" stroke-width="4" stroke-linecap="round"/><g fill="#fff" opacity=".22"><ellipse cx="26" cy="30" rx="22" ry="6"/><ellipse cx="72" cy="52" rx="22" ry="5"/></g>`,
    puddle(52, 54, 34, 15) + reed(14, 40, 22) + reed(88, 90, 24) + `<g fill="none" stroke="#c8d6b0" stroke-width="1.5"><circle cx="44" cy="52" r="4"/><circle cx="60" cy="58" r="2.6"/><circle cx="56" cy="46" r="2"/></g><path d="M22 84a7 5 0 0 1 14 0z" fill="#5f9a3a" stroke="#21381a" stroke-width="1.4"/><circle cx="25.500" cy="78" r="2.4" fill="#5f9a3a" stroke="#21381a"/><circle cx="32.500" cy="78" r="2.4" fill="#5f9a3a" stroke="#21381a"/>`
  ],
  6: [
    peak(2, 62, 46, 44, '#8f8898') + peak(40, 62, 58, 54, '#a39cab') + `<path d="M0 62h100v38h-100z" fill="#2d2833" opacity=".45"/>` + adit(50, 92) + gem(84, 86, '#5fe0ff'),
    peak(30, 44, 66, 38, '#8f8898') + adit(28, 78) + `<path d="M52 72h34l-4 14h-26z" fill="#7a4a22" stroke="#2b190a" stroke-width="1.8"/><circle cx="60" cy="89" r="4.5" fill="#2b2b2b"/><circle cx="79" cy="89" r="4.5" fill="#2b2b2b"/><g fill="#ffd34d" stroke="#8a5a00" stroke-width="1"><circle cx="60" cy="69" r="4.5"/><circle cx="70" cy="66" r="5"/><circle cx="79" cy="69" r="4.5"/></g>`,
    `<g fill="#8f8898" stroke="#221d28" stroke-width="1.6"><path d="M8 88l12-22l16 6l8 16z"/><path d="M52 90l10-30l20 4l10 26z"/><path d="M30 44l14-18l18 10l-6 16z"/></g>` + gem(26, 58, '#c78bff') + gem(72, 50, '#5fe0ff') + gem(46, 82, '#ffd34d') + `<path d="M74 20l-22 22" stroke="#8a5d30" stroke-width="4" stroke-linecap="round"/><path d="M64 14q14 0 18 14" fill="none" stroke="#cfd3da" stroke-width="4.5" stroke-linecap="round"/>`
  ]
};
const DEFS = (() => {
  let o = '<svg class="kd-defs" width="0" height="0" aria-hidden="true"><defs>';
  for (let t = 1; t <= 6; t++) {
    o += `<linearGradient id="kd-g${t}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BGC[t][0]}"/><stop offset="1" stop-color="${BGC[t][1]}"/></linearGradient>`;
    for (let v = 0; v < 3; v++) o += `<symbol id="kd-c${t}${v}" viewBox="0 0 100 100"><rect width="100" height="100" fill="url(#kd-g${t})"/>${ART[t][v]}</symbol>`;
  }
  o += `<symbol id="kd-castle" viewBox="0 0 100 100"><rect width="100" height="100" fill="#d9d1bd"/><g fill="none" stroke="#b9b09a" stroke-width="2"><path d="M0 25h100M0 50h100M0 75h100M25 0v25M70 0v25M50 25v25M15 50v25M80 50v25M40 75v25"/></g>
    <g stroke="#3a3024" stroke-width="2.2" stroke-linejoin="round"><path d="M18 86v-40h-3v-9h6v4h5v-4h6v4h5v-4h6v9h-3v40z" fill="#f2ede0"/><path d="M60 86v-40h-3v-9h6v4h5v-4h6v4h5v-4h6v9h-3v40z" fill="#f2ede0"/><path d="M34 86v-30h32v30z" fill="#e6dfcd"/><path d="M43 86v-14a7 7 0 0 1 14 0v14z" fill="#5a3a1c"/><path d="M50 56v-34" /><path d="M50 22l20 7l-20 7z" fill="currentColor"/><path d="M24 58h7v9h-7zM69 58h7v9h-7z" fill="currentColor"/></g></symbol>`;
  return o + '</defs></svg>';
})();

// 이 게임 화면에서만 쓰는 스타일 (.g-kd 안으로 가둠)
const CSS = `
.g-kd{position:relative;padding:10px 8px 12px;border-radius:18px;color:#f5eeda;font-family:var(--fk);
 background:radial-gradient(90% 50% at 50% 0%,#ffffff1c,transparent 70%),repeating-linear-gradient(135deg,#ffffff06 0 2px,#0000 2px 5px),radial-gradient(120% 90% at 50% 30%,var(--tb),var(--tb2));
 box-shadow:inset 0 0 0 3px #4a3418,inset 0 0 0 5px #9a7436,inset 0 0 60px #0009,0 10px 24px #0006}
.g-kd *{box-sizing:border-box}
.g-kd [hidden]{display:none!important}
.g-kd button{font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.g-kd .kd-defs{position:absolute}
.g-kd .kd-setup{padding:18px 12px 14px;text-align:center}
.g-kd .kd-crest svg,.g-kd .kd-crest{height:54px}
.g-kd .kd-crest{display:flex;justify-content:center}
.g-kd .kd-setup h3{font-family:var(--fd);font-size:34px;margin:6px 0 2px;letter-spacing:.04em;color:#ffe9a8}
.g-kd .kd-sub{margin:0 0 16px;font-size:13px;color:#d9d2bb}
.g-kd .kd-seg{display:flex;gap:8px;margin-bottom:14px}
.g-kd .kd-seg button,.g-kd .kd-opt{flex:1;border:1.5px solid #ffffff33;background:#00000038;color:#f5eeda;border-radius:12px;padding:10px 8px;text-align:left}
.g-kd .kd-seg button{text-align:center}
.g-kd .kd-seg b,.g-kd .kd-opt b{display:block;font-size:15px}
.g-kd .kd-seg small,.g-kd .kd-opt small{display:block;font-size:11.5px;color:#cfc8b0;margin-top:3px;line-height:1.35}
.g-kd .kd-seg button.on,.g-kd .kd-opt.on{border-color:var(--acc);background:#e3b34126;box-shadow:0 0 0 1px var(--acc)}
.g-kd .kd-optl{font-family:var(--fd);font-size:13px;letter-spacing:.14em;color:#d9c98c;text-align:left;margin:4px 4px 6px}
.g-kd .kd-opt{display:flex;gap:10px;align-items:center;width:100%;margin-bottom:8px}
.g-kd .kd-opt i{flex:none;width:22px;height:22px;border-radius:6px;border:2px solid #ffffff66;background:#0004}
.g-kd .kd-opt.on i{background:var(--acc);border-color:var(--acc);box-shadow:inset 0 0 0 3px #2a2010}
.g-kd .kd-go{border:0;border-radius:12px;padding:12px 16px;font-weight:800;font-size:15px;color:#2a2010;background:linear-gradient(#ffe08a,#e3b341);box-shadow:0 3px 0 #8a6414,0 6px 12px #0006}
.g-kd .kd-go:active{transform:translateY(2px);box-shadow:0 1px 0 #8a6414}
.g-kd .kd-go:disabled{filter:grayscale(.8);opacity:.5;box-shadow:none}
.g-kd .kd-go.warn{background:linear-gradient(#ffb3a0,#e0664a);box-shadow:0 3px 0 #7c2a16,0 6px 12px #0006}
.g-kd .kd-start{width:100%;margin-top:10px;font-size:17px;padding:14px}
.g-kd .kd-sbtn{border:1px solid #ffffff44;background:#0000004d;color:#f5eeda;border-radius:10px;padding:7px 10px;font-size:12.5px;font-weight:700}
.g-kd .kd-sbtn:disabled{opacity:.35}
.g-kd .kd-top{display:flex;justify-content:space-between;gap:8px;font-family:var(--fd);font-size:13px;letter-spacing:.06em;color:#e8dcb8;margin:0 6px 8px}
.g-kd .kd-badges{color:#ffe08a}
.g-kd .kd-opps{display:grid;gap:6px;margin-bottom:8px}
.g-kd .kd-opps.n1{grid-template-columns:1fr}.g-kd .kd-opps.n2{grid-template-columns:1fr 1fr}.g-kd .kd-opps.n3{grid-template-columns:1fr 1fr 1fr}
.g-kd .kd-opp{position:relative;background:#00000042;border:1.5px solid #ffffff22;border-radius:12px;padding:6px;cursor:pointer;min-width:0}
.g-kd .kd-opps.n1 .kd-opp{display:flex;gap:10px;align-items:center}
.g-kd .kd-opps.n1 .kd-oh{flex:1;flex-direction:column;align-items:flex-start;gap:6px}
.g-kd .kd-opps.n1 .kd-mini{width:132px;flex:none}
.g-kd .kd-opps.n1 .kd-av{width:44px;height:44px}
.g-kd .kd-opp.turn{border-color:var(--acc);box-shadow:0 0 0 1.5px var(--acc),0 0 14px #ffd96a55}
.g-kd .kd-oh{display:flex;gap:6px;align-items:center;margin-bottom:5px;min-width:0}
.g-kd .kd-av{flex:none;width:30px;height:30px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 2.5px var(--pc,#888),0 1px 3px #000a;display:block;background:#333}
.g-kd .kd-av>*,.g-kd .kd-own>*{width:100%!important;height:100%!important;display:grid;place-items:center;font-size:12px;border-radius:50%;object-fit:cover}
.g-kd .kd-oi{min-width:0;line-height:1.15}
.g-kd .kd-oi b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g-kd .kd-oi span{font-family:var(--fd);font-size:15px;color:#ffe08a;font-weight:700}
.g-kd .kd-mini{background:#e9dfc4;border-radius:6px;padding:2px;line-height:0}
.g-kd .kd-svg{display:block;width:100%;height:auto;margin:0 auto}
.g-kd .kd-slot{fill:#00000012;stroke:#0000001f;stroke-width:2}
.g-kd .kd-slot.off{fill:#00000030;stroke:none}
.g-kd .kd-edge{fill:none;stroke:#1d1508;stroke-width:5;stroke-linecap:round}
.g-kd .kd-hl{fill:#fff6a833;stroke:#fff3a0;stroke-width:5;stroke-dasharray:14 9;animation:kdpulse 1.3s ease-in-out infinite}
@keyframes kdpulse{50%{fill:#fff6a866;stroke:#ffd84a}}
.g-kd .kd-ghost{opacity:.9}
.g-kd .kd-gr{fill:none;stroke:#fff;stroke-width:7;filter:drop-shadow(0 0 6px #ffe36b)}
.g-kd .kd-new{animation:kddrop .45s ease-out}
@keyframes kddrop{from{opacity:0;transform:translateY(-14px)}to{opacity:1;transform:none}}
.g-kd .kd-say{position:absolute;left:0;right:0;top:calc(100% - 6px);z-index:8;background:#fbf6e6;color:#2a2016;border-radius:10px;padding:6px 9px;font-size:12.5px;line-height:1.4;box-shadow:0 4px 12px #000a;cursor:pointer}
.g-kd .kd-say:after{content:"";position:absolute;left:18px;top:-6px;border:6px solid transparent;border-bottom-color:#fbf6e6;border-top:0}
.g-kd .kd-say.pop{animation:kdpop .18s ease-out}
@keyframes kdpop{from{transform:translateY(-5px) scale(.96);opacity:0}to{transform:none;opacity:1}}
.g-kd .kd-draft{background:#0000003a;border-radius:12px;padding:6px 6px 7px;margin-bottom:8px}
.g-kd .kd-lbl{font-size:11.5px;color:#d9d2bb;margin:1px 3px 4px}
.g-kd .kd-line{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
.g-kd .kd-prev{margin-bottom:13px}
.g-kd .kd-next{margin-bottom:5px}
.g-kd .kd-tile{position:relative;border-radius:6px;line-height:0;box-shadow:0 2px 5px #0008;transition:transform .12s}
.g-kd .kd-tile svg{display:block;width:100%;height:auto;border-radius:5px}
.g-kd .kd-num{position:absolute;right:3px;bottom:3px;min-width:18px;padding:0 3px;height:15px;line-height:15px;text-align:center;font-family:var(--fd);font-weight:700;font-size:12px;border-radius:5px;background:#1d1508cc;color:#ffe9a8}
.g-kd .kd-own{position:absolute;left:50%;bottom:-6px;width:24px;height:24px;margin:0 0 0 -12px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 2.5px var(--pc,#888),0 0 0 4px #fff,0 2px 6px #000;background:#333}
.g-kd .kd-tile.done{opacity:.28;filter:grayscale(.6)}
.g-kd .kd-tile.now{box-shadow:0 0 0 2.5px var(--acc),0 0 12px #ffd96a99}
.g-kd .kd-next.can .kd-tile.free{cursor:pointer;animation:kdbob 1.4s ease-in-out infinite}
@keyframes kdbob{50%{transform:translateY(-3px)}}
.g-kd .kd-next .kd-tile.sel{animation:none;transform:translateY(-5px) scale(1.04);box-shadow:0 0 0 3px #fff,0 0 16px #ffe36b}
.g-kd .kd-mine{background:#0000002e;border:1.5px solid #ffffff1c;border-radius:14px;padding:7px}
.g-kd .kd-mine.turn{border-color:var(--acc)}
.g-kd .kd-mhead{display:flex;align-items:center;gap:8px;margin:0 2px 6px}
.g-kd .kd-mname{font-weight:800;font-size:14px}
.g-kd .kd-mscore{font-family:var(--fd);font-weight:700;font-size:20px;color:#ffe08a;flex:1}
.g-kd .kd-board{background:#e9dfc4;border-radius:10px;padding:5px;box-shadow:inset 0 0 0 2px #b9a676,inset 0 0 18px #7a633055;touch-action:manipulation}
.g-kd .kd-dock{position:sticky;bottom:6px;z-index:5;display:flex;align-items:center;gap:8px;min-height:64px;margin-top:8px;padding:8px;border-radius:14px;background:#17212bf2;border:1.5px solid #ffffff26;box-shadow:0 6px 16px #000a}
.g-kd .kd-dock.mine{border-color:var(--acc)}
.g-kd .kd-dmsg{flex:1;text-align:center;font-size:13.5px;color:#d9d2bb}
.g-kd .kd-hand{flex:none;width:64px;height:64px;display:grid;place-items:center}
.g-kd .kd-hand svg{display:block;border-radius:5px;box-shadow:0 2px 6px #000a}
.g-kd .kd-hand svg.hz{width:64px;height:32px}.g-kd .kd-hand svg.vt{width:32px;height:64px}
.g-kd .kd-dtxt{flex:1;min-width:0;line-height:1.3}
.g-kd .kd-dtxt b{display:block;font-size:13.5px;white-space:nowrap}
.g-kd .kd-dtxt small{display:block;font-size:11.5px;color:#cfc8b0;margin-top:2px}
.g-kd .kd-dtxt small.bad{color:#ffb09a;font-weight:700}
.g-kd .kd-rot{flex:none;padding:11px 8px;white-space:nowrap}
.g-kd .kd-dock .kd-go{flex:none}
.g-kd .kd-fold{margin-top:8px;background:#00000030;border-radius:10px;padding:6px 10px;font-size:12.5px}
.g-kd .kd-fold summary{cursor:pointer;color:#e8dcb8}
.g-kd .kd-log{max-height:150px;overflow:auto;margin-top:6px;line-height:1.55;color:#e6dfc8}
.g-kd .kd-log .sp{color:#ffe08a}.g-kd .kd-log .bad{color:#ffb09a}
.g-kd .kd-rules{margin:6px 0 2px;padding-left:18px;line-height:1.6}
.g-kd .kd-rules b{color:#ffe08a}
.g-kd .kd-ov{position:fixed;inset:0;z-index:60;background:#0b1118d9;display:flex;align-items:flex-end;justify-content:center}
.g-kd .kd-sheet{width:100%;max-width:600px;max-height:92vh;overflow:auto;padding:16px 14px 18px;border-radius:18px 18px 0 0;background:linear-gradient(170deg,#263a4c,#18252f);box-shadow:0 -6px 24px #000a;display:flex;flex-direction:column;gap:12px}
.g-kd .kd-kh{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.g-kd .kd-kh b{flex:1;font-size:15px}
.g-kd .kd-kt{font-family:var(--fd);font-weight:700;font-size:24px;color:#ffe08a}
.g-kd .kd-kb{background:#e9dfc4;border-radius:10px;padding:5px;max-width:330px;margin:0 auto 8px}
.g-kd .kd-kr{display:flex;align-items:center;gap:8px;font-size:13px;padding:3px 2px;border-bottom:1px solid #ffffff14}
.g-kd .kd-kr svg{width:20px;height:20px;border-radius:4px;flex:none}
.g-kd .kd-kr span{flex:1}
.g-kd .kd-kr b{font-family:var(--fd);font-size:17px;color:#ffe08a}
.g-kd .kd-kr.dim{color:#a9a698}
.g-kd .kd-ft{font-family:var(--fd);font-size:28px;margin:0;text-align:center;color:#ffe9a8}
.g-kd .kd-fr{position:relative;background:#0000003a;border:1.5px solid #ffffff22;border-radius:14px;padding:10px}
.g-kd .kd-fr.first{border-color:var(--acc);box-shadow:0 0 14px #ffd96a44}
.g-kd .kd-fr>i{position:absolute;right:12px;top:-9px;font-style:normal;font-family:var(--fd);font-weight:700;font-size:13px;background:var(--acc);color:#2a2010;border-radius:8px;padding:1px 8px}
.g-kd .kd-fr .kd-kb{max-width:230px}

/* Responsive kingdom table — same game state and input handlers. */
.g-kd{width:100%;min-width:0;container-type:inline-size}
.g-kd .kd-setup{max-width:560px;margin:auto}
.g-kd .kd-game{min-width:0}
.g-kd .kd-top{align-items:center;flex-wrap:wrap;min-height:32px}
.g-kd .kd-round{flex:1;min-width:0}
.g-kd .kd-deck{display:flex;align-items:center;gap:6px;color:#ffe9a8;white-space:nowrap}
.g-kd .kd-deck-art{display:block;width:30px;height:30px;border:1px solid #e3b341;border-radius:4px;background:var(--kd-back,linear-gradient(135deg,#274d7f,#15253d)) center/cover;box-shadow:2px 2px 0 #826027,4px 4px 0 #36280f}
.g-kd .kd-board{display:grid;place-items:center;min-width:0;background-image:linear-gradient(#e9dfc4b8,#e9dfc4b8),var(--kd-board-bg,none);background-size:cover;background-position:center}
.g-kd .kd-board .kd-svg{width:min(100%,calc(var(--kd-board-h,400px) * var(--kd-ratio,1)));height:auto;max-height:var(--kd-board-h,400px);max-width:100%}
.g-kd .kd-dtxt b{white-space:normal;overflow-wrap:anywhere}
.g-kd .kd-line{grid-template-columns:repeat(4,minmax(0,1fr))}
.g-kd .kd-tile{min-width:0}
.g-kd .kd-dock button{min-height:44px}
.g-kd .kd-opp{min-width:0}
.g-kd .kd-fold{min-width:0}
@container (max-width:759px){
 .g-kd .kd-top{margin:0 2px 5px;font-size:12px}
 .g-kd .kd-opps{gap:5px;margin-bottom:5px}
 .g-kd .kd-opp{padding:4px}
 .g-kd .kd-oh{gap:5px;margin-bottom:3px}
 .g-kd .kd-av{width:25px;height:25px}
 .g-kd .kd-oi b{font-size:12px}
 .g-kd .kd-oi span{font-size:13px}
 .g-kd .kd-mini{max-width:88px;margin:auto}
 .g-kd .kd-opps.n1 .kd-mini{width:88px}
 .g-kd .kd-opps.n1 .kd-oh{flex-direction:row;align-items:center}
 .g-kd .kd-opps.n1 .kd-av{width:36px;height:36px}
 .g-kd .kd-draft{padding:5px;margin-bottom:6px}
 .g-kd .kd-line{gap:5px}
 .g-kd .kd-prev{margin-bottom:11px}
 .g-kd .kd-next{margin-bottom:7px}
 .g-kd .kd-mine{padding:5px}
 .g-kd .kd-board{--kd-board-h: min(48dvh,414px);padding:3px}
 .g-kd .kd-dock{bottom:max(4px,env(safe-area-inset-bottom));gap:6px;padding:6px;margin-top:5px;flex-wrap:wrap}
 .g-kd .kd-hand{width:52px;height:52px}
 .g-kd .kd-hand svg.hz{width:52px;height:26px}
 .g-kd .kd-hand svg.vt{width:26px;height:52px}
 .g-kd .kd-dock .kd-go{padding:10px 12px}
 .g-kd .kd-dock .kd-dtxt{flex:1 1 120px}
 .g-kd .kd-dtxt b{font-size:12.5px}
 .g-kd .kd-rot{padding:9px 7px}
}
@container (min-width:760px){
 .g-kd .kd-game{display:grid;grid-template-columns:minmax(160px,18fr) minmax(0,55fr) minmax(205px,27fr);grid-template-areas:"top top top" "opps mine draft" "opps dock draft" "log log rules";gap:12px;align-items:start;min-height:calc(100dvh - 110px)}
 .g-kd .kd-top{grid-area:top;margin:0;padding:4px 8px;font-size:16px}
 .g-kd .kd-opps{grid-area:opps;margin:0;gap:9px;grid-template-columns:minmax(0,1fr)!important}
 .g-kd .kd-opp{padding:8px}
 .g-kd .kd-opps.n1 .kd-opp{display:block}
 .g-kd .kd-opps.n1 .kd-oh{flex-direction:row;align-items:center}
 .g-kd .kd-opps.n1 .kd-mini,.g-kd .kd-mini{width:min(100%,calc((100dvh - 220px)/3));max-width:235px;margin:auto}
 .g-kd .kd-av{width:38px;height:38px}
 .g-kd .kd-oi b{font-size:15px}
 .g-kd .kd-oi span{font-size:18px}
 .g-kd .kd-mine{grid-area:mine;padding:10px;min-width:0}
 .g-kd .kd-mhead{min-height:42px}
 .g-kd .kd-mname{font-size:18px}
 .g-kd .kd-mscore{font-size:27px}
 .g-kd .kd-board{--kd-board-h:clamp(240px,calc(100dvh - 230px),1000px);min-height:clamp(240px,calc(100dvh - 230px),1000px);padding:8px}
 .g-kd .kd-draft{grid-area:draft;margin:0;padding:10px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"phead nhead" "prev next";gap:8px;align-items:start;min-width:0}
 .g-kd .kd-lbl1{grid-area:phead}
 .g-kd .kd-lbl2{grid-area:nhead}
 .g-kd .kd-lbl{font-size:13px;min-height:32px;line-height:1.3;margin:0}
 .g-kd .kd-prev{grid-area:prev}
 .g-kd .kd-next{grid-area:next}
 .g-kd .kd-line{grid-template-columns:minmax(0,1fr);gap:14px;margin:0}
 .g-kd .kd-draft:has(.kd-prev[hidden]){grid-template-columns:minmax(0,1fr);grid-template-areas:"nhead" "next"}
 .g-kd .kd-draft:has(.kd-prev[hidden]) .kd-next{grid-template-columns:repeat(2,minmax(0,1fr))}
 .g-kd .kd-tile svg{max-height:calc((100dvh - 235px)/4);object-fit:contain}
 .g-kd .kd-own{width:30px;height:30px;margin-left:-15px}
 .g-kd .kd-num{font-size:14px;min-width:24px;height:20px;line-height:20px}
 .g-kd .kd-dock{grid-area:dock;position:static;margin:0;padding:9px;min-height:78px}
 .g-kd .kd-dock .kd-go{min-width:88px}
 .g-kd .kd-logbox{grid-area:log;margin:0}
 .g-kd .kd-fold:not(.kd-logbox){grid-area:rules;margin:0}
 .g-kd .kd-sheet{align-self:center;border-radius:18px}
}
@media (prefers-reduced-motion:reduce){.g-kd .kd-hl,.g-kd .kd-next.can .kd-tile.free,.g-kd .kd-new{animation:none}}

/* CLASSIC pilot: retain the board's geometry, responsive grid and event targets. */
[data-ui-theme="classic"] .g-kd .kd-dock[data-ui-role]:not(#_):not(#_){position:sticky;bottom:max(4px,env(safe-area-inset-bottom));padding:6px;isolation:auto}
[data-ui-theme="classic"] .g-kd .kd-opp[data-ui-role]:not(#_):not(#_){padding:5px;isolation:auto}
[data-ui-theme="classic"] .g-kd .kd-opp.turn[data-ui-role]:not(#_):not(#_){z-index:9;outline:2px solid var(--acc);outline-offset:-2px}
[data-ui-theme="classic"] .g-kd .kd-say[data-ui-role]:not(#_):not(#_){position:absolute;display:block;padding:4px 6px;line-height:1.4;color:#2a2016;z-index:10}
[data-ui-theme="classic"] .g-kd .kd-say[data-ui-role]:after{border-bottom-color:#ead9b6}
[data-ui-theme="classic"] .g-kd .kd-mscore[data-ui-role]:not(#_):not(#_),
[data-ui-theme="classic"] .g-kd .kd-deck[data-ui-role]:not(#_):not(#_),
[data-ui-theme="classic"] .g-kd .kd-kt[data-ui-role]:not(#_):not(#_){flex:0 1 auto;padding:2px 6px;white-space:nowrap;color:#fff0d4;min-height:30px}
[data-ui-theme="classic"] .g-kd .kd-mname{flex:1;min-width:0}
[data-ui-theme="classic"] .g-kd .kd-av[data-ui-role]{padding:2px;overflow:visible;border:0}
[data-ui-theme="classic"] .g-kd .kd-opt[data-ui-role]:not(#_):not(#_){justify-content:flex-start;text-align:left}
[data-ui-theme="classic"] .g-kd .kd-seg button[data-ui-role]:not(#_):not(#_){display:block}
[data-ui-theme="classic"] .g-kd .kd-sheet[data-ui-role]:not(#_):not(#_){padding:12px;max-height:92dvh}
[data-ui-theme="classic"] .g-kd .kd-sbtn[data-ui-role]:not(#_):not(#_){font-size:12px;padding:3px 7px}
[data-ui-theme="classic"] .g-kd .kd-draft[data-ui-role]:not(#_):not(#_),
[data-ui-theme="classic"] .g-kd .kd-mine[data-ui-role]:not(#_):not(#_){padding:5px}
@container (min-width:760px){
 [data-ui-theme="classic"] .g-kd .kd-dock[data-ui-role]:not(#_):not(#_){position:static;padding:9px}
 [data-ui-theme="classic"] .g-kd .kd-opp[data-ui-role]:not(#_):not(#_){padding:8px}
 [data-ui-theme="classic"] .g-kd .kd-draft[data-ui-role]:not(#_):not(#_),
 [data-ui-theme="classic"] .g-kd .kd-mine[data-ui-role]:not(#_):not(#_){padding:10px}
}

/* CLASSIC full-table pilot. Off-mode retains the original geometry and controls. */
.g-kd .kd-turn-state,.g-kd .kd-self-av,.g-kd .kd-sys-icon{display:none}
.g-kd .kd-result-grid{display:grid;gap:12px}
[data-ui-theme="classic"] .g-kd[data-ui-role="panel-screen"]:not(#_):not(#_){padding:clamp(7px,1.15vw,18px);border:0;border-radius:12px;background:radial-gradient(ellipse at 50% 30%,#3e5143,#172a25 75%,#14201d);box-shadow:inset 0 0 0 1px #725132,inset 0 0 45px #0007;color:#fff0d4;font-family:var(--fk,system-ui,sans-serif)}
[data-ui-theme="classic"] .g-kd .kd-top[data-ui-role]:not(#_):not(#_){padding:4px 7px;gap:5px;line-height:1.2}
[data-ui-theme="classic"] .g-kd .kd-turn-state{display:inline-flex;align-items:center;justify-content:center;min-width:0;padding:5px 9px;border-radius:4px;background:#221a14;color:#eee0be;font:700 12px/1.2 var(--fk,system-ui,sans-serif);border:1px solid #9c875e}
[data-ui-theme="classic"] .g-kd .kd-turn-state.active{background:#f1d28e;color:#302010;box-shadow:0 0 8px #f1d28e55}
[data-ui-theme="classic"] .g-kd .kd-round{flex:1 1 130px;font-variant-numeric:tabular-nums}
[data-ui-theme="classic"] .g-kd .kd-self-av{display:grid;place-items:center;position:relative;width:38px;height:38px;aspect-ratio:1;flex:0 0 38px;border-radius:50%;padding:3px;border:0}
[data-ui-theme="classic"] .g-kd .kd-self-av>*{width:100%!important;height:100%!important;object-fit:cover;border-radius:50%}
[data-ui-theme="classic"] .g-kd .kd-mhead{gap:5px;min-width:0;flex-wrap:wrap}
[data-ui-theme="classic"] .g-kd .kd-mname{font-family:var(--fd,var(--fk));font-weight:800;white-space:nowrap}
[data-ui-theme="classic"] .g-kd .kd-sys-icon{display:inline-grid;font-size:14px;vertical-align:-2px}
[data-ui-theme="classic"] .g-kd .kd-opps{gap:5px}
[data-ui-theme="classic"] .g-kd .kd-opp[data-ui-role]:not(#_):not(#_){padding:3px;border-width:6px;min-width:0}
[data-ui-theme="classic"] .g-kd .kd-board{border-radius:5px;background-image:linear-gradient(#e9dfc488,#e9dfc488),var(--kd-board-bg,none);box-shadow:inset 0 0 0 2px #ad8d5b,inset 0 0 14px #49301744}
[data-ui-theme="classic"] .g-kd .kd-dock[data-ui-role]:not(#_):not(#_){border-width:7px;gap:5px}
[data-ui-theme="classic"] .g-kd .kd-dock button[data-ui-role]:not(#_):not(#_){border-width:7px;padding:4px 6px;min-height:44px;gap:3px;white-space:nowrap}
[data-ui-theme="classic"] .g-kd .kd-dock .uik-icon{font-size:14px}
[data-ui-theme="classic"] .g-kd .kd-say[data-ui-role]:not(#_):not(#_){background:#ead9b6;color:#2a2016;max-width:100%;overflow-wrap:anywhere}
[data-ui-theme="classic"] .g-kd .kd-mine.turn[data-ui-role]{outline:2px solid #f1d28e;outline-offset:-2px}
[data-ui-theme="classic"] .g-kd .kd-sheet[data-ui-role]:not(#_):not(#_){max-width:760px;width:min(100%,760px);box-shadow:0 12px 44px #000b;gap:10px}
[data-ui-theme="classic"] .g-kd .kd-kp[data-ui-role]:not(#_):not(#_){padding:5px}
[data-ui-theme="classic"] .g-kd .kd-fr{padding:5px;background:#251b13;border-color:#8f7045}
[data-ui-theme="classic"] .g-kd .kd-fr.first{border-color:#e8c16b;box-shadow:0 0 10px #e8c16b55}
[data-ui-theme="classic"] .g-kd .kd-ft{font-size:clamp(22px,3vw,34px)}
@container (max-width:759px){
 [data-ui-theme="classic"] .g-kd .kd-game{display:grid;grid-template-columns:minmax(0,1fr);gap:5px}
 [data-ui-theme="classic"] .g-kd .kd-top,[data-ui-theme="classic"] .g-kd .kd-opps,[data-ui-theme="classic"] .g-kd .kd-draft,[data-ui-theme="classic"] .g-kd .kd-fold{margin:0}
 [data-ui-theme="classic"] .g-kd .kd-board{--kd-board-h:min(48dvh,414px);padding:2px}
 [data-ui-theme="classic"] .g-kd .kd-mine[data-ui-role]:not(#_):not(#_){padding:3px;border-width:6px}
 [data-ui-theme="classic"] .g-kd .kd-draft[data-ui-role]:not(#_):not(#_){padding:3px;border-width:6px}
 [data-ui-theme="classic"] .g-kd .kd-deck[data-ui-role]:not(#_):not(#_){min-height:28px;padding:1px 4px;border-width:5px}
 [data-ui-theme="classic"] .g-kd .kd-deck-art{width:22px;height:22px}
 [data-ui-theme="classic"] .g-kd .kd-self-av{width:30px;height:30px;flex-basis:30px}
 [data-ui-theme="classic"] .g-kd .kd-mscore[data-ui-role]:not(#_):not(#_){font-size:18px;border-width:5px}
 [data-ui-theme="classic"] .g-kd .kd-dock .kd-dtxt{flex:1 1 95px}
 [data-ui-theme="classic"] .g-kd .kd-dock .kd-hand{width:44px;height:44px}
 [data-ui-theme="classic"] .g-kd .kd-dock .kd-hand svg.hz{width:44px;height:22px}
 [data-ui-theme="classic"] .g-kd .kd-dock .kd-hand svg.vt{width:22px;height:44px}
}
@container (min-width:760px){
 [data-ui-theme="classic"] .g-kd .kd-game{grid-template-columns:minmax(145px,17fr) minmax(0,60fr) minmax(190px,23fr);gap:8px;min-height:0}
 [data-ui-theme="classic"] .g-kd .kd-board{--kd-board-h:clamp(260px,calc(100dvh - 220px),1050px);min-height:clamp(260px,calc(100dvh - 220px),1050px)}
 [data-ui-theme="classic"] .g-kd .kd-draft[data-ui-role]:not(#_):not(#_){padding:5px;gap:5px}
 [data-ui-theme="classic"] .g-kd .kd-mine[data-ui-role]:not(#_):not(#_){padding:5px}
 [data-ui-theme="classic"] .g-kd .kd-opp[data-ui-role]:not(#_):not(#_){padding:5px}
 [data-ui-theme="classic"] .g-kd .kd-result-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
`;

// Mobile UI Reset stage 3: native portrait layout only.
const MOBILE_KINGDOMINO_CSS = `
@media(max-width:700px) and (orientation:portrait){
.g-kd.g-kd{padding:4px;box-sizing:border-box}
.g-kd.g-kd .kd-game:not([hidden]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-areas:"top top" "opps opps" "draft draft" "mine mine" "dock dock" "log rules";grid-template-rows:auto auto auto minmax(min-content,1fr) auto auto;gap:4px;min-height:calc(100dvh - 20px - env(safe-area-inset-top) - env(safe-area-inset-bottom));align-items:start}
.g-kd.g-kd .kd-top{grid-area:top;padding-right:43px;margin:0;gap:3px}
.g-kd.g-kd .kd-opps{grid-area:opps;gap:4px;margin:0}
.g-kd.g-kd .kd-opp{padding:3px!important}
.g-kd.g-kd .kd-mini{max-width:62px}
.g-kd.g-kd .kd-opps.n1 .kd-mini{width:62px}
.g-kd.g-kd .kd-say{pointer-events:none!important;max-height:4.2em;overflow:hidden;z-index:20!important}
.g-kd.g-kd .kd-draft{grid-area:draft;margin:0;padding:3px!important;display:grid;grid-template-columns:minmax(0,1fr);gap:3px;align-items:start}
.g-kd.g-kd .kd-lbl{margin:1px 3px 0}
.g-kd.g-kd .kd-line{grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin:0}
.g-kd.g-kd .kd-prev:not([hidden]){margin-bottom:7px}
.g-kd.g-kd .kd-next:not([hidden]){margin-bottom:5px}
.g-kd.g-kd .kd-mine{grid-area:mine;padding:3px!important;align-self:stretch;display:flex;flex-direction:column;min-width:0}
.g-kd.g-kd .kd-mhead{gap:4px}
.g-kd.g-kd .kd-board{flex:1 0 auto;--kd-board-h:min(42dvh,calc(100vw - 24px));padding:2px}
.g-kd.g-kd .kd-dock{grid-area:dock;position:relative;bottom:auto;margin:0;min-height:44px;padding:4px!important;gap:4px}
.g-kd.g-kd .kd-dock button{min-height:44px}
.g-kd.g-kd .kd-logbox{grid-area:log}
.g-kd.g-kd .kd-fold:not(.kd-logbox){grid-area:rules}
.g-kd.g-kd .kd-fold{min-width:0;margin:0;padding:3px!important}
}
`;

// Shared BoardSpace + BoardDrag adapter. Keep the native SVG artwork and fixed viewport.
const KINGDOMINO_INTERACTION_CSS = `
.g-kd.g-kd .kd-board{position:relative;overflow:hidden;min-width:0;touch-action:none;grid-template-rows:30px minmax(0,1fr);gap:2px;align-items:center;justify-items:stretch}
.g-kd.g-kd .kd-map-view{grid-row:2;width:100%;height:max(100px,calc(var(--kd-board-h,400px) - 32px));min-width:0;overflow:hidden;touch-action:none;overscroll-behavior:contain}
.g-kd.g-kd .kd-map-view .kd-svg{display:block;width:100%;height:100%;max-width:none;max-height:none;margin:0;touch-action:none}
.g-kd.g-kd .kd-map-tools{grid-row:1;justify-self:end;display:flex;gap:3px;z-index:2}
.g-kd.g-kd .kd-map-tools button{display:grid;place-items:center;width:34px;height:30px;min-width:0;padding:0;border:1px solid #927b51;border-radius:6px;background:#fff4d6;color:#332a1f;font-size:20px;line-height:1;box-shadow:0 1px 4px #0003}
.g-kd.g-kd [data-kd-drag]{touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
.g-kd.g-kd [data-kd-drag].ba-drag-source{opacity:.5;cursor:grabbing}
.g-kd.g-kd .kd-drag-preview{opacity:.83;pointer-events:none}
`;

const KD_POLISH_CSS=`
@media(max-width:700px) and (orientation:portrait){
 .g-kd.g-kd .kd-opp[data-ui-role]:not(#_):not(#_){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:3px;align-items:center;padding:3px!important;min-width:0}
 .g-kd.g-kd .kd-opps.n1 .kd-opp{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
 .g-kd.g-kd .kd-oh,.g-kd.g-kd .kd-opps.n1 .kd-oh{display:flex;flex-direction:column;align-items:center;gap:2px;margin:0;min-width:0}
 .g-kd.g-kd .kd-oh .kd-av[data-ui-role]:not(#_):not(#_),.g-kd.g-kd .kd-self-av[data-ui-role]:not(#_):not(#_){display:grid;width:clamp(34px,10vw,48px)!important;height:clamp(40px,12vw,56px)!important;flex:none;padding:0!important;background:none!important;border:0!important;box-shadow:none!important;border-radius:0!important}
 .g-kd.g-kd .kd-oh .kd-av>.av,.g-kd.g-kd .kd-self-av>.av{width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;background-size:contain!important;background-position:center bottom!important;background-color:transparent!important;border:0!important;box-shadow:none!important;border-radius:0!important}
 .g-kd.g-kd .kd-oi{text-align:center;width:100%;line-height:1.08}
 .g-kd.g-kd .kd-oi b{font-size:11px}
 .g-kd.g-kd .kd-oi span{font-size:14px}
 .g-kd.g-kd .kd-mini,.g-kd.g-kd .kd-opps.n1 .kd-mini{width:100%;max-width:100px;min-width:0;margin:0 auto}
 .g-kd.g-kd .kd-opps.n1 .kd-mini{max-width:110px}
 .g-kd.g-kd .kd-dock[data-ui-role]:not(#_):not(#_){min-height:44px;padding:3px!important;flex-wrap:nowrap;gap:4px}
 .g-kd.g-kd .kd-dock .kd-dtxt{flex:1 1 0;min-width:0}
 .g-kd.g-kd .kd-dock .kd-dtxt b{font-size:12px}
 .g-kd.g-kd .kd-dock .kd-dtxt small{font-size:10px;line-height:1.2}
 .g-kd.g-kd .kd-dock button[data-ui-role]:not(#_):not(#_){min-width:0;padding:3px 7px!important;white-space:nowrap;font-size:12px}
 .g-kd.g-kd .kd-prev:not([hidden]){margin-bottom:5px}
 .g-kd.g-kd .kd-next:not([hidden]){margin-bottom:3px}
}
.kd-final-cut{position:fixed;inset:0;z-index:13000;background:#12241aee;display:grid;place-items:center;overflow:hidden;touch-action:none;color:#ffebbb;font-family:var(--fk,system-ui,sans-serif)}
.kd-final-stage{width:min(94vw,650px);display:grid;justify-items:center;gap:8px;padding:12px;max-height:94dvh;background:radial-gradient(ellipse,#a3773055,transparent 75%)}
.kd-final-stage h2{font-size:clamp(24px,6vw,44px);margin:0;color:#ffe3a2;text-shadow:0 3px 8px #000}
.kd-final-map{width:min(76vw,46dvh,390px);aspect-ratio:1;background:#e9dfc4;padding:3px;border-radius:7px;box-shadow:0 0 28px #e8bd6a55}
.kd-final-map .kd-svg{display:block;width:100%;height:100%}
.kd-final-map .kd-slot{fill:#0001;stroke:#0002;stroke-width:2}
.kd-final-map .kd-edge{fill:none;stroke:#1d1508;stroke-width:5}
.kd-final-highlight{pointer-events:none;fill:#ffdf6338;stroke:#ffe678;stroke-width:7;filter:drop-shadow(0 0 4px #ffa12e)}
.kd-final-caption{text-align:center;font-weight:800;font-size:clamp(14px,4vw,24px);min-height:1.5em}
.kd-final-counter{display:flex;align-items:baseline;justify-content:center;color:#ffe399;font-size:54px;font-weight:900;line-height:1.1;text-shadow:0 2px 6px #000}
.kd-final-counter small{font-size:20px}
.kd-final-winner{min-height:1.5em;text-align:center;font-weight:800;color:#ffe5a0;font-size:clamp(16px,5vw,28px)}
.kd-final-reveal .kd-final-map{box-shadow:0 0 36px #ffd16aaa}
`;

// UI 2: local frameless composition; native tile SVG and interaction geometry stay intact.
const KD_FRAMELESS_CSS=`
.g-kd.g-kd[data-card-ui-preset="2"]:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){border:0!important;border-image:none!important;box-shadow:none!important;border-radius:0!important}
.g-kd.g-kd[data-card-ui-preset="2"]:not([data-ba-live-bg]):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background-image:var(--kd-board-bg,radial-gradient(120% 90% at 50% 30%,var(--tb),var(--tb2)))!important;background-position:center!important;background-size:cover!important;background-repeat:no-repeat!important}
.g-kd.g-kd[data-card-ui-preset="2"] :is(.kd-top,.kd-draft,.kd-mine,.kd-opp,.kd-dock,.kd-fold,.kd-mini,.kd-board):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:transparent!important;border:0!important;border-image:none!important;border-radius:0!important;box-shadow:none!important;outline:none!important}
.g-kd.g-kd[data-card-ui-preset="2"] :is(.kd-top,.kd-draft,.kd-mine,.kd-opp,.kd-dock,.kd-fold):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_)::before,
.g-kd.g-kd[data-card-ui-preset="2"] :is(.kd-top,.kd-draft,.kd-mine,.kd-opp,.kd-dock,.kd-fold):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_)::after{content:none!important;display:none!important}
.g-kd.g-kd[data-card-ui-preset="2"] :is(.kd-round,.kd-turn-state,.kd-badges,.kd-lbl,.kd-dmsg,.kd-dtxt,.kd-mname,.kd-oi,.kd-fold>summary){color:#fff5df!important;text-shadow:0 1px 3px #000,0 0 5px #000,0 0 2px #000}
.g-kd.g-kd[data-card-ui-preset="2"] :is(.kd-mscore,.kd-deck,.kd-turn-state)[data-ui-role]:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:#14232766!important;border:0!important;box-shadow:none!important;border-image:none!important;color:#ffe8a1!important}
.g-kd.g-kd[data-card-ui-preset="2"] .kd-turn-state.active{color:#ffe09b!important}
.g-kd.g-kd[data-card-ui-preset="2"] .kd-opp.turn .kd-oi,.g-kd.g-kd[data-card-ui-preset="2"] .kd-mine.turn .kd-mname{color:#ffe09b!important;text-shadow:0 0 8px #ffcc72,0 2px 4px #000}
.g-kd.g-kd[data-card-ui-preset="2"] .kd-map-view .kd-slot,.g-kd.g-kd[data-card-ui-preset="2"] .kd-mini .kd-slot{fill:#101c2340;stroke:#fff8dc30;stroke-width:1.5}
.g-kd.g-kd[data-card-ui-preset="2"] .kd-map-view .kd-slot.off{fill:#00000010;stroke:none}
.g-kd.g-kd[data-card-ui-preset="2"] :is(.kd-map-view,.kd-mini) .kd-edge{stroke:#211b16bb;stroke-width:3}
.g-kd.g-kd[data-card-ui-preset="2"] :is(.kd-map-view,.kd-mini) .kd-svg{filter:drop-shadow(0 2px 2px #0005)}
.g-kd.g-kd[data-card-ui-preset="2"] .kd-map-view .kd-hl{fill:#ffe7a533;stroke:#fff2b0;stroke-width:4}
.g-kd.g-kd[data-card-ui-preset="2"] .kd-map-tools button{background:#18272cbb;color:#fff1d0;border:0;box-shadow:0 1px 4px #0006}
`;

// UI2 only: shallow translucent raised player surfaces, no opaque board mat.
const KD_GLASS_SEATS_CSS=`
.g-kd.g-kd[data-card-ui-preset="2"] :is(.kd-mine,.kd-opp):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:linear-gradient(165deg,#ffffff4a 0%,#ffffff27 12%,#ffffff15 35%,#14272e30 65%,#07131b66 100%)!important;border:0!important;border-radius:12px!important;box-shadow:inset 0 2px 1px #ffffff69,inset 0 -3px 3px #00000035,inset 1px 0 1px #ffffff20,0 3px 0 #07131b66,0 5px 9px #0000004d!important}
.g-kd.g-kd[data-card-ui-preset="2"] :is(.kd-mine,.kd-opp).turn:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:linear-gradient(165deg,#ffe7a15e 0%,#fff1cf30 12%,#ffffff16 35%,#14272e30 65%,#07131b66 100%)!important;box-shadow:inset 0 2px 2px #ffe6a9bb,inset 0 -3px 3px #00000035,0 3px 0 #07131b66,0 5px 9px #0000004d!important}
@media(max-width:700px) and (orientation:portrait){
 .g-kd.g-kd[data-card-ui-preset="2"] .kd-opps{gap:6px}
 .g-kd.g-kd[data-card-ui-preset="2"] .kd-opps.n1 .kd-opp[data-ui-role]:not(#_):not(#_){grid-template-columns:minmax(0,1fr) minmax(0,1.2fr)}
 .g-kd.g-kd[data-card-ui-preset="2"] .kd-opps.n1 .kd-mini{max-width:132px}
 .g-kd.g-kd[data-card-ui-preset="2"] .kd-opps.n2 .kd-opp[data-ui-role]:not(#_):not(#_){grid-template-columns:minmax(0,1fr) minmax(0,1.85fr)}
 .g-kd.g-kd[data-card-ui-preset="2"] .kd-opps.n2 .kd-mini{max-width:124px}
 .g-kd.g-kd[data-card-ui-preset="2"] .kd-opps.n3 .kd-opp[data-ui-role]:not(#_):not(#_){grid-template-columns:minmax(0,1fr) minmax(0,2.1fr);gap:2px}
 .g-kd.g-kd[data-card-ui-preset="2"] .kd-opps.n3 .kd-mini{max-width:120px;padding:0}
 .g-kd.g-kd[data-card-ui-preset="2"] .kd-oh .kd-av[data-ui-role]:not(#_):not(#_){width:clamp(36px,10.5vw,52px)!important;height:clamp(44px,13vw,61px)!important;max-width:100%!important}
}
`;

const KD_TERRITORY_CSS=`
.g-kd .kd-territory-info{position:absolute;bottom:5px;left:50%;transform:translateX(-50%);z-index:5;display:flex;align-items:center;gap:6px;max-width:calc(100% - 12px);padding:5px 7px 5px 10px;border-radius:9px;background:#14232bed;color:#ffedb9;box-shadow:0 2px 8px #0007;pointer-events:none}
.g-kd .kd-territory-text{display:grid;gap:2px;min-width:0;white-space:nowrap}
.g-kd .kd-territory-text b{font-size:16px;line-height:1.2;color:#ffde84}
.g-kd .kd-territory-text small{font-size:11px;line-height:1.2}
.g-kd .kd-territory-close{pointer-events:auto;min-width:34px;min-height:40px;padding:0;border:0;background:transparent;color:#fff4d2;font-size:24px}
.kd-region-inspect .kd-region-fill{fill:#ffe06a2b}
.kd-region-inspect .kd-region-outline{fill:none;stroke:#ffe998;stroke-width:5;stroke-linejoin:round;filter:drop-shadow(0 0 3px #ffc54d)}
.kd-region-burst .kd-region-fill{fill:#ffe975;animation:kdTerritoryGlow .92s ease-out both}
.kd-region-burst .kd-region-outline{fill:none;stroke:#ffe080;stroke-width:8;stroke-linejoin:round;filter:drop-shadow(0 0 7px #ffcb37);animation:kdTerritoryOutline .92s ease-out both}
.kd-region-burst .kd-region-crown{animation:kdTerritoryCrown .92s cubic-bezier(.1,.65,.2,1) both}
@keyframes kdTerritoryGlow{0%{opacity:0}24%{opacity:.64}55%{opacity:.28}100%{opacity:0}}
@keyframes kdTerritoryOutline{0%{opacity:0;stroke-width:2}24%{opacity:1;stroke-width:10}100%{opacity:0;stroke-width:3}}
@keyframes kdTerritoryCrown{0%{opacity:0;transform:translateY(12px)}26%{opacity:1;transform:translateY(-25px)}72%{opacity:.85;transform:translateY(-35px)}100%{opacity:0;transform:translateY(-46px)}}
@media(prefers-reduced-motion:reduce){.kd-region-burst{display:none}}
`;
