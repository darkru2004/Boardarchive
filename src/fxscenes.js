// 공용 장면 묶음 (연출 v2 · 4단계) — 게임은 "지금 무슨 일이 일어났는지"만 말한다.
//   fx.play('hit', { from: 내카드, to: 적, amount: 3 })
// 움직임 · 입자 · 화면 연출 · 소리(소리 칸 id) · 진동은 여기서 한 번에 정한다. 사용자가 소리 파일을 넣으면 같은 칸 id로 파일이 난다.
// 규칙: 장면은 절대 예외를 던지지 않는다(대상이 없으면 조용히 끝남). 규칙·상태는 건드리지 않는다.
//
// 옵션(o) — 장면마다 필요한 것만 넘긴다. 요소 대신 fx.rect()로 잡아 둔 사각형도 된다(from에 특히 유용).
//   from   출발 요소(손패 카드, 덱, 칩 더미, 공격하는 유닛)
//   to     도착/맞는 요소(놓을 자리, 손패 칸, 적)
//   el     주인공 요소(점수칸, 유닛, 버튼)
//   els    여러 요소(깔 카드들, 공개할 카드들)
//   node   날릴 모양(HTML 문자열 또는 요소). 없으면 from을 복제
//   amount 숫자(점수 증감·피해량). 글자로 띄울 때 +/-가 자동으로 붙는다
//   value  바뀐 뒤 최종 숫자. 주면 el 안의 숫자가 (value - amount)에서 value로 굴러간다
//   power  1 약 · 2 보통(기본) · 3 강
//   text / sub  띠·글자 문구,  color  색 바꾸기,  mine  내 일인지(턴 시작: false면 조용히)
// 돌려줌: 장면의 큰 동작이 끝나는 Promise. 기다리지 않아도 된다(입자 꼬리는 알아서 사라짐).

const GOLD = ['#ffd76a', '#ffb347', '#fff3b0'], RED = ['#ff5a4e', '#ff8a5c', '#b3261e'], BLUE = ['#7ec8ff', '#d8f0ff', '#4a90e2'], GREEN = ['#7dff9a', '#c8f5a0', '#3fbf6a'];
const CONFETTI = ['#ff5a4e', '#ffd76a', '#7ec8ff', '#8bc46a', '#c58bff'];
const CHIP = '<span style="display:block;width:20px;height:20px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ffe9a0,#d9a520);border:2px solid #fff6;box-sizing:border-box;box-shadow:0 1px 2px #0007"></span>';
const TILE = '<div style="width:44px;height:44px;border-radius:6px;background:#8a6a3a;border:2px solid #d9b25a;box-sizing:border-box"></div>';
const lvOf = o => Math.max(1, Math.min(3, Math.round(o.power ?? 2)));
const K = o => [0, 0.7, 1, 1.45][lvOf(o)];
const num = v => (typeof v === 'number' && isFinite(v) ? v : typeof v === 'string' && /^[-+]?\d+$/.test(v.trim()) ? +v : null);
const plus = v => { const n = num(v); return n == null ? (v == null ? null : String(v)) : (n >= 0 ? '+' + n : String(n)); };
const minus = v => { const n = num(v); return n == null ? (v == null ? null : String(v)) : '-' + Math.abs(n); };
const isEl = x => !!(x && x.nodeType === 1);
const listOf=x=>x==null?[]:isEl(x)||typeof x==='string'?[x]:typeof x[Symbol.iterator]==='function'?Array.from(x):[x];
const BACK='<div style="width:54px;height:76px;border:2px solid #d9bf86;border-radius:6px;background:repeating-linear-gradient(135deg,#30445b 0 5px,#394f67 5px 10px);box-shadow:inset 0 0 0 3px #26364b;box-sizing:border-box"></div>';
function cardAnchor(fx,el){if(!isEl(el)||!el.isConnected)return false;const r=fx.rect(el);if(!r||r.w<8||r.h<8||r.w/r.h<.35||r.w/r.h>1.5||r.w>220||r.h>300)return false;if(el.querySelectorAll?.('.ba-card,[data-card-id],.fx-layer').length>1)return false;return !/(?:^|[-_\s])(?:panel|seat|hand|zone|board|table|market)(?:$|[-_\s])/.test(String(el.className));}
function cardTravel(fx,o,to,kind){
 const a=fx.rect(o.from),b=fx.rect(to);if(!a||!b||[a,b].some(r=>![r.x,r.y,r.w,r.h].every(Number.isFinite)||r.w<=0||r.h<=0)||isEl(o.from)&&!o.from.isConnected||isEl(to)&&!to.isConnected)return null;
 const target=cardAnchor(fx,to),source=cardAnchor(fx,o.from),hint=target?b:source?a:null;
 const raw=o.size||hint&&{w:hint.w,h:hint.h}||{w:54,h:76};
 const w=Number(raw.w),h=Number(raw.h);if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return null;
 const k=Math.min(1,140/w,196/h,Math.max(16,(globalThis.innerWidth||globalThis.window?.innerWidth||390)*.36)/w,Math.max(24,(globalThis.innerHeight||globalThis.window?.innerHeight||844)*.34)/h),size={w:w*k,h:h*k};
 const visual=o.node||(source?o.from:kind==='play'&&target?to:BACK);
 return {from:o.from,to:target?to:b,node:visual,size,flip:target&&(kind==='draw'||kind==='deal')&&o.flip!==false,hide:target?'auto':false,land:false,trail:false,target};
}

