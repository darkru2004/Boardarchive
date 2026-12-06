> **현행 운영 계약 우선:** 아래 기존 API 예시보다 뒤의 2026-12-05 통합 운영 및 실제 소스가 우선한다. 과거 개발 단계와 수치는 이력이다.

# 연출 사용 규격 (게임 제작용) — 엔진 v2 · 4단계 (2026-12-01)

> 아카이브 게임을 만드는 모든 AI·사람은 이 문서대로 연출을 넣는다. 프로젝트 문서 `claude/fx-guide.md`와 같은 내용.
> 한 줄 요약: **게임은 "무슨 일이 일어났는지"만 `fx.play('장면', 옵션)`으로 말한다.** 움직임·입자·빛·소리·진동은 아카이브가 붙인다.

## 1. 받는 법 (꼭 이대로)
```js
mount(container, ctx) {
  const root = /* 게임 루트 .g-<id> 요소 */;
  const fx = ctx.fx ? ctx.fx.scope(root) : new Proxy({}, { get: (t, k) => (k === 'on' ? false : k === 'scenes' ? [] : k === 'rect' || k === 'union' ? () => null : k === 'lock' || k === 'material' ? () => () => {} : () => Promise.resolve()) });
  …
  return { destroy() { container.querySelectorAll('.fx-layer').forEach(e => e.remove()); } };
}
```
- 게임 파일에서 `fx.js`를 **import하지 않는다.** 아카이브가 `ctx.fx`로 준다. 위 Proxy는 `ctx.fx`가 없는 곳(제작방·자동 대전)에서 게임이 죽지 않게 하는 대역이다.
- **규칙·상태·봇은 즉시 처리**하고, 연출은 화면 위에 얹기만 한다. 봇 행동 속도를 연출 때문에 늦추지 않는다.
- 사람 입력이 연출과 꼬이면 `const unlock = fx.lock(); … unlock();`(누르면 건너뛰기).
- 효과음 파일·그림을 게임에 넣지 않는다. 소리는 **칸 id**로 부르고 파일은 사용자가 설정에서 넣는다.

## 2. 핵심 패턴 — 위치를 먼저 잡고, 그린 뒤, 장면을 부른다
```js
const from = fx.rect(handCardEl);        // ① 옮기기 전 위치 (다시 그리면 사라지므로 먼저)
applyMove(state, move); draw();          // ② 규칙 적용 + 화면 다시 그리기
fx.play('play', { from, to: q('.slot') });   // ③ 장면 한 줄 (기다리지 않아도 됨)
```
- `from`/`to`는 요소 또는 `fx.rect()` 사각형. 날아가는 모양은 `from` 요소를 복제하고, 사각형이면 `node`(HTML)를 준다.
- 숫자 굴림: 화면을 이미 새 숫자로 그렸다면 `value`(최종 값)와 `amount`를 같이 준다 → `value - amount`에서 `value`로 굴러간다.
- 돌려주는 Promise는 장면의 큰 동작이 끝날 때 풀린다(`true`, 모르는 이름이면 `false`). 다음 화면이 장면을 가리면 `await`하고, 아니면 그냥 부른다.
- 장면은 **절대 예외를 던지지 않는다.** 대상이 없으면 조용히 끝난다.

## 3. 장면 목록 (`fx.play(이름, 옵션)`) — 25종
옵션: `from` 출발 · `to` 도착/맞는 쪽 · `el` 주인공 · `els` 여러 개 · `node` 날릴 모양 · `amount` 숫자 · `value` 최종 숫자 · `power` 1약/2보통/3강 · `text`/`sub` 문구 · `color` 색 · `mine` 내 일인지

