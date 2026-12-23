# FX Kit — 연출 엔진 v2 (이식용 묶음)

카드·칩·타일이 날아가는 움직임, 입자, 화면 흔들림, 히트스톱, 띠, 효과음(합성), 진동을 한 번에 쓰는 공용 엔진입니다.
**의존하는 것이 하나도 없습니다.** 파일을 프로젝트에 복사해서 `import`만 하면 됩니다. (보드 아카이브 `sdk/src/fx.js`, `sdk/src/fxscenes.js`와 같은 코드)

## 들어 있는 것
| 파일 | 내용 |
|---|---|
| `fx.js` | 엔진 본체. CSS는 스스로 `<head>`에 넣습니다 |
| `fxscenes.js` | 장면 묶음 25종 — `fx.play(이름, 옵션)`으로 부름(fx.js가 불러옴) |
| `demo.html` | 시험장. 파일 하나로 열면 모든 장면·부품·효과음을 눌러 볼 수 있습니다 |
| `example.html` | 가장 작은 사용 예(복사해서 시작점으로) |

## 가장 짧은 사용
```html
<script type="module">
  import { makeFx } from './fx.js';     // fx.js가 fxscenes.js를 불러온다(두 파일을 같은 폴더에)
  const fx = makeFx().scope(document.getElementById('board'));
  fx.play('hit', { from: cardEl, to: enemyEl, amount: 3 });   // 장면 한 줄
  const off = fx.material(handCards, { kind: 'holo' });        // 카드 재질
</script>
```
- 소리는 브라우저 정책상 **첫 터치(클릭) 뒤에** 나옵니다.
- `makeFx({ fast: true })`는 모든 연출을 끕니다(자동 테스트용).
- 연출 층(`.fx-layer`)은 `position:fixed`라 보드 위치와 상관없이 화면에 그려집니다.

## 장면: `fx.play(이름, 옵션)` — 25종
**전체 규격(장면 표·옵션·소리 칸·완료 조건)은 보드 아카이브 저장소 `sdk/docs/FX-GUIDE.md`** 와 같습니다. 요약:

`deal draw play place move discard shuffle reveal gain loss score heal powerUp combo hit crit block eliminate alert impact turnStart roundEnd win lose cutscene`

옵션: `from` 출발 · `to` 도착/맞는 쪽 · `el` 주인공 · `els` 여러 개 · `node` 날릴 모양 · `amount` 숫자 · `value` 최종 숫자(숫자 굴림) · `power` 1/2/3 · `text`/`sub` · `color` · `mine`
- 소리는 공용 칸 이름(`card.slam`, `hit.heavy` …)으로 부르고, 이 묶음 안에서는 같은 이름의 합성음이 납니다.
- 예전 호출 `playScene(fx, 이름, {hand, deck, play, opp, score, …})`도 `fxscenes.js`에 남아 있어 그대로 동작합니다.

## 카드 재질 · 빛 효과(WebGL)
- `fx.material(카드들, { kind: 'glare'|'holo'|'foil', tilt: 12, gyro: false })` → 떼기 함수. 손가락·마우스를 따라 3D로 기울고 빛이 미끄러짐.
- `fx.shockwave(el)` · `fx.aura(el, {dur})` · `fx.rays(el)` — WebGL 셰이더(문맥 1개 공유). 안 되면 캔버스 효과로 대신.

## 부품 (fx.*)
`fly({from,to,node,dur,arc,spin,scale,fromScale,delay,fade,keep,hide,trail,flip,land})` · `flyMany(n, 옵션, 간격)` · `pop` · `slam(el,{power})` · `shake(el,px)` · `flip` · `glow(el,색)` · `float(el,'+5',{color,size})` ·
`burst(el,{kind:'spark|confetti|coin|ember|smoke|star',color,n,spread})` · `dust` · `ring(el,{color,power})` · `glint` ·
`shakeScreen(세기,ms)` · `hitstop(ms)` · `flash(색,세기,ms)` · `countTo(el,숫자)` · `banner(글,{sub,color,hold})` ·
`cutscene({card,title,line,targets,amount,style})` · `play(장면,옵션)` · `material(카드,옵션)` · `shockwave` · `aura` · `rays` · `anim(el,keyframes,{duration})` · `seq` · `lock()`(입력 잠금) · `skip()`(진행 중 연출 즉시 끝) · `wait(ms)` · `buzz(ms)` · `sfx(이름,{pitch})`