const roll = (fx, o, sign) => {   // value가 있으면 숫자를 굴린다
  const v = num(o.value), a = num(o.amount); if (o.count===false||o.numberPresented===true||v == null || !o.el) return null;
  return fx.countTo(o.el, v, { from: a == null ? null : v - sign * Math.abs(a) });
};
const floatNumber=(fx,anchor,text,o,style={})=>{if(o.popup===false||o.numberPresented===true||text==null)return;return fx.float(anchor,text,{...style,eventId:o.eventId,subject:o.numberSubject,art:o.numberArt!==false});};
const dim = (fx, els, ms) => els.forEach(c => fx.anim(c, [{ filter: 'grayscale(0) brightness(1)' }, { filter: 'grayscale(.9) brightness(.7)', offset: 0.25 }, { filter: 'grayscale(.9) brightness(.7)', offset: 0.85 }, { filter: 'grayscale(0) brightness(1)' }], { duration: ms, composite: 'replace' }));

export const SCENES = {
  // ── 카드·조각 움직임 ──
  // 덱(from)에서 카드들(els)을 차례로 깐다. flip:false면 뒷면 그대로
  async deal(fx, o) {
    const els = listOf(o.els || o.to).filter(Boolean).slice(0,40); if (!o.from || !els.length) return;
    await Promise.all(els.map((c, i) => fx.wait(i * 85).then(() => {
      const flight=cardTravel(fx,o,c,'deal');if(!flight)return;fx.sfx('card.deal', { pitch: 0.9 + Math.min(i, 8) * 0.05 });return fx.fly({...flight,dur:420,arc:.16,spin:-6+(i%5)*3,fromScale:.8});
    })));
    fx.sfx('ui.tap'); if (o.el) fx.ring(o.el, { color: '#fff2c4', power: 0.8 });
  },
  // 덱(from)에서 한 장(to)을 뽑는다 — 날면서 뒤집혀 앞면으로
  async draw(fx, o) {
    if (!o.from || !o.to) return;
    const flight=cardTravel(fx,o,o.to,'draw');if(!flight)return;fx.sfx('card.draw');await fx.fly({...flight,dur:460,arc:.2,spin:8});
    fx.sfx('card.flip'); if(flight.target)fx.glint(o.to);
    if (lvOf(o) >= 3) { fx.glow(o.to, o.color || '#ffd76a'); fx.burst(o.to, { kind: 'star', color: GOLD, n: 8 }); }
  },
  // 손패(from) → 놓는 자리(to). 탁! 강(3)이면 잠깐 멈춤 + 금빛 고리
  async play(fx, o) {
    if (!o.from || !o.to) return; const k = K(o);
    const flight=cardTravel(fx,o,o.to,'play');if(!flight)return;fx.sfx('card.slide');await fx.fly({...flight,dur:440,arc:.24,spin:-8});
    fx.sfx('card.slam'); fx.buzz(Math.round(14 * k));
    const p = flight.target?fx.slam(o.to,{power:1.1*k}):Promise.resolve();
    if (lvOf(o) >= 3) { await fx.hitstop(70); fx.shockwave(o.to, { color: o.color || '#ffd76a', power: 0.8 }); }
    return p;
  },
  // 타일·건물 놓기 — 톡, 먼지
  async place(fx, o) {
    if (!o.to) return;
    if (o.from) { fx.sfx('card.slide', { pitch: 1.1 }); await fx.fly({ from: o.from, to: o.to, node: o.node || (isEl(o.from) ? o.from : TILE), dur: 400, arc: 0.24, spin: o.spin ?? 90, land: false }); }
    fx.sfx('tile.place'); fx.buzz(10);
    return fx.slam(o.to, { power: 0.8 * K(o) });
  },
  // 말·토큰 이동 — 짧게 통통 뛰어 도착
  async move(fx, o) {
    if (!o.from || !o.to) return;
    fx.sfx('ui.tap', { pitch: 0.8 });
    await fx.fly({ from: o.from, to: o.to, node: o.node || o.from, dur: 360, arc: 0.45, land: true, trail: false });
    fx.sfx('tile.place', { pitch: 1.3 }); return fx.pop(o.to, 1.15);
  },
  // 버리기 — 휙 날아가며 사라짐 (to가 없으면 아래로 떨어짐)
  async discard(fx, o) {
    if (!o.from) return; const r = fx.rect(o.from); if (!r) return;
    fx.sfx('card.slide', { pitch: 0.85 });
    const to = o.to || { x: r.x + 30, y: r.y + 120, w: r.w, h: r.h };
    const flight=cardTravel(fx,o,to,'discard');if(!flight)return;return fx.fly({...flight,dur:420,arc:.1,spin:24,scale:.8,fade:!o.to,hide:false});
  },
  // 덱 섞기 — 좌우로 촤라락
  async shuffle(fx, o) {
    const el = o.el || o.from; if (!el) return;
    fx.sfx('card.shuffle');
    await fx.anim(el, [{ transform: 'translateX(0) rotate(0)' }, { transform: 'translateX(-9px) rotate(-4deg)', offset: 0.2 }, { transform: 'translateX(9px) rotate(4deg)', offset: 0.45 }, { transform: 'translateX(-6px) rotate(-2deg)', offset: 0.7 }, { transform: 'translateX(0) rotate(0)' }], { duration: 520, easing: 'ease-in-out' });
    fx.sfx('card.slam', { pitch: 1.3 }); return fx.pop(el, 1.08);
  },
  // 공개 — 차례로 뒤집기(els 또는 el)
  async reveal(fx, o) {
    const els = listOf(o.els || o.el).filter(e=>isEl(e)&&e.isConnected); if (!els.length) return;
    for (const [i, e] of els.entries()) { fx.sfx('reveal', { pitch: 0.9 + Math.min(i, 6) * 0.1 }); fx.flip(e); if (i < els.length - 1) await fx.wait(220); }
    await fx.wait(260);
    if (lvOf(o) >= 2) { fx.sfx('fx.sparkle'); fx.ring(els[Math.floor(els.length / 2)], { color: o.color || '#ffd76a', power: 1.6 }); }
  },

  // ── 자원·점수 ──
  // 이득. from이 있으면 칩·동전이 from → el로 촤르륵
  async gain(fx, o) {
    const el = o.el || o.to; if (!el) return; const n = num(o.amount), txt = plus(o.amount);
    if (o.from) {
      fx.sfx('chip.many');
      await fx.flyMany(Math.max(1, Math.min(o.count ?? (n ? Math.abs(n) : 4), 8)), { from: o.from, to: el, node: o.node || CHIP, dur: 440, arc: 0.32 }, 55);
      fx.sfx('coin'); fx.burst(el, { kind: 'coin', n: 5, spread: 40 });
    } else {
      fx.sfx('res.gain'); fx.glow(el, o.color || '#ffd76a'); fx.burst(el, { kind: 'star', color: o.color ? [o.color, '#ffffff'] : GOLD, n: 9 });
    }
    fx.buzz(12); if (txt) floatNumber(fx,el,txt,o,{size:24+4*lvOf(o),color:o.color});
    return roll(fx, { ...o, el }, 1);
  },
  // 손해 — 붉게 흔들림
  loss(fx, o) {
    const el = o.el || o.to; if (!el) return; const txt = minus(o.amount);
    fx.sfx('res.loss'); fx.buzz(25);
    if (lvOf(o) >= 2) fx.flash('#ff2a1a', 0.12 * K(o));
    if (txt) floatNumber(fx,el,txt,o,{size:26});
    fx.shake(el, 8 * K(o));
    return roll(fx, { ...o, el }, -1);
  },
  // 점수 확정(라운드 정산·최종 점수) — 숫자가 굴러 오르고 금빛
  async score(fx, o) {
    const el = o.el; if (!el) return; const txt = plus(o.amount);
    fx.sfx('coin'); fx.sfx('fx.sparkle');
    fx.glow(el, o.color || '#ffd76a'); fx.burst(el, { kind: 'star', color: GOLD, n: 12 });
    if (txt) floatNumber(fx,el,txt,o,{size:32,color:o.color});
    if (lvOf(o) >= 3) fx.rays(el, { color: o.color || '#ffd76a', power: 0.8, dur: 1300 });
    return roll(fx, o, 1);
  },
  // 회복 — 초록 빛이 피어오름
  async heal(fx, o) {
    const el = o.el || o.to; if (!el) return; const txt = plus(o.amount);
    fx.sfx('heal'); fx.buzz(10);
    fx.aura(el, { color: o.color || '#7dff9a', power: 0.6 * K(o), dur: 1000 });
    fx.burst(el, { kind: 'ember', color: GREEN, n: 14, dur: 900 });
    if (txt) floatNumber(fx,el,txt,o,{size:28,color:'#7dff9a',kind:'health'});
    fx.pop(el, 1.1);
    return roll(fx, { ...o, el }, 1);
  },
  // 강화(버프·레벨업) — 몸에 기운이 감돎
  async powerUp(fx, o) {
    const el = o.el || o.to; if (!el) return;
    fx.sfx('power.up'); fx.buzz(18);
    fx.aura(el, { color: o.color || '#ffb347', power: K(o), dur: 1300 });
    fx.burst(el, { kind: 'ember', color: o.color ? [o.color, '#ffffff'] : GOLD, n: 16, dur: 1000 });
    await fx.wait(220);
    fx.pop(el, 1.16); fx.ring(el, { color: o.color || '#ffd76a', power: 1.2 });
    const t = o.text ?? plus(o.amount); if (t) floatNumber(fx,el,t,o,{size:26,color:o.color||'#ffd76a'});
    return roll(fx, { ...o, el }, 1);
  },
  // 연속 — count가 클수록 커짐
  combo(fx, o) {
    const el=o.el;if(!el)return;const c=num(o.count)??num(o.amount)??2;if(c<2)return;const intensity=Math.min(6,c);
    fx.sfx('fx.sparkle',{pitch:Math.min(1.4,.9+intensity*.08)});fx.buzz(10+intensity*4);
    floatNumber(fx,el,o.text||`${c} COMBO`,o,{size:Math.min(44,22+c*3),color:o.color||'#ffd76a'});
    fx.burst(el,{kind:'star',color:GOLD,n:6+intensity*2});fx.ring(el,{color:o.color||'#ffd76a',power:.8+intensity*.15});
    if(c>=3&&o.mine!==false){fx.shockwave(el,{color:o.color||'#ffd76a',power:Math.min(1.5,intensity*.25)});if(lvOf(o)>=3&&c>=5)fx.shakeScreen(Math.min(6,intensity),220);}
    return fx.pop(el,1.12+Math.min(.15,intensity*.03));
  },

  // ── 전투 ──
  // 피격. from이 있으면 from이 to로 날아가 때린다
  async hit(fx, o) {
    const e = o.to || o.el; if (!e) return; const k = K(o), strong = lvOf(o) >= 3, txt = minus(o.amount);
    if (o.from) { fx.sfx('card.slide'); await fx.fly({ from: o.from, to: e, node: o.node || o.from, dur: 340, arc: 0.12, scale: 0.75, hide: false, land: false, trail: '#ffb38a' }); }
    fx.sfx(strong ? 'hit.heavy' : 'hit.light'); fx.buzz(Math.round(28 * k));
    fx.ring(e, { color: o.color || '#ff5a4e', power: 1.2 * k }); fx.burst(e, { color: o.color ? [o.color, '#ffffff'] : RED, n: Math.round(12 * k), spread: 60 });
    if(strong&&o.mine!==false){fx.flash('#ff2a1a',.12*k);await fx.hitstop(Math.round(55*k));fx.shakeScreen(4*k,220);} if (txt) floatNumber(fx,e,txt,o,{size:26+4*lvOf(o)});
    const r = roll(fx, { ...o, el: e }, -1);
    await fx.shake(e, 10 * k); return r;
  },
  // 치명타 — 하얗게 번쩍 → 긴 멈춤 → 충격파 → 큰 흔들림
  async crit(fx, o) {
    const e = o.to || o.el; if (!e) return; const txt = minus(o.amount);
    if (o.from) { fx.sfx('card.slide', { pitch: 0.9 }); await fx.fly({ from: o.from, to: e, node: o.node || o.from, dur: 300, arc: 0.08, scale: 0.8, hide: false, land: false, trail: '#ffffff' }); }
    fx.sfx('hit.heavy'); fx.sfx('alert', { pitch: 1.2 }); fx.buzz([40, 30, 80]);
    if(o.mine!==false)fx.flash('#ffffff',.25,200);
    fx.shockwave(e, { color: o.color || '#ff5a4e', power: 1.4 });
    fx.burst(e, { color: RED, n: 22, spread: 90 }); fx.burst(e, { kind: 'star', color: ['#ffffff', '#ffd76a'], n: 8 });
    if(o.mine!==false){await fx.hitstop(95);fx.shakeScreen(7,300);}
    if (txt) floatNumber(fx,e,txt+'!',o,{size:40});
    fx.float(e, o.text || 'CRITICAL', { size: 16, dy: -86, color: '#ffffff' });
    const r = roll(fx, { ...o, el: e }, -1);
    await fx.shake(e, 14); return r;
  },
  // 막기·방어 — 푸른 방패, 튕겨 냄
  async block(fx, o) {
    const e = o.to || o.el; if (!e) return;
    if (o.from) { fx.sfx('card.slide'); await fx.fly({ from: o.from, to: e, node: o.node || o.from, dur: 300, arc: 0.1, scale: 0.7, hide: false, land: false, trail: false }); }
    fx.sfx('block'); fx.buzz(20);
    fx.ring(e, { color: o.color || '#7ec8ff', power: 1.5 }); fx.burst(e, { color: BLUE, n: 14, spread: 70 });
    fx.glow(e, o.color || '#7ec8ff');
    await fx.hitstop(50);
    const t = o.text ?? (num(o.amount) ? `막음 ${num(o.amount)}` : '막음'); fx.float(e, t, { size: 22, color: '#b9e3ff' });
    return fx.pop(e, 1.12);
  },
  // 탈락·격파
  async eliminate(fx, o) {
    const e = o.el || o.to; if (!e) return;
    fx.sfx('eliminate'); fx.buzz(60); fx.flash('#ff2a1a', 0.3);
    fx.burst(e, { color: RED, n: 16, spread: 80 }); fx.shockwave(e, { color: '#ff3b2f', power: 1 });
    await fx.hitstop(120);
    fx.shakeScreen(10, 450); fx.burst(e, { kind: 'smoke', n: 9, color: '#3a2f2a' });
    fx.anim(e, [{ filter: 'grayscale(0) brightness(1)' }, { filter: 'grayscale(1) brightness(.55)', offset: 0.3 }, { filter: 'grayscale(1) brightness(.55)', offset: 0.8 }, { filter: 'grayscale(0) brightness(1)' }], { duration: 1500, composite: 'replace' });
    if (o.text) fx.float(e, o.text, { size: 24, color: '#ff6b5e' });
    return fx.shake(e, 12);
  },
  // 경고(위험·마감 임박)
  alert(fx, o) {
    fx.sfx('alert'); fx.buzz([20, 40, 20]);
    if(o.mine!==false&&lvOf(o)>=3)fx.flash('#ff8a2a',.10);
    if (o.el) { fx.glow(o.el, o.color || '#ff6b2f'); fx.shake(o.el, 5); }
    return o.text ? fx.banner(o.text, { sub: o.sub || 'WARNING', color: o.color || '#ffb38a', hold: 500 }) : fx.wait(300);
  },
  // 화면 전체 쿵
  impact(fx, o) { fx.sfx('hit.heavy'); fx.buzz(40); if (o.el) fx.shockwave(o.el, { color: o.color || '#ffffff', power: 1 }); return fx.shakeScreen(10 * K(o), 420); },

  // ── 흐름 ──
  // 턴 시작. mine:false(봇 차례)면 띠 없이 그 자리만 살짝 빛남 — 봇 속도를 늦추지 않는다
  turnStart(fx, o) {
    if (o.mine === false) { fx.sfx('turn.other'); return o.el ? fx.glow(o.el, o.color || '#b9e3ff') : null; }
    fx.sfx('turn.mine'); fx.buzz(8);
    if (o.el) fx.glow(o.el, o.color || '#ffd76a');
    return fx.banner(o.text || '내 턴', { sub: o.sub ?? 'YOUR TURN', color: o.color || '#ffe9a8' });
  },
  roundEnd(fx, o) { fx.sfx('round.end'); return fx.banner(o.text || '라운드 종료', { sub: o.sub ?? 'ROUND', color: o.color || '#b9e3ff' }); },
  async win(fx, o) {
    const el = o.el;
    fx.sfx('win.sting'); fx.buzz([40, 60, 80]); fx.flash('#ffd76a', 0.28);
    if (el) fx.rays(el, { color: '#ffd76a', power: 1, dur: 2200 });
    fx.banner(o.text || '승리!', { sub: o.sub ?? 'VICTORY', hold: 900 });
    if (el) { fx.glow(el, '#ffd76a'); fx.burst(el, { kind: 'confetti', color: CONFETTI, n: 30, spread: 110 }); }
    await fx.wait(250); if (el) fx.burst(el, { color: GOLD, n: 18, spread: 90 });
    return fx.wait(900);
  },
  lose(fx, o) {
    fx.sfx('lose.sting'); fx.buzz(50);
    const board = o.board || (o.el && o.el.parentNode);
    if (board) dim(fx, [...board.children].filter(c => !c.classList.contains('fx-layer')), 1600);
    if (o.el) fx.burst(o.el, { kind: 'smoke', n: 8, color: '#5a5a62' });
    return fx.banner(o.text || '패배', { sub: o.sub ?? 'DEFEAT', color: '#aab3c2', hold: 900 });
  },
  // Local card events: never shake the whole board or clone player panels.
  async cardAction(fx,o){
    const el=o.el||o.to,kind=o.kind||'break';
    const sounds={break:'card.slam',reverse:'card.slide',skip:'block',chain:'tile.place',penalty:'res.loss',reward:'res.gain',shield:'block',charge:'alert',blast:'eliminate',steal:'card.slide',foodCombo:'fx.sparkle',absorb:'res.gain',consume:'res.loss',grow:'power.up',trickWin:'card.slam',trickLoss:'card.slide',scoreChain:'fx.sparkle',tileJoin:'tile.place',stitch:'tile.place',ceramicCrack:'res.loss',territory:'fx.sparkle',seal:'power.up',wildLanding:'tile.place',roadFlow:'card.slide',harvest:'res.gain',pest:'res.loss',predation:'card.slam',buildRise:'power.up',stamp:'ui.tap',rowLock:'block',cashAward:'res.gain',dicePattern:'power.up',summit:'win.sting',fall:'res.loss',railFlow:'card.slide',tradeDeal:'card.slide',incomePulse:'res.gain',delivery:'power.up',battleClash:"hit.heavy",pirateFlag:"power.up",cardErase:"card.slide",stealthScan:"block",alarmSweep:"alert",equipmentLock:"power.up",patrolSweep:"tile.place",reverseLink:"power.up",clueLens:"fx.sparkle",evidenceThread:"power.up",lockRelease:"power.up",roomReveal:"reveal",suspicionMark:"alert",ritualJoin:"power.up",fireFront:"alert",smokeCurl:"tile.place",waterJet:"block",rescueBeacon:"res.gain",wallCollapse:"hit.heavy",trainCouple:"tile.place",mazeShift:"tile.place",treasureBloom:"power.up",scienceOrbit:"power.up",militaryAdvance:"hit.light",wonderRise:"power.up",ringJourney:"power.up",fortressClaim:"tile.place"};
    if(!Object.hasOwn(sounds,kind))return;
    const rect=fx.rect(el);if(!rect||![rect.x,rect.y,rect.w,rect.h].every(Number.isFinite)||rect.w<=0||rect.h<=0||isEl(el)&&!el.isConnected)return;
    if(o.sound!==false)fx.sfx(sounds[kind],{eventId:o.eventId,subject:o.subject||kind,gain:kind==='chain'?.55:.78});
    if(!fx.on)return;
    const colors={blast:'#ff754b',charge:'#ff9b58',penalty:'#ff8b7b',reward:'#c3ed9b',shield:'#90e6bf',reverse:'#a8e6ff',break:'#ffd4a3',skip:'#ffe2a4',chain:'#ffe0a0',steal:'#c5d8ff',foodCombo:'#ffcf86',absorb:'#b9f5da',consume:'#e2c5a1',grow:'#a9e99a',trickWin:'#ffe1a0',trickLoss:'#aebed2',scoreChain:'#ffe4a0',tileJoin:'#c8eaf0',stitch:'#ecd4ac',ceramicCrack:'#dbe5ec',territory:'#b2d4a0',seal:'#efcf86',wildLanding:'#b8a482',roadFlow:'#ffe7b1',harvest:'#f6d78a',pest:'#b8a38e',predation:'#ffc179',buildRise:'#f0d39a',stamp:'#c3f7db',rowLock:'#f3d889',cashAward:'#e5da94',dicePattern:'#e0d9ff',summit:'#ffdc95',fall:'#c1a995',railFlow:'#b1e4ff',tradeDeal:'#e9d2a0',incomePulse:'#ffe5a5',delivery:'#b7f2d2',battleClash:"#fff0ce",pirateFlag:"#fff1c2",cardErase:"#f6ead8",stealthScan:"#d7f9e4",alarmSweep:"#ffdfb7",equipmentLock:"#e3f5ff",patrolSweep:"#fff2bc",reverseLink:"#e4fff4",clueLens:"#fff3cb",evidenceThread:"#f5edcc",lockRelease:"#fff3d6",roomReveal:"#fff1ca",suspicionMark:"#ffe1ec",ritualJoin:"#d9ffe8",fireFront:"#ffdc91",smokeCurl:"#dce1e4",waterJet:"#e2faff",rescueBeacon:"#eeffd6",wallCollapse:"#efdcbd",trainCouple:"#fff2c7",mazeShift:"#fff1d1",treasureBloom:"#fff8cf",scienceOrbit:"#e5fff3",militaryAdvance:"#ffe0b0",wonderRise:"#fff4d0",ringJourney:"#fff1b1",fortressClaim:"#f1e8ba"};
    const color=Array.isArray(o.color)?o.color[0]:o.color||colors[kind];
    if(o.text)fx.float(el,o.text,{color,size:kind==='blast'||kind==='reward'?23:18,dy:-28,dur:560,eventId:o.eventId,subject:'label',art:false});
    if(['blast','shield','reward','charge','seal','cashAward','summit'].includes(kind))fx.ring(el,{color,power:kind==='blast'?1.25:.75});
    if(kind==='blast'){fx.burst(el,{kind:'smoke',color:'#6c463a',n:7,spread:40,dur:600});fx.buzz(38,{eventId:o.eventId});}
    if(kind==='charge'||kind==='shield')fx.buzz(kind==='charge'?[14,28,14]:16,{eventId:o.eventId});
    if(kind==='penalty'&&o.power>=3)fx.buzz(24,{eventId:o.eventId});
    return fx.cardAction(el,{kind,color:o.color,power:Math.max(.5,Math.min(1.5,Number(o.power)||1)),direction:Number.isFinite(o.direction)?o.direction:1});
  },
  // Dream effects own their optional sound; caller can opt out for a shared event.
  dream(fx,o){
    const el=o.el||o.to,kind=o.kind||'mist';
    const sounds={mist:'reveal',nightmare:'alert',gate:'power.up',key:'fx.sparkle',seal:'block',prophecy:'reveal',dissolve:'res.loss',capture:'power.up',spell:'cut.charge',escape:'win.sting'};
    if(!Object.hasOwn(sounds,kind))return;
    if(o.sound!==false)fx.sfx(sounds[kind],{eventId:o.eventId,subject:'dream:'+kind,gain:kind==='mist'?.55:.85});
    if(!el||!fx.on)return;
    if(o.text&&fx.level>=2)fx.float(el,o.text,{color:o.textColor||'#f2e3ff',size:17,dy:-22,dur:540,eventId:o.eventId,subject:'dream-label',art:false});
    return fx.dream(el,{kind,power:o.power,color:o.color});
  },
  // 자연/생태 연출은 시각 효과만 담당한다. 소리는 사건의 기존 소유자가 재생한다.
  nature(fx,o){return fx.nature(o.el||o.to,{kind:o.kind,power:o.power,color:o.color});},
  // 스킬 컷씬 — o를 fx.cutscene에 그대로(card, title, sub, line, voice, targets, amount, style, img, key)
  cutscene(fx, o) { return fx.cutscene({ ...o, card: o.card || o.from || o.el, targets: o.targets || o.els || (o.to ? [o.to] : []) }); }
};
// 옛 이름 → 새 이름
export const SCENE_ALIAS = { chips: 'gain', out: 'eliminate', turn: 'turnStart', round: 'roundEnd', powerup: 'powerUp', critical: 'crit' };
export const SCENE_NAMES = Object.keys(SCENES);