| 장면 | 언제 | 옵션 | 소리 칸 |
|---|---|---|---|
| `deal` | 시작에 카드 깔기 | from(덱), els(깔린 카드들), flip? | card.deal |
| `draw` | 한 장 뽑기 | from(덱), to(새 카드) | card.draw → card.flip |
| `play` | 카드 내기 | from(손패), to(놓은 자리), power? | card.slide → card.slam |
| `place` | 타일·건물 놓기 | to, from?, node? | tile.place |
| `move` | 말·토큰 이동 | from, to | ui.tap → tile.place |
| `discard` | 버리기 | from, to? | card.slide |
| `shuffle` | 덱 섞기 | el(덱) | card.shuffle |
| `reveal` | 차례로 공개 | els | reveal, fx.sparkle |
| `gain` | 이득(자원·점수) | el, amount, value?, from?(칩이 날아옴) | chip.many·coin / res.gain |
| `loss` | 손해 | el, amount, value? | res.loss |
| `score` | 점수 확정(정산) | el, amount, value, power? | coin, fx.sparkle |
| `heal` | 회복 | el, amount, value? | heal |
| `powerUp` | 강화·버프·레벨업 | el, amount?, text? | power.up |
| `combo` | 연속 | el, count | fx.sparkle |
| `hit` | 피격 | to, from?, amount, power? | hit.light / hit.heavy(강) |
| `crit` | 치명타·큰 한 방 | to, from?, amount | hit.heavy, alert |
| `block` | 막기·방어 | to, from?, amount? | block |
| `eliminate` | 탈락·격파 | el | eliminate |
| `alert` | 경고(위험·마감) | el?, text? | alert |
| `impact` | 화면 전체 쿵 | el? | hit.heavy |
| `turnStart` | 턴 시작 | el?, text?, mine(봇 차례면 false → 띠 없이 조용히) | turn.mine / turn.other |
| `roundEnd` | 라운드 띠 | text?, sub? | round.end |
| `win` / `lose` | 승리·패배 | el, board?, text? | win.sting / lose.sting |
| `cutscene` | 스킬 컷씬 | card, title, sub, line, voice, targets, amount, style, key | cut.* |

옛 이름도 받는다: `chips`→gain, `out`→eliminate, `turn`→turnStart, `round`→roundEnd.

### 언제 무엇을 (완료 조건)
- **자원이 오가는 순간**(gain/loss/score), **가져가는 순간**(draw/play/place), **피해·방어**(hit/crit/block/heal), **탈락**(eliminate), **턴·라운드**(turnStart/roundEnd), **승패**(win/lose)에 장면이 있어야 한다.
- 봇 차례에는 짧은 장면만(`turnStart`에 `mine:false`, `power:1`). 큰 장면(`crit`, `cutscene`, `power:3`)은 결정적 순간에만.
- 장면 하나가 0.3~0.8초. 같은 순간에 장면 여러 개를 겹치지 않는다(대표 하나).

## 4. 카드 재질 — `fx.material(카드들, { kind, tilt, gyro })`
- 손가락·마우스를 따라 카드가 3D로 기울고 빛이 미끄러진다. `kind`: `glare`(광택, 기본) · `holo`(무지개 홀로그램) · `foil`(금박 반짝이). `gyro:true`면 폰 기울기로도.
- 돌려받은 함수를 부르면 뗀다. 카드를 다시 그리면(새 요소) 다시 붙인다. 같은 카드에 다시 부르면 설정만 바뀐다.
- 어디에: 손패, 큰 카드 보기, 전설·보스 카드(holo/foil). 판 위 작은 타일에는 붙이지 않는다.
- 세기 '보통' 이상에서만 동작(그 아래·움직임 끔이면 아무것도 안 함). 게임 레이아웃·클릭은 바뀌지 않는다.

## 5. 빛 효과 (WebGL) — 장면이 알아서 쓴다
- `fx.shockwave(el, {color, power})` 색이 갈라지는 충격파 · `fx.aura(el, {color, power, dur})` 둘레에 일렁이는 기운 · `fx.rays(el, {color})` 뒤에서 도는 빛살.
- 세기 '화려'(기본)에서 WebGL로 그리고, 안 되는 기기·낮은 세기는 캔버스 효과로 대신한다(게임은 신경 쓰지 않는다).
- 장면 안에서: crit·eliminate·combo(3+)·play(강)는 충격파, heal·powerUp은 기운, win·score(강)는 빛살, 컷씬은 모으기에 기운·발사와 착탄에 충격파.