효과음 이름(합성음 23종): tap chip chips card deal slam place pick flip gain bad out win lose whoosh impact sparkle rise coin tick clang chime power · 공용 칸 이름(`hit.heavy` 등)도 됩니다

## 사용자 설정 (localStorage)
`ba_fx` 움직임 · `ba_sfx` 효과음 · `ba_haptic` 진동 (`'0'`이면 끔) · `ba_fxlv` 세기 0~3(기본 3) · `ba_fxspd` 속도(0.8/1/1.3) · `ba_shake` 화면 흔들림 · `ba_sfxvol` 음량 0~100 · `ba_cut` 컷씬(all/first/off).
다른 프로젝트에서 설정 화면을 만들 때 같은 키를 쓰면 됩니다. 코드에서는 `import { fxPrefs } from './fx.js'`로 읽고 `fxPrefs.set(...)`/`setVal`로 바꿉니다.

## 궨트처럼 자체 연출이 있는 프로젝트
기존 연출 이벤트(예: GwentFX의 내기·피격·승리)를 받아 위 장면으로 연결하는 **어댑터 한 파일**만 만들면 됩니다.
```js
const MAP = { cardPlayed: 'play', damage: 'hit', roundWin: 'win' };   // 예시: 궨트 이벤트 → 장면
export function bindGwentFx(gwentBus, fx, targetsOf) { for (const [ev, sc] of Object.entries(MAP)) gwentBus.on(ev, e => fx.play(sc, { ...targetsOf(e), amount: e.amount })); }
```
## 컷씬 (스킬 연출) — `fx.cutscene(옵션)`
```js
await fx.cutscene({ card: bossCardEl, title: '화염의 일격', sub: '마법사 · 불', line: '타올라라!', targets: [enemyEl], amount: '-6', style: 'fire' });
```
순서: 화면이 어두워짐 → 카드가 가운데로 커지며 이름 띠 → **모으기**(빛 알갱이가 빨려 듦, `cut.charge`) → **발사**(빛줄기가 대상으로, `cut.release`) → **착탄**(번쩍·잠깐 멈춤·화면 흔들림·숫자, `cut.impact`) → 카드가 원래 자리로.
| 옵션 | 뜻 |
|---|---|
| `card` | 주인공 카드 요소. 복제해서 키우고, 도는 동안 원래 자리는 숨김 |
| `img` | 카드 대신 쓸 그림 주소(일러스트를 크게 보여 줄 때) |
| `title` / `sub` | 이름 띠 |
| `line` | 자막 대사(길이에 맞춰 모으기가 길어짐) |
| `voice` | 목소리 칸 id(보드 아카이브 소리 체계). 자막은 칸의 대사, 끝날 때까지(최대 3.5초) 기다림 |
| `targets` | 맞는 요소 배열. 없으면 카드에서 화면 전체로 터짐 |
| `amount` | 맞은 자리에 띄울 글자 (`'-6'`, `'+4'`, `'얼음'`) |
| `style` | `fire` `ice` `light` `dark` `nature` `blood` (색·입자) |
| `power` | 세기 배율(기본 1, 보스 1.3 정도) |
| `key` | '처음만' 설정에서 본 것인지 가리는 이름(없으면 게임+제목) |
- 화면을 누르면 건너뜀(착탄 숫자는 그래도 뜸). 돌려주는 값 `{ shown, skipped }`.
- 여러 번 불러도 한 번에 하나씩 줄 서서 나온다.
- 설정 `ba_cut`: `all` 항상(기본) · `first` 처음만 · `off` 끔. 끔·이미 봄·세기 '줄임'이면 착탄만 짧게.
- 장면으로도 부를 수 있음: `playScene(fx, 'cutscene', { play: 카드, opp: [적] }, { title, style, amount })`.
- 소리 칸 `cut.charge` `cut.release` `cut.impact`는 파일이 없으면 합성음(차오름·휙·쿵)이 난다.
