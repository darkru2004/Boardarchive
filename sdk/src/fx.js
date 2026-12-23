import { SCENES, SCENE_ALIAS, SCENE_NAMES } from './fxscenes.js';
import {canvasDpr,appendBounded} from '../core/render-budget.js';
// 공통 연출 엔진 v2 (모든 게임 공용) — 움직임 · 입자 · 화면 연출 · 소리 · 진동
// 게임은 ctx.fx로 받는다: const fx = ctx.fx.scope(게임루트)
// v1 호출(fly/flyMany/pop/slam/shake/flip/glow/float/burst/sfx/buzz/wait/rect/union)은 이름·옵션 그대로 받고 속만 새것이다.
// 그래서 게임 코드를 고치지 않아도 v2 움직임이 나온다.
//
// ── 새로 생긴 것 ──
// fx.fly({..., hide, trail, flip, land})   hide: 도착 자리를 날아가는 동안 숨김('auto' 기본) · trail: 잔상 색 또는 false · flip: 날면서 뒤집어 도착 자리 모습으로
// fx.burst(el, { kind: 'spark'|'confetti'|'coin'|'ember'|'smoke'|'star', color, n, spread })
// fx.dust(el) 먼지  · fx.ring(el, {color}) 충격파 고리 · fx.glint(el) 광택이 쓸고 지나감
// fx.shakeScreen(세기) 화면 흔들림 · fx.hitstop(ms) 잠깐 멈춤 · fx.flash(색, 세기) 화면 번쩍임
// fx.countTo(el, 숫자, {from}) 숫자 굴러 올라가기 · fx.banner('내 턴', {sub, color}) 가운데 띠
// fx.seq([함수, 대기ms, ...]) 순서 잇기 · fx.lock() 입력 잠금(누르면 건너뛰기) → 돌려받은 함수로 풀기 · fx.skip() 진행 중 연출 즉시 끝내기
// fx.level 0 끔 · 1 줄임 · 2 보통 · 3 화려 / fx.speed 속도 배율
//
// ── 4단계 ──
// fx.play('hit', { from, to, amount }) 공용 장면 묶음(sdk/src/fxscenes.js) — 게임은 장면 이름 한 줄만 쓴다
// fx.material(카드, { kind: 'glare'|'holo'|'foil', tilt }) 카드 재질(3D 기울기·광택·홀로그램) → 돌려받은 함수로 떼기
// fx.shockwave(el) · fx.aura(el) · fx.rays(el) WebGL 빛 효과(안 되는 기기·세기 3 미만은 캔버스 효과로 대신)
// fx.anim(el, keyframes, {duration}) 요소에 움직임 한 번(게임 위에 얹힘)
//
// 설정(localStorage): ba_fx(움직임) ba_sfx(효과음) ba_haptic(진동) '0'이면 끔 · ba_fxlv(세기 0~3, 기본 3) · ba_fxspd(속도 0.8/1/1.3)
//                     ba_shake(화면 흔들림 '0'이면 끔) · ba_sfxvol(효과음 음량 0~100, 기본 80). 테스트(?fast=1)에서는 전부 꺼짐.

const LS = k => { try { return localStorage.getItem(k); } catch { return null; } };
export const fxPrefs = {
  get level() { const v = LS('ba_fxlv'); return v == null ? 3 : Math.max(0, Math.min(3, Math.round(+v) || 0)); },
  get motion() { return LS('ba_fx') !== '0' && this.level > 0; },
  get sound() { return LS('ba_sfx') !== '0'; },
  get haptic() { return LS('ba_haptic') !== '0'; },
  get speed() { const v = +LS('ba_fxspd'); return v > 0.3 && v < 3 ? v : 1; },
  get dialogueSpeed(){const v=+LS('ba_dialogue_speed');return v===1.3||v===.8?v:1;},
  get screenShake() { return LS('ba_shake') !== '0'; },
  get voice() { return LS('ba_voice') !== '0'; },
  get voiceVol() { const v = LS('ba_voicevol'); return v == null ? 0.9 : Math.max(0, Math.min(1, (+v || 0) / 100)); },
  get volume() { const v = LS('ba_sfxvol'); return v == null ? 0.8 : Math.max(0, Math.min(1, (+v || 0) / 100)); },
  get cutscene() { const v = LS('ba_cut'); return v === 'first' || v === 'off' ? v : 'all'; },   // 컷씬: all 항상 · first 처음만 · off 끔
  set(k, on) { try { localStorage.setItem(k, on ? '1' : '0'); } catch {} if(k==='ba_sfx'){applyVolume();if(!on){stopSynth();SoundHook.stopSfx?.()}}if(k==='ba_voice')SoundHook.voiceChanged?.();if(k==='ba_haptic'&&!on){try{globalThis.navigator?.vibrate?.(0)}catch{}} },
  setVal(k, v) { try { localStorage.setItem(k, String(v)); } catch {} if (k === 'ba_sfxvol') applyVolume(); if (k === 'ba_voicevol' && SoundHook.voiceChanged) SoundHook.voiceChanged(); }
};

export const FX_PRESETS=Object.freeze({low:{level:1,speed:1.3,shake:false,cut:'off'},standard:{level:2,speed:1,shake:true,cut:'first'},high:{level:3,speed:1,shake:true,cut:'all'}});
export function applyFxPreset(id,prefs=fxPrefs){const p=FX_PRESETS[id];if(!p)return false;prefs.set('ba_fx',true);prefs.setVal('ba_fxlv',p.level);prefs.setVal('ba_fxspd',p.speed);prefs.set('ba_shake',p.shake);prefs.setVal('ba_cut',p.cut);return true}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const rectOf = x => {
  if (!x) return null;
  const r = x.getBoundingClientRect ? x.getBoundingClientRect() : x;
  return { x: r.left ?? r.x, y: r.top ?? r.y, w: r.width ?? r.w ?? 0, h: r.height ?? r.h ?? 0,
    get cx() { return this.x + this.w / 2; }, get cy() { return this.y + this.h / 2; } };
};
const isEl = x => !!(x && x.nodeType === 1);
// One viewport-space overlay, never a normal-flow child of a game.
const fxPortalParent = () => document.fullscreenElement || document.body;
const validFlightRect = r => !!r && [r.x,r.y,r.w,r.h].every(Number.isFinite) && r.w>0 && r.h>0;
const GHOST_PROPS='display position inset top right bottom left width height min-width min-height max-width max-height aspect-ratio box-sizing padding margin border border-radius box-shadow background background-image background-size background-position background-repeat color font font-family font-size font-weight line-height text-align white-space text-shadow letter-spacing opacity visibility overflow object-fit object-position transform transform-origin filter z-index align-items justify-content place-items place-content flex flex-direction flex-wrap gap grid-template-columns grid-template-rows fill stroke stroke-width'.split(' ');
function freezeGhostVisual(source,ghost){
  if(!source?.isConnected||!ghost)return;
  const a=[source,...source.querySelectorAll('*')],b=[ghost,...ghost.querySelectorAll('*')],win=source.ownerDocument.defaultView;
  for(let i=0;i<Math.min(a.length,b.length,96);i++){const n=b[i];if(!n.style)continue;const c=win.getComputedStyle(a[i]);for(const k of GHOST_PROPS){const v=c.getPropertyValue(k);if(v)n.style.setProperty(k,v);}for(let j=0;j<c.length;j++){const k=c[j];if(k.startsWith('--')&&/^--(?:fd|fk|ba-|c$|ink|gold|card)/.test(k)){const v=c.getPropertyValue(k);if(v)n.style.setProperty(k,v);}}}
}
function isolateGhost(g){for(const n of [g,...g.querySelectorAll('*')]){for(const k of ['id','name','tabindex','aria-grabbed','autofocus'])n.removeAttribute(k);if(n.style)n.style.setProperty('pointer-events','none','important');}g.setAttribute('aria-hidden','true');g.inert=true;for(const [k,v] of Object.entries({position:'fixed',left:'0',top:'0',right:'auto',bottom:'auto',margin:'0','min-width':'0','min-height':'0','max-width':'none','max-height':'none',transform:'none',visibility:'visible',opacity:'1','box-sizing':'border-box','transform-origin':'50% 50%'}))g.style.setProperty(k,v,['transform','opacity','visibility'].includes(k)?'':'important');}


// ---------- 곡선 ----------
const EASE = {
  out: t => 1 - (1 - t) ** 3,
  inOut: t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  // 시작에 살짝 뒤로 당겼다가(준비) 끝에 살짝 지나쳤다 돌아옴(착지) — 카드가 "던져지는" 느낌
  throw: t => { const c1 = 0.9, c2 = c1 * 1.525; return t < 0.5 ? ((2 * t) ** 2 * ((c2 + 1) * 2 * t - c2)) / 2 : ((2 * t - 2) ** 2 * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2; },
  spring: (t, z = 0.42, w = 16) => 1 - Math.exp(-z * w * t) * Math.cos(w * Math.sqrt(1 - z * z) * t)
};

// ---------- 소리: 파일 없이 합성 (WebAudio) ----------
// 바로 소리(dry) + 울림(reverb) 두 갈래 → 압축기 → 스피커. 재생할 때마다 음 높이를 살짝 바꿔 같은 소리 반복 느낌을 줄인다.
export const SoundHook = { play: null, say: null, voiceChanged: null, stopVoice:null, stopSfx:null };   // 소리 파일 재생기(sdk/src/sounds.js)가 채워 넣는다. 비어 있으면 합성음만.
let comp = null, AC = null, master = null, dry = null, verb = null, noiseBuf = null, PITCH = 1, synthOwner,SYNTH_GAIN=1;
const synthSources=new Set(),MAX_SYNTH_SOURCES=96;
function stopSynth(owner){for(const rec of [...synthSources])if(owner===undefined||rec.owner===owner)rec.stop()}
function trackSynth(src,nodes){let done=false;const finish=()=>{if(done)return;done=true;synthSources.delete(rec);src.onended=null;for(const n of nodes)try{n.disconnect()}catch{}};const rec={owner:synthOwner,stop(){try{src.stop()}catch{}finish()}};synthSources.add(rec);src.onended=finish;return finish;}
function audio() {
  if (AC) return AC;
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  AC = new C();
  comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.002; comp.release.value = 0.15;
  master = AC.createGain(); master.connect(comp); comp.connect(AC.destination); applyVolume();
  dry = AC.createGain(); dry.connect(master);
  const conv = AC.createConvolver(), len = Math.floor(AC.sampleRate * 1.6), ir = AC.createBuffer(2, len, AC.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; }
  conv.buffer = ir; verb = AC.createGain(); const vg = AC.createGain(); vg.gain.value = 0.55; verb.connect(conv); conv.connect(vg); vg.connect(master);
  noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return AC;
}
// 소리 파일 재생기가 같은 압축기·음량 경로를 쓰도록 내어 준다
export function audioBus() { const a = audio(); return a ? { AC: a, master, comp, dry, verb } : null; }
function applyVolume() { if (master) master.gain.value = fxPrefs.sound ? 0.9 * fxPrefs.volume : 0; }
if (typeof window !== 'undefined') {   // 폰은 첫 터치 이후에만 소리가 난다 → 첫 터치에 깨워 둔다
  const wake = () => { if(!fxPrefs.sound&&!fxPrefs.voice)return;try{const a = audio(); if (a && a.state === 'suspended') a.resume().catch(()=>{});}catch{} };
  window.addEventListener('pointerdown', wake, { passive: true });
}
function out(g, rev) { g.connect(dry); if (rev) { const s = AC.createGain(); s.gain.value = rev; g.connect(s); s.connect(verb);return [s]; }return []; }
function tone(t0, { f = 440, f2 = null, dur = 0.12, type = 'sine', vol = 0.3, attack = 0.003, rev = 0, lp = 0 }) {
  if(synthSources.size>=MAX_SYNTH_SOURCES)return;vol*=SYNTH_GAIN;const o = AC.createOscillator(), g = AC.createGain(); f *= PITCH; if (f2) f2 *= PITCH;
  o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  let n = o; if (lp) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
  n.connect(g); const finish=trackSynth(o,[o,n,g,...out(g,rev)]);try{o.start(t0);o.stop(t0+dur+0.03)}catch{finish()}
}
function noise(t0, { dur = 0.08, vol = 0.3, type = 'bandpass', f = 2500, f2 = null, q = 1.2, attack = 0.001, rev = 0 }) {
  if(synthSources.size>=MAX_SYNTH_SOURCES)return;vol*=SYNTH_GAIN;const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; s.playbackRate.value = 0.8 + Math.random() * 0.4;
  fl.type = type; fl.frequency.setValueAtTime(f * PITCH, t0); if (f2) fl.frequency.exponentialRampToValueAtTime(f2 * PITCH, t0 + dur); fl.Q.value = q;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(fl); fl.connect(g); const finish=trackSynth(s,[s,fl,g,...out(g,rev)]);try{s.start(t0,Math.random()*0.5);s.stop(t0+dur+0.03)}catch{finish()}
}
const bell = (t, f, vol = 0.12, dur = 0.5, rev = 0.3) => { tone(t, { f, dur, vol, rev }); tone(t, { f: f * 2.76, dur: dur * 0.45, vol: vol * 0.35, rev }); tone(t, { f: f * 5.4, dur: dur * 0.2, vol: vol * 0.15, rev }); };
const SOUNDS = {
  diceFloor: (t,g=1) => { noise(t,{dur:.035,vol:.20*g,type:'lowpass',f:1100,q:.8});tone(t,{f:180,f2:100,dur:.045,vol:.15*g}); },
  diceWall: (t,g=1) => { noise(t,{dur:.028,vol:.22*g,f:2100,q:1.6});tone(t,{f:480,f2:290,dur:.052,vol:.18*g}); },
  diceClack: (t,g=1) => { noise(t,{dur:.018,vol:.24*g,f:4200,q:1.3});tone(t,{f:1800,f2:1400,dur:.026,vol:.12*g});tone(t,{f:3100,dur:.018,vol:.06*g}); },
  diceSettle: (t,g=1) => { noise(t,{dur:.015,vol:.10*g,f:1800,q:1});tone(t,{f:320,f2:200,dur:.022,vol:.08*g}); },
  tap: t => { noise(t, { dur: 0.02, vol: 0.4, f: 3800, q: 3 }); tone(t, { f: 1400, f2: 900, dur: 0.025, vol: 0.12 }); },                                  // 딸깍
  chip: t => { tone(t, { f: 2900, dur: 0.06, vol: 0.16 }); tone(t, { f: 4400, dur: 0.04, vol: 0.1 }); tone(t, { f: 6100, dur: 0.025, vol: 0.06 }); noise(t, { dur: 0.012, vol: 0.28, type: 'highpass', f: 6000 }); },   // 짤깍(사기 칩)
  chips: t => { for (let i = 0; i < 8; i++) { PITCH = rnd(0.9, 1.12); SOUNDS.chip(t + i * 0.034 + Math.random() * 0.02); } },                              // 촤르륵
  card: t => { noise(t, { dur: 0.14, vol: 0.34, f: 900, f2: 4200, q: 0.9, attack: 0.025 }); noise(t + 0.09, { dur: 0.04, vol: 0.12, type: 'highpass', f: 6000 }); },   // 슥
  deal: t => { noise(t, { dur: 0.05, vol: 0.38, f: 2600, f2: 1200 }); tone(t, { f: 160, f2: 70, dur: 0.07, vol: 0.26 }); },                                  // 척
  slam: t => { tone(t, { f: 140, f2: 42, dur: 0.3, vol: 0.75, rev: 0.15 }); tone(t, { f: 70, f2: 35, type: 'triangle', dur: 0.32, vol: 0.3 }); noise(t, { dur: 0.15, vol: 0.5, type: 'lowpass', f: 900, f2: 150, rev: 0.2 }); noise(t, { dur: 0.02, vol: 0.35, f: 3000, q: 1 }); },   // 탁!
  place: t => { tone(t, { f: 600, f2: 540, dur: 0.07, vol: 0.3 }); tone(t, { f: 1650, dur: 0.03, vol: 0.1 }); noise(t, { dur: 0.025, vol: 0.3, f: 1200, q: 2 }); tone(t, { f: 150, f2: 90, dur: 0.06, vol: 0.2 }); },   // 톡(나무 타일)
  pick: t => { tone(t, { f: 620, f2: 1250, dur: 0.09, type: 'triangle', vol: 0.16 }); noise(t, { dur: 0.015, vol: 0.15, type: 'highpass', f: 5000 }); tone(t + 0.06, { f: 1250, dur: 0.14, vol: 0.06, rev: 0.25 }); },
  flip: t => { noise(t, { dur: 0.035, vol: 0.3, f: 1800, q: 1.5 }); noise(t + 0.05, { dur: 0.03, vol: 0.26, f: 3600, q: 1.5 }); tone(t + 0.05, { f: 300, f2: 180, dur: 0.04, vol: 0.1 }); },   // 파락
  gain: t => { [784, 988, 1175, 1568].forEach((f, i) => bell(t + i * 0.055, f, 0.13, 0.45, 0.35)); noise(t + 0.05, { dur: 0.3, vol: 0.05, type: 'highpass', f: 7000, attack: 0.06 }); },   // 띠리링
  bad: t => { tone(t, { f: 300, f2: 190, dur: 0.3, type: 'sawtooth', vol: 0.1, lp: 1400, rev: 0.2 }); tone(t + 0.02, { f: 150, f2: 95, dur: 0.32, type: 'square', vol: 0.07, lp: 900 }); noise(t, { dur: 0.12, vol: 0.18, type: 'lowpass', f: 400 }); },
  out: t => { tone(t, { f: 220, f2: 40, dur: 0.6, vol: 0.55, rev: 0.35 }); noise(t, { dur: 0.55, vol: 0.38, type: 'lowpass', f: 1200, f2: 90, rev: 0.4 }); tone(t, { f: 110, f2: 52, dur: 0.55, type: 'sawtooth', vol: 0.09, lp: 600 }); },   // 탈락
  win: t => { [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.08, { f, dur: 0.24, type: 'triangle', vol: 0.16, rev: 0.3 }));
    [523, 659, 784, 1047].forEach(f => tone(t + 0.34, { f, dur: 1.2, vol: 0.07, attack: 0.03, rev: 0.5 }));
    [2093, 2637, 3136, 4186].forEach((f, i) => bell(t + 0.36 + i * 0.05, f, 0.05, 0.6, 0.5)); noise(t + 0.34, { dur: 0.8, vol: 0.05, type: 'highpass', f: 8000, attack: 0.1, rev: 0.4 }); },
  lose: t => { [392, 370, 330, 262].forEach((f, i) => tone(t + i * 0.16, { f, dur: 0.38, type: 'triangle', vol: 0.12, lp: 2000, rev: 0.4 })); tone(t + 0.48, { f: 131, dur: 1.1, vol: 0.12, attack: 0.08, rev: 0.4 }); },
  // v2 추가
  whoosh: t => { noise(t, { dur: 0.26, vol: 0.28, f: 400, f2: 2600, q: 0.8, attack: 0.12 }); },
  impact: t => { SOUNDS.slam(t); noise(t, { dur: 0.05, vol: 0.4, type: 'highpass', f: 2500 }); tone(t, { f: 55, f2: 30, dur: 0.5, vol: 0.35, rev: 0.3 }); },
  sparkle: t => { for (let i = 0; i < 5; i++) bell(t + i * 0.045, rnd(1800, 3600), 0.05, 0.4, 0.5); },
  rise: t => { tone(t, { f: 180, f2: 900, dur: 0.45, type: 'sawtooth', vol: 0.07, lp: 2400, attack: 0.2, rev: 0.3 }); noise(t, { dur: 0.45, vol: 0.12, f: 600, f2: 4000, attack: 0.3 }); },
  coin: t => { bell(t, 1976, 0.1, 0.35, 0.2); bell(t + 0.07, 2637, 0.1, 0.5, 0.3); },
  tick: t => { noise(t, { dur: 0.01, vol: 0.25, type: 'highpass', f: 4000 }); tone(t, { f: 2200, dur: 0.02, vol: 0.06 }); },
  // 4단계 추가
  clang: t => { noise(t, { dur: 0.03, vol: 0.45, f: 3200, q: 1.5 }); [523, 1187, 1793, 2470, 3150].forEach((f, i) => tone(t, { f, dur: 0.38 - i * 0.05, vol: 0.12 - i * 0.017, type: i ? 'sine' : 'triangle', rev: 0.35 })); tone(t, { f: 180, f2: 110, dur: 0.08, vol: 0.25 }); },   // 쨍(방패)
  chime: t => { [880, 1109, 1319, 1760].forEach((f, i) => bell(t + i * 0.07, f, 0.09, 0.7, 0.55)); noise(t, { dur: 0.5, vol: 0.04, type: 'highpass', f: 6000, attack: 0.15, rev: 0.5 }); },   // 회복
  power: t => { tone(t, { f: 220, f2: 880, dur: 0.5, type: 'triangle', vol: 0.12, attack: 0.25, rev: 0.4 }); tone(t + 0.05, { f: 330, f2: 1320, dur: 0.45, vol: 0.08, attack: 0.2, rev: 0.4 }); noise(t, { dur: 0.5, vol: 0.1, f: 800, f2: 5000, attack: 0.35, rev: 0.3 }); bell(t + 0.45, 1760, 0.08, 0.6, 0.5); }   // 강화
};
// 소리 칸 이름 → 합성음 (소리 파일 체계가 없는 곳(fx-kit 단독)에서도 칸 이름으로 부르면 소리가 나게)
// core/sounds.json의 공용 칸과 같아야 한다(테스트가 검사). 앱에서는 소리 체계가 칸을 처리하므로 이 표는 쓰이지 않는다.
export const SYNTH_ALIAS = {
  'dice.floor': ['diceFloor', 1], 'dice.wall': ['diceWall', 1], 'dice.clack': ['diceClack', 1], 'dice.settle': ['diceSettle', 1],
  'ui.tap': ['tap', 1], 'ui.confirm': ['tap', 1.35], 'ui.back': ['tap', 0.8], 'ui.error': ['tap', 0.6],
  'card.draw': ['pick', 1], 'card.play': ['card', 1], 'card.slam': ['slam', 1], 'card.flip': ['flip', 1], 'card.shuffle': ['chips', 1.4], 'card.deal': ['deal', 1], 'card.slide': ['whoosh', 1],
  'tile.place': ['place', 1], 'chip.one': ['chip', 1], 'chip.many': ['chips', 1], 'coin': ['coin', 1], 'res.gain': ['gain', 1], 'res.loss': ['bad', 1],
  'hit.light': ['slam', 1.15], 'hit.heavy': ['impact', 1], 'block': ['clang', 1], 'heal': ['chime', 1], 'power.up': ['power', 1],
  'turn.mine': ['rise', 1], 'turn.other': ['tick', 0.8], 'reveal': ['flip', 1.2], 'round.end': ['tick', 1], 'alert': ['bad', 1.5], 'fx.sparkle': ['sparkle', 1],
  'eliminate': ['out', 1], 'win.sting': ['win', 1], 'lose.sting': ['lose', 1], 'cut.charge': ['rise', 0.7], 'cut.release': ['whoosh', 0.8], 'cut.impact': ['impact', 0.8]
};