## 6. 부품 (장면으로 안 되는 특별한 순간에만)
`fly` `flyMany` `pop` `slam` `shake` `flip` `glow` `float` `burst(kind: spark|confetti|coin|ember|smoke|star)` `dust` `ring` `glint` `shakeScreen` `hitstop(≤150ms)` `flash` `countTo` `banner` `anim(el, keyframes, {duration})` `seq` `wait` `lock` `skip` `sfx(칸 id)` `say(목소리 칸, {onLine})` `buzz` `rect` `union` `cutscene`
- 게임 루트 자체를 흔들지 않는다 → `fx.shakeScreen()`.
- 계속 도는 `transform` 애니메이션은 자동 클릭 테스트를 막는다 → 반복 연출은 `filter`/`box-shadow`로.

## 7. 소리
- 장면이 부르는 소리는 모두 **공용 소리 칸 id**(`core/sounds.json`)다. 사용자가 그 칸에 파일을 넣으면 파일이, 없으면 합성음이 난다.
- 게임 전용 소리가 필요하면 `games/index.json`의 `sound.slots`에 칸을 추가하고 `fx.sfx('칸id')`. 같은 id면 게임 전용이 공용을 이긴다(예: 게임 전용 `hit.heavy`).
- 칸 id는 영구(추가만, 이름 변경·재사용 금지).

## 8. 사용자 설정 (게임은 읽지 않는다)
설정 > 일반 > Effects: 움직임·효과음·진동 · 세기(끔/줄임/보통/화려) · 속도 · 컷씬(항상/처음만/끔) · 화면 흔들림 · 음량. 자동 테스트(`?fast=1`)에서는 전부 꺼진다(소리 없음, 숫자는 바로 최종 값).

## 9. 확인
- 연출 시험장: 설정 > Effects > "연출 시험장 열기" → "장면 묶음 fx.play"·"카드 재질"·"WebGL 빛" 묶음에서 전부 눌러 볼 수 있다.
- 제작방에는 `ctx.fx`가 없어 움직임을 못 본다. Proxy 대역으로 게임이 도는 것만 확인하고, **연출 확인·타이밍은 아카이브에 넣은 뒤** 한다.
- 테스트: `node tests/fxscenes.test.mjs`(장면 규격·소리 칸) · `python3 tests/fxlab.browser.py`(실제 크롬).
- 아카이브 밖 프로젝트(궨트·언매치드 등)는 `node tools/build-fxkit.mjs`로 만든 `fx-kit`을 쓴다(같은 코드, 같은 `fx.play`).


## 통합 운영 계약
2026-12-05 · SDK 통합 3단계. 조사 기준 main cef5e4f49e504162a295b9e55b52c2abdefe93d2.

## 현재 자산과 적용 현황
- 활성 34종 게임의 진입 모듈에서 공용 FX 호출/래퍼를 확인했다. 정적 조사이므로 장면의 실제 품질이나 모든 동적 호출의 완전성을 보증하지 않는다.
- 공용 catalog core/sounds.json: 34개 SFX 슬롯, BGM 3개. 과거 제작한 63종 효과음 파일은 슬롯별 변형을 포함하는 별도 개념이다. 실제 63종 파일 원본과 사용자 기기 설치 상태는 이 작업에서 접근·검증하지 못했다.
- 레지사이드 인페르노의 게임 전용 슬롯 83개와 SEALED의 5개를 그대로 보존한다. 같은 공용 ID를 덮는 게임 슬롯에서도 기존 호출 별칭을 유지한다.
- 직접 문자열로 호출한 효과음은 현재 활성 게임 모두의 catalog에서 유효하다. 동적 이름/래퍼/실기 음원 검증은 별도이다.

