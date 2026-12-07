# 연출 사용 규격 (게임 제작용) — 엔진 v2 · 4단계 (2026-12-01)

> 아카이브 게임을 만드는 모든 AI·사람은 이 문서대로 연출을 넣는다. 프로젝트 문서 `claude/fx-guide.md`와 같은 내용.
> 한 줄 요약: **게임은 "무슨 일이 일어났는지"만 `fx.play('장면', 옵션)`으로 말한다.** 움직임·입자·빛·소리·진동은 아카이브가 붙인다.

## 1. 받는 법 (꼭 이대로)
```js
mount(container, ctx) {
  const root = /* 게임 루트 .g-<id> 요소 */;
  const fx = ctx.fx ? ctx.fx.scope(root) : new Proxy({}, { get: (t, k) => (k === 'on' ? false : k === 'scenes' ? [] : k === 'rect' || k === 'union' ? () => null : k === 'lock' || k === 'material' ? () => () => {} : () => Promise.resolve()) });
  …
  return { destroy() { fx.releaseScope?.(); } }; // 호스트가 세션 전체를 정리한다.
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


## 10. 연출 마스터 집중 감사 (2026-12-06)
- 43종 진입 소스와 주요 어댑터의 정적 조사 기준은 53ce6d6; 집중 수정 기준은 d36bfb1. 공용 장면 25종, 공용 소리 슬롯 41개(SFX 38/BGM 3); 장면의 직접 참조 ID 누락 없음. 63종 사용자 파일 팩의 실제 설치·디코딩·매핑은 별도 실기 검증 사항.
- 1차 후보: 킹도미노, 스플렌더, 스프롤로폴리스, 프라이데이, 에이전트 데커, 마키. 사용자 지시로 레지사이드 인페르노 제외. 이동 기하·게임 고유 연출·SDK 토큰 이동 및 규칙/AI/자산 ID 유지, 중요 사건을 공용 장면으로 연결.
- 점수·체력·자원 팝업은 `ctx.numberMotion?.popup?.(anchor, delta, {art:true})` 사용. 팝업이 생성된 경우 동일 숫자를 scene의 amount로 중복 표시하지 않는다. 복합 HUD나 카드에는 value를 넘겨 텍스트를 덮어쓰지 않는다. 장면의 필수 대상(예: reveal의 비어 있지 않은 els, draw의 from/to)을 검수한다.
- 단순 호출 개수는 품질 합격 근거가 아니다. 사람/봇/연결 참가자의 행동, 실제 대상, 빠른 연속 행동, FX OFF, 소리 OFF, 종료 정리 및 그림 숫자 팩 유무를 구분한다. 기존 FX_GUIDE를 갱신하며 별도 MD를 양산하지 않는다.
- 6종의 변경은 당시 작업 기록이며 현재 배포 순서는 최신 사용자 지시 및 릴리스 운영 문서를 따른다. 사용자 설치 자산·S25 Ultra 실제 재생은 별도 상태로 보고한다.

### 4단계 P0 카드 게임 (2026-12-06)
- 플립7: 공개 이벤트 카드와 실제 도착 카드의 ID 일치, 동결/강제 뽑기/두 번째 기회/증감 효과 구분, 라운드별 그림 숫자 팝업.
- 폭발 고양이: 카드 이동은 move와 카드 뒷면/허용된 앞면을 사용. 타인의 비공개 카드와 폭탄 재삽입 위치를 표시하지 않는다. 공격 턴 수는 양수 팝업, 해체는 방어.
- 우노: 기존 카드 비행 SDK 보존. 벌칙 장수는 실제 draw 이벤트에서만 표시; 선언 예약과 실제 UNO 선언을 구분. 이의 제기 성공은 제기자에 방어 효과.
- 차그녀: 조합·의혹 카드 비행은 뒷면만; 공개된 특기는 해당 좌석에 강화, 최종 공개 이후 승패. AI 비공개 정보나 MP는 연출로 누설하지 않는다.
- 기존 규칙·AI·저장/연결 프로토콜·아트 ID와 레지사이드 인페르노는 변경하지 않는다. 개별 실기 시각 품질은 별도 확인.

### 4단계 P1 카드 게임 (2026-12-06)
- 젝스님트: 공개 줄 회수 카드 최대 5장 비행과 실제 양수 벌점 팝업; 연결 게스트도 동일 벌점 표기.
- 스카이조: 공개된 교체/버림 카드 실제 얼굴 사용, 미공개 덱은 뒷면, 세로줄 제거 및 정산 연출.
- 라마: 상대 뽑기는 뒷면, 포기는 카드 폐기처럼 표현하지 않음, 라운드별 실제 벌점/칩 반환 증감.
- 보난자: 상대 보충 최대 3장 뒷면 이동, 공개 거래 방향별 최대 4장, 수확 골드와 숫자 중복 금지. 기존 Shadow DOM과 거래 엔진 유지.
- 선배포·후정밀검수 기준 적용. 규칙/AI/연결/영구 ID 불변. 레지사이드 인페르노 제외.


## SDK FX/SFX 운영 계약
2026-12-05 · SDK 통합 3단계. 조사 기준 main cef5e4f49e504162a295b9e55b52c2abdefe93d2.

### 역사적 자산 조사 (현재 등록 수 아님)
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


### 연출 마스터 전달: 카드 비행 레이아웃 격리 (2026-12-06)
- 폭발 고양이: 게임의 직계 자식 position:relative 규칙이 공용 .fx-layer의 fixed를 덮어 flex에 참여할 수 있음. 일반 draw/deal은 from 노드 전체를 복제하고 move는 대상 패널에 착지/pop을 적용하므로 덱 버튼·상대 패널 전달 시 카드가 아닌 UI 전체가 흔들리거나 커질 수 있음.
- 카드 담당 게임별 수정: body portal + 카드 전용 ghost + 명시적 크기/viewport 사각형 + hide:false, flip:false, land:false. 공용 FX 파일은 변경하지 않음. 연출 마스터는 다른 게임의 direct-child position 규칙, transform/contain 조상, 복제 대상 및 착지 대상 조사 요망. 장면 API가 card-only node 및 portal 좌표를 보장하도록 개선 검토. 기존 게임 규칙·AI·네트워크와 효과음 ID 유지.


## 통합 연출 마스터 S3 — 공용 표현 계약 (2026-12-07)
- **게임 로직과 표현 분리.** 확정 상태/행동에서 공개된 사건만 연출한다. 최초 진입·복원·재동기화·정렬·단순 리사이즈는 재생하지 않는다. 플레이어별 공개 정보만 사용. 연결 프로토콜/저장/AI/영구 ID 변경 금지.
- **사건당 표현 소유자 한 명.** 카드 kit `fxOwner:'card'|'game'`(기본 game), token kit `fxOwner:'token'|'game'`(기본 token), `soundOwner:'token'|'game'`(기존 artFlight 기본 game 유지). 카드·패·토큰과 게임이 같은 이동을 동시에 재생하지 않는다. 드래그 commit의 `motionPresented`를 확정 행동에 연결하고, setView의 `presentedCardIds` / `presentedTokenIds` / `presentedTileIds` 또는 `presentedEventIds`로 이미 보여 준 이동을 제외한다. 새로 뽑은 카드처럼 다른 사건은 억제하지 않는다.
- **실제 위치.** 변경 전 출발 rect, 변경 후 실제 도착 물체 rect. 전체 손패/좌석/덱 버튼/보드 복제를 금지한다. 실제 카드 이미지·공개 뒷면·단일 토큰만 사용. 공용 `fx.fly`는 viewport 포털과 크기/동시 처리 예산을 갖는다. 별도 body 포털이 필요하면 `fx.ownPortal(node)`의 반환 해제 함수를 보관한다. 자체 비행/숫자 엔진을 새로 만들지 않는다.
- **고유 사건 ID.** 확정 revision + 행동 종류 + 대상 등 안정된 ID. `fx.play(name,{eventId,...})`, `fx.claimMotion(eventId,subject)`, `fx.sfx(slot,{eventId,subject})`, `fx.buzz(ms,{eventId,subject})` 사용. ID는 재생 시각이나 랜덤값으로 새로 만들지 않는다. 의도된 서로 다른 효과는 고유 subject 또는 ID로 구분한다.
- **숫자 단일 소유.** 정적 HUD/점수/자원은 텍스트 폰트. 임시 델타만 숫자 atlas 사용. 기존 `fx.float`의 숫자/치명타/콤보는 호스트 숫자 모션으로 연결되고 일반 글자는 기존 FX 사용. 직접 `numberMotion.popup` 또는 `bind(...,{popup:true})`가 이미 표시했다면 장면에 `numberPresented:true` 또는 `popup:false` 전달. `count:false`는 카운트만 생략한다. 숫자 카운트는 전용 슬롯에 맡기고 복합 HUD의 임의 텍스트는 수정하지 않는다.
- **컷씬.** 결정적 사건만 `fx.cutscene({eventId,key,card,img,title,targets,amount,amounts,style,mine,compact})`. 사건 ID는 재생 중복용, key는 처음만 설정용. 봇/대기 중 사건은 짧은 착탄. 여러 대상의 실제 수치는 amounts로 대응. 스킵/종료 때 해당 컷씬 자원과 음성을 회수한다. 숨은 카드/값은 연출에도 금지. 이미지 없는 경우 기존 카드/텍스트 fallback.
- **SFX/음성/진동.** 기존 core/sounds.json ID 사용, 영구 ID 변경 금지. 움직임 OFF와 소리 OFF는 독립. 카드 이동·착지/주사위 충돌/득점 시점에 기존 슬롯 사용, 수동 호출과 장면 중복 금지. 자막/음성의 소유자 및 종료 경로 명시. 빠른 반복 재생은 공용 예산으로 제한한다. 자동대전 fast는 연출/음향 없음.
- **수명.** SDK dispose/destroy 필수. 어댑터의 `cancelFlights`/ `releaseScope`는 자기 영역만 해제. `fx.skip`는 게임 세션 전체이므로 카드/토큰 어댑터에서 호출 금지. 게임 루트 밖의 공용 포털은 호스트 FX가 회수한다. 숨은 탭, 전체화면 전환, 재시작 및 종료 대응. S3 기본 상한: 동시 비행 8/12/16, scope별 입자 96/192/384, 숫자 카운터 24·팝업 6, 일반 효과음 100ms당 8회(우선 효과 최대 12회), 합성 소스 96. 이는 초기 구현 정책이며 실기 측정 후 조정할 수 있다.
- **완료 판정.** 단순 import, API 호출 횟수, 이미지 존재 여부는 적용 완료 근거가 아니다. 게임별 실제 행동 → 좌표/대상 → 공용 API → 중복 여부 → 현 상태를 보고한다. 로컬·봇·게스트 분리 및 사용자가 선택한 설정에 따라 확인한다. 신규 CI/배포 게이트를 만들지 않는다. 사용자 지시대로 작업 완료 후 운영 배포, 정밀검수는 이후에 진행한다. 공용 코드 반영과 사이트 배포·실기 합격은 각각 별도 상태로 보고한다.


## S4 자연·생태 연출 팩
- `fx.play('nature',{el,kind,power?,color?,eventId?})` (또는 `fx.nature(el,opts)`): 기존 canvas·scope·입자 예산·속도·OFF·숨은 탭·자동 대전 계약을 사용한다. 이미지와 별도 엔진 없음. 사건 ID는 종류/대상별로 구분한다. 시각 전용이므로 기존 SFX 소유자가 소리를 한 번만 재생한다.
- kind: grass 풀잎, leaf 나뭇잎, splash 물보라, ripple 물결, earth 흙먼지, petal 꽃잎, stone 돌가루, wind 바람, hatch 알껍데기, life 생명의 빛. 기본 palette 사용 가능, power 0.5~1.5. 확정 행동에만 사용하며 지속 루프 금지.
- 드래프토사우루스: 토큰 이동 완료 후 실제 보이는 토큰/우리에서 지형별 착지, 익룡 바람/돌, 수로 물결, 짝 꽃잎, 부화 알껍데기/생명의 빛, 우리 완성 연출. 화면 밖 자연 FX는 생략하고 점수 및 기존 음향/정산은 보존. 캐스캐디아·하모니즈는 차후 동일 API 사용.
- 지형 접합부 블렌딩은 지도 렌더링의 별도 개선 사항이며, 게임 규칙/히트박스 변경 없이 진행할 것.


## S4 몽환·마법 연출 팩
- `fx.play('dream',{el,kind,power?,color?,text?,sound?,eventId?})` 또는 시각 전용 `fx.dream(el,opts)`. 기존 캔버스·scope·예산·속도·OFF·자동 대전 계약 유지. 별도 이미지/엔진 없음. scene은 기존 사운드 ID 사용, 다른 사건 소유자가 재생하면 sound:false. 문양·안개·문 개방은 실제 카드/공개 위치 중심, UI를 바꾸지 않는다.
- kind: mist 꿈 안개, nightmare 어둠 확산, gate 문 개방, key 열쇠 문양, seal 봉인, prophecy 예언, dissolve 소멸, capture 포획, spell 주문, escape 탈출. 결정적 사건의 짧은 입자만 사용. 정적 상태/재접속에는 재생하지 않는다.
- 오니림: 확정 카드 이동 후 문 개방, 악몽 해결 후 새 악몽 등장 구분, 예언·확장 효과 및 마지막 탈출. 점수 숫자 모션과 기존 드래그·카드 배치 보존. UI 담당 병렬 작업의 CSS/마크업은 변경하지 않는다. 참새작의 전용 4종 컷인과 FX 자산은 후속 개선에서 보존 우선.


## S4 9-1 스플렌더·참새작 집중 개선
- 스플렌더: SDK 보석 아트 비행과 소리 소유권 분리, 구매 지불→카드 보너스 칸 착지→점수→귀족 방문 순서. 호스트/게스트 확정 사건 표현, 비공개 예약 뒷면 유지, 기존 규칙/AI/저장/아트 ID 유지. UI 갱신은 즉시, 연출만 비동기 처리.
- 참새작: 쯔모/론/역만/유국 전용 컷인·이미지·마스크·설정 유지. 컷인 전용 scope를 닫기/숨은 탭/종료 시 해제. 기존 패 비행의 속도 설정 연동과 Tile Kit 중복 FLIP 제외. 게스트 연속 공개 revision 패 이동/컷인, 최초·재접속 결과 정적. 공용 FX 세션 전체 dispose 금지.


## S4 9-2A 카드 사건 연출
- `fx.play('cardAction',{el,kind,color?,text?,power?,direction?,sound?,eventId?})`: 공용 scope/캔버스/속도/입자 예산 유지, 국소 충격·파편·화살표·슬래시. 종류 break, reverse, skip, chain, penalty, reward, shield, charge, blast, steal. 카드나 실제 대상만 사용하며 전체 UI 흔들기/복제 금지. 숫자 팝업은 numberMotion 소유, 같은 사건 소리 중복 금지.
- 폭발 고양이 기존 행동 카드 패널에 폭탄 긴장·해체·폭발 연동; 비공개 강탈 보존. 우노 방향 전환/UNO/벌칙. 플립7 버스트·성공·두 번째 기회/소멸, 패널 전체 비행 제거. 스카이조 실제 제거된 열 좌표. 라마 칩 감점/반납. 젝스님트 각 카드의 실제 시작 위치에서 회수 및 연쇄 착지. 게임 규칙/AI/프로토콜/CSS/에셋 ID 유지.


## S5 9-2B · 9-3A (2026-12-07, 작업 브랜치)
- 공용 `fx.play('cardAction',{el,kind,power?,color?,sound?,eventId?})`에 foodCombo / absorb / consume / grow / trickWin / trickLoss / scoreChain 및 tileJoin / stitch / ceramicCrack / territory / seal / wildLanding 추가. 기존 Canvas와 scope, 입자 예산, 속도, OFF 및 기존 SFX 슬롯 재사용. 중심 glyph는 음식 증기·접시, 자원 나선 수렴, 잎의 성장, 승리 체크/패배 화살표, 연쇄 노드, 타일 결합, 바느질, 균열, 영역 육각형, 인장, 발자국으로 구분. 별도 엔진·이미지 없음.
- 9-2B: 노땡스 실제 카드·칩 좌표/연속 카드, 스시고 공개 조합·푸딩/카드 분배, 포인트 셀러드 카드 이동·채소·조건 변화, 오하나미 확정 정원 자연 효과, 팜 아일랜드 자원 변화/성장과 토큰 SDK 소유권, 포 노스우드 트릭/영지 방문 연결.
- 9-3A 1차 연결: 킹도미노 배치/영토, 쿼클 6개 순차 활성화, 아줄 타일/초과 파편, 패치워크 신규 천 칸/단추, 캐스캐디아 타일·동물 착지, 프로젝트 L 로컬 배치/보상/완성. 실제 지형 경계 블렌딩, 캐스캐디아 게스트와 프로젝트 L 상대·게스트 사건 표현은 별도 개선 대상으로 남음.
- 사용자 지시: 신규 FX는 고유한 움직임을 갖도록 구현. 작업 브랜치에 누적하고 별도 승인 전 병합·사이트 배포 금지. UI 마스터 수정 및 규칙·AI·네트워크·자산 ID 유지. 브라우저·실기·배포 검수 미실시; 구현 상태와 실기 합격을 구분한다.


## S5 9-3B · 퍼즐/배치 연출 (2026-12-07, 작업 브랜치)
- 공용 cardAction 프리셋 5종 추가: `roadFlow` (실제 연결 도로 방향), `harvest` (줄기와 열매 성장), `pest` (방해 동물), `predation` (비유혈 포식), `buildRise` (건물 상승). 기존 FX 캔버스·입자·사운드 슬롯·설정 재사용. 별도 이미지/엔진 없음.
- 스프롤로폴리스: 확정 배치 이후 실제 연결 도로/구역의 국소 FX 및 점수 변화. 게스트는 연속 확정 상태만 재생.
- 오차드·그로브·포리지: 실제 카드 겹침 위치, 수확 주사위 증가/방해 토큰, 목표 달성, 점수 증감. 전체 판 효과 제거.
- 푸드체인아일랜드: 카드 이동 소유권 유지, 포식/동물 이동/상어·고래 자연 FX 및 목표 인장.
- 타이니타운: 신규 건설 칸, 소비된 자원 칸, 실제 점수 변화와 연속 게스트 상태. 보드에 표시되지 않는 마을의 FX는 생략.
- 9-3B 6종 1차 코드 연결 상태. 실제 화면·브라우저 테스트 미실시. 영구적인 지형 경계 블렌딩은 별도 과제. 병합/사이트 배포 전 상태.


## S5 9-4 · 주사위 게임 연출 (2026-12-07, 작업 브랜치)
- 공용 cardAction 프리셋 7종: `stamp` (체크 도장), `rowLock` (잠금 고리 결합), `cashAward` (지폐 펼침), `dicePattern` (족보 순차 점등), `summit` (깃발 상승), `fall` (하강 표시), `railFlow` (레일/침목 흐름). 기존 주사위 물리 엔진과 결과/규칙은 변경하지 않음. cardAction power 전달을 강도 설정과 합성하도록 보완.
- 퀵스: 확정된 체크/재체크, 색상 잠금, 벌점, 각 좌석 점수 변화. 비공개 선택 중에는 연출하지 않음.
- 라스베가스: 실제 카지노 주사위 그룹, 동률 탈락, 지폐 개별 이동/정산, 게스트 공개 정산. 숨겨진 지갑 금액은 표시하지 않음.
- 야추: 실제 점수 칸/상대 점수 앵커, 족보, 야추·보너스, 기존 엠블럼 유지.
- 캔트스탑: 실제 등반 칸의 지면 반응, 정상 깃발, 추락 (굴림 완료 후 가능한 경우 재생). 토큰 이동 소유권 유지.
- 레일로드잉크: 실제 인접 포트 연결에 맞춘 도로/철도 방향 연출, 연결망 점수 상승, 특수 노선. 게스트 연속 확정 배치만 표시.
- 9-3B와 같은 작업 브랜치에 누적. 9-4 5종 1차 코드 연결 완료, 실기 검수 및 배포 미실시. 최신 main 테마 변경은 별도 유지, 병합 시 보존.


## S5 9-5 · 경제/거래 게임 연출 (2026-12-07, 작업 브랜치)
- 공용 cardAction 프리셋 3종: `tradeDeal` (양방향 카드 교환), `incomePulse` (생산 파동과 동전의 상승), `delivery` (배송차 이동 후 완료 체크). S4~S5 추가 프리셋 총 58종.
- 보난자: 심기·수확·합의, 공개 네트워크 밭/골드/거래 상태 변화. 기존 AI 협상·규칙 유지.
- 미니빌 2: 실제 건물 생산·건설·수입·지불·연쇄 수입. 기존 카드/코인 SDK 이동 소유권, 발사대 컷신 유지.
- 민트 딜리버리: sandbox iframe의 기존 cue 채널에 실제 화면 좌표를 추가하여 부모 공용 FX로 연결. 네트워크 공개 확정 상태 차이에서 배송·이동·적재·수주 감지. 네트워크 게임 규칙·상태 형식 변경 없음.
- 9-3B/9-4/9-5 누적 14종은 미병합/미배포, 실기 미검수. 지형 경계 렌더링 개선 등 별도 잔여 과제 유지. 다음 9-6A 프라이데이·에이전트 데커·마키·더 게임.


**2026-12-07 사용자 권한 확정:** 숫자 FX 전체(이미지·선택 정책·카운트업·팝업·폭발·렌더링)는 통합 연출 마스터 단독 담당. 일반 정적 숫자·본문·제목 서체는 테마 마스터 담당이며 활성 UI 테마에 종속. FX 옵션은 플레이/연출에서 관리. 기존 FX 실행 계약은 유지.


## S6 9-6A · 솔로/카드 전략 연출 (2026-12-07, 작업 브랜치)
- 공용 cardAction 8종: battleClash(교차 칼날/충격파), pirateFlag(깃발 상승), cardErase(카드 윤곽 소거), stealthScan(잠입 탐지/체크), alarmSweep(경고 삼각형/파동), equipmentLock(기어 체결), patrolSweep(순찰 회전/발자국), reverseLink(역방향 연결 궤적). 기존 공용 캔버스·입자·설정·음향 계약 사용. S4~S6 추가 프리셋 누적 66종.
- 프라이데이: 전투 전 실제 카드 좌표 보존, 파괴·제거 중복 방지, 전투 승리/해적 격파/패배/카드 능력 국소 효과. 기존 생명 팝업과 카드 비행 유지.
- 에이전트 데커: 무력화 스캔, 경보 게이지 국소 파동과 숫자 모션, 장비 체결, 임무 인장, 폐기/소각 표현. 전체 패널 착지 제거.
- 마키: 실제 장소/말 중심 잠입·순찰·체포·저항 임무. 전체 보드 흔들기 제거. 기존 자원 팝업과 규칙 유지.
- 더 게임: 확정 카드 단위 비행 및 보충, 역행/특수 카드/불꽃 해제/10장 단위 진척 표현. 게스트 연속 revision에서만 재생하고 정적 재동기화에는 생략. 종료 시 개별 FX scope 반환.
- 9-6A 4종 코드 연결, 40/48종(83.3%) 구현 기준, 누적 미배포 18종. main과 병합·사이트 배포하지 않음. 실제 브라우저·모바일·음원 검수 및 세부 타이밍 검수 미실시. 다음 9-6B.