// ---------- 컷씬 스타일 ----------
// c: 입자·빛줄기 색, bg: 배경에 번지는 색, flash: 착탄 번쩍임, kind: 모으기 뒤 카드 둘레에 피어나는 입자
export const CUT_STYLES = {
  fire:   { name: '불',   c: ['#ff7a2f', '#ffb347', '#ffd76a'], bg: '#ff4a12', flash: '#ff9a4a', kind: 'ember' },
  ice:    { name: '얼음', c: ['#9be7ff', '#d8f6ff', '#5ab4ff'], bg: '#2f8fff', flash: '#d8f6ff', kind: 'star' },
  light:  { name: '빛',   c: ['#fff3b0', '#ffd76a', '#ffffff'], bg: '#ffcf4a', flash: '#ffffff', kind: 'star' },
  dark:   { name: '어둠', c: ['#b58bff', '#6b34c9', '#e6d4ff'], bg: '#4a1a9e', flash: '#8a5cff', kind: 'smoke' },
  nature: { name: '자연', c: ['#8bdc6a', '#d7f5a0', '#3f9a4a'], bg: '#2f8a3a', flash: '#c8f5a0', kind: 'ember' },
  blood:  { name: '피',   c: ['#ff3b3b', '#b3121e', '#ff8a8a'], bg: '#8a0010', flash: '#ff2a1a', kind: 'ember' }
};
const cutSeen = key => { try { return (JSON.parse(LS('ba_cut_seen') || '[]')).includes(key); } catch { return false; } };
const cutMark = key => { try { const a = JSON.parse(LS('ba_cut_seen') || '[]').filter(k => k !== key); a.push(key); localStorage.setItem('ba_cut_seen', JSON.stringify(a.slice(-300))); } catch {} };
// Cutscene queue belongs to the current game session, not the whole application.

// ---------- 화면에 띄우는 것들 ----------
const CSS = `
.fx-layer{position:fixed;inset:0;pointer-events:none;z-index:9000;overflow:hidden}
.fx-canvas{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
.fx-ghost{position:fixed;left:0;top:0;margin:0;will-change:transform,opacity,filter;pointer-events:none;backface-visibility:hidden;transform-origin:50% 50%}
.fx-float{position:fixed;font:800 22px/1 var(--fd,system-ui);color:#ffd76a;white-space:nowrap;pointer-events:none;transform:translate(-50%,-50%);
  -webkit-text-stroke:1.2px #0009;paint-order:stroke fill;text-shadow:0 3px 0 #0007,0 0 14px currentColor}
.fx-flash{position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen}
.fx-glint{position:fixed;overflow:hidden;pointer-events:none;border-radius:6px}
.fx-glint i{position:absolute;top:-20%;bottom:-20%;width:45%;left:0;background:linear-gradient(100deg,#fff0 0%,#fff8 45%,#fffd 50%,#fff8 55%,#fff0 100%);mix-blend-mode:overlay}
.fx-banner{position:fixed;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;
  background:linear-gradient(90deg,#0000,#000c 18%,#000c 82%,#0000);color:#ffe9a8;text-align:center}
.fx-banner b{font:800 34px/1.05 var(--fd,system-ui);letter-spacing:.04em;text-shadow:0 0 18px currentColor,0 3px 0 #000}
.fx-banner small{font:500 13px var(--fk,system-ui);color:#f3ead2;opacity:.9;margin-top:4px;letter-spacing:.2em}
.fx-lock{position:absolute;inset:0;pointer-events:auto;background:transparent}
.fx-cut{position:absolute;inset:0;pointer-events:auto;overflow:hidden;touch-action:none;cursor:pointer}
.fx-cut-bg{position:absolute;inset:0;background:radial-gradient(circle at 50% 42%,var(--cb) 0%,#000000d0 46%,#000000f0 100%)}
.fx-cut-lines{position:absolute;left:50%;top:42%;width:240vmax;height:240vmax;margin:-120vmax 0 0 -120vmax;opacity:0;mix-blend-mode:screen;
  background:repeating-conic-gradient(from 0deg,#fff0 0deg 5deg,var(--cl) 5.6deg 6.2deg,#fff0 6.8deg 13deg);
  -webkit-mask:radial-gradient(circle,#0000 0 9%,#000 26%,#000 100%);mask:radial-gradient(circle,#0000 0 9%,#000 26%,#000 100%)}
.fx-cut .fx-canvas{z-index:3}
.fx-cut-card{position:absolute;left:0;top:0;margin:0;z-index:2;transform-origin:50% 50%;border-radius:10px;overflow:hidden;box-sizing:border-box}
.fx-cut-card>img{display:block;width:100%;height:100%;object-fit:cover}
.fx-cut-card>.fx-cut-ph{width:100%;height:100%;display:grid;place-items:center;text-align:center;padding:10px;box-sizing:border-box;
  background:linear-gradient(160deg,#3a2f24,#16110c);color:#ffe9a8;font:800 22px/1.2 var(--fd,system-ui);border:3px solid #e8d7a6}
.fx-cut-band{position:absolute;left:0;right:0;z-index:4;display:flex;flex-direction:column;align-items:center;padding:8px 0;
  background:linear-gradient(90deg,#0000,#000d 20%,#000d 80%,#0000);color:var(--ct,#ffe9a8);text-align:center}
.fx-cut-band b{font:900 30px/1.05 var(--fd,system-ui);letter-spacing:.06em;text-shadow:0 0 16px currentColor,0 3px 0 #000}
.fx-cut-band small{font:600 12px var(--fk,system-ui);color:#f3ead2;letter-spacing:.24em;margin-top:4px;opacity:.9}
.fx-cut-subt{position:absolute;left:6%;right:6%;bottom:13%;z-index:4;text-align:center;color:#fff;font:700 17px/1.45 var(--fk,system-ui);
  padding:8px 12px;border-radius:8px;background:#000a;text-shadow:0 2px 0 #000}
.fx-cut-beam{position:absolute;left:0;top:0;z-index:3;height:12px;margin-top:-6px;border-radius:6px;transform-origin:0 50%;mix-blend-mode:screen}
.fx-cut-hint{position:absolute;right:10px;bottom:10px;z-index:4;font:500 11px var(--fk,system-ui);color:#fff9;letter-spacing:.1em}
.fx-gl{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen}
.fx-cut .fx-gl{z-index:3}
.fx-mat{position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:5;overflow:hidden;opacity:var(--mo,0);transition:opacity .2s}
.fx-mat::before{content:"";position:absolute;inset:0;background:radial-gradient(farthest-corner circle at var(--mx,50%) var(--my,50%),#ffffffd0 0%,#ffffff55 20%,#fff0 58%);mix-blend-mode:soft-light}
.fx-mat[data-k=holo]::after{content:"";position:absolute;inset:-2px;mix-blend-mode:color-dodge;opacity:.75;
  background:repeating-linear-gradient(115deg,#ff0084 0%,#fca400 7%,#ffff00 14%,#00ff8a 21%,#00cfff 28%,#cc4cfa 35%,#ff0084 42%);background-size:300% 300%;background-position:var(--mx,50%) var(--my,50%);
  -webkit-mask:radial-gradient(farthest-corner circle at var(--mx,50%) var(--my,50%),#000a 0%,#0006 45%,#0002 100%);mask:radial-gradient(farthest-corner circle at var(--mx,50%) var(--my,50%),#000a 0%,#0006 45%,#0002 100%)}
.fx-mat[data-k=foil]::after{content:"";position:absolute;inset:0;mix-blend-mode:color-dodge;opacity:.85;
  background:radial-gradient(circle at 30% 30%,#fff 0 .8px,#fff0 1.4px) 0 0/9px 9px,radial-gradient(circle at 70% 60%,#fffbe0 0 .7px,#fff0 1.2px) 3px 4px/7px 7px,
  linear-gradient(115deg,#fff0 0%,#ffd76a55 calc(var(--mx,50%) - 18%),#fff3b0aa var(--mx,50%),#ffd76a55 calc(var(--mx,50%) + 18%),#fff0 100%)}
`;
function ensureCss() {
  if (document.getElementById('fx-css')) return;
  const st = document.createElement('style'); st.id = 'fx-css'; st.textContent = CSS; document.head.append(st);
}