// 장면 설명(시험장·문서용): 이름 → [한 줄 설명, 쓰는 옵션]
export const SCENE_DOC = {
  deal: ['덱에서 카드들을 차례로 깐다', 'from, els, flip?'], draw: ['덱에서 한 장 뽑아 손패로(뒤집으며)', 'from, to'], play: ['손패 → 놓는 자리, 탁!', 'from, to, power?'],
  place: ['타일·건물 놓기(톡, 먼지)', 'to, from?, node?'], move: ['말·토큰 이동(통통)', 'from, to'], discard: ['버리기(휙 사라짐)', 'from, to?'],
  shuffle: ['덱 섞기', 'el'], reveal: ['차례로 뒤집어 공개', 'els'], gain: ['이득(from이 있으면 칩이 날아옴)', 'el, amount, from?, value?'],
  loss: ['손해(붉게 흔들림)', 'el, amount, value?'], score: ['점수 확정(금빛, 숫자 굴림)', 'el, amount, value'], heal: ['회복(초록 기운)', 'el, amount, value?'],
  powerUp: ['강화·버프(기운이 감돎)', 'el, amount?, text?'], combo: ['연속(숫자가 클수록 큼)', 'el, count'], hit: ['피격(날아가 때림)', 'to, from?, amount, power?'],
  crit: ['치명타(번쩍·충격파·큰 흔들림)', 'to, from?, amount'], block: ['막기(푸른 방패)', 'to, from?, amount?'], eliminate: ['탈락·격파', 'el'],
  alert: ['경고(위험·마감)', 'el?, text?'], impact: ['화면 전체 쿵', 'el?'], turnStart: ['턴 시작(mine:false면 조용히)', 'text?, el?, mine?'],
  cardAction: ['카드 사건 전용 국소 연출', 'el, kind, color?, text?, power?, direction?, sound?, eventId?, subject?'],
  dream: ['꿈·마법·악몽 연출', 'el, kind, power?, color?, text?, sound?, eventId?'],
  nature: ['자연·생태 입자', 'el, kind, power?, color?, eventId?'],
  roundEnd: ['라운드 띠', 'text?, sub?'], win: ['승리', 'el, text?'], lose: ['패배', 'el, board?'], cutscene: ['스킬 컷씬', 'card, title, targets, amount, style …']
};