## 신규 게임에서 연출 호출
- `const fx = ctx.fx?.scope(root)`로 게임 소유 범위를 얻고, 기존 카드/토큰/주사위 SDK가 연출을 담당하면 게임에서 같은 동작을 중복 호출하지 않는다.
- `fx.play('draw',{from:deck,to:card,eventId:'turn-12-draw-0'})` / `fx.play('place',{from:origin,to:cell,eventId:'turn-12-place-0'})`.
- 장면 API가 기본 효과음·진동·입자를 소유한다. 같은 사건에 `fx.sfx`를 추가로 호출하지 않는다. 개별 소리만 필요한 UI는 `fx.sfx('ui.tap')`처럼 공용 슬롯 ID 사용.
- eventId는 선택적이다. 동일 엔진 인스턴스에서 같은 정규화된 장면 이름+ID는 한 번만 실행한다(최근 256개). 정상 반복 동작/다른 대상에는 서로 다른 ID를 사용한다. 기존 호출에 시간 기반 자동 중복 제거를 강제하지 않는다.
- `fx.play('score',{el:score,amount:delta})`는 표시 연출만 담당한다. 점수는 상태에서 가져오고 numberMotion/테마 숫자가 소유한 수치에 fx.countTo를 중복 적용하지 않는다. 공용 countTo는 관리 숫자 슬롯을 포함하는 영역을 건너뛴다.
- 소리: 게임 전용 파일 → 공용 파일 → 지정 합성음. 공용 ID 및 저장 키, 기존 레거시 별칭 보존. 실제 설치 음원 파일은 사용자 저장소에 있다.
- 화면 효과·효과음·목소리·진동 설정은 독립이다. 효과음 OFF는 기존 재생을 중단한다. 게임 종료/이탈 시 호스트 FX dispose는 해당 세션의 효과음·합성음·목소리를 해제한다. 다른 세션의 음원은 건드리지 않는다.
- 장면 목록은 src/fxscenes.js SCENES/SCENE_DOC 및 SCENE_ALIAS, 소리 슬롯은 core/sounds.json 참고. 게임별 레이아웃/규칙/AI/저장/연결 프로토콜 수정은 본 계약 범위가 아니다.

## 검증
- tests/fx-sfx-contract.test.mjs: 전체 활성 게임 정적 문자열 호출, 공용 슬롯↔합성음 계약, 명시 eventId 중복 방지 및 세션 소유권.
- tests/sounds.test.mjs: 기존 저장·팩·별칭·슬롯 계약.
- tests/fx-sfx-lifecycle.browser.py: 실제 Chromium AudioContext에 합성 WAV fixture 디코딩, 세션별 재생 정리, 효과음/목소리 OFF, 깨진 변형 이후 정확한 자막, 숫자 슬롯 보호. 실제 사용자 63종 음원/갤럭시 S25 재생 및 성능 실기는 별도.

## 렌더 예산·수명
2026-12-05. Focused source review: dice/presenter, FX/SFX, card hand/kit, board drag, network rendering, layout viewport, number motion, tokens, host/app lifecycle. Most already have explicit cleanup and frame batching; no blanket rewrite. Changes target verified structural hotspots, not measured device bottlenecks.
- Dice simulation still advances on every animation callback; presentation draws at ~60 Hz maximum, always drawing the final state. Same-key presenter updates no longer redraw while a roll is running or reinsert an already positioned wrapper.
- Canvas FX and WebGL limit backing pixels to approximately 2M on coarse-pointer screens (DPR <=1.5) and 4M elsewhere. 2D particle queue per surface retains newest 1024; shared glow-sprite cache retains at most 96 entries. These defaults are engineering choices, not measured S25 results. Extreme particle floods lose oldest cosmetic effects only.
- Disposing the last active 2D FX surface cancels the shared pending animation callback without cancelling another owner's active effects.
- No changes to game logic, AI, protocol, asset IDs, game layout, or user sound options. Map/card/token/drag behavior unchanged; their performance has not been physically benchmarked.
- Test synthetic 120Hz rendering, authoritative dice faces, bounded pixels, scoped cleanup, existing unit/browser contracts. Real device FPS, long-session heap profile and broad game-by-game measurements remain separate.