// ---------- 입자 (캔버스 한 장) ----------
const SYSTEMS = new Set();
let rafId = 0, lastT = 0, frozenUntil = 0;
const sprites = new Map();
function glowSprite(color) {   // 색마다 빛나는 원 그림을 한 번만 만들어 재사용
  if (sprites.has(color)) return sprites.get(color);
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.18, color); gr.addColorStop(0.5, color + '55'); gr.addColorStop(1, color + '00');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); sprites.set(color, c); if(sprites.size>96)sprites.delete(sprites.keys().next().value); return c;
}
const hex = c => { if (/^#[0-9a-f]{6}$/i.test(c)) return c; if (/^#[0-9a-f]{3}$/i.test(c)) return '#' + [...c.slice(1)].map(x => x + x).join(''); return '#ffd76a'; };
function makeSystem(layer) {
  const cv = document.createElement('canvas'); cv.className = 'fx-canvas'; layer.prepend(cv);
  const sys = { cv, ctx: cv.getContext('2d'), parts: [], layer };
  SYSTEMS.add(sys); return sys;
}
function tick(now) {
  rafId = 0;
  const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
  const frozen = now < frozenUntil;
  let alive = 0;
  for (const s of SYSTEMS) {
    if (!s.cv.isConnected || !s.ctx) { SYSTEMS.delete(s); continue; }
    if(!s.parts.length){if(s.dirty){s.ctx.setTransform(1,0,0,1,0,0);s.ctx.clearRect(0,0,s.cv.width,s.cv.height);s.dirty=false;}continue;}
    s.dirty=true;const r = s.layer.getBoundingClientRect(), dpr = canvasDpr(r.width,r.height,window.devicePixelRatio||1,window.matchMedia?.('(pointer: coarse)')?.matches===true);
    const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (s.cv.width !== W || s.cv.height !== H) { s.cv.width = W; s.cv.height = H; }
    const g = s.ctx; g.setTransform(dpr, 0, 0, dpr, -r.left * dpr, -r.top * dpr); g.clearRect(r.left, r.top, r.width, r.height);
    s.parts = s.parts.filter(p => p.age < p.life);
    for (const p of s.parts) {
      if (!frozen) {
        p.age += dt; p.vx += p.ax * dt; p.vy += p.ay * dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      }
      const u = clamp(p.age / p.life, 0, 1), a = p.alpha * (p.fadeIn ? Math.min(1, u * 6) : 1) * (1 - u) ** (p.fadePow || 1.4);
      const size = p.size + (p.size2 - p.size) * u;
      if (a <= 0.005 || size <= 0) continue;
      g.globalAlpha = a; g.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
      if (p.type === 'dot') { const sp = glowSprite(p.color); g.drawImage(sp, p.x - size, p.y - size, size * 2, size * 2); }
      else if (p.type === 'spark') {   // 진행 방향으로 늘어진 불티
        const sp = Math.hypot(p.vx, p.vy), len = clamp(sp * 0.045, 2, 26), nx = p.vx / (sp || 1), ny = p.vy / (sp || 1);
        g.strokeStyle = p.color; g.lineWidth = size; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - nx * len, p.y - ny * len); g.stroke();
        g.globalAlpha = a * 0.9; g.strokeStyle = '#fff'; g.lineWidth = size * 0.45; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - nx * len * 0.5, p.y - ny * len * 0.5); g.stroke();
      } else if (p.type === 'star') {
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.color; g.beginPath();
        for (let i = 0; i < 8; i++) { const rr = i % 2 ? size * 0.28 : size; const an = (i / 8) * Math.PI * 2; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
        g.closePath(); g.fill(); g.restore();
      } else if (p.type === 'confetti') {
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.cos(p.age * p.flipRate)); g.fillStyle = p.color; g.fillRect(-size, -size * 0.55, size * 2, size * 1.1); g.restore();
      } else if (p.type === 'coin') {
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(Math.cos(p.age * p.flipRate), 1);
        g.fillStyle = '#b8860b'; g.beginPath(); g.arc(0, 0, size, 0, Math.PI * 2); g.fill(); g.fillStyle = p.color; g.beginPath(); g.arc(0, 0, size * 0.78, 0, Math.PI * 2); g.fill(); g.restore();
      } else if (p.type === 'smoke') {
        const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, size); gr.addColorStop(0, p.color); gr.addColorStop(1, p.color + '00');
        g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, size, 0, Math.PI * 2); g.fill();
      } else if (p.type === 'ring') {
        g.strokeStyle = p.color; g.lineWidth = Math.max(0.5, p.width * (1 - u)); g.beginPath(); g.arc(p.x, p.y, size, 0, Math.PI * 2); g.stroke();
      } else if(p.type==='eventGlyph'){
        g.save();g.translate(p.x,p.y);g.lineCap='round';g.lineJoin='round';g.strokeStyle=p.color;g.fillStyle=p.color;
        const q=p.size, t=Math.min(1,u*2.6), ease=1-(1-t)**3, pulse=Math.sin(Math.PI*u), R=q*(.68+.32*ease), k=p.kind;
        g.lineWidth=Math.max(1,q*.055);g.globalAlpha=Math.min(1,p.alpha*Math.min(1,u*8)*Math.min(1,(1-u)*4));
        const path=pts=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};
        if(k==='foodCombo'){
          g.beginPath();g.ellipse(0,q*.17,R,R*.42,0,0,Math.PI*2);g.stroke();
          for(let j=-1;j<=1;j++){g.beginPath();g.moveTo(j*q*.32,q*.03);g.bezierCurveTo(j*q*.32-q*.25,-q*.25,j*q*.32+q*.24,-q*.42,j*q*.32,-q*(.48+.45*ease));g.stroke();}
          if(u>.22){g.lineWidth=q*.045;g.beginPath();g.ellipse(0,q*.17,R*(1+.23*pulse),R*.5,0,0,Math.PI*2);g.stroke();}
        }else if(k==='absorb'||k==='consume'){
          for(let j=0;j<3;j++){const ang=j*Math.PI*2/3+u*Math.PI*1.8,rad=q*(1-.7*ease);g.beginPath();g.arc(0,0,Math.max(q*.15,rad),ang,ang+Math.PI*.46);g.stroke();const x=Math.cos(ang)*rad,y=Math.sin(ang)*rad;g.beginPath();g.arc(x,y,q*.08,0,Math.PI*2);g.fill();}
          g.beginPath();g.arc(0,0,q*(.08+.2*pulse),0,Math.PI*2);g.fill();
        }else if(k==='grow'){
          const h=q*(.25+ease*.9);path([[0,q*.52],[0,q*.52-h]]);for(let j=0;j<3;j++){const y=q*.32-j*h*.26,dir=j%2?1:-1;g.beginPath();g.moveTo(0,y);g.quadraticCurveTo(dir*q*.52*ease,y-q*.4,dir*q*.6*ease,y-q*.22);g.quadraticCurveTo(dir*q*.24*ease,y+q*.08,0,y);g.fill();}
          if(u>.28)path([[-q*.42,-q*.62],[0,-q*.94],[q*.42,-q*.62]]);
        }else if(k==='trickWin'||k==='trickLoss'){
          const sign=k==='trickWin'?1:-1,dy=q*(1-ease)*sign*.55;g.translate(0,dy);
          if(sign>0){path([[-q*.78,-q*.05],[-q*.28,q*.47],[q*.7,-q*.65]]);g.beginPath();g.arc(0,0,R,Math.PI*.2,Math.PI*1.8);g.stroke();}
          else{for(let j=0;j<2;j++){const x=(j-.5)*q*.52;path([[x-q*.24,-q*.48],[x+q*.24,0],[x-q*.24,q*.48]]);}}
        }else if(k==='scoreChain'){
          for(let j=0;j<3;j++){const step=Math.max(0,Math.min(1,u*4-j*.65));if(!step)continue;const x=(j-1)*q*.55,y=q*(.52-.45*j);g.beginPath();g.arc(x,y,q*.15*step,0,Math.PI*2);g.fill();if(j&&step>.3)path([[x-q*.55,y+q*.45],[x-q*.1,y+q*.06]]);}
        }else if(k==='tileJoin'){
          const d=q*.45*(1-ease);for(const sign of [-1,1]){const x=sign*(q*.47+d);path([[x-sign*q*.36,-q*.64],[x+sign*q*.36,-q*.64],[x+sign*q*.36,q*.64],[x-sign*q*.36,q*.64]]);}if(u>.3)path([[0,-q*.62],[0,q*.62]]);
        }else if(k==='stitch'){
          const n=12;g.setLineDash([q*.13,q*.12]);g.beginPath();for(let j=0;j<=Math.floor(ease*n);j++){const a=j/n*Math.PI*2-Math.PI/2,x=Math.cos(a)*q*.86,y=Math.sin(a)*q*.7;j?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();g.setLineDash([]);
        }else if(k==='ceramicCrack'){
          const branches=[[[0,-.9],[.12,-.2],[-.18,.16],[.17,.8]],[[.12,-.2],[.65,-.45]], [[-.18,.16],[-.8,.38]],[[.02,.45],[.7,.7]]];for(const line of branches){const n=Math.max(2,Math.ceil(ease*line.length));path(line.slice(0,n).map(([x,y])=>[x*q,y*q]));}

        }else if(k==='battleClash'){
          const d=q*.7*(1-ease);for(const sign of [-1,1]){g.save();g.translate(sign*d,0);g.rotate(sign*.65);path([[0,-q*.9],[q*.13,-q*.55],[q*.1,q*.42],[-q*.1,q*.42],[-q*.13,-q*.55],[0,-q*.9]]);path([[-q*.32,q*.42],[q*.32,q*.42]]);path([[0,q*.42],[0,q*.8]]);g.restore();}if(u>.25){g.beginPath();g.arc(0,0,R*(.7+pulse*.45),0,Math.PI*2);g.stroke();}
        }else if(k==='pirateFlag'){
          const y=q*(1-ease)*.8;path([[-q*.58,q*.9],[-q*.58,-q*.82+y]]);g.beginPath();g.moveTo(-q*.58,-q*.82+y);g.bezierCurveTo(0,-q*.98+y,q*.16,-q*.35+y,q*.83,-q*.6+y);g.lineTo(q*.83,q*.14+y);g.bezierCurveTo(q*.16,q*.4+y,0,-q*.2+y,-q*.58,-q*.05+y);g.stroke();if(u>.28)path([[-q*.25,.15*q],[0,.38*q],[.53*q,-.18*q]]);
        }else if(k==='cardErase'){
          const z=q*(1-.25*ease);g.setLineDash([q*.15,q*.1]);g.beginPath();g.roundRect(-z*.64,-z*.9,z*1.28,z*1.8,q*.09);g.stroke();g.setLineDash([]);for(let j=0;j<5;j++){const x=(j-2)*q*.25,y=q*(-.65+ease*1.3);path([[x,y],[x+q*.12,y-q*.18]]);}path([[-q*.7,q*.65],[q*.7,-q*.65]]);
        }else if(k==='stealthScan'||k==='patrolSweep'){
          const a=-Math.PI*.9+ease*Math.PI*1.8;g.beginPath();g.arc(0,0,q*.9,0,Math.PI*2);g.setLineDash([q*.13,q*.1]);g.stroke();g.setLineDash([]);g.beginPath();g.moveTo(0,0);g.arc(0,0,q*.86,a-.42,a);g.closePath();g.globalAlpha*=.38;g.fill();g.globalAlpha/=.38;path([[0,0],[Math.cos(a)*q*.92,Math.sin(a)*q*.92]]);if(k==='patrolSweep')for(let j=0;j<3;j++){const b=a-j*.45;g.beginPath();g.ellipse(Math.cos(b)*q*.62,Math.sin(b)*q*.62,q*.11,q*.21,b,0,Math.PI*2);g.fill();}else if(u>.42)path([[-q*.35,0],[-q*.1,q*.26],[q*.4,-q*.37]]);
        }else if(k==='alarmSweep'){
          const z=q*(.85+.15*pulse);path([[0,-z],[-z*.92,z*.67],[z*.92,z*.67],[0,-z]]);path([[0,-z*.38],[0,z*.16]]);g.beginPath();g.arc(0,z*.4,z*.08,0,Math.PI*2);g.fill();for(let j=0;j<2;j++){const rr=z*(1.12+j*.26+.22*ease);g.beginPath();g.arc(0,0,rr,-.9,.9);g.stroke();g.beginPath();g.arc(0,0,rr,2.24,4.04);g.stroke();}
        }else if(k==='equipmentLock'){
          g.rotate((1-ease)*.8);const z=q*.75;for(let j=0;j<6;j++){const a=j*Math.PI/3;g.save();g.rotate(a);g.strokeRect(-q*.12,-q*.98,q*.24,q*.28);g.restore();}g.beginPath();g.arc(0,0,z,0,Math.PI*2);g.stroke();g.beginPath();g.arc(0,0,z*.44,0,Math.PI*2);g.stroke();if(u>.35)path([[-q*.25,0],[-q*.04,q*.22],[q*.32,-q*.23]]);
        }else if(k==='reverseLink'){
          const a=Math.PI*.35+ease*Math.PI*1.5;g.beginPath();g.arc(0,0,q*.8,Math.PI*.35,a);g.stroke();const x=Math.cos(a)*q*.8,y=Math.sin(a)*q*.8;g.save();g.translate(x,y);g.rotate(a+Math.PI/2);path([[-q*.28,-q*.27],[0,0],[-q*.28,q*.27]]);g.restore();if(u>.28){path([[-q*.38,q*.08],[-q*.12,q*.08]]);path([[q*.05,-q*.28],[q*.2,-q*.28],[q*.2,q*.28]]);g.beginPath();g.ellipse(q*.48,0,q*.15,q*.28,0,0,Math.PI*2);g.stroke();}

        }else if(k==='clueLens'){
          const z=q*(1.2-.45*ease),x=-q*.2*(1-ease);g.beginPath();g.arc(x,-q*.16,z*.57,0,Math.PI*2);g.stroke();path([[x+z*.4,z*.25],[x+z*.94,z*.78]]);if(u>.27){path([[-q*.32,-q*.1],[-q*.14,q*.12],[q*.28,-q*.3]]);}
        }else if(k==='evidenceThread'){
          const n=3;for(let j=0;j<n;j++){const a=j*2*Math.PI/n-Math.PI/2,rr=q*(.85-.32*ease),x=Math.cos(a)*rr,y=Math.sin(a)*rr;g.beginPath();g.arc(x,y,q*.15,0,Math.PI*2);g.stroke();const f=Math.max(0,Math.min(1,u*3-j*.18));path([[x,y],[x*(1-f),y*(1-f)]]);}if(u>.4){g.beginPath();g.arc(0,0,q*.2*(1+pulse),0,Math.PI*2);g.fill();}
         }else if(k==='ritualJoin'){
          const a=u*Math.PI*1.3,rr=q*(.9-.18*ease);for(let i=0;i<4;i++){g.save();g.rotate(a+i*Math.PI/2);g.strokeRect(-q*.12,-rr,q*.24,q*.24);g.restore();}g.beginPath();g.arc(0,0,rr,0,Math.PI*2*ease);g.stroke();if(u>.3){g.beginPath();g.moveTo(0,-q*.4);g.lineTo(q*.4,0);g.lineTo(0,q*.4);g.lineTo(-q*.4,0);g.closePath();g.stroke();}
        }else if(k==='lockRelease'){
          const y=-q*.42*ease;g.beginPath();g.arc(q*.1,-q*.32+y,q*.42,Math.PI,Math.PI*2);g.stroke();path([[-q*.32,-q*.32+y],[-q*.32,-q*.05],[q*.52,-q*.32+y]]);g.beginPath();g.roundRect(-q*.58,-q*.06,q*1.16,q*.8,q*.12);g.stroke();g.beginPath();g.arc(0,q*.22,q*.09,0,Math.PI*2);g.fill();path([[0,q*.22],[0,q*.5]]);
        }else if(k==='roomReveal'){
          const d=q*.65*ease;path([[-q*.8,q*.75],[-q*.8,-q*.8],[q*.8,-q*.8],[q*.8,q*.75]]);path([[-q*.78,-q*.72],[-q*.08-d,-q*.45],[-q*.08-d,q*.63],[-q*.78,q*.72]]);path([[q*.78,-q*.72],[q*.08+d,-q*.45],[q*.08+d,q*.63],[q*.78,q*.72]]);if(u>.25)path([[0,-q*.4],[0,q*.42]]);
        }else if(k==='suspicionMark'){
          const w=q*(.95-.2*ease);g.beginPath();g.moveTo(-w,0);g.quadraticCurveTo(0,-w*1.1,w,0);g.quadraticCurveTo(0,w*1.1,-w,0);g.stroke();g.beginPath();g.arc(q*.24*(1-ease),0,q*.22,0,Math.PI*2);g.fill();if(u>.35)path([[-q*.7,q*.68],[q*.7,q*.68]]);
        }else if(k==='fireFront'){
          for(let j=0;j<3;j++){const x=(j-1)*q*.53,y=q*.58,h=q*(.75+.36*Math.sin(u*8+j));g.beginPath();g.moveTo(x-q*.24,y);g.quadraticCurveTo(x-q*.45,y-h*.55,x,y-h);g.quadraticCurveTo(x+q*.1,y-h*.45,x+q*.24,y-h*.62);g.quadraticCurveTo(x+q*.52,y-h*.12,x+q*.24,y);g.closePath();g.stroke();}
        }else if(k==='smokeCurl'){
          for(let j=0;j<3;j++){const y=q*(.68-j*.55)-q*.35*ease;g.beginPath();g.arc(q*.22*Math.sin(u*4+j),y,q*(.3+j*.1),Math.PI*.1,Math.PI*1.8);g.stroke();}
        }else if(k==='waterJet'){
          for(let j=0;j<5;j++){const a=-.85+j*.42,d=q*(.3+1.1*ease);path([[Math.cos(a)*d,Math.sin(a)*d],[Math.cos(a)*(d-q*.35),Math.sin(a)*(d-q*.35)]]);}if(u>.3){g.beginPath();g.ellipse(0,q*.52,q*.85*ease,q*.24*ease,0,0,Math.PI*2);g.stroke();}
        }else if(k==='rescueBeacon'){
          const z=q*(.75+.15*pulse);path([[-z*.25,-z], [z*.25,-z],[z*.25,-z*.25],[z,-z*.25],[z,z*.25],[z*.25,z*.25],[z*.25,z],[-z*.25,z],[-z*.25,z*.25],[-z,z*.25],[-z,-z*.25],[-z*.25,-z*.25],[-z*.25,-z]]);if(u>.25){g.beginPath();g.arc(0,0,q*(1+ease*.3),0,Math.PI*2);g.stroke();}
        }else if(k==='wallCollapse'){
          for(let j=0;j<6;j++){const x=((j%3)-1)*q*.56+(j%2?.1:-.1)*q*ease,y=(Math.floor(j/3)-.5)*q*.55+q*ease*ease*.75;g.save();g.translate(x,y);g.rotate((j%2?1:-1)*ease*.8);g.strokeRect(-q*.23,-q*.2,q*.46,q*.4);g.restore();}

        }else if(k==='trainCouple'){
          g.rotate((Number(p.direction)||0));const d=q*.42*(1-ease);for(const sign of [-1,1]){const x=sign*(q*.42+d);g.beginPath();g.roundRect(x-q*.35,-q*.28,q*.7,q*.56,q*.07);g.stroke();for(const j of [-1,1]){g.beginPath();g.arc(x+j*q*.18,q*.36,q*.09,0,Math.PI*2);g.fill();}}if(u>.26)path([[-q*.1,0],[q*.1,0]]);
        }else if(k==='mazeShift'){
          const d=q*.55*(1-ease);g.rotate((Number(p.direction)||0));for(let j=-1;j<=1;j++){const x=j*q*.58-d;g.strokeRect(x-q*.25,-q*.29,q*.5,q*.58);path([[x-q*.12,0],[x+q*.12,0]]);}path([[q*.36,-q*.55],[q*.88,-q*.55],[q*.68,-q*.78]]);
        }else if(k==='treasureBloom'){
          const h=q*(.52+.28*ease);path([[-q*.78,-h*.15],[-q*.43,-h],[q*.43,-h],[q*.78,-h*.15],[0,q*.85],[-q*.78,-h*.15],[q*.78,-h*.15]]);path([[-q*.43,-h],[0,q*.85],[q*.43,-h]]);if(u>.3){g.beginPath();g.arc(0,0,q*(1.05+.3*ease),0,Math.PI*2);g.stroke();}
        }else if(k==='scienceOrbit'){
          for(let j=0;j<3;j++){g.save();g.rotate(j*Math.PI/3+ease*.7);g.beginPath();g.ellipse(0,0,q*.92,q*.34,0,0,Math.PI*2);g.stroke();const a=u*Math.PI*2+j;g.beginPath();g.arc(Math.cos(a)*q*.92,Math.sin(a)*q*.34,q*.09,0,Math.PI*2);g.fill();g.restore();}g.beginPath();g.arc(0,0,q*.14,0,Math.PI*2);g.fill();
        }else if(k==='militaryAdvance'){
          g.rotate(p.direction<0?Math.PI:0);for(let j=0;j<3;j++){const x=q*(-.75+j*.48+ease*.5);path([[x-q*.23,-q*.4],[x+q*.15,0],[x-q*.23,q*.4]]);}if(u>.25)path([[q*.3,-q*.68],[q*.8,0],[q*.3,q*.68]]);
        }else if(k==='wonderRise'){
          const z=q*(.45+.55*ease);path([[-q*.85,-z*.65],[0,-z],[q*.85,-z*.65],[-q*.85,-z*.65]]);for(let j=-1;j<=1;j++){const x=j*q*.5;g.strokeRect(x-q*.12,-z*.55,q*.24,z*1.15);}path([[-q*.9,z*.7],[q*.9,z*.7]]);
        }else if(k==='ringJourney'){
          const a=ease*Math.PI*2;g.beginPath();g.ellipse(0,0,q*.85,q*.58,-.35,0,a);g.stroke();g.beginPath();g.ellipse(0,0,q*.63,q*.4,-.35,0,a);g.stroke();if(u>.35){g.beginPath();g.arc(0,-q*.62,q*.12,0,Math.PI*2);g.fill();}
        }else if(k==='fortressClaim'){
          const y=q*.75*(1-ease);path([[-q*.83,q*.72],[-q*.83,-q*.65+y],[-q*.52,-q*.65+y],[-q*.52,-q*.35+y],[-q*.15,-q*.35+y],[-q*.15,-q*.65+y],[q*.15,-q*.65+y],[q*.15,-q*.35+y],[q*.52,-q*.35+y],[q*.52,-q*.65+y],[q*.83,-q*.65+y],[q*.83,q*.72],[-q*.83,q*.72]]);g.beginPath();g.roundRect(-q*.21,q*.16,q*.42,q*.56,q*.14);g.stroke();
        }else if(k==='tradeDeal'){
          const d=q*(1-ease)*.48;for(const sign of [-1,1]){const x=sign*(q*.45+d),y=sign*q*.26;g.save();g.translate(x,y);g.rotate(sign*.28);g.beginPath();g.roundRect(-q*.29,-q*.42,q*.58,q*.84,q*.08);g.stroke();g.restore();}
          if(u>.28){path([[-q*.8,-q*.7],[q*.65,-q*.7],[q*.43,-q*.91]]);path([[q*.8,q*.7],[-q*.65,q*.7],[-q*.43,q*.91]]);}
        }else if(k==='incomePulse'){
          for(let j=0;j<3;j++){const t=Math.max(0,Math.min(1,u*4-j*.48)),y=q*(.62-j*.43)-q*.27*t;if(!t)continue;g.beginPath();g.ellipse(0,y,q*.52*t,q*.22*t,0,0,Math.PI*2);g.stroke();if(j===2)path([[-q*.2,y],[0,y-q*.26],[q*.2,y]]);}
        }else if(k==='delivery'){
          const x=q*(-.75+1.05*ease);g.save();g.translate(x,0);g.beginPath();g.roundRect(-q*.65,-q*.4,q*.86,q*.64,q*.07);g.stroke();path([[q*.21,-q*.25],[q*.42,-q*.25],[q*.6,0],[q*.6,q*.24],[q*.21,q*.24]]);for(const w of [-q*.4,q*.35]){g.beginPath();g.arc(w,q*.31,q*.15,0,Math.PI*2);g.stroke();}g.restore();if(u>.4)path([[-q*.25,-q*.65],[0,-q*.4],[q*.55,-q*.95]]);
        }else if(k==='stamp'){
          g.rotate(-.12*(1-ease));const z=q*(1.25-.32*ease);g.strokeStyle=p.color;g.lineWidth=q*.12;g.beginPath();g.roundRect(-z,-z,z*2,z*2,q*.17);g.stroke();path([[-z*.62,0],[-z*.15,z*.42],[z*.65,-z*.5]]);
        }else if(k==='rowLock'){
          const w=q*.69,h=q*.65,close=q*(1-ease);g.lineWidth=q*.10;g.beginPath();g.arc(0,-h*.45-close,w*.58,Math.PI,Math.PI*2);g.stroke();path([[-w*.58,-h*.45-close],[-w*.58,0],[w*.58,0],[w*.58,-h*.45-close]]);
          g.beginPath();g.roundRect(-w,0,w*2,h,q*.12);g.stroke();g.beginPath();g.arc(0,h*.32,q*.11,0,Math.PI*2);g.fill();path([[0,h*.32],[0,h*.68]]);
        }else if(k==='cashAward'){
          for(let j=0;j<3;j++){const a=(j-1)*.20*(1-ease);g.save();g.translate((j-1)*q*.17,-j*q*.20*ease);g.rotate(a);g.beginPath();g.roundRect(-q*.88,-q*.38,q*1.76,q*.76,q*.08);g.stroke();g.beginPath();g.ellipse(0,0,q*.24,q*.25,0,0,Math.PI*2);g.stroke();g.restore();}
        }else if(k==='dicePattern'){
          for(let j=0;j<5;j++){const phase=Math.max(0,Math.min(1,u*6-j*.65));if(!phase)continue;const x=(j-2)*q*.41,y=-q*.15*Math.sin(j*.85),z=q*.17*phase;g.beginPath();g.roundRect(x-z,y-z,z*2,z*2,z*.25);g.stroke();g.beginPath();g.arc(x,y,z*.28,0,Math.PI*2);g.fill();}if(u>.44){g.beginPath();g.arc(0,0,R,Math.PI*1.08,Math.PI*1.92);g.stroke();}
        }else if(k==='summit'){
          path([[-q*.8,q*.64],[-q*.12,-q*.6],[q*.65,q*.64]]);const y=q*.48-1.35*q*ease;path([[0,y+q*.38],[0,y-q*.3],[q*.54,y-q*.12],[0,y+.06]]);
        }else if(k==='fall'){
          const dy=q*(ease*.9-.45);g.translate(0,dy);for(let j=0;j<2;j++){const y=(j-.5)*q*.43;path([[-q*.38,y-q*.2],[0,y+q*.16],[q*.38,y-q*.2]]);} 
        }else if(k==='railFlow'){
          g.rotate(p.direction||0);const x=-q+2*q*ease;path([[-q,-q*.29],[x,-q*.29]]);path([[-q,q*.29],[x,q*.29]]);for(let j=0;j<7;j++){const t=-q+j*q*.3;if(t>x)break;path([[t,-q*.42],[t,q*.42]]);}g.beginPath();g.arc(x,0,q*.13,0,Math.PI*2);g.fill();
        }else if(k==='roadFlow'){
          g.rotate(p.direction||0);const x=-q+2*q*ease;g.lineWidth=q*.085;path([[-q,-q*.24],[x,-q*.24]]);path([[-q,q*.24],[x,q*.24]]);
          for(let j=0;j<3;j++){const z=x-j*q*.36;if(z<-q)continue;path([[z-q*.16,-q*.12],[z,0],[z-q*.16,q*.12]]);}
        }else if(k==='harvest'){
          const h=q*.72*ease;path([[0,q*.65],[0,-h]]);for(let j=0;j<3;j++){const phase=Math.max(0,Math.min(1,u*4-j*.6));if(!phase)continue;const dir=j%2?-1:1,x=dir*q*.42*phase,y=q*.33-j*q*.38;g.beginPath();g.ellipse(x,y,q*.23*phase,q*.3*phase,dir*.4,0,Math.PI*2);g.fill();path([[x,y-q*.24*phase],[x+dir*q*.12,y-q*.37*phase]]);} 
        }else if(k==='pest'){
          const a=q*.18*Math.sin(u*23);g.translate(a,0);g.beginPath();g.ellipse(0,0,q*.48,q*.32,0,0,Math.PI*2);g.fill();for(const sign of [-1,1]){g.beginPath();g.arc(sign*q*.28,-q*.34,q*.18,0,Math.PI*2);g.stroke();}g.beginPath();g.moveTo(q*.45,0);g.quadraticCurveTo(q*.95,q*.1,q*.8,q*.55);g.stroke();
        }else if(k==='predation'){
          const gap=q*(1-.7*ease);for(let j=0;j<2;j++){const sign=j?1:-1;g.beginPath();g.moveTo(-q*.86,sign*gap);for(let i=0;i<5;i++){const x=q*(-.8+i*.4);g.lineTo(x+q*.14,sign*(gap-q*.23));g.lineTo(x+q*.3,sign*gap);}g.stroke();}if(u>.25){g.beginPath();g.arc(0,0,q*(.35+.7*pulse),0,Math.PI*2);g.stroke();}
        }else if(k==='buildRise'){
          const height=q*(.18+.86*ease),bottom=q*.56,top=bottom-height;g.lineWidth=q*.075;path([[-q*.72,bottom],[-q*.72,top],[0,top-q*.38],[q*.72,top],[q*.72,bottom],[-q*.72,bottom]]);
          if(ease>.5){path([[-q*.16,bottom],[-q*.16,bottom-q*.32],[q*.16,bottom-q*.32],[q*.16,bottom]]);path([[-q*.55,top+q*.18],[-q*.29,top+q*.18],[-q*.29,top+q*.43],[-q*.55,top+q*.43],[-q*.55,top+q*.18]]);}
        }else if(k==='territory'||k==='seal'||k==='wildLanding'){
          if(k==='wildLanding'){for(let j=0;j<4;j++){const an=(j-1.5)*.62-Math.PI/2;g.beginPath();g.ellipse(Math.cos(an)*R,Math.sin(an)*R,q*.15,q*.21,an,0,Math.PI*2);g.fill();}g.beginPath();g.ellipse(0,q*.14,q*.37,q*.28,0,0,Math.PI*2);g.fill();}
          else{g.beginPath();for(let j=0;j<=6;j++){const an=j*Math.PI/3-Math.PI/2,x=Math.cos(an)*R,y=Math.sin(an)*R;j?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();if(k==='seal')path([[-q*.45,0],[-q*.08,q*.33],[q*.52,-q*.47]]);}
        }
        g.restore();
      } else if(p.type==='cardShard'||p.type==='cardArrow'||p.type==='cardSlash'){
        g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.fillStyle=p.color;g.strokeStyle=p.color;g.lineWidth=Math.max(1,size*.16);g.lineCap='round';g.lineJoin='round';g.beginPath();
        if(p.type==='cardShard'){g.moveTo(-size*.65,-size);g.lineTo(size*.65,-size*.7);g.lineTo(size*.25,size);g.lineTo(-size*.85,size*.45);g.closePath();g.fill();g.strokeStyle='#ffffff';g.lineWidth=.5;g.stroke();}
        else if(p.type==='cardArrow'){g.arc(0,0,size,.3,Math.PI*1.65);g.stroke();const t=Math.PI*1.65,x=Math.cos(t)*size,y=Math.sin(t)*size;g.beginPath();g.moveTo(x+size*.26,y-size*.02);g.lineTo(x-size*.29,y-size*.32);g.lineTo(x-size*.13,y+size*.29);g.closePath();g.fill();}
        else{g.moveTo(-size,-size*.44);g.lineTo(size*.9,-size*.13);g.lineTo(size,size*.44);g.lineTo(-size*.9,size*.13);g.closePath();g.fill();}
        g.restore();
      } else if (p.type === 'dreamMist') {
        g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.scale(1,.62);
        const grad=g.createRadialGradient(0,0,0,0,0,size);grad.addColorStop(0,p.color);grad.addColorStop(.45,p.color+'99');grad.addColorStop(1,p.color+'00');
        g.fillStyle=grad;g.beginPath();g.arc(0,0,size,0,Math.PI*2);g.fill();g.restore();
      } else if (p.type === 'dreamRune'||p.type === 'dreamSigil') {
        g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.strokeStyle=p.color;g.lineWidth=Math.max(.7,size*.075);g.lineJoin='round';g.lineCap='round';
        if(p.type==='dreamSigil'){
          g.beginPath();g.arc(0,0,size,0,Math.PI*2);g.stroke();
          g.globalAlpha=a*.7;g.beginPath();g.arc(0,0,size*.82,0,Math.PI*2);g.stroke();g.globalAlpha=a;
          for(let i=0;i<6;i++){const t=i*Math.PI/3;g.beginPath();g.moveTo(Math.cos(t)*size*.83,Math.sin(t)*size*.83);g.lineTo(Math.cos(t)*size*1.09,Math.sin(t)*size*1.09);g.stroke();}
          for(let j=0;j<2;j++){g.beginPath();for(let i=0;i<3;i++){const t=i*2*Math.PI/3+j*Math.PI/3-Math.PI/2;g.lineTo(Math.cos(t)*size*.62,Math.sin(t)*size*.62);}g.closePath();g.stroke();}
        }else{
          g.beginPath();g.moveTo(0,-size);g.lineTo(size*.56,0);g.lineTo(0,size);g.lineTo(-size*.56,0);g.closePath();g.moveTo(-size*.8,0);g.lineTo(size*.8,0);g.stroke();
        }
        g.restore();
      } else if(p.type==='dreamGate'){
        g.save();g.translate(p.x,p.y);g.strokeStyle=p.color;g.fillStyle=p.color;g.lineWidth=Math.max(1,size*.055);
        const w=size*.62,h=size,open=Math.sin(Math.min(1,u*1.4)*Math.PI/2)*w*.92;
        g.beginPath();g.moveTo(-w,h*.7);g.lineTo(-w,-h*.26);g.quadraticCurveTo(-w,-h*.93,0,-h);g.quadraticCurveTo(w,-h*.93,w,-h*.26);g.lineTo(w,h*.7);g.stroke();
        g.globalAlpha=a*.42;g.beginPath();g.moveTo(-w,h*.7);g.lineTo(-w,-h*.25);g.quadraticCurveTo(-w,-h*.84,0,-h*.9);g.quadraticCurveTo(w,-h*.84,w,-h*.25);g.lineTo(w,h*.7);g.closePath();g.fill();
        g.globalAlpha=a;for(const side of [-1,1]){g.beginPath();g.moveTo(side*open,-h*.68);g.lineTo(side*w,-h*.25);g.lineTo(side*w,h*.7);g.lineTo(side*open,h*.7);g.closePath();g.stroke();}
        g.restore();
      } else if (p.type === 'natureRipple') {
        g.save(); g.translate(p.x,p.y); g.scale(1,.48);
        g.strokeStyle=p.color; g.lineWidth=Math.max(1,p.width*(1-u)); g.beginPath(); g.arc(0,0,size,0,Math.PI*2); g.stroke(); g.restore();
      } else if (['leaf','grass','petal','stone','drop','wind','shell'].includes(p.type)) {
        g.save(); g.translate(p.x,p.y); g.rotate(p.rot); g.fillStyle=p.color;
        g.beginPath();
        if(p.type==='leaf'){
          g.moveTo(-size,0);g.quadraticCurveTo(-size*.2,-size*1.05,size,0);g.quadraticCurveTo(size*.1,size*.8,-size,0);
          g.fill();g.strokeStyle='#e0edb8';g.lineWidth=.6;g.beginPath();g.moveTo(-size*.65,0);g.lineTo(size*.7,0);g.stroke();
        }else if(p.type==='grass'){
          g.moveTo(-size*.32,size);g.quadraticCurveTo(-size*.8,0,size*.4,-size*1.4);g.quadraticCurveTo(0,-size*.1,size*.25,size);g.closePath();g.fill();
        }else if(p.type==='petal'){
          g.moveTo(0,size*.75);g.bezierCurveTo(-size*1.2,-size*.05,-size*.75,-size,0,-size*.65);g.bezierCurveTo(size*.8,-size,size*1.1,-size*.1,0,size*.75);g.fill();
        }else if(p.type==='drop'){
          g.moveTo(0,-size*1.45);g.quadraticCurveTo(size*1.35,size*.55,0,size);g.quadraticCurveTo(-size*1.35,size*.55,0,-size*1.45);g.fill();
          g.fillStyle='#effcff';g.beginPath();g.ellipse(-size*.28,size*.1,size*.22,size*.45,0,0,Math.PI*2);g.fill();
        }else if(p.type==='wind'){
          g.strokeStyle=p.color;g.lineWidth=Math.max(1,size*.18);g.lineCap='round';g.moveTo(-size*1.6,size*.15);g.bezierCurveTo(-size*.35,-size*.65,size*.75,size*.5,size*1.4,-size*.1);g.stroke();
        }else{
          const points=p.type==='shell'?[[-.9,-.6],[-.35,-.15],[0,-.85],[.45,-.2],[.9,-.5],[.6,.65],[-.55,.85]]:[[-.8,-.25],[-.25,-.8],[.65,-.55],[.9,.25],[.1,.8],[-.65,.55]];
          points.forEach(([x,y],i)=>i?g.lineTo(x*size,y*size):g.moveTo(x*size,y*size));g.closePath();g.fill();
          g.strokeStyle=p.type==='shell'?'#b7a077':'#6f6553';g.lineWidth=.65;g.stroke();
        }
        g.restore();
      } else if (p.type === 'flare') {   // 가운데 번쩍
        const sp = glowSprite(p.color); g.drawImage(sp, p.x - size, p.y - size, size * 2, size * 2);
      }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    alive+=s.parts.length;if(!s.parts.length&&s.dirty){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,s.cv.width,s.cv.height);s.dirty=false;}
  }
  if (alive) rafId = requestAnimationFrame(tick); else lastT = 0;
}
const kick = () => { if (!rafId) rafId = requestAnimationFrame(tick); };
function stopIdleFrame(){if(rafId&&![...SYSTEMS].some(s=>s.parts.length&&s.cv.isConnected)){cancelAnimationFrame(rafId);rafId=0;lastT=0;}}
const P = o => Object.assign({ x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, drag: 2, life: 0.6, age: 0, size: 4, size2: 0, color: '#ffd76a', type: 'dot', rot: 0, vr: 0, alpha: 1, add: true, flipRate: 10 }, o);