// 옛 장면 호출(playScene(fx, 이름, {hand, deck, play, me, score, opp, pot, tile, board}, o))을 새 옵션으로 바꿔 실행한다 — fx-kit 예전 예제 호환용.
const pick = a => (a && a.length ? a[Math.floor(Math.random() * a.length)] : null);
export function fromBag(name, t = {}, o = {}) {
  const opp = t.opp && t.opp.length ? t.opp[Math.min(o.target ?? Math.floor(Math.random() * t.opp.length), t.opp.length - 1)] : null;
  const card = o.card || pick(t.hand);
  switch (SCENE_ALIAS[name] || name) {
    case 'deal': return { from: t.deck, els: t.hand, el: t.me };
    case 'play': return { ...o, from: card, to: t.play };
    case 'draw': return { ...o, from: t.deck, to: card };
    case 'gain': return name === 'chips' ? { ...o, from: t.pot, el: t.score, node: t.chip, amount: o.amount ?? 5 } : { ...o, el: t.score, amount: o.amount ?? 4 };
    case 'loss': return { ...o, el: t.score, amount: o.amount ?? 2 };
    case 'hit': case 'crit': case 'block': return { ...o, from: t.play, to: opp, amount: o.amount ?? 3 };
    case 'eliminate': return { ...o, el: opp };
    case 'reveal': return { ...o, els: t.opp };
    case 'place': return { ...o, from: t.deck, to: t.tile, node: t.tileNode || TILE };
    case 'win': case 'lose': return { ...o, el: t.me, board: t.board };
    case 'cutscene': return { ...o, card: o.card || t.play, targets: o.targets || t.opp || [] };
    default: return { ...o, el: o.el || t.score || t.me };
  }
}
// fx-kit 예전 사용법: playScene(fx, 'hit', { play: cardEl, opp: [enemyEl] })
export async function playScene(fx, name, t = {}, o = {}) { return fx.play(name, fromBag(name, t, o)); }