// ---------- 도착 자리 숨김 (여러 비행이 겹쳐도 안전하게 숫자로 센다) ----------
const HIDDEN = new WeakMap(), CLIPS = new WeakMap();
function hideEl(el) { const s = HIDDEN.get(el); if (s) s.n++; else { HIDDEN.set(el, { n: 1, v: el.style.visibility }); el.style.visibility = 'hidden'; } }
function showEl(el) { const s = HIDDEN.get(el); if (!s) return; if (--s.n <= 0) { el.style.visibility = s.v; HIDDEN.delete(el); } }

// ---------- WebGL 층: 셰이더로 그리는 빛 효과 (충격파 · 기운 · 빛살) ----------
// 게임판 위 투명 캔버스 1장에 효과 최대 8개를 한 번에 그린다. 안 되는 기기(또는 문맥 잃음)면 캔버스 효과로 대신한다.
let GL_BROKEN = false, GLC = null;   // WebGL 문맥은 페이지에 하나만(브라우저가 문맥 수를 제한한다) — 쓰는 게임판으로 캔버스를 옮겨 붙인다
const GL_VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const GL_FS = `precision mediump float;
uniform vec2 uRes;uniform float uDpr;uniform float uTime;uniform int uN;
uniform vec4 uA[8];uniform vec4 uB[8];uniform vec4 uC[8];
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p*=2.03;a*=.5;}return v;}
float sdBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
  vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr;
  vec3 col=vec3(0.);float al=0.;
  for(int i=0;i<8;i++){
    if(i>=uN)break;
    vec4 A=uA[i];vec4 B=uB[i];vec4 C=uC[i];
    vec2 d=px-A.xy;float t=B.w;float pw=C.y;vec3 k=B.rgb;vec3 c3=vec3(0.);
    if(C.x<1.5){
      float R=max(A.z,A.w)*.5;float e=1.-pow(1.-t,3.);float r=mix(R*.5,R*(1.7+1.4*pw),e);
      float w=(9.+13.*pw)*(1.-.55*t);float L=length(d);float fade=(1.-t)*(1.-t);
      vec3 ring=vec3(exp(-pow((L-r-w*.3)/w,2.)),exp(-pow((L-r)/w,2.)),exp(-pow((L-r+w*.3)/w,2.)));
      float core=exp(-pow((L-r)/(w*.3),2.));
      c3=(ring*mix(k,vec3(1.),.25)*1.5+vec3(core)*.9)*fade+k*exp(-L/(R*.8))*max(0.,1.-t*3.)*.9;
    }else if(C.x<2.5){
      vec2 hb=A.zw*.5;float sd=sdBox(d,hb,min(hb.x,hb.y)*.18);float ang=atan(d.y,d.x);
      float n=fbm(vec2(ang*3.1+C.z,sd*.06-uTime*3.));
      float reach=(8.+20.*pw)*(.2+1.7*n*n);
      float g=sd>0.?exp(-sd/reach):exp(sd/4.)*.45;
      g*=.45+.75*smoothstep(hb.y*1.3,-hb.y*.4,d.y);
      g*=smoothstep(-2.,10.,sd)*.6+.4;
      float env=smoothstep(0.,.15,t)*(1.-smoothstep(.72,1.,t));
      c3=mix(k,vec3(1.),pow(g,4.)*.55)*g*env*(.85+.15*sin(uTime*23.+C.z*10.))*1.05;
    }else{
      float L=length(d);float ang=atan(d.y,d.x);float R=max(A.z,A.w);float rot=uTime*.35+C.z;
      float rays=pow(abs(sin(ang*7.+rot)),10.)+pow(abs(sin(ang*11.-rot*1.3)),14.)*.6;
      float env=smoothstep(0.,.15,t)*(1.-smoothstep(.62,1.,t));
      float g=rays*exp(-L/(R*(.9+pw*.7)))*env*.8+exp(-L/(R*.3))*env*.4;
      c3=mix(k,vec3(1.),.3)*g;
    }
    col+=c3;al+=max(max(c3.r,c3.g),c3.b);
  }
  gl_FragColor=vec4(min(col,vec3(1.)),clamp(al,0.,1.));
}`;
function makeGL() {
  if (GL_BROKEN) return null;
  const cv = document.createElement('canvas'); cv.className = 'fx-gl'; cv.style.display = 'none';
  let gl = null;
  try { gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, depth: false, stencil: false }); } catch { gl = null; }
  if (!gl) { GL_BROKEN = true; return null; }
  let prog;
  try {
    const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, GL_VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, GL_FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) { console.warn('fx: WebGL 효과를 쓸 수 없어 캔버스 효과로 대신합니다', e); GL_BROKEN = true; return null; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const u = { res: U('uRes'), dpr: U('uDpr'), time: U('uTime'), n: U('uN'), a: U('uA'), b: U('uB'), c: U('uC') };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  const A = new Float32Array(32), B = new Float32Array(32), C = new Float32Array(32);
  const g = { cv, layer: null, pin: null, fx: [], raf: 0, last: 0, frames: 0 };
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); GL_BROKEN = true; GLC = null; g.fx.length = 0; cv.remove(); });
  const frame = now => {
    g.raf = 0;
    if (!cv.isConnected || GL_BROKEN) { g.fx.length = 0; g.last = 0; return; }
    const dt = Math.min(0.05, (now - (g.last || now)) / 1000); g.last = now;
    if (now >= frozenUntil) g.fx.forEach(e => { e.age += dt; });
    g.fx = g.fx.filter(e => e.age < e.life);
    if (!g.fx.length) { gl.clear(gl.COLOR_BUFFER_BIT); cv.style.display = 'none'; g.last = 0; return; }
    const r = (g.layer && g.layer.isConnected ? g.layer : cv).getBoundingClientRect(), dpr = canvasDpr(r.width,r.height,Math.min(2,window.devicePixelRatio||1),window.matchMedia?.('(pointer: coarse)')?.matches===true);
    const W = Math.max(1, Math.round(r.width * dpr)), H = Math.max(1, Math.round(r.height * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT);
    g.fx.forEach((e, i) => {
      if (e.el && e.el.isConnected) { const q = rectOf(e.el); if (q && q.w) e.r = q; }   // 움직이는 요소를 따라간다
      A.set([e.r.cx - r.left, e.r.cy - r.top, e.r.w, e.r.h], i * 4);
      B.set([e.c[0], e.c[1], e.c[2], clamp(e.age / e.life, 0, 1)], i * 4);
      C.set([e.type, e.power, e.seed, 0], i * 4);
    });
    gl.uniform2f(u.res, W, H); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.time, (now / 1000) % 600); gl.uniform1i(u.n, g.fx.length);
    gl.uniform4fv(u.a, A); gl.uniform4fv(u.b, B); gl.uniform4fv(u.c, C);
    gl.drawArrays(gl.TRIANGLES, 0, 6); g.frames++;
    g.raf = requestAnimationFrame(frame);
  };
  g.add = e => { g.fx.push(e); if (g.fx.length > 8) g.fx.shift(); cv.style.display = ''; if (!g.raf) g.raf = requestAnimationFrame(frame); };
  return g;
}
export const glInfo = () => ({ broken: GL_BROKEN });
const rgb = c => { const h = hex(c); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };

// ---------- 카드 재질 (3D 기울기 · 광택 · 홀로그램) ----------
const MATS = new WeakMap();
const WARNED = new Set();
let GYRO = null;   // 폰 기울기(선택): 처음 켤 때 한 번만 듣는다
function gyroOn() {
  if (GYRO || typeof window === 'undefined') return;
  GYRO = { x: 0, y: 0, b0: null, g0: null, subs: new Set() };
  window.addEventListener('deviceorientation', e => {
    if (e.beta == null || e.gamma == null) return;
    if (GYRO.b0 == null) { GYRO.b0 = e.beta; GYRO.g0 = e.gamma; }
    GYRO.b0 += (e.beta - GYRO.b0) * 0.02; GYRO.g0 += (e.gamma - GYRO.g0) * 0.02;   // 기준 자세는 천천히 따라온다(들고 있는 각도가 바뀌어도 가운데로 돌아옴)
    GYRO.x = clamp((e.gamma - GYRO.g0) / 18, -1, 1); GYRO.y = clamp((e.beta - GYRO.b0) / 18, -1, 1);
    GYRO.subs.forEach(f => f());
  });
}

// ---------- 엔진 ----------
export function makeFx({ fast = false, game = null } = {}) {
  const reduced = () => typeof window !== 'undefined' && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let disposed=false;
  const hidden=()=>globalThis.document?.hidden===true;
  const sessionOff=()=>disposed||fast||hidden()||!fxPrefs.motion||reduced();
  const off=sessionOff;
  const waits=new Set(),timers=new Set(),cleanups=new Set(),ownedSystems=new Set(),layers=new Set(),portalNodes=new Set(),locks=new Set(),materials=new Map(),cuts=new Set();
  const scopes=new WeakMap(),scopeRecords=new Set(),soundOwner={},seenEvents=new Map(),flightJobs=new Set(),motionClaims=new Map();let rootApi=null;let numberMotion=null,cutQueue=Promise.resolve(),cutPending=0,cutEpoch=0;const cutEvents=new Map(),audioEvents=new Map();let recentAudio=[],lastBuzz=-Infinity;
  function claimAudio(kind,eventId,subject=''){if(eventId==null)return true;if(!['string','number'].includes(typeof eventId)||String(eventId).length>160)return false;const key=JSON.stringify([kind,String(eventId),String(subject)]);if(audioEvents.has(key))return false;audioEvents.set(key,true);if(audioEvents.size>512)audioEvents.delete(audioEvents.keys().next().value);return true;}
  function useNumberMotion(api){if(!disposed)numberMotion=api||null;}
  function ownPortal(node){if(disposed||!node?.remove)return ()=>{};portalNodes.add(node);return ()=>{portalNodes.delete(node);node.remove();};}
  const flightLimit=()=>LV()<=1?8:LV()===2?12:16;
  const wait=ms=>disposed?Promise.resolve():new Promise(resolve=>{let id;const done=()=>{clearTimeout(id);waits.delete(done);resolve()};waits.add(done);id=setTimeout(done,Math.max(0,ms))});
  const later=(fn,ms)=>{if(disposed)return;const id=setTimeout(()=>{timers.delete(id);if(!disposed)fn()},ms);timers.add(id)};
  const safe=fn=>{try{fn()}catch{}};
  function clearParticles(){for(const s of ownedSystems){s.parts.length=0;safe(()=>s.ctx?.clearRect(0,0,s.cv.width,s.cv.height));}}
  function unlockAll(){for(const node of locks)node.remove();locks.clear();}
  function dispose(){if(disposed)return;disposed=true;globalThis.document?.removeEventListener?.('visibilitychange',onVisibility);globalThis.document?.removeEventListener?.('fullscreenchange',onFullscreen);for(const rec of [...scopeRecords])safe(rec.release);scopeRecords.clear();safe(()=>SoundHook.stopVoice?.(game,soundOwner));safe(()=>SoundHook.stopSfx?.(soundOwner));stopSynth(soundOwner);seenEvents.clear();motionClaims.clear();cutEvents.clear();audioEvents.clear();recentAudio=[];cutEpoch++;numberMotion=null;for(const f of [...cuts])safe(f);for(const f of [...waits])safe(f);for(const id of timers)clearTimeout(id);timers.clear();for(const a of RUNNING)safe(()=>a.cancel());RUNNING.clear();for(const f of [...cleanups])safe(f);cleanups.clear();for(const detach of [...materials.values()])safe(detach);materials.clear();unlockAll();clearParticles();for(const s of ownedSystems){SYSTEMS.delete(s);s.cv.remove()}ownedSystems.clear();stopIdleFrame();if(GLC&&layers.has(GLC.layer)){if(GLC.raf)cancelAnimationFrame(GLC.raf);GLC.raf=0;GLC.fx.length=0;GLC.last=0;GLC.pin=null;GLC.layer=null;GLC.cv.remove();}for(const l of layers)l.remove();layers.clear();for(const n of portalNodes)n.remove();portalNodes.clear();}
  function scopeFor(el){if(disposed)return NOFX;for(const rec of [...scopeRecords])if(rec.el){if(rec.el.isConnected)rec.connected=true;else if(rec.connected)rec.release();}if(!el)return rootApi??=build(null);let api=scopes.get(el);if(!api){api=build(el);scopes.set(el,api)}return api;}
  const LV = () => (off() ? 0 : fxPrefs.level);
  const D = ms => ms / fxPrefs.speed;
  const RUNNING = new Set();
  const track = a => { RUNNING.add(a); a.finished.catch(() => {}).then(() => RUNNING.delete(a)); return a; };
  // 요소에 움직임을 더한다(composite add: 게임이 원래 준 기울기·위치 위에 얹힘)
  const anim = (el, frames, opts = {}) => {
    if (off() || !el || !el.animate) return Promise.resolve();
    let a; try { a = el.animate(frames, { composite: 'add', ...opts, duration: D(opts.duration || 300) }); } catch { a = el.animate(frames, { ...opts, duration: D(opts.duration || 300) }); }
    return track(a).finished.catch(() => {});
  };
  const springFrames = (fn, n = 24) => Array.from({ length: n + 1 }, (_, i) => ({ ...fn(i / n), offset: i / n }));

  function build(scopeEl) {
    let layer = null, sys = null, released=false;
    const off=()=>released||sessionOff();
    const localFlights=new Set(),localCuts=new Set(),localAnimations=new Set(),localLocks=new Set(),localMaterials=new Set();let flightEpoch=0;
    const rec={el:scopeEl,connected:!!scopeEl?.isConnected,release:releaseScope,cancel:cancelFlights};scopeRecords.add(rec);
    const track=a=>{RUNNING.add(a);localAnimations.add(a);a.finished.catch(()=>{}).then(()=>{RUNNING.delete(a);localAnimations.delete(a)});return a;};
    const anim=(el,frames,opts={})=>{if(off()||released||!el?.animate)return Promise.resolve();let a;try{a=el.animate(frames,{composite:'add',...opts,duration:D(opts.duration||300)})}catch{try{a=el.animate(frames,{...opts,duration:D(opts.duration||300)})}catch{return Promise.resolve();}}return track(a).finished.catch(()=>{});};
    function cancelFlights(){flightEpoch++;for(const stop of [...localFlights])safe(stop);}
    function cancelLocalEffects(){cancelFlights();for(const a of [...localAnimations])safe(()=>a.cancel());localAnimations.clear();if(sys){sys.parts.length=0;safe(()=>{sys.ctx?.setTransform(1,0,0,1,0,0);sys.ctx?.clearRect(0,0,sys.cv.width,sys.cv.height);});}if(GLC?.layer===layer&&!GLC.pin){GLC.fx.length=0;GLC.cv.style.display='none';}stopIdleFrame();}
    function claimMotion(eventId,subject=''){if(eventId==null)return true;if(disposed||released||!['string','number'].includes(typeof eventId)||String(eventId).length>160||String(subject).length>160)return false;const key=JSON.stringify([String(eventId),String(subject)]);if(motionClaims.has(key))return false;motionClaims.set(key,true);if(motionClaims.size>512)motionClaims.delete(motionClaims.keys().next().value);return true;}
    const getLayer = () => {
      ensureCss();
      const host=fxPortalParent();
      if(!layer){layer=document.createElement('div');layer.className='fx-layer';layer.setAttribute('aria-hidden','true');for(const [k,v] of Object.entries({position:'fixed',inset:'0',margin:'0',width:'auto',height:'auto','pointer-events':'none',overflow:'hidden','z-index':'9000'}))layer.style.setProperty(k,v,'important');layers.add(layer);
        if(scopeEl?.isConnected){const c=getComputedStyle(scopeEl);for(const k of ['--fd','--fk','font-family','color']){const v=c.getPropertyValue(k);if(v)layer.style.setProperty(k,v);}}}
      if(layer.parentNode!==host)host.append(layer);if(scopeEl?.isConnected)rec.connected=true;
      return layer;
    };
    function releaseScope(){if(released)return;released=true;scopeRecords.delete(rec);for(const stop of [...localCuts])safe(stop);cancelFlights();for(const a of [...localAnimations])safe(()=>a.cancel());localAnimations.clear();for(const n of localLocks){locks.delete(n);n.remove();}localLocks.clear();for(const el of localMaterials)if(materials.has(el))safe(materials.get(el));localMaterials.clear();if(sys){ownedSystems.delete(sys);SYSTEMS.delete(sys);sys.cv.remove();sys=null;}if(layer){if(GLC?.layer===layer&&!GLC.pin){GLC.fx.length=0;GLC.cv.remove();GLC.layer=null;}layers.delete(layer);layer.remove();layer=null;}if(scopeEl)scopes.delete(scopeEl);stopIdleFrame();}

    const parts = () => { getLayer(); if (!sys || sys.cv.parentNode!==layer){if(sys){ownedSystems.delete(sys);SYSTEMS.delete(sys)}sys=makeSystem(layer);ownedSystems.add(sys)} return sys; };
    let cutSys = null;   // 컷씬 중에는 입자를 어두운 막 위(컷씬 전용 캔버스)에 그린다
    const emit=list=>{if(off()||released||!list.length)return;const s=cutSys&&cutSys.cv.isConnected?cutSys:parts();appendBounded(s.parts,list,LV()===3?384:LV()===2?192:96);kick();};
    const colors = (c, def) => (Array.isArray(c) ? c : c ? [c] : def).map(hex);
    const lifeWait = sec => wait(D(sec * 1000));
    // WebGL 캔버스(이 게임판 전용, 처음 쓸 때 만든다). 세기 '화려'(3)에서만 쓴다.
    const getGL = () => {
      if (released||GL_BROKEN || LV() < 3) return null;
      if (!GLC) GLC = makeGL(); if (!GLC) return null;
      const L = getLayer();
      if (GLC.pin && GLC.pin.isConnected) return GLC;   // 컷씬 막 안에 붙어 있는 동안은 옮기지 않는다
      GLC.pin = null;
      if (GLC.cv.parentNode !== L) { if (GLC.layer !== L) GLC.fx.length = 0; L.append(GLC.cv); }   // 다른 게임판의 남은 효과는 버린다
      GLC.layer = L;
      return GLC;
    };
    const glFx = (type, el, { color, power, dur }) => {
      const g = getGL(), r = rectOf(el); if (!g || !r || !r.w) return false;
      g.add({ type, el: isEl(el) ? el : null, r, c: rgb(color), power, seed: Math.random() * 6.28, age: 0, life: D(dur) / 1000 });
      return true;
    };
    // 카드 재질 붙이기 (요소 하나)
    function attachMat(el, { tilt = 12, kind = 'glare', lift = true, gyro = false } = {}) {
      if (off() || LV() < 2 || !el.animate) return () => {};
      const old = MATS.get(el);
      if (old && old.ov.isConnected) { old.set({ tilt, kind, lift, gyro }); return old.detach; }
      if(old)old.detach();
      ensureCss();
      const pos0 = el.style.position; if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      const ov = document.createElement('div'); ov.className = 'fx-mat'; el.append(ov);
      let cfg, tx = 0, ty = 0, cx = 0, cy = 0, hov = 0, ch = 0, raf = 0, a = null, ptr = false;
      const base = () => (cfg.kind === 'glare' ? 0 : 0.35);
      const apply = () => {
        const T = `perspective(800px) rotateX(${(-cy * cfg.tilt).toFixed(2)}deg) rotateY(${(cx * cfg.tilt).toFixed(2)}deg) scale(${(1 + (cfg.lift ? 0.045 * ch : 0)).toFixed(4)})`;
        const F = cfg.lift && ch > 0.01 ? `drop-shadow(${(-cx * 6).toFixed(1)}px ${(5 + 9 * ch).toFixed(1)}px ${(6 + 10 * ch).toFixed(1)}px rgba(0,0,0,${(0.38 * ch).toFixed(3)}))` : 'drop-shadow(0 0 0 #0000)';
        const kf = [{ transform: T, filter: F }, { transform: T, filter: F }];
        try { if (!a) a = el.animate(kf, { duration: 1, fill: 'forwards', composite: 'add' }); else a.effect.setKeyframes(kf); } catch {}
        ov.style.setProperty('--mx', (50 + cx * 46).toFixed(1) + '%'); ov.style.setProperty('--my', (50 + cy * 46).toFixed(1) + '%');
        ov.style.setProperty('--mo', Math.min(1, base() + (1 - base()) * Math.max(ch, Math.hypot(cx, cy))).toFixed(3));
      };
      const step = () => { raf = 0; const k = 0.2; cx += (tx - cx) * k; cy += (ty - cy) * k; ch += (hov - ch) * k; apply(); if (Math.abs(tx - cx) + Math.abs(ty - cy) + Math.abs(hov - ch) > 0.002) raf = requestAnimationFrame(step); };
      const go = () => { if (!raf) raf = requestAnimationFrame(step); };
      const onMove = e => { if (off()) return; const r = el.getBoundingClientRect(); if (!r.width) return; tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1); ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1); hov = 1; ptr = true; go(); };
      const onLeave = () => { tx = ty = 0; hov = 0; ptr = false; go(); };
      const onUp = e => { if (e.pointerType !== 'mouse') onLeave(); };
      const onGyro = () => { if (ptr || !cfg.gyro || off()) return; tx = GYRO.x; ty = GYRO.y; hov = 0; go(); };
      el.addEventListener('pointermove', onMove, { passive: true }); el.addEventListener('pointerdown', onMove, { passive: true });
      el.addEventListener('pointerleave', onLeave); el.addEventListener('pointerup', onUp); el.addEventListener('pointercancel', onLeave);
      const set = o => { cfg = { ...o }; ov.dataset.k = cfg.kind; if (cfg.gyro) { gyroOn(); GYRO.subs.add(onGyro); } else if (GYRO) GYRO.subs.delete(onGyro); apply(); };
      let detached=false;
      const detach = () => {
        if(detached)return;detached=true;materials.delete(el);
        if (raf) cancelAnimationFrame(raf); raf = 0; try { a && a.cancel(); } catch {}
        el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerdown', onMove);
        el.removeEventListener('pointerleave', onLeave); el.removeEventListener('pointerup', onUp); el.removeEventListener('pointercancel', onLeave);
        if (GYRO) GYRO.subs.delete(onGyro); ov.remove(); el.style.position = pos0; MATS.delete(el);
      };
      set({ tilt, kind, lift, gyro });
      MATS.set(el, { ov, set, detach });materials.set(el,detach);
      return detach;
    }

    const api = {
      get on() { return !released && !off(); },
      get level() { return LV(); },
      get speed() { return fxPrefs.speed; },
      scope: scopeFor,
      dispose, releaseScope, cancelFlights, cancelLocalEffects, claimMotion, useNumberMotion, ownPortal,

      // ── 날리기 v2 ──
      async fly({ from, to, node, size = null, dur = 430, arc = 0.22, spin = 0, scale = 1, fromScale = 1, delay = 0, fade = false, keep = 0, hide = 'auto', trail, flip = false, land = true } = {}) {
        if (off()||released) return;
        const a=rectOf(from),b=rectOf(to);if(!validFlightRect(a)||!validFlightRect(b))return;
        const epoch=flightEpoch;if(delay)await wait(D(delay));
        if(off()||released||epoch!==flightEpoch||flightJobs.size>=flightLimit())return;
        const lv=LV();
        const source=isEl(node)&&node.isConnected?node:null;
        const mk=n=>{
          let g;if(typeof n==='string'){const d=document.createElement('div');d.innerHTML=n;g=d.firstElementChild||d;}else if(n?.cloneNode)g=n.isConnected?n.cloneNode(true):n;else g=document.createElement('div');
          const connected=isEl(n)&&n.isConnected;
          if(connected)freezeGhostVisual(n,g);
          else if(scopeEl?.isConnected&&g.parentNode===null){
            // Brief off-flow staging retains game CSS for legacy HTML ghosts.
            const stage=document.createElement('div');stage.setAttribute('aria-hidden','true');stage.inert=true;stage.style.cssText='position:fixed!important;left:-10000px!important;top:0!important;width:240px!important;height:300px!important;display:block!important;pointer-events:none!important;opacity:0!important;contain:layout paint!important;';
            try{scopeEl.append(stage);stage.append(g);freezeGhostVisual(g,g);}finally{g.remove();stage.remove();}
          }
          g.classList.add('fx-ghost');isolateGhost(g);getLayer().append(g);return g;
        };
        let g=null,face=null,hideTo=false,finished=false;const runs=[];
        const cleanup=()=>{if(finished)return;finished=true;for(const x of runs)safe(()=>x.cancel());g?.remove();face?.remove();if(hideTo)showEl(to);localFlights.delete(cleanup);flightJobs.delete(cleanup);cleanups.delete(cleanup);};
        flightJobs.add(cleanup);localFlights.add(cleanup);cleanups.add(cleanup);
        let src;
        try{
          g=mk(node);const measured=source?rectOf(source):rectOf(g);
          const raw=size&&size.w>0&&size.h>0?size:validFlightRect(measured)?measured:{w:Math.min(a.w,64),h:Math.min(a.h,90)};
          const w=Number(raw.w),h=Number(raw.h),factor=Math.min(1,Math.max(32,Math.min(240,window.innerWidth*.46))/w,Math.max(40,Math.min(300,window.innerHeight*.50))/h);
          src={w:w*factor,h:h*factor};
          if(![src.w,src.h].every(x=>Number.isFinite(x)&&x>0)){cleanup();return;}
          for(const [k,v] of Object.entries({width:src.w+'px',height:src.h+'px'}))g.style.setProperty(k,v,'important');if(factor<1)g.style.setProperty('overflow','hidden','important');const cap=Math.min(240/src.w,300/src.h,window.innerWidth*.46/src.w,window.innerHeight*.50/src.h);scale=Math.max(.02,Math.min(Number.isFinite(scale)?scale:1,cap));fromScale=Math.max(.02,Math.min(Number.isFinite(fromScale)?fromScale:1,cap));
          // Never copy a whole seat/panel as the front of a card flight.
          const sw=src.w*scale,sh=src.h*scale,match=b.w/sw>.60&&b.w/sw<1.60&&b.h/sh>.60&&b.h/sh<1.60;
          if(flip&&isEl(to)&&match){face=mk(to);face.style.setProperty('width',src.w+'px','important');face.style.setProperty('height',src.h+'px','important');}
          hideTo=isEl(to)&&match&&!fade&&(hide===true||hide==='auto');if(hideTo)hideEl(to);
        }catch(e){cleanup();return;}
        try{
        const x0 = a.cx - src.w / 2, y0 = a.cy - src.h / 2, x1 = b.cx - src.w / 2, y1 = b.cy - src.h / 2;
        const dist = Math.hypot(x1 - x0, y1 - y0), lift = Math.max(26, dist * arc);
        const ease = lv >= 2 ? EASE.throw : EASE.inOut;
        const pos = t => { const p = ease(t), h = Math.sin(Math.PI * clamp(p, 0, 1)); return { x: x0 + (x1 - x0) * p, y: y0 + (y1 - y0) * p - h * lift, h, p }; };
        const N = 28, frames = [], fframes = [];
        let prev = pos(0);
        for (let i = 0; i <= N; i++) {
          const t = i / N, q = pos(t), vx = (q.x - prev.x) * N / Math.max(1, dist) ; prev = q;
          const tilt = lv >= 2 ? clamp(vx * 9, -13, 13) * q.h : 0;
          const lift3d = lv >= 2 ? 1 + 0.16 * q.h : 1 + 0.08 * q.h;
          let sx = (fromScale + (scale - fromScale) * clamp(q.p, 0, 1)) * lift3d, sy = sx;
          if (lv >= 2 && t > 0.9) { const k = (t - 0.9) / 0.1; sx *= 1 + 0.05 * Math.sin(Math.PI * k); sy *= 1 - 0.06 * Math.sin(Math.PI * k); }   // 착지 눌림
          const fl = flip ? Math.abs(Math.cos(Math.PI * t)) : 1;
          const tr = `translate(${q.x}px,${q.y}px) rotate(${spin * clamp(q.p, 0, 1) + tilt}deg) scale(${sx * Math.max(0.02, fl)},${sy})`;
          const op = fade && t > 0.75 ? 1 - (t - 0.75) * 4 : 1;
          const sh = lv >= 2 ? `drop-shadow(0 ${4 + 20 * q.h}px ${5 + 14 * q.h}px rgba(0,0,0,${0.32 + 0.18 * q.h}))` : 'none';
          frames.push({ transform: tr, opacity: face && t > 0.5 ? 0 : op, filter: sh, offset: t });
          if (face) fframes.push({ transform: tr, opacity: t > 0.5 ? op : 0, filter: sh, offset: t });
        }
        const T = D(dur);
        runs.push(track(g.animate(frames, { duration: T, easing: 'linear', fill: 'forwards' })));
        if (face) runs.push(track(face.animate(fframes, { duration: T, easing: 'linear', fill: 'forwards' })));
        // 잔상: 지나온 길에 빛 알갱이를 흘린다
        const tc = trail === false || lv < 3 ? null : hex(trail || '#fff2c4');
        if (tc) {
          const t0 = performance.now(), base = Math.max(3, Math.min(src.w, src.h) * scale * 0.16);
          const step = () => {
            if (off() || !g.isConnected) return; const t = (performance.now() - t0) / T; if (t >= 0.96) return;
            if (performance.now() >= frozenUntil) {
              const q = pos(clamp(t, 0, 1)), cx = q.x + src.w / 2, cy = q.y + src.h / 2;
              emit([P({ x: cx + rnd(-4, 4), y: cy + rnd(-4, 4), size: base * (0.9 + q.h), size2: 0, life: 0.32, alpha: 0.55, color: tc, drag: 4 })]);
            }
            requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }
        try { await Promise.all(runs.map(r => r.finished)); } catch {}
        if (keep) await wait(D(keep));
        }finally{if(cleanups.has(cleanup))cleanup()}
        if(off()||released||epoch!==flightEpoch)return;
        // 도착: 자리가 살짝 눌렸다 펴지고, 화려 단계에서는 먼지가 인다
        if (land && isEl(to) && to.isConnected && !fade) {
          anim(to, [{ transform: 'scale(1.06,.93)' }, { transform: 'scale(.98,1.02)', offset: 0.5 }, { transform: 'scale(1,1)' }], { duration: 170, easing: 'ease-out' });
          if (lv >= 3 && hideTo) api.dust(to, { n: 5, power: 0.6 });
        }
      },
      // 여러 개를 시간차로 (칩 촤르륵). 더미로 모이는 것이라 도착 자리는 숨기지 않는다.
      flyMany(n, opts, gap = 45) {
        n=Number.isFinite(n)?Math.max(0,Math.min(flightLimit(),Math.floor(n))):0;if(!n||off()||released)return Promise.resolve([]);
        const jitter = () => ({ x: (Math.random() - 0.5) * 14, y: (Math.random() - 0.5) * 10 });
        return Promise.all(Array.from({ length: n }, (_, i) => {
          const a = rectOf(opts.from), j = jitter();
          return api.fly({ hide: false, land: i === n - 1, ...opts, from: a && { x: a.x + j.x, y: a.y + j.y, w: a.w, h: a.h }, delay: (opts.delay || 0) + i * gap, spin: (opts.spin || 0) + (Math.random() - 0.5) * 60, trail: i % 2 ? false : opts.trail });
        }));
      },

      // ── 요소 연출 ──
      pop(el, s = 1.22) {   // 스프링처럼 통통: 커졌다 → 살짝 작아졌다 → 제자리
        const k = s - 1;
        return anim(el, [{ transform: 'scale(1)' }, { transform: `scale(${1 + k})`, offset: 0.18 }, { transform: `scale(${1 - k * 0.3})`, offset: 0.42 }, { transform: `scale(${1 + k * 0.15})`, offset: 0.64 }, { transform: `scale(${1 - k * 0.05})`, offset: 0.82 }, { transform: 'scale(1)' }], { duration: 460, easing: 'ease-in-out' });
      },
      slam(el, { power = 1 } = {}) {   // 위에서 내려꽂혀 찌그러졌다 펴지고, 먼지·고리·화면 진동
        if (off() || !el) return Promise.resolve();
        const lv = LV(), rot = rnd(-3, 3) * power;
        const p = anim(el, [
          { transform: `translateY(${-34 * power}px) scale(${1 + 0.2 * power}) rotate(${rot}deg)`, offset: 0 },
          { transform: `translateY(0) scale(${1 + 0.1 * power},${1 - 0.14 * power}) rotate(0deg)`, offset: 0.42 },
          { transform: `scale(${1 - 0.04 * power},${1 + 0.05 * power})`, offset: 0.66 },
          { transform: 'scale(1.01,.995)', offset: 0.84 }, { transform: 'scale(1)', offset: 1 }
        ], { duration: 340, easing: 'cubic-bezier(.55,0,.6,1)' });
        later(() => {
          if (off()) return;
          if (lv >= 2) { api.dust(el, { power }); api.ring(el, { color: '#ffffff', power: 0.7 * power }); }
          if (lv >= 3) api.shakeScreen(2.5 * power, 160);
        }, D(340 * 0.42));
        return p;
      },
      shake(el, px = 7) {   // 감쇠 흔들림 + 붉은 빛
        if (off() || !el) return Promise.resolve();
        const fr = springFrames(t => { const d = Math.exp(-4.2 * t), w = Math.sin(t * Math.PI * 9); return { transform: `translate(${w * px * d}px,${Math.sin(t * Math.PI * 13) * px * 0.35 * d}px) rotate(${w * px * 0.25 * d}deg)` }; }, 30);
        if (LV() >= 2) anim(el, [{ filter: 'drop-shadow(0 0 0 #ff3b2f00) brightness(1)' }, { filter: 'drop-shadow(0 0 12px #ff3b2fee) brightness(1.35)', offset: 0.15 }, { filter: 'drop-shadow(0 0 0 #ff3b2f00) brightness(1)' }], { duration: 420, composite: 'replace' });
        return anim(el, fr, { duration: 440, easing: 'linear' });
      },
      flip(el) {   // 3D로 들렸다 뒤집혀 내려앉음 + 광택
        if (off() || !el) return Promise.resolve();
        const p = anim(el, [
          { transform: 'perspective(700px) translateY(0) rotateY(90deg) scale(.92)', offset: 0 },
          { transform: 'perspective(700px) translateY(-12px) rotateY(-14deg) scale(1.12)', offset: 0.55 },
          { transform: 'perspective(700px) translateY(0) rotateY(5deg) scale(.98)', offset: 0.8 },
          { transform: 'perspective(700px) rotateY(0) scale(1)', offset: 1 }
        ], { duration: 480, easing: 'cubic-bezier(.2,.7,.3,1)' });
        if (LV() >= 2) later(() => api.glint(el), D(260));
        return p;
      },
      glow(el, color = '#ffd76a') {   // 두 번 맥박치는 테두리 빛 + 바깥 고리
        if (off() || !el) return Promise.resolve();
        const c = hex(color);
        if (LV() >= 2) api.ring(el, { color: c, power: 1.2 });
        return anim(el, [
          { boxShadow: `0 0 0 0 ${c}00` }, { boxShadow: `0 0 0 5px ${c}dd, 0 0 30px 8px ${c}99`, offset: 0.2 },
          { boxShadow: `0 0 0 2px ${c}66, 0 0 12px 2px ${c}44`, offset: 0.45 }, { boxShadow: `0 0 0 5px ${c}cc, 0 0 26px 6px ${c}88`, offset: 0.65 }, { boxShadow: `0 0 0 0 ${c}00` }
        ], { duration: 900, easing: 'ease-out', composite: 'replace' });
      },
      // 숫자·글자가 통 튀어나와 떠오름. '-'로 시작하면 붉게 떨림
      float(el, text, { color = null, size = 24, dy = -52, dur = 950, ...options } = {}) {
        if (off()||released) return Promise.resolve(); const r = rectOf(el); if (!r) return Promise.resolve();
        if(numberMotion?.float){const handled=numberMotion.float(el,text,{color,size,dy,dur,...options});if(handled!==null&&handled!==undefined)return handled;}
        const neg = /^[-−]/.test(String(text)); color = color || (neg ? '#ff6b5e' : '#ffd76a');
        const f = document.createElement('div'); f.className = 'fx-float'; f.textContent = text;
        Object.assign(f.style, { left: r.cx + 'px', top: r.cy + 'px', color, fontSize: size + 'px' });
        getLayer().append(f);
        const dx = rnd(-10, 10);
        if (LV() >= 3) emit(Array.from({ length: 5 }, () => P({ x: r.cx + rnd(-10, 10), y: r.cy, vx: rnd(-60, 60), vy: rnd(-140, -60), ay: 200, size: 3, life: 0.5, color: hex(color), type: 'star', vr: 6 })));
        const fr = springFrames(t => {
          const s = t < 0.25 ? 0.3 + 1.1 * EASE.spring(t / 0.25, 0.3, 14) : 1.4 - 0.4 * Math.min(1, (t - 0.25) / 0.2);
          const y = t < 0.25 ? -18 * (t / 0.25) : -18 + (dy + 18) * EASE.out((t - 0.25) / 0.75);
          const sh = neg && t < 0.35 ? Math.sin(t * 90) * 4 * (1 - t / 0.35) : 0;
          return { transform: `translate(calc(-50% + ${dx * t + sh}px),calc(-50% + ${y}px)) scale(${s})`, opacity: t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3 };
        }, 30);
        return track(f.animate(fr, { duration: D(dur), easing: 'linear' })).finished.catch(() => {}).then(() => f.remove());
      },

      // ── 입자 ──
      burst(el, { color = null, n = 12, spread = 70, dur = 650, kind = 'spark' } = {}) {
        if (off()) return Promise.resolve(); const r = rectOf(el); if (!r) return Promise.resolve();
        const lv = LV(), cs = colors(color, ['#ffd76a', '#ffb347', '#fff3b0']), k = lv >= 3 ? 1.6 : lv >= 2 ? 1 : 0.6;
        const cnt = Math.round(n * k), life = dur / 1000, x = r.cx, y = r.cy, sp = spread * 3.2, list = [];
        const pick = i => cs[i % cs.length];
        if (kind === 'confetti') for (let i = 0; i < cnt * 1.5; i++) { const an = rnd(-Math.PI, 0) - 0.0, v = rnd(0.5, 1.2) * sp * 1.4; list.push(P({ x, y, vx: Math.cos(an) * v * 0.8, vy: Math.sin(an) * v, ay: 520, drag: 1.4, life: life * 2.2, size: rnd(3, 5.5), color: pick(i), type: 'confetti', add: false, rot: rnd(0, 6), vr: rnd(-8, 8), flipRate: rnd(6, 16), fadePow: 3 })); }
        else if (kind === 'coin') for (let i = 0; i < cnt; i++) { const an = rnd(-Math.PI * 0.85, -Math.PI * 0.15), v = rnd(0.6, 1.1) * sp * 1.3; list.push(P({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, ay: 900, drag: 0.6, life: life * 1.6, size: rnd(5, 7), color: '#ffd76a', type: 'coin', add: false, flipRate: rnd(10, 20), fadePow: 4 })); }
        else if (kind === 'ember') for (let i = 0; i < cnt; i++) list.push(P({ x: x + rnd(-r.w / 2, r.w / 2), y: y + rnd(-r.h / 3, r.h / 2), vx: rnd(-30, 30), vy: rnd(-160, -60), ay: -40, drag: 1, life: life * rnd(1.2, 2), size: rnd(2, 4.5), color: pick(i), fadeIn: true }));
        else if (kind === 'smoke') for (let i = 0; i < cnt; i++) { const an = rnd(0, Math.PI * 2), v = rnd(0.2, 0.6) * sp; list.push(P({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 30, drag: 3, life: life * 1.8, size: rnd(8, 14), size2: rnd(26, 40), color: cs[0] === '#ffd76a' ? '#8a8378' : pick(i), type: 'smoke', add: false, alpha: 0.35, fadeIn: true })); }
        else if (kind === 'star') for (let i = 0; i < cnt; i++) { const an = (i / cnt) * Math.PI * 2 + rnd(-0.2, 0.2), v = rnd(0.6, 1.1) * sp; list.push(P({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, ay: 160, drag: 3, life: life * 1.3, size: rnd(4, 8), color: pick(i), type: 'star', vr: rnd(-8, 8) })); }
        else {   // spark: 불티 + 빛 알갱이 + 별 몇 개 + 가운데 번쩍
          for (let i = 0; i < cnt; i++) { const an = (i / cnt) * Math.PI * 2 + rnd(-0.25, 0.25), v = rnd(0.7, 1.3) * sp; list.push(P({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, ay: 380, drag: 2.6, life: life * rnd(0.7, 1.15), size: rnd(1.6, 2.8), color: pick(i), type: 'spark' })); }
          for (let i = 0; i < cnt / 2; i++) { const an = rnd(0, Math.PI * 2), v = rnd(0.2, 0.7) * sp; list.push(P({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, ay: 60, drag: 3, life: life * rnd(0.8, 1.4), size: rnd(4, 9), color: pick(i) })); }
          if (lv >= 3) for (let i = 0; i < 4; i++) { const an = rnd(0, Math.PI * 2), v = rnd(0.4, 0.8) * sp; list.push(P({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, ay: 220, drag: 2, life: life * 1.3, size: rnd(5, 8), color: '#ffffff', type: 'star', vr: rnd(-7, 7) })); }
          if (lv >= 2) list.push(P({ x, y, size: Math.max(r.w, r.h) * 0.6, size2: Math.max(r.w, r.h) * 1.3, life: 0.22, color: cs[0], type: 'flare', fadePow: 2 }));
        }
        emit(list);
        return lifeWait(life);
      },
      // Action-card shapes share the existing scoped canvas and budget.
      cardAction(el,{kind='break',color=null,power=1,direction=1}={}){
        if(off()||!el||(isEl(el)&&!el.isConnected))return Promise.resolve();
        const r=rectOf(el);if(!validFlightRect(r)||r.x+r.w<=0||r.y+r.h<=0||r.x>=window.innerWidth||r.y>=window.innerHeight)return Promise.resolve();
        const presets={break:['#fa795f','#ffd5a2','cardShard',.45,12],reverse:['#79d5ff','#e4f8ff','cardArrow',.42,2],skip:['#f4c477','#fff0c7','cardSlash',.35,3],chain:['#e9c87c','#fff2cf','cardShard',.36,6],penalty:['#ea7468','#ffd5b7','cardShard',.42,8],reward:['#a0db8f','#fff0bb','star',.48,10],shield:['#74dbb0','#e5fff0','cardArrow',.42,2],charge:['#ff9d59','#ffdb88','spark',.52,9],blast:['#ff653e','#ffdd8d','cardShard',.58,16],steal:['#a7b9f2','#e7f2ff','cardSlash',.32,4],foodCombo:['#ffad63','#fff0b7','star',.56,12],absorb:['#83d4c2','#e9fff0','dot',.46,12],consume:['#d5b28a','#ffe6ba','dot',.42,9],grow:['#79ce75','#fff4bc','star',.62,12],trickWin:['#f0c46c','#fff3cc','cardShard',.48,10],trickLoss:['#a6b5c9','#e2e8f1','cardSlash',.34,3],scoreChain:['#ffcf67','#fff6d3','spark',.48,11],tileJoin:['#b8e8f0','#fff6c9','spark',.55,7],stitch:['#d5bb91','#fff0ce','spark',.65,4],ceramicCrack:['#d9e3ed','#fff3db','cardShard',.58,11],territory:['#8bc8a2','#f3e8a0','dot',.6,8],seal:['#e3bc69','#fff2c0','star',.65,10],wildLanding:['#ad9369','#d5e3a2','cardShard',.52,7],roadFlow:['#e9d6a5','#fff3d0','spark',.52,5],harvest:['#f0c76b','#b1e78b','star',.65,9],pest:['#a99b86','#e8d7bd','cardShard',.49,5],predation:['#ffbc70','#ffe1a4','cardSlash',.43,4],buildRise:['#eacb88','#fff2cd','cardShard',.68,11],stamp:['#a4ded1','#f1fff6','cardSlash',.32,2],rowLock:['#e1bd6a','#fff0bf','spark',.56,8],cashAward:['#d9c17a','#eff4b2','coin',.58,8],dicePattern:['#d8d9ff','#fff4bc','star',.68,10],summit:['#f7c66c','#fff0b8','star',.7,10],fall:['#bdb0a1','#edcead','cardShard',.48,7],railFlow:['#9ed2ed','#e4f4ff','spark',.52,5],tradeDeal:['#e1c186','#fff2cf','cardShard',.55,6],incomePulse:['#f1cf73','#fff5c4','spark',.58,9],delivery:['#82d7b5','#f5f7d0','star',.62,9],battleClash:["#e5b06d","#fff0ce","cardShard",0.58,10],pirateFlag:["#c49d75","#fff1c2","star",0.75,12],cardErase:["#c6b6a5","#f6ead8","cardShard",0.58,10],stealthScan:["#88c4ad","#d7f9e4","dot",0.65,6],alarmSweep:["#f07168","#ffdfb7","spark",0.62,10],equipmentLock:["#8dbadd","#e3f5ff","spark",0.55,8],patrolSweep:["#d3b67e","#fff2bc","dot",0.7,7],reverseLink:["#8cd9dd","#e4fff4","spark",0.62,8],clueLens:["#d5bd86","#fff3cb","spark",0.65,7],evidenceThread:["#9bd6be","#f5edcc","dot",0.67,8],lockRelease:["#e7c480","#fff3d6","cardShard",0.72,9],roomReveal:["#a9c9df","#fff1ca","spark",0.65,9],suspicionMark:["#b782a4","#ffe1ec","dot",0.62,6],ritualJoin:["#8fc8b1","#d9ffe8","spark",0.74,9],fireFront:["#ff9148","#ffdc91","ember",0.72,11],smokeCurl:["#a9b3ba","#dce1e4","smoke",0.7,6],waterJet:["#83d9f9","#e2faff","spark",0.55,12],rescueBeacon:["#8dd9aa","#eeffd6","star",0.72,9],wallCollapse:["#c8a48a","#efdcbd","cardShard",0.65,12],trainCouple:["#e7c482","#fff2c7","spark",0.6,6],mazeShift:["#c6b28c","#fff1d1","cardShard",0.5,6],treasureBloom:["#f6d17b","#fff8cf","star",0.75,12],scienceOrbit:["#87d4b2","#e5fff3","spark",0.7,8],militaryAdvance:["#e68e72","#ffe0b0","cardShard",0.62,8],wonderRise:["#e0c481","#fff4d0","star",0.76,10],ringJourney:["#e5b74f","#fff1b1","spark",0.72,9],fortressClaim:["#a0c8a0","#f1e8ba","cardShard",0.7,9]};
        if(!Object.hasOwn(presets,kind))return Promise.resolve();
        const [a,b,type,life,n]=presets[kind],cs=colors(color,[a,b]),speed=fxPrefs.speed,lv=LV(),R=clamp(Math.min(r.w,r.h)*.5,10,43)*clamp(Number.isFinite(power)?power:1,.5,1.5),list=[];
        const intensity=clamp(Number.isFinite(power)?power:1,.5,1.5),count=Math.max(1,Math.min(22,Math.round(n*(lv===1?.5:lv===3?1.18:1)*(.72+.28*intensity))));
        for(let i=0;i<count;i++){
          const t=i/count*Math.PI*2+rnd(-.2,.2),v=R*rnd(2,4.5),fixed=type==='cardArrow'||type==='cardSlash',sz=fixed?R*(type==='cardArrow'?.68:.48):clamp(R*.21,3,9),inward=kind==='absorb'||kind==='consume',edge=inward?R*.9:R*.16,dir=inward?-1:1;
          list.push(P({x:r.cx+(fixed?0:Math.cos(t)*edge),y:r.cy+(fixed?0:Math.sin(t)*edge),vx:fixed?0:Math.cos(t)*(inward?R*3:v)*speed*dir,vy:fixed?0:(Math.sin(t)*(inward?R*3:v)*dir-(inward?0:R*.5))*speed,ay:fixed||inward?0:R*3*speed*speed,drag:(inward?1.2:2.4)*speed,life:life/speed,size:sz,size2:fixed?sz*(1.4+i*.16):sz*.45,color:cs[i%cs.length],type,rot:type==='cardArrow'?i*Math.PI:fixed?-.55+i*.2:t,vr:(type==='cardArrow'?direction*4:fixed?0:rnd(-6,6))*speed,add:type!=='cardShard',alpha:.85,fadeIn:kind==='charge'||inward}));
        }
        if(['foodCombo','absorb','consume','grow','trickWin','trickLoss','scoreChain','tileJoin','stitch','ceramicCrack','territory','seal','wildLanding','roadFlow','harvest','pest','predation','buildRise','stamp','rowLock','cashAward','dicePattern','summit','fall','railFlow','tradeDeal','incomePulse','delivery','battleClash','pirateFlag','cardErase','stealthScan','alarmSweep','equipmentLock','patrolSweep','reverseLink','clueLens','evidenceThread','lockRelease','roomReveal','suspicionMark','ritualJoin','fireFront','smokeCurl','waterJet','rescueBeacon','wallCollapse','trainCouple','mazeShift','treasureBloom','scienceOrbit','militaryAdvance','wonderRise','ringJourney','fortressClaim'].includes(kind)){
          list.push(P({x:r.cx,y:r.cy,drag:0,life:(life+.16)/speed,size:R*.84,size2:R*.84,color:cs[0],type:'eventGlyph',kind,direction,add:false,alpha:.95,fadePow:.6}));
        }
        emit(list);return lifeWait(life+(list.some(p=>p.type==='eventGlyph')?.16:0));
      },
      // Dream/magic pack: short local effects in the same owned canvas.
      dream(el,{kind='mist',power=1,color=null}={}){
        if(off()||!el||(isEl(el)&&!el.isConnected))return Promise.resolve();
        const r=rectOf(el);if(!validFlightRect(r)||r.x+r.w<=0||r.y+r.h<=0||r.x>=window.innerWidth||r.y>=window.innerHeight)return Promise.resolve();
        const presets={
          mist:['#a698d4','#d8c9ed',.48,7],
          nightmare:['#39224e','#72508e',.68,13],
          gate:['#d8b878','#fff1c6',.66,12],
          key:['#91b5e9','#e5f1ff',.43,7],
          seal:['#a4bde2','#e7e4ff',.55,9],
          prophecy:['#af9de9','#f1dcff',.55,10],
          dissolve:['#6b527e','#ba9abe',.48,9],
          capture:['#b99bdd','#f1d1fa',.55,10],
          spell:['#aa87e4','#f4dcff',.58,12],
          escape:['#f4d18b','#fff6da',.78,18]
        };
        if(!Object.hasOwn(presets,kind))return Promise.resolve();
        const [c1,c2,life,n]=presets[kind],cs=colors(color,[c1,c2]),main=cs[0],light=cs[1]||c2;
        const strength=clamp(Number.isFinite(power)?power:1,.5,1.5),R=clamp(Math.min(r.w,r.h)*.55,13,kind==='escape'?65:44)*strength;
        const speed=fxPrefs.speed,lv=LV(),count=Math.max(2,Math.round(n*(lv===1?.5:lv===3?1.25:1))),list=[];
        const add=o=>list.push(P({...o,life:o.life/speed,vx:(o.vx||0)*speed,vy:(o.vy||0)*speed,drag:(o.drag??2)*speed,vr:(o.vr||0)*speed}));
        const center={x:r.cx,y:r.cy};
        const mist=(x,y,vx,vy,shade,s,alpha)=>add({x,y,vx,vy,life,size:s*.45,size2:s,type:'dreamMist',color:shade,rot:rnd(-.6,.6),vr:rnd(-.5,.5),alpha,add:false,fadeIn:true});
        const sigil=(s,shrink=false)=>add({...center,type:'dreamSigil',size:R*s,size2:R*(shrink?.22:s*1.22),life,color:light,rot:0,vr:shrink?-1.5:.65,alpha:.86,add:true,fadeIn:true});
        if(kind==='gate'||kind==='escape'){
          add({...center,type:'dreamGate',size:R*.84,size2:R*1.22,life,color:light,alpha:.93,add:true,fadeIn:true});
          add({...center,type:'dot',size:R*.3,size2:R*1.4,life,color:main,alpha:.42,fadeIn:true});
        }
        if(['seal','prophecy','capture','spell','key'].includes(kind))sigil(.9,kind==='seal'||kind==='capture');
        for(let i=0;i<count;i++){
          const t=i/count*Math.PI*2+rnd(-.2,.2),dx=Math.cos(t),dy=Math.sin(t),v=R*rnd(1.5,3.2);
          if(kind==='nightmare'||kind==='mist'||kind==='dissolve'){
            const outside=kind==='nightmare'?.24:.55;
            mist(r.cx+dx*R*outside,r.cy+dy*R*outside,dx*v*.6,dy*v*.48-R*.2,i%2?main:light,R*rnd(.55,.95),kind==='nightmare'?.55:.29);
            continue;
          }
          const inward=kind==='seal'||kind==='capture',edge=inward?R*1.15:R*.2;
          add({x:r.cx+dx*edge,y:r.cy+dy*edge,vx:dx*v*(inward?-1:1),vy:dy*v*(inward?-1:1)-R*.3,drag:inward?1:2.1,life:life*rnd(.76,1),type:i%3===0?'dreamRune':'dot',size:R*rnd(.08,.18),size2:R*.035,color:i%2?light:main,rot:t,vr:.8,alpha:.9,add:true,fadeIn:true});
        }
        emit(list);return lifeWait(life);
      },
      // Natural impact pack: shared particle canvas, no extra assets or persistent DOM.
      nature(el,{kind='grass',power=1,color=null}={}){
        if(off()||!el||(isEl(el)&&!el.isConnected))return Promise.resolve();
        const r=rectOf(el);if(!validFlightRect(r))return Promise.resolve();
        const presets={
          grass:['grass',['#7fa940','#b4d46b','#4f8b43'],9,.52],
          leaf:['leaf',['#578d45','#a2c763','#749d49'],10,.66],
          splash:['drop',['#75c8e8','#c0f1ff','#529fce'],12,.56],
          ripple:['natureRipple',['#b3ebff','#6bbfd9'],2,.56],
          earth:['smoke',['#b6a17c','#d8c49a','#a38c68'],8,.55],
          petal:['petal',['#e89ab4','#f8d5c6','#f6e5ae'],10,.68],
          stone:['stone',['#ae9e89','#c9b9a0','#8f8374'],8,.46],
          wind:['wind',['#e4f4ea','#b9dcd8','#f9fff4'],7,.54],
          hatch:['shell',['#f6ecd1','#e2c999','#fff5df'],9,.62],
          life:['dot',['#d3f4a0','#f4efb2','#91c66e'],11,.68]
        };
        if(!Object.hasOwn(presets,kind))return Promise.resolve();
        const [type,defaults,n,life]=presets[kind],cs=colors(color,defaults),lv=LV(),speed=fxPrefs.speed;
        const strength=clamp(Number.isFinite(power)?power:1,.5,1.5),radius=clamp(Math.min(r.w,r.h)*.5,9,31)*strength;
        const count=Math.max(1,Math.round(n*(lv===1?.55:lv===3?1.25:1))),list=[];
        const push=o=>list.push(P({...o,life:o.life/speed,vx:(o.vx||0)*speed,vy:(o.vy||0)*speed,ay:(o.ay||0)*speed*speed,drag:(o.drag??2)*speed,vr:(o.vr||0)*speed}));
        const ripple=(i=0)=>push({x:r.cx,y:r.cy+radius*.25,size:radius*(.35+i*.17),size2:radius*(1.45+i*.45),life,drag:0,color:cs[i%cs.length],type:'natureRipple',width:2.2-i*.4,alpha:.8,add:false,fadePow:1});
        if(kind==='ripple'){for(let i=0;i<count;i++)ripple(i);emit(list);return lifeWait(life);}
        if(kind==='splash')ripple();
        for(let i=0;i<count;i++){
          const angle=i/count*Math.PI*2+rnd(-.3,.3),side=Math.cos(angle),up=Math.sin(angle),v=radius* rnd(2.2,4.3),sz=clamp(radius*.18,2,5)*rnd(.8,1.3),c=cs[i%cs.length];
          const o={x:r.cx+side*radius*.12,y:r.cy+radius*.12,vx:side*v,vy:up*v*.45-radius*1.7,ay:radius*7,drag:2.6,life:life*rnd(.78,1),size:sz,size2:sz*.65,color:c,type,rot:rnd(-Math.PI,Math.PI),vr:rnd(-5,5),alpha:.92,add:false};
          if(kind==='grass'||kind==='leaf'){o.vy-=radius*.4;o.ay=radius*3;o.drag=2;}
          if(kind==='petal'){o.ay=radius*1.4;o.vy=-radius*rnd(1.2,2.7);o.drag=1.7;}
          if(kind==='earth'){o.vy=-radius*rnd(.4,1.1);o.ay=0;o.drag=4;o.size=sz*1.25;o.size2=sz*3.4;o.alpha=.48;o.fadeIn=true;}
          if(kind==='wind'){o.vx=radius*rnd(2.6,4.6);o.vy=-radius*rnd(.2,1.2);o.ay=0;o.rot=-.23;o.vr=0;o.size=sz*2.1;o.size2=sz*2.7;}
          if(kind==='life'){o.vy=-radius*rnd(1.5,3.4);o.ay=0;o.add=true;o.fadeIn=true;o.size=sz*1.4;o.size2=0;}
          if(kind==='hatch'||kind==='stone'){o.ay=radius*10;o.vy=-radius*rnd(2,4);}
          push(o);
        }
        emit(list);return lifeWait(life);
      },
      dust(el, { n = 8, power = 1, color = '#d8ccb4' } = {}) {   // 바닥에 닿을 때 양옆으로 퍼지는 먼지
        if (off() || LV() < 2) return Promise.resolve(); const r = rectOf(el); if (!r) return Promise.resolve();
        const c = hex(color), list = [];
        for (let i = 0; i < n * (LV() >= 3 ? 1.5 : 1); i++) { const side = i % 2 ? 1 : -1; list.push(P({ x: r.cx + side * rnd(0, r.w * 0.45), y: r.y + r.h - 2, vx: side * rnd(60, 190) * power, vy: rnd(-50, -10), drag: 4.5, life: rnd(0.45, 0.7), size: rnd(4, 8), size2: rnd(14, 24) * power, color: c, type: 'smoke', add: false, alpha: 0.45, fadeIn: true })); }
        emit(list); return lifeWait(0.7);
      },
      ring(el, { color = '#ffffff', power = 1 } = {}) {   // 퍼져 나가는 충격파 고리
        if (off() || LV() < 2) return Promise.resolve(); const r = rectOf(el); if (!r) return Promise.resolve();
        const R = Math.max(r.w, r.h) * 0.5;
        emit([P({ x: r.cx, y: r.cy, size: R * 0.8, size2: R * (1.6 + 0.8 * power), life: 0.38, color: hex(color), type: 'ring', width: 5 * power, alpha: 0.85, fadePow: 1.2 })]);
        return lifeWait(0.38);
      },
      glint(el) {   // 광택이 비스듬히 쓸고 지나감
        if (off() || LV() < 2) return Promise.resolve(); const r = rectOf(el); if (!r || !r.w) return Promise.resolve();
        const box = document.createElement('div'); box.className = 'fx-glint'; Object.assign(box.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', borderRadius: isEl(el)?getComputedStyle(el).borderRadius:'6px' });
        const bar = document.createElement('i'); box.append(bar); getLayer().append(box);
        return track(bar.animate([{ transform: `translateX(${-r.w * 0.6}px)` }, { transform: `translateX(${r.w * 1.3}px)` }], { duration: D(520), easing: 'cubic-bezier(.4,0,.2,1)' })).finished.catch(() => {}).then(() => box.remove());
      },

      // ── 화면 연출 ──
      shakeScreen(power = 6, dur = 320) {   // 게임 화면 전체가 흔들림 (설정에서 끌 수 있음)
        if (off() || !fxPrefs.screenShake || LV() < 2) return Promise.resolve();
        const host = scopeEl && scopeEl.isConnected ? scopeEl : null; if (!host) return Promise.resolve();
        const kids=[...host.children].filter(c=>!c.classList.contains('fx-layer')&&!['STYLE','SCRIPT','LINK'].includes(c.tagName)).slice(0,24);   // 연출 층은 빼고 흔든다(유령이 튀지 않게)
        const ph = rnd(0, 6);
        const fr = springFrames(t => { const d = (1 - t) ** 2; return { transform: `translate(${Math.sin(t * 38 + ph) * power * d}px,${Math.cos(t * 31 + ph) * power * 0.8 * d}px)` }; }, 24);
        // 흔드는 동안 화면 밖으로 삐져나온 부분 때문에 가로 스크롤이 생기지 않게 잘라 둔다(원래 overflow가 visible일 때만)
        const clip=CLIPS.has(host)||getComputedStyle(host).overflowX==='visible';
        if(clip){const old=CLIPS.get(host)||{count:0,value:host.style.overflow};old.count++;CLIPS.set(host,old);host.style.overflow='clip';}
        return Promise.all(kids.map(k => anim(k, fr, { duration: dur, easing: 'linear' }))).finally(() => {
          if(!clip)return;const old=CLIPS.get(host);if(old&&--old.count<=0){CLIPS.delete(host);if(host.style.overflow==='clip')host.style.overflow=old.value;}
        });
      },
      hitstop(ms = 70) {   // 맞는 순간 모든 움직임이 잠깐 멈춤 (타격감의 핵심)
        if(off()||released||LV()<2)return Promise.resolve();ms=Number.isFinite(ms)?clamp(ms,0,150):70;
        const all=[...localAnimations].filter(a=>a.playState==='running');
        all.forEach(a => { try { a.pause(); } catch {} });
        frozenUntil = performance.now() + ms;
        return wait(ms).then(()=>{if(!disposed)all.forEach(a=>{if(a.playState==='paused')safe(()=>a.play())})});
      },
      flash(color = '#ffffff', strength = 0.5, dur = 260) {   // 화면 번쩍
        if (off() || LV() < 2) return Promise.resolve();
        const f = document.createElement('div'); f.className = 'fx-flash'; f.style.background = color; getLayer().append(f);
        return track(f.animate([{ opacity: 0 }, { opacity: strength, offset: 0.12 }, { opacity: 0 }], { duration: D(dur), easing: 'ease-out' })).finished.catch(() => {}).then(() => f.remove());
      },
      // 숫자 굴러 올라가기: 요소 안의 첫 숫자 글자만 바꾼다(옆의 다른 글자는 그대로)
      countTo(el, to, { from = null, dur = 650, color = null } = {}) {
        if(disposed||released||!el)return Promise.resolve();
        // Numeric slots own their glyphs and text; never rewrite an adjacent label or a newer score.
        const managed='[data-number-role],[data-number-mode],[data-ba-major],[data-v3-number-role]';
        if(el.closest?.(managed)||el.querySelector?.(managed))return Promise.resolve();
        if(numberMotion?.countText)return numberMotion.countText(el,to,{from,duration:dur,color});
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let tn = null;
        while (walk.nextNode()) if (/-?\d/.test(walk.currentNode.data)) { tn = walk.currentNode; break; }
        if (!tn) return Promise.resolve();
        const m = tn.data.match(/-?\d+/), start = from ?? (m ? +m[0] : 0), pre = tn.data.slice(0, m.index), post = tn.data.slice(m.index + m[0].length);
        const set = v => { tn.data = pre + v + post; };
        if (off()) { set(to); return Promise.resolve(); }
        const up = to >= start, T = D(dur), t0 = performance.now();
        const c = color || (up ? '#7dff9a' : '#ff6b5e');
        anim(el, [{ color: c, textShadow: `0 0 12px ${c}` }, { color: c, offset: 0.8 }, {}], { duration: dur + 300, composite: 'replace' });
        return new Promise(res => {
          let last = start,frame=0,done=false;
          const finish=(commit)=>{if(done)return;done=true;if(frame)cancelAnimationFrame(frame);cleanups.delete(cancel);if(commit)set(to);res()};
          const cancel=()=>finish(false);cleanups.add(cancel);
          const step = () => {
            if(disposed||!el.isConnected){finish(false);return}
            const t = clamp((performance.now() - t0) / T, 0, 1), v = Math.round(start + (to - start) * EASE.out(t));
            if (v !== last) { set(v); last = v; if (LV() >= 2) anim(el, [{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 120, composite: 'replace' }); }
            if (t < 1) frame=requestAnimationFrame(step); else { finish(true);api.pop(el,1.3); }
          };
          frame=requestAnimationFrame(step);
        });
      },
      banner(text, { sub = '', color = '#ffe9a8', hold = 650 } = {}) {   // 가운데를 가로지르는 띠 ("내 턴", "라운드 2")
        if (off()) return Promise.resolve();
        const host = rectOf(scopeEl && scopeEl.isConnected ? scopeEl : document.body), Hh = 92;
        const vis = { x: Math.max(0, host.x), w: Math.min(host.w, window.innerWidth), y: Math.max(host.y, 0), h: Math.min(host.h, window.innerHeight - Math.max(host.y, 0)) };
        const b = document.createElement('div'); b.className = 'fx-banner';
        Object.assign(b.style, { left: vis.x + 'px', width: vis.w + 'px', top: vis.y + vis.h / 2 - Hh / 2 + 'px', height: Hh + 'px', color });
        const t = document.createElement('b'); t.textContent = text; b.append(t);
        if (sub) { const s = document.createElement('small'); s.textContent = sub; b.append(s); }
        getLayer().append(b);
        const T = D(380 + hold + 300), h1 = 380 / (380 + hold + 300), h2 = (380 + hold) / (380 + hold + 300);
        track(t.animate([{ transform: 'translateX(-60%) skewX(-18deg)', opacity: 0, letterSpacing: '.5em' }, { transform: 'translateX(0) skewX(0)', opacity: 1, letterSpacing: '.04em', offset: h1 }, { transform: 'translateX(4%)', opacity: 1, offset: h2 }, { transform: 'translateX(60%) skewX(18deg)', opacity: 0 }], { duration: T, easing: 'cubic-bezier(.2,.8,.3,1)' }));
        return track(b.animate([{ transform: 'scaleY(0)', opacity: 0 }, { transform: 'scaleY(1)', opacity: 1, offset: h1 * 0.6 }, { transform: 'scaleY(1)', opacity: 1, offset: h2 }, { transform: 'scaleY(0)', opacity: 0 }], { duration: T, easing: 'ease-out' })).finished.catch(() => {}).then(() => b.remove());
      },

      // ── 컷씬 ──
      // fx.cutscene({ card, img, title, sub, line, voice, targets, amount, style, key, power })
      //   card: 주인공 카드 요소(복제해서 가운데로 키움) · img: 대신 쓸 그림 주소 · title/sub: 이름 띠 · line: 자막 · voice: 목소리 칸 id(자막은 칸의 대사)
      //   targets: 맞는 요소들(없으면 화면 전체로 터짐) · amount: 맞은 자리에 띄울 글자('-5', '+3') · style: fire ice light dark nature blood
      //   key: '처음만' 설정에서 이미 본 것인지 가리는 이름(없으면 게임+제목)
      // 순서: 어두워짐 → 카드가 가운데로 커짐 + 이름 띠 → 모으기(cut.charge) → 빛줄기(cut.release) → 착탄(cut.impact) → 원래 자리로.
      // 화면을 누르면 건너뛴다(착탄 숫자는 그래도 띄운다). 설정이 '끔'·'처음만(이미 봄)'·세기 '줄임'이면 착탄만 짧게.
      // 돌려줌: { shown, skipped }
      cutscene(o = {}) {
        if(disposed||released||fast)return Promise.resolve({shown:false,skipped:false});
        const id=o.eventId!=null?String(o.eventId):null;
        if(id&&cutEvents.has(id))return cutEvents.get(id);
        const epoch=cutEpoch,queuedAt=performance.now(),compact=cutPending>0||o.compact===true||o.mine===false;
        cutPending++;
        const run=cutQueue.then(()=>{if(disposed||released||epoch!==cutEpoch)return {shown:false,skipped:true};return playCut({...o,compact:compact||performance.now()-queuedAt>1200});}).catch(()=>({shown:false,skipped:false})).finally(()=>{cutPending=Math.max(0,cutPending-1)});
        cutQueue=run;
        if(id&&id.length<=160){cutEvents.set(id,run);if(cutEvents.size>256)cutEvents.delete(cutEvents.keys().next().value);}
        return run;
      },

      // ── 감독 ──
      // 순서 잇기: 함수는 실행하고(돌려준 Promise를 기다림), 숫자는 그만큼 기다린다. 배열 안 배열은 동시에.
      async seq(steps) {
        for (const s of steps) {
          if(disposed||released)break;
          if (typeof s === 'number') await api.wait(s);
          else if (Array.isArray(s)) await Promise.all(s.map(f => (typeof f === 'function' ? f() : null)));
          else if (typeof s === 'function') await s();
        }
      },
      skip() {   // 진행 중인 연출을 바로 끝 모습으로
        cutEpoch++;for(const stop of [...cuts])safe(stop);for(const rec of [...scopeRecords])safe(rec.cancel);numberMotion?.flush?.();
        for (const a of [...RUNNING]) { try { a.finish(); } catch { try { a.cancel(); } catch {} } }
        clearParticles();unlockAll();
        for(const f of [...waits])safe(f);
        if(GLC&&layers.has(GLC.layer)){GLC.fx.length=0;GLC.cv.style.display='none'}
        frozenUntil = 0;
      },
      lock() {   // 연출 중 입력을 막는다. 화면을 누르면 건너뛴다. 돌려받은 함수를 부르면 풀린다.
        if (off()||released) return () => {};
        const L = getLayer(), d = document.createElement('div'); d.className = 'fx-lock';
        if(scopeEl?.isConnected){const r=rectOf(scopeEl);if(validFlightRect(r))Object.assign(d.style,{position:'fixed',inset:'auto',left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});}
        d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); api.skip(); }, { capture: true });
        L.append(d);locks.add(d);localLocks.add(d);return ()=>{locks.delete(d);localLocks.delete(d);d.remove()};
      },

      // ── 4단계: 장면 묶음 · 재질 · WebGL ──
      // 공용 장면 실행. 모르는 이름이면 false. 장면 안에서 오류가 나도 게임으로 던지지 않는다.
      play(name, o = {}) {
        if(disposed||released||hidden())return Promise.resolve(false);
        const key = Object.hasOwn(SCENE_ALIAS,name)?SCENE_ALIAS[name]:name, sc = Object.hasOwn(SCENES,key)?SCENES[key]:null;
        if (!sc) { if (!WARNED.has(name)) { WARNED.add(name); console.warn('fx.play: 모르는 장면 이름', name, '— 쓸 수 있는 이름:', SCENE_NAMES.join(' ')); } return Promise.resolve(false); }
        // Optional stable event ID. Distinct intentional moves remain distinct; no time-window guessing.
        const id=o?.eventId,tag=(typeof id==='string'&&id.length>0&&id.length<=160||typeof id==='number'&&Number.isFinite(id))?JSON.stringify(key==='cardAction'?[key,id,o.kind||'break',o.subject||'']: [key,id]):null;
        if(tag!==null&&seenEvents.has(tag))return seenEvents.get(tag);
        let finish;const p=new Promise(resolve=>{finish=resolve});
        if(tag!==null){seenEvents.set(tag,p);if(seenEvents.size>256)seenEvents.delete(seenEvents.keys().next().value);p.then(ok=>{if(!ok&&seenEvents.get(tag)===p)seenEvents.delete(tag)})}
        try{Promise.resolve(sc(api,o||{})).then(()=>finish(true),e=>{console.warn('fx.play',key,e);finish(false)})}catch(e){console.warn('fx.play',key,e);finish(false)}
        return p;
      },
      get scenes() { return SCENE_NAMES.slice(); },
      // 요소에 움직임 한 번(게임이 준 모양 위에 얹힘). 움직임을 껐으면 아무것도 안 함
      anim: (el, frames, opts = {}) => anim(el, frames, opts),
      // 카드 재질: 손가락·마우스를 따라 3D로 기울고 빛이 미끄러진다. kind: glare(광택) · holo(무지개 홀로그램) · foil(금박 반짝이)
      //   tilt: 최대 기울기(도, 기본 12) · lift: 올렸을 때 떠오름(기본 켬) · gyro: 폰 기울기로도 움직임(기본 끔)
      //   여러 장(배열·NodeList)도 된다. 돌려받은 함수를 부르면 뗀다. 같은 카드에 다시 부르면 설정만 바뀐다.
      //   게임이 카드를 다시 그리면(새 요소) 다시 붙인다. 세기 '줄임' 이하·움직임 끔이면 아무것도 안 함.
      material(target, o = {}) {
        for(const [el,detach] of materials)if(!el.isConnected)detach();
        if(disposed||released)return ()=>{};
        const els = isEl(target) ? [target] : [...(target || [])].filter(isEl);
        const offs=els.map(el=>{localMaterials.add(el);return attachMat(el,o);});return ()=>{offs.forEach(f=>f());els.forEach(el=>localMaterials.delete(el));};
      },
      // WebGL 빛 효과 (세기 '화려'에서. 안 되면 캔버스 효과로 대신)
      shockwave(el, { color = '#ffffff', power = 1, dur = 720 } = {}) {   // 색이 갈라지는 충격파 고리
        if (off()) return Promise.resolve();
        if (!glFx(1, el, { color, power, dur })) { api.ring(el, { color, power: 1.4 * power }); api.flash(color, 0.08 * power, 200); }
        return lifeWait(dur / 2000);
      },
      aura(el, { color = '#ffb347', power = 1, dur = 1300 } = {}) {   // 요소 둘레에 일렁이는 기운(불꽃처럼)
        if (off()) return Promise.resolve();
        if (!glFx(2, el, { color, power, dur })) { api.glow(el, color); api.burst(el, { kind: 'ember', color: [color, '#ffffff'], n: 10, dur: Math.min(1200, dur) }); }
        return lifeWait(dur / 1000);
      },
      rays(el, { color = '#ffd76a', power = 1, dur = 1800 } = {}) {   // 뒤에서 도는 빛살(승리·전설)
        if (off()) return Promise.resolve();
        if (!glFx(3, el, { color, power, dur })) { api.ring(el, { color, power: 2 }); api.burst(el, { kind: 'star', color: [color, '#ffffff'], n: 12, spread: 100 }); }
        return lifeWait(dur / 1000);
      },

      // ── 소리·진동 ──
      sfx(name,{pitch=null,gain=1,eventId,subject,priority='normal'}={}) {
        if(disposed||released||fast||hidden()||!fxPrefs.sound||typeof name!=='string')return;
        gain=Number.isFinite(gain)?Math.max(0,Math.min(1,gain)):1;if(!gain||!claimAudio('sfx:'+name,eventId,subject))return;
        const t=performance.now();recentAudio=recentAudio.filter(x=>t-x<100);if(recentAudio.length>=(priority==='high'?12:8))return;recentAudio.push(t);pitch=Number.isFinite(pitch)?clamp(pitch,.5,2):null;
        let fn = Object.hasOwn(SOUNDS,name)?SOUNDS[name]:null, base = 1;
        if (SoundHook.play) {   // 사용자 소리 파일이 있으면 그것을, 칸이 합성음을 지정했으면 그 합성음을
          let r = null; try { r = SoundHook.play(game, name, pitch, soundOwner, gain); } catch { r = null; }
          if (r === true) return;
          if (r && r.synth) { fn = SOUNDS[r.synth]; base = r.pitch || 1; } else if (r === 'mute') return;
        }
        if (!fn && Object.hasOwn(SYNTH_ALIAS,name)) { fn = SOUNDS[SYNTH_ALIAS[name][0]]; base = SYNTH_ALIAS[name][1]; }
        if (!fn) return;
        try {
          const a = audio(); if (!a) return; if (a.state === 'suspended') a.resume().catch(()=>{});
          synthOwner=soundOwner;PITCH=(pitch??rnd(.95,1.05))*base;SYNTH_GAIN=gain;fn(a.currentTime+.005,1);
        } catch {} finally { PITCH=1;SYNTH_GAIN=1;synthOwner=undefined; }
      },
      // 목소리: 재생이 끝나면 풀리는 Promise. 파일이 없거나 목소리를 껐으면 바로 풀린다. {line}은 자막용 대사.
      say(id, opts) { if (disposed || released || fast || hidden() || !SoundHook.say || !claimAudio('voice:'+String(id),opts?.eventId,opts?.subject)) return Promise.resolve({ line: null,played:false }); try { return Promise.resolve(SoundHook.say(game,id,{...opts,owner:soundOwner})).catch(()=>({line:null,played:false})); } catch { return Promise.resolve({ line: null }); } },
      buzz(ms=12,{eventId,subject}={}){if(disposed||released||fast||hidden()||!fxPrefs.haptic)return;const t=performance.now();if(t-lastBuzz<40||!claimAudio('buzz',eventId,subject))return;const pattern=Array.isArray(ms)?ms.slice(0,7).map(v=>Number.isFinite(v)?clamp(v,0,100):0):Number.isFinite(ms)?clamp(ms,0,100):0;lastBuzz=t;try{globalThis.navigator?.vibrate?.(pattern)}catch{}},
      wait: ms => (off() ? Promise.resolve() : wait(D(ms))),
      rect: rectOf,
      union(els) {
        const rs = [...els].map(rectOf).filter(r => r && r.w); if (!rs.length) return null;
        const x = Math.min(...rs.map(r => r.x)), y = Math.min(...rs.map(r => r.y)), x2 = Math.max(...rs.map(r => r.x + r.w)), y2 = Math.max(...rs.map(r => r.y + r.h));
        return rectOf({ x, y, w: x2 - x, h: y2 - y });
      }
    };

    // 착탄만 짧게 (컷씬을 안 보여 줄 때, 건너뛰었을 때)
    const cutTargets=o=>{const raw=o.targets&&typeof o.targets[Symbol.iterator]==='function'&&!isEl(o.targets)?Array.from(o.targets):[].concat(o.targets||[]),seen=new Set();return raw.map((t,i)=>({t,i})).filter(({t})=>{if(!t||seen.has(t)||(isEl(t)&&!t.isConnected)||!validFlightRect(rectOf(t)))return false;seen.add(t);return true;}).slice(0,8);};
    const cutNumber=(o,t,i,size)=>{const amount=Array.isArray(o.amounts)?o.amounts[i]:o.amount;if(o.popup===false||o.numberPresented||amount==null||amount==='')return;api.float(t,String(amount),{size,eventId:o.eventId,subject:o.numberSubjects?.[i],art:o.numberArt!==false});};
    const cutImpact = (o, st, tgs, { sound = true } = {}) => {
      if(disposed||released||fast)return Promise.resolve();
      if(sound){api.sfx('cut.impact',{eventId:o.eventId,priority:'high'});api.buzz(22,{eventId:o.eventId});}
      if(off())return Promise.resolve();
      tgs.forEach((t,i)=>{if(isEl(t)&&!t.isConnected)return;api.ring(t,{color:st.c[0],power:1.2});api.burst(t,{color:st.c,n:10,spread:55});cutNumber(o,t,i,30);});
      return Promise.resolve();
    };

    async function playCut(o) {
      const st = Object.hasOwn(CUT_STYLES,o.style)?CUT_STYLES[o.style]:CUT_STYLES.light;
      const selected=cutTargets(o),tgs=selected.map(x=>x.t);o={...o,amounts:Array.isArray(o.amounts)?selected.map(x=>o.amounts[x.i]):undefined,numberSubjects:Array.isArray(o.numberSubjects)?selected.map(x=>o.numberSubjects[x.i]):undefined};
      if(disposed||released||fast)return {shown:false,skipped:false};
      const mode=fxPrefs.cutscene,key=String(game||'')+':'+String(o.key??o.title??o.style??'skill');
      if(off()||o.compact||LV()<2||mode==='off'||(mode==='first'&&cutSeen(key))||(isEl(o.card)&&!o.card.isConnected&&!o.img)) { if(!o.reaction)await cutImpact(o, st, tgs); return { shown: false, skipped: false }; }
      cutMark(key);

      const L = getLayer(), vw = window.innerWidth, vh = window.innerHeight, lv=LV(),pw=Number.isFinite(o.power)?clamp(o.power,.5,1.5):1;
      const div = (cls, txt) => { const d = document.createElement('div'); d.className = cls; if (txt != null) d.textContent = txt; return d; };
      const ov = div('fx-cut'); ov.style.setProperty('--cb', st.bg + '88'); ov.style.setProperty('--cl', st.c[0] + '66'); ov.style.setProperty('--ct', st.c[2] === '#ffffff' ? st.c[1] : st.c[0]);
      const bg = div('fx-cut-bg'), lines = div('fx-cut-lines');
      ov.append(bg, lines);
      // 이 막 위에 그리는 캔버스 (입자가 어두운 배경에 가리지 않게)
      const cv = document.createElement('canvas'); cv.className = 'fx-canvas'; ov.append(cv);
      const mySys = { cv, ctx: cv.getContext('2d'), parts: [], layer: L }; SYSTEMS.add(mySys);ownedSystems.add(mySys);

      // 주인공 카드
      const src = isEl(o.card) && o.card.isConnected ? o.card : null, sr = src ? rectOf(src) : null;
      const ratio = sr && sr.w > 4 && sr.h > 4 ? sr.h / sr.w : 1.4;
      const cw = Math.min(vw * 0.52, 270, (vh * 0.42) / ratio), ch = cw * ratio;
      // 카드는 처음부터 '큰 크기'로 만든다(작은 것을 키우면 흐려진다). 복제한 카드는 안쪽에서 한 번만 키워 둔다.
      const ghost = div('fx-cut-card'); Object.assign(ghost.style, { width: cw + 'px', height: ch + 'px' });
      if (o.img) { const im = new Image(); im.src = o.img; im.alt = ''; if(o.reaction)im.style.objectFit='contain'; ghost.append(im); }
      else if (src) {
        const k = cw / sr.w, c = src.cloneNode(true); freezeGhostVisual(src,c); for(const n of [c,...c.querySelectorAll('*')]){n.removeAttribute('id');n.removeAttribute('tabindex');}c.inert=true;
        Object.assign(c.style, { width: sr.w + 'px', height: sr.h + 'px', margin: '0', transform: `scale(${k})`, transformOrigin: '0 0', visibility: 'visible', position: 'absolute', left: '0', top: '0', rotate: 'none', translate: 'none', scale: 'none' });
        ghost.style.overflow = 'visible'; ghost.append(c);
      } else ghost.append(div('fx-cut-ph', o.title || ''));
      ov.append(ghost);
      const cx = vw / 2, cy = vh * 0.42, X = cx - cw / 2, Y = cy - ch / 2;
      const at = (x, y, s, ry = 0, rz = 0) => `translate(${x}px,${y}px) perspective(900px) rotateY(${ry}deg) rotate(${rz}deg) scale(${s})`;
      const home = sr && sr.w > 4 ? at(sr.cx - cw / 2, sr.cy - ch / 2, sr.w / cw) : at(X, Y, 0.2);
      const center = (s = 1, ry = 0, rz = 0) => at(X, Y, s, ry, rz);

      // 이름 띠 · 자막 · 건너뛰기 안내
      let band = null;
      if (o.title || o.sub) {
        band = div('fx-cut-band'); band.style.top = Math.min(vh - 90, cy + ch / 2 + 16) + 'px';
        if (o.title) band.append(Object.assign(document.createElement('b'), { textContent: o.title }));
        if (o.sub) band.append(Object.assign(document.createElement('small'), { textContent: o.sub }));
        band.style.opacity = '0'; ov.append(band);
      }
      let subt = null;
      const showLine = txt => {
        if (!txt||skipped||disposed||released) return; if (!subt) { subt = div('fx-cut-subt'); ov.append(subt); }
        subt.textContent = txt; if (!skipped) track(subt.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: D(200), fill: 'forwards' }));
      };
      ov.append(div('fx-cut-hint', '누르면 건너뜀'));

      // 건너뛰기
      let skipped=false,skipRes;const skipP=new Promise(r=>{skipRes=r}),cutAnimations=new Set(),voiceOwner={};
      const doSkip=e=>{if(e){e.preventDefault();e.stopPropagation();}if(skipped)return;skipped=true;skipRes();for(const a of cutAnimations)safe(()=>a.cancel());mySys.parts.length=0;safe(()=>SoundHook.stopVoice?.(game,voiceOwner));};
      const keySkip=e=>{if(e.key==='Escape')doSkip(e);};
      ov.addEventListener('pointerdown',doSkip,{capture:true});document.addEventListener('keydown',keySkip,true);
      cuts.add(doSkip);localCuts.add(doSkip);
      const w=ms=>skipped?Promise.resolve():Promise.race([wait(D(ms)),skipP]);
      const A=(el,fr,op)=>{if(skipped||disposed||released)return Promise.resolve();const a=track(el.animate(fr,{fill:'forwards',...op,duration:D(op.duration)}));cutAnimations.add(a);return Promise.race([a.finished.catch(()=>{}),skipP]);};

      L.append(ov); cutSys = mySys; if (src) hideEl(src);
      const g3 = lv >= 3 ? getGL() : null; if (g3) { ov.append(g3.cv); g3.pin = ov; }   // 빛 효과도 어두운 막 위에
      let impacted = false;
      try {
        // Brief portrait reaction: existing overlay, skip and disposal; no duplicate penalty sound.
        if(o.reaction===true){
          A(bg,[{opacity:0},{opacity:.85}],{duration:150});
          if(band){band.style.opacity='1';band.style.color='#ffb7a8';}
          showLine(o.line);
          await A(ghost,[{transform:center(.65,0,-8),opacity:0},{transform:center(1.12,0,4),opacity:1,offset:.65},{transform:center(1),opacity:1}],{duration:180,easing:'ease-out'});
          if(!skipped){api.ring(ghost,{color:st.c[0],power:1.2});api.burst(ghost,{kind:'star',color:st.c,n:12,dur:450});await A(ghost,[{transform:center(1,0,-3)},{transform:center(1,0,3)},{transform:center(1,0,-2)},{transform:center(1)}],{duration:160});await w(480);}
          if(!skipped){A(bg,[{opacity:.85},{opacity:0}],{duration:180});if(band)A(band,[{opacity:1},{opacity:0}],{duration:180});if(subt)A(subt,[{opacity:1},{opacity:0}],{duration:180});await A(ghost,[{transform:center(1),opacity:1},{transform:center(.88,0,-4),opacity:0}],{duration:180});}
          return {shown:true,skipped};
        }
        // ① 어두워짐 + 카드가 가운데로
        api.sfx('card.slide'); api.buzz(15);
        A(bg, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
        if (lv >= 3) A(lines, [{ opacity: 0, transform: 'rotate(0deg) scale(1.3)' }, { opacity: 0.85, transform: 'rotate(8deg) scale(1)', offset: 0.3 }, { opacity: 0.5, transform: 'rotate(30deg) scale(.96)' }], { duration: 2600, easing: 'linear' });
        await A(ghost, [
          { transform: home, filter: 'brightness(1)', opacity: sr ? 1 : 0 },
          { transform: center(1.1, -18, -3), filter: 'brightness(1.4)', opacity: 1, offset: 0.7 },
          { transform: center(0.97, 6, 1), filter: 'brightness(1.1)', offset: 0.86 },
          { transform: center(1, 0, 0), filter: 'brightness(1)' }
        ], { duration: 480, easing: 'cubic-bezier(.2,.8,.25,1)' });
        if(skipped)return {shown:true,skipped:true};
        api.sfx('card.slam'); api.ring(ghost, { color: st.c[0], power: 1.2 });
        if (band) A(band, [{ opacity: 0, transform: 'scaleY(0) translateX(-30%)', letterSpacing: '.4em' }, { opacity: 1, transform: 'scaleY(1) translateX(0)', letterSpacing: 'normal' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.3,1)' });
        if (!skipped) api.glint(ghost);

        // 대사: 목소리가 있으면 재생(자막은 칸의 대사), 없으면 글자 자막만
        let talk = Promise.resolve();
        if(o.line)showLine(o.line);
        if(o.voice&&SoundHook.say&&!skipped)talk=Promise.resolve(SoundHook.say(game,o.voice,{owner:voiceOwner,onLine:line=>showLine(line||o.line)})).catch(()=>null);
        const talkMin = o.line ? clamp(String(o.line).length * 55, 700, 2200) : 0;

        // ② 모으기: 빛 알갱이가 카드로 빨려 들어가고 카드가 떨며 빛난다
        api.sfx('cut.charge');
        const chargeMs = Math.max(800, talkMin);
        if (g3) api.aura(ghost, { color: st.c[0], power: 1.3 * pw, dur: chargeMs + 650 });
        A(ghost, springFrames(t => ({ transform: center(1 + 0.06 * t, Math.sin(t * 40) * 2 * t, Math.sin(t * 57) * 1.2 * t), filter: `brightness(${1 + 0.5 * t}) drop-shadow(0 0 ${6 + 28 * t}px ${st.c[0]})` }), 30), { duration: chargeMs, easing: 'linear' });
        const rr = Math.max(cw, ch);
        const waves = Math.max(3, Math.round(chargeMs / 160));
        for (let i = 0; i < waves && !skipped; i++) {
          const n = lv >= 3 ? 16 : 9, list = [];
          for (let k = 0; k < n; k++) {
            const an = rnd(0, Math.PI * 2), R = rr * rnd(0.8, 1.5), life = rnd(0.32, 0.5);
            const x = cx + Math.cos(an) * R, y = cy + Math.sin(an) * R;
            list.push(P({ x, y, vx: (cx - x) / life, vy: (cy - y) / life, drag: 0, life, size: rnd(1.6, 3), color: st.c[k % 3], type: 'spark', fadeIn: true, fadePow: 0.6 }));
          }
          if (i % 2 === 0) list.push(P({ x: cx, y: cy, size: rr * 0.3, size2: rr * (0.5 + i / waves), life: 0.35, color: st.c[0], type: 'flare', alpha: 0.5 }));
          emit(list); await w(chargeMs / waves);
        }
        if (!skipped) api.burst(ghost, { kind: st.kind, color: st.kind === 'smoke' ? st.c[1] : st.c, n: 10, dur: 700 });
        await Promise.race([talk, wait(D(o.voice ? 3500 : 0)), skipP]);   // 목소리는 길어도 3.5초까지만 기다린다

        // ③ 발사: 카드가 앞으로 튀고, 배경이 걷히며 빛줄기가 대상으로
        if(skipped)return {shown:true,skipped:true};
        api.sfx('cut.release'); api.buzz(25);
        if (g3 && !skipped) api.shockwave(ghost, { color: st.c[0], power: 0.9, dur: 600 });
        A(ghost, [{ transform: center(1.06), filter: `brightness(1.5) drop-shadow(0 0 30px ${st.c[0]})` }, { transform: center(1.2), filter: `brightness(2) drop-shadow(0 0 40px ${st.c[0]})`, offset: 0.35 }, { transform: center(1), filter: 'brightness(1)' }], { duration: 360, easing: 'ease-out' });
        A(bg, [{ opacity: 1 }, { opacity: 0.35 }], { duration: 260, easing: 'ease-out' });
        A(lines, [{ opacity: 0.6 }, { opacity: 0 }], { duration: 260 });
        if (band) A(band, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 });
        if (subt) A(subt, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 });
        const travel = 300;
        if (tgs.length) {
          for (const t of tgs) {
            if(isEl(t)&&!t.isConnected)continue;const r=rectOf(t);if(!validFlightRect(r))continue;
            const dx = r.cx - cx, dy = r.cy - cy, dist = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
            const beam = div('fx-cut-beam');
            Object.assign(beam.style, { width: dist + 'px', background: `linear-gradient(90deg,${st.c[0]}00,${st.c[0]} 18%,#ffffff 55%,${st.c[1]})`, boxShadow: `0 0 18px 4px ${st.c[0]}aa` });
            beam.style.transform = `translate(${cx}px,${cy}px) rotate(${ang}rad) scaleX(0)`; ov.append(beam);
            A(beam, [{ transform: `translate(${cx}px,${cy}px) rotate(${ang}rad) scaleX(0)`, opacity: 1 }, { transform: `translate(${cx}px,${cy}px) rotate(${ang}rad) scaleX(1)`, opacity: 1, offset: 0.55 }, { transform: `translate(${cx}px,${cy}px) rotate(${ang}rad) scaleX(1) scaleY(.2)`, opacity: 0 }], { duration: travel + 260, easing: 'ease-out' });
            const life = travel / 1000, list = [];
            for (let k = 0; k < (lv >= 3 ? 22 : 12); k++) {
              const j = rnd(0.85, 1.15), sx = cx + rnd(-8, 8), sy = cy + rnd(-8, 8);
              list.push(P({ x: sx, y: sy, vx: (r.cx - sx) / life * j, vy: (r.cy - sy) / life * j, drag: 0, life: life * rnd(0.9, 1.1), size: rnd(2, 3.6), color: st.c[k % 3], type: 'spark', fadePow: 0.4 }));
            }
            emit(list);
          }
        } else {   // 대상이 없으면 카드에서 화면 전체로 퍼진다
          emit([P({ x: cx, y: cy, size: rr * 0.5, size2: Math.max(vw, vh) * 0.9, life: 0.45, color: st.c[0], type: 'ring', width: 14, alpha: 0.9, fadePow: 1 })]);
          api.burst(ghost, { color: st.c, n: 26, spread: 160, dur: 800 });
        }
        await w(travel);

        // ④ 착탄: 번쩍 → 잠깐 멈춤 → 흔들림
        if (!skipped) {
          impacted = true;
          api.sfx('cut.impact',{eventId:o.eventId,priority:'high'});api.buzz([30,20,60],{eventId:o.eventId});
          api.flash(st.flash, 0.5 * Math.min(1.4, pw), 320);
          if (g3) { if (tgs.length) tgs.forEach(t => api.shockwave(t, { color: st.c[0], power: 1.3 * pw })); else api.shockwave(ghost, { color: st.c[0], power: 2.2 * pw, dur: 900 }); }
          tgs.forEach((t,i)=>{if(isEl(t)&&!t.isConnected)return;api.ring(t,{color:st.c[0],power:1.6*pw});api.burst(t,{color:st.c,n:18,spread:80});if(st.kind!=='star')api.burst(t,{kind:st.kind,color:st.kind==='smoke'?st.c[1]:st.c,n:8});cutNumber(o,t,i,34);});
          await w(Math.round(90*Math.min(1.3,pw)));
          if(!skipped){api.shakeScreen(7*pw,320);tgs.forEach(t=>api.shake(t,9));}
        }

        // ⑤ 가라앉힘: 카드가 원래 자리로 돌아가고 막이 걷힌다
        await w(380);
        A(bg, [{ opacity: 0.35 }, { opacity: 0 }], { duration: 320, easing: 'ease-in' });
        await A(ghost, [{ transform: center(1), opacity: 1 }, { transform: home, opacity: sr ? 1 : 0 }], { duration: 360, easing: 'cubic-bezier(.5,0,.6,1)' });
      } finally {
        ov.removeEventListener('pointerdown',doSkip,{capture:true});document.removeEventListener('keydown',keySkip,true);for(const a of cutAnimations)safe(()=>a.cancel());safe(()=>SoundHook.stopVoice?.(game,voiceOwner));localCuts.delete(doSkip);
        if (cutSys === mySys) cutSys = null;
        if(g3&&g3.pin===ov){g3.pin=null;if(!disposed&&!released&&g3.cv.parentNode===ov)L.append(g3.cv);else if(g3.cv.parentNode===ov){g3.cv.remove();g3.layer=null;g3.fx.length=0;}}
        ov.remove(); SYSTEMS.delete(mySys);ownedSystems.delete(mySys);cuts.delete(doSkip);
        if(src)showEl(src);
        if(!disposed&&!released&&skipped&&!impacted&&!o.reaction)await cutImpact(o,st,tgs,{sound:true});
      }
      return { shown: true, skipped };
    }
    return api;
  }
  function onVisibility(){if(!hidden())return;rootApi?.skip();safe(()=>SoundHook.stopVoice?.(game,soundOwner));safe(()=>SoundHook.stopSfx?.(soundOwner));stopSynth(soundOwner);safe(()=>globalThis.navigator?.vibrate?.(0));}
  function onFullscreen(){const parent=fxPortalParent();if(!parent||disposed)return;for(const l of [...layers,...portalNodes])if(l.isConnected&&l.parentNode!==parent)parent.append(l);}
  rootApi=build(null);if(!fast){globalThis.document?.addEventListener?.('visibilitychange',onVisibility);globalThis.document?.addEventListener?.('fullscreenchange',onFullscreen);}return rootApi;
}
export const SFX_NAMES = Object.keys(SOUNDS);

// 게임이 ctx.fx 없이 돌 때(자동 대전 등)를 위한 빈 도구
export const NOFX = (() => {
  const nop = () => Promise.resolve();
  const api = { on: false, level: 0, speed: 1, scenes: SCENE_NAMES.slice(), union: () => null, rect: () => null, sfx() {}, say: () => Promise.resolve({ line: null }), buzz() {}, skip() {}, dispose() {}, releaseScope() {}, cancelFlights() {}, cancelLocalEffects() {}, claimMotion:()=>false, useNumberMotion() {}, ownPortal:()=>()=>{}, lock: () => () => {}, material: () => () => {}, play: () => Promise.resolve(false), cutscene: () => Promise.resolve({ shown: false, skipped: false }) };
  for (const k of ['fly', 'flyMany', 'pop', 'slam', 'shake', 'flip', 'glow', 'float', 'burst', 'nature', 'dream', 'cardAction', 'dust', 'ring', 'glint', 'shakeScreen', 'hitstop', 'flash', 'countTo', 'banner', 'seq', 'wait', 'anim', 'shockwave', 'aura', 'rays']) api[k] = nop;
  api.scope = () => api; return api;
})();
