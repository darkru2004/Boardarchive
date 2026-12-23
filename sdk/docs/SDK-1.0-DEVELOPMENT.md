# BOARD ARCHIVE SDK 1.0 — 신규 게임 개발 표준

**최신 2026-12-24 개발 정책:** 독립 HTML에서 선완성·후병합, 게임별 전용 테마/배경/UI. 이 문서 §2 및 [공통 규칙](../../docs/AI-GAME-RULES.md)이 과거 지침에 우선한다. 응답은 간결하되 미검증·오류·제약을 누락하지 않는다.
2026-12-05 · 통합 총괄 7단계 · 기준 main a02e65c
이 문서는 신규 게임 개발의 첫 진입점이다. [AI-GAME-RULES.md](../../docs/AI-GAME-RULES.md)는 상세 규격으로 유지한다. 현재 사용자 지시와 최신 통합 표준이 과거 단계별 실험·인계 문서보다 우선한다. 단, 기존 규칙·저장·영구 ID·프로토콜 계약을 임의로 변경하는 권한을 부여하지 않는다. API의 실제 존재와 현재 지원 범위는 작업 시작 당시 main 소스로 확인한다. 오래된 문서의 "미병합", "실험 중", 게임 수는 당시 기록이지 현재의 증명이 아니다.

**완성 동결 필수 확인:** 작업 착수 및 병합 전에 [GAME-STATUS §0](../../docs/GAME-STATUS.md#0-사용자-완성-선언-및-s1-동결-현행-2026-12-11)의 S1 동결 목록을 확인한다. 로보77(`lobo-77`)·오노99(`ono-99`)·플립7(`flip7`)·라마(`lama`)는 사용자 S2급 대격변 승인 전 모든 직접·간접 수정에서 제외한다. 공용 엔진·공유 UI·AI 일괄 변경·자동 보정도 동일하게 적용한다. 기존 정기 검사와 플레이는 유지하되 문제는 보고만 하고 임의 수정하지 않는다.

## 0. 신규 게임 착수 카드 — 코드 작성 전 먼저 출력

**필독 순서:** 이 문서 0~7장 → [SDK-NEW-GAME-CHECKLIST.md](SDK-NEW-GAME-CHECKLIST.md) 착수표 → 해당 엔진 현행 API/실제 사용 게임 → [AI-GAME-RULES.md](../../docs/AI-GAME-RULES.md) 상세 규칙. 과거 실험 기록은 신규 구현 지시가 아니다.

- 최신 main SHA·게임 ID·판본/규칙 근거·승인 범위·지원 인원/모드.
- **AI 방식 선정 필수:** [AI 품질·설계 정책](../../docs/AI-QUALITY.md)의 S4 A~G 유형(C1/C2/C3 세분 포함), Lv.2 입문자 기준, 선택 근거, 재사용 엔진, 난이도별 판단·성격·평가지표·보호 범위를 규칙/AI 코드 작성 전 결정해 착수표에 기록한다. 심리·협상 등 ASTRA 인간형 설계가 필요한 경우 슈퍼마스터가 별도 투입 여부를 판단한다. 기존 보호 AI의 변경은 별도 사용자 승인. 솔로/협동은 해당 평가 방식 적용. 추가 배포 차단 없음.
- 엔진 선정표: 각 엔진의 적용할 실제 행동, API와 참고 구현, 미사용 기술 사유 또는 담당 마스터 개선 요청. 모든 항목을 명시한다.
- 세로 모바일 화면: 핵심 정보/조작 위치, 카드·보드 크기, 로컬 스크롤/확대, 말풍선 오버레이, 페이지 스크롤 예외.
- 카드게임 기존 프리셋은 기능 참고용 레거시이며 강제 선택 금지. 게임별 모바일 목표 시안을 이미지로 제작하고 이를 완성 목표로 삼는다.
- 착수표 및 목표 시안 기록 후 엔진/UI를 구현한다. 아카이브 병합 전 독립 HTML에서 사용자와 반복 검수한다. 최종 승인 전 신규 게임 배포 금지.

## 1. 작업 범위와 양산 방침
- 총괄이 후보 선정 및 100% 구현 가능성 검토 후 사용자와 목표 범위를 확정하고 개별 게임방에서 완결한다. 기존 80% 잠정 양산 정책은 신규 게임에 적용하지 않는다. 기존 준완성/동결 판정은 별도 변경하지 않는다.
- GitHub darkru2004/Boardarchive 최신 main SHA를 고정해 시작한다. 게임별 브랜치, 해당 게임 파일 및 등록·테스트·추가 ID만 수정한다. 다른 게임의 규칙·AI·프로토콜·저장·기존 자산 ID 및 공용 엔진을 임의 변경하지 않는다. 공용 결함은 재현 사례와 작은 수정 PR을 총괄로 분리한다.
- **공용 기능 엔진 첫 구현 원칙:** 카드·타일·토큰·주사위·지도/격자/카메라·드래그·FX/SFX·숫자 모션·캐릭터/대사·기록/저장·지원 연결/물류를 기믹별 조사하여 처음부터 최대 활용. 공용 테마/배경/시각 UI는 폐기. 실제 사용 근거 및 미사용 기술 사유 기록; 기존 게임 보호.
- 사용자가 승인한 완성 후보만 최신 main과 호환 확인 및 필수 안전 검사 후 최종 병합한다. 개발 중 main 반복 병합 금지. [릴리스 게이트](../../docs/SDK-RELEASE-GATE.md) 준수.

## 2. 개발 순서 (2026-12-24 사용자 확정)
**2026-12-24 사용자 확정 — 선완성·후병합.** 한 게임은 원칙적으로 한 개발 채팅방에서 기획부터 사용자 최종 승인까지 완결한다. 미완성 게임의 main 반복 병합·운영 배포 및 선배포·후검수 정책 폐기. 기준작은 티켓 투 라이드 북유럽판의 모바일 UI 완성도와 이미지 기반 표현이며, 다른 게임에 그 레이아웃·테마를 복제하지 않는다.
1. 게임 선정.
2. 목표 판본·모드의 룰, 모든 카드/옵션·예외, AI 및 지원 인원·연결, 데이터/아트 확보 가능성 검토. 100% 구현 가능 여부와 불확실성을 착수 전에 판단하고 범위를 사용자와 확정한다.
3. 게임별 독창적인 모바일 전체화면 목표 시안을 이미지로 제작한다. 이 시안이 UI 최종 목표다.
4. 목표 시안 기반으로 규칙·AI·UI·조작 엔진을 구현하고, 해당 게임에 의미 있는 공용 기능 엔진을 최대한 적용한다. 공용 테마·공용 배경·공용 시각 UI는 신규 개발 기준에서 폐기.
5. 채팅방에 직접 실행 가능한 독립 HTML 시험판을 제공한다. 사용자가 직접 플레이하고 수정 및 UI 목표 비교를 반복한다. 시안과 구현 UI 일치 확인 후 게임 전용 아트를 제작·적용한다.
6. 완성 카드 앞/뒷면은 그림 한 장으로 표시(고정 문구·숫자·아이콘·비용·점수까지 이미지에 포함). 카드 위 코드 문자/숫자/프레임 합성 금지. 고정 문구 포함 모든 게임 버튼과 게임 내 팝업의 고정 시각 요소도 게임 전용 이미지로 제작. 플레이 중 실제 변경되는 글·숫자/상태, 입력·접근성·영역 배치·애니메이션·규칙 로직은 코드. 카드를 누르면 별도 설명 팝업 대신 동일 완성 카드 자체를 확대하고 실제 필요한 선택/상태·접근성만 별도 처리한다.
7. 같은 HTML에 모든 아트를 적용한 최종 후보로 룰·AI·모바일/태블릿/PC·SDK·성능·지원 연결 및 재접속, 자산 슬롯/JSON 대응을 검수한다. 사용자 직접 플레이와 명시적 최종 승인 전 main 병합 금지. 미검증/불완전 항목을 완료로 표시하지 않는다.
8. 승인본의 아트 제외 실행 HTML/아카이브용 호환 코드 및 별도 설치용 게임별 자산 JSON을 같은 버전·고정 ID로 준비한다. 공개 저장소에는 실행 코드·등록 계약만 반영하며 개인 그림/완성 JSON은 사용자에게 별도 제공한다. 아카이브 통합 시 기존 host/runner/기록/연결/영구 ID와 호환되어야 한다. 최종 한 번의 승인된 병합 후 Pages 실행 및 사용자 JSON 설치 연동을 확인한다. 결함 수정은 별도 검증 후 승인 범위 안에서 수행한다.
세부 체크리스트는 [SDK-NEW-GAME-CHECKLIST.md](SDK-NEW-GAME-CHECKLIST.md). 기존 공용 기능 계약과 규칙·저장·연결 보호는 유지한다.

## 3. 공용 SDK 선택표
| 시스템 | 현재 진입점 (main 기준) | 사용할 때 / 금지 |
|---|---|---|
| 규칙·AI·기록 | [sdk/core/runner.js](../core/runner.js), [platform/src/host.js](../../platform/src/host.js) | 모든 신규 정식 게임의 기본 계약. 자체 홈/결과/저장 시스템 금지 |
| UI 기능·레거시 테마 호환 | [sdk/core/theme-spec.js](../core/theme-spec.js), [sdk/src/theme-host.js](../src/theme-host.js), [sdk/src/ui-kit.js](../src/ui-kit.js) | 기능/기존 호환에만 사용. 신규 게임 시각 테마·배경·프레임·폰트의 강제 적용 폐기. 실제 CI 계약 변경은 별도 작업 |
| 주요 숫자 | [sdk/src/number-kit.js](../src/number-kit.js), [sdk/src/number-motion.js](../src/number-motion.js) | HUD 정적 숫자·카운터는 폰트; 공용 이미지 숫자는 일시적 FX 전용. 카드 숫자 아트 및 구성품 고유 이미지 변경 금지 |
| 카드 | [sdk/src/card-kit.js](../src/card-kit.js) createCardKit, [sdk/core/card-engine.js](../core/card-engine.js) | 손패·덱·공개 영역·선택·확대가 필요한 게임에서 검토. 게임이 상태/비공개 정보 소유 |
| 지도·격자 | [sdk/src/board-space-map.js](../src/board-space-map.js) mountBoardMap, [sdk/src/board-space-grid.js](../src/board-space-grid.js) mountGrid | 지도/타일/격자 카메라, 좌표·팬/줌. 게임이 점유/합법 위치 소유 |
| 드래그·슬라이딩 | [sdk/src/board-drag.js](../src/board-drag.js) BoardDrag.mount, [sdk/core/board-slide.js](../core/board-slide.js) BoardSlide | 이동/회전/삽입. 서버 송신만으로 성공 판정 금지. 클릭/키보드 대안 보존 |
| 토큰·미니어처 | [sdk/src/token-host.js](../src/token-host.js) ctx.tokens.mount, [sdk/src/token-engine.js](../src/token-engine.js) | 자원·칩·말·트레이/스택. 공개 뷰만 전달, 게임별 자산 우선 |
| 두꺼운 패 / 마작패 | [sdk/src/tile-kit.js](../src/tile-kit.js) createTileKit, [sdk/core/tile-model.js](../core/tile-model.js) | 앞/뒷면·두께·정렬·이동; 선택형, 비공개 패 식별자 보호. [TILE-ENGINE.md](TILE-ENGINE.md) |
| 주사위 | [sdk/src/dice-presenter.js](../src/dice-presenter.js) createDicePresenter, [sdk/core/dice.js](../core/dice.js) | 확정된 값만 표시. 표시 RNG와 게임 RNG 분리, 첫/복원 뷰 정적 |
| FX·SFX·BGM | [sdk/src/fx.js](../src/fx.js), [sdk/src/fxscenes.js](../src/fxscenes.js), [sdk/core/sounds.json](../core/sounds.json) | ctx.fx.scope(root), fx.play, fx.sfx, ctx.bgm. 동일 사건 중복 효과 금지 |
| 캐릭터·대사 | [sdk/core/characters.js](../core/characters.js), [sdk/core/dialogue.js](../core/dialogue.js) | 20인 원본 유지; 경쟁/심리전에는 사건별 대사, 솔로에 무의미한 강제 적용 금지 |
| 연결망/물류 | [sdk/core/network-engine.js](../core/network-engine.js), [sdk/core/network-flow.js](../core/network-flow.js), [sdk/src/network-renderer.js](../src/network-renderer.js) | 그래프·노선·자원 흐름; 멀티플레이와 별개. 게임 규칙과 AI 검증 후 도입 |
| 멀티플레이 | [sdk/core/netplay.js](../core/netplay.js), [sdk/core/online-link.js](../core/online-link.js), [platform/src/netui.js](../../platform/src/netui.js) | 지원 대상으로 승인된 게임만. 방장 권위, 좌석별 뷰, 재접속/대타 |
| 성능·수명 | [sdk/core/render-budget.js](../core/render-budget.js), [platform/src/host.js](../../platform/src/host.js) | 공용 렌더 예산, destroy/dispose, 타이머·리스너·RAF 정리 |

선택형 SDK도 해당 기믹이 있고 지원 가능하면 적용. N/A 사유 기록, 무의미한 mount 금지. 게임이 표현·테마·배치·정보 위계를 소유한다. 공용 테마 및 배경은 신규 적용 의무 없음; 기존 런타임 호환 조건은 별도 코드 정비 전까지 보호한다.

### 신규 게임 시작 도구 및 실제 적용 참고 (P1)

`node tools/new-game-start.mjs <game-id>`는 14개 엔진 착수표를 출력한다. 최신 원격 main과 대조한 뒤 각 항목에 실제 행동·미사용 사유를 채운다. `--module`은 규칙 모듈/화면 생명주기 시작 코드를 표준출력으로 제공한다. 파일 생성·등록·자동 적용·배포 차단은 하지 않는다. 미구현 화면은 의도적으로 실패하며 완성 게임으로 등록하면 안 된다.

| 기믹 | 실제 구현에서 먼저 읽을 위치 | 필수 연결 방식 |
|---|---|---|
| 손패·덱·시장 | [팜 아일랜드](../../games/palm-island/palm-island.js), [타이니 타운](../../games/tiny-towns/tiny-towns-preview.mjs) | createCardKit → mountZone → 공개 snapshot setView → dispose. 최초/복원에 과거 flight 금지. |
| 카드 비행·토큰 획득 | [미니빌 2](../../games/machi-koro-2/machi-koro-2.js) | createCardFXAdapter / createTokenEffects의 실제 anchor와 확정 사건 연결. 어댑터만 쓸 경우 렌더링 별도 판단. |
| 지도·격자 | [레일로드 잉크](../../games/railroad-ink/railroad-ink.js), [푸드체인](../../games/food-chain-island/food-chain-island.js), [공용 격자](../src/board-space-grid.js) | BoardSpace 좌표·카메라 또는 mountGrid/mountBoardMap; 실제 터치 좌표·확대·축소·미니맵은 해당 기믹에 맞게 적용. |
| 드래그 | [타이니 타운](../../games/tiny-towns/tiny-towns-preview.mjs), [포 노스우드](../../games/for-northwood/for-northwood.js) | BoardDrag.mount의 source/target/validate/commit 및 revision. 클릭 대체 조작, destroy. |
| 주사위 | [미니빌 2](../../games/machi-koro-2/machi-koro-2.js), [레일로드 잉크](../../games/railroad-ink/railroad-ink.js) | 확정된 면을 createDicePresenter에 전달, 표시 RNG와 게임 RNG 분리. |
| 토큰·상태 마커 | [포 노스우드](../../games/for-northwood/for-northwood.js) | ctx.tokens.mount에 공개 정의/anchor를 전달, 확정 상태로 갱신·해제. |
| 동적 숫자·숫자 FX | [포 노스우드](../../games/for-northwood/for-northwood.js), [UI 표준](THEME-STANDARD.md) | 실시간 값 폰트, 실제 delta에 popup. 시각 테마는 게임 전용. |
| FX/SFX·대사 | [미니빌 2](../../games/machi-koro-2/machi-koro-2.js), [FX 규격](FX-GUIDE.md) | ctx.fx.scope(root), 확정 사건에 play/sfx, 고유 eventId로 ctx.dialogue.say, 중복 금지. |
| AI·연결·연결망 | [레일로드 잉크](../../games/railroad-ink/railroad-ink.js), [미니빌 2 규칙](../../games/machi-koro-2/machi-koro-2-engine.js) | legalMoves 내 botChoose, 승인 시 host 권위/viewFor, 연결망은 createNetwork. |
| 두꺼운 패 | [타일 규격](TILE-ENGINE.md), [공용 타일](../src/tile-kit.js) | 공개 snapshot, 전용 zone, 실제 승인 event와 destroy. |

예제는 참고 구현이지 전체 품질 합격 인증이 아니다. 게임별 특수 레이아웃·원작 비율·비공개 정보·기존 계약을 유지한다. 스캐폴드는 기본 생명주기만 제공하고 규칙·AI·실제 UI를 생성하지 않는다.

## 4. 구현 계약
- 독립 HTML은 같은 채팅방에서 사용자 실플레이 및 아트 검수용으로 필수. 최종 아트 제외 HTML/코드는 아카이브 정식 모듈 및 games/index.json / tests 계약에 맞춰 통합한다. 기존 sandbox iframe 패키지로 회귀하지 않으며 host/runner·기록·연결 호환을 검증한다.
- default export: meta, newGame, currentSeat, isOver, legalMoves, applyMove, botChoose, result, mount. meta와 registry의 id/name/version/players 및 연결 지원 계약 확인. 기존 legacy net.guests와 registry multiGuests 확장 의미는 연결 표준을 따른다. result에는 ranking을 포함하고 ctx.finish(result)로 공용 기록/결과 처리. mount는 destroy 반환.
- 규칙의 무작위는 전달받은 rng만 사용. state는 JSON 가능, UI 노드·함수·Map/Set·타이머·비공개 외부 상태 금지. AI는 legalMoves 내 선택, 불법 수 및 교착 금지. 원작 판본과 다른 부분은 명시.
- save/autosave, compatVersion, protocolVersion, asset schemaVersion은 독립 계약이다. 화면 수정만으로 연결 버전을 올리지 않는다. 신규 compatVersion 1; 기존 저장 및 ID 변경 금지.
- CSS는 게임 루트에 격리(.g-<id>), 독립 시각 테마와 전용 이미지 사용. 공용 기능과 설정을 덮어쓰지 않는다. 기존 data-skin 호환은 필요 시 유지하되 강제 시각 적용 금지.
- 모든 게임은 SDK/이미지/음원 미설치 및 효과 OFF 상태에서 플레이 가능. 임의의 CDN/외부 런타임 의존성 추가 금지.

## 5. 모바일 및 아트 합격 기준
- 아트 명령은 [ART-STANDARD.md](ART-STANDARD.md) 준수. 시안 일치 확인 후 전용 아트 제작·적용. 기존 허용 자산을 필요에 따라 활용하되 공용 테마/배경 강제 금지. 사용자 수동 파일 수집/JSON 조립 최소화. 공개 저장소에 개인/재배포 제한 자산 금지.
- Galaxy S25 Ultra 모바일 세로 전체화면 최우선. 불필요한 상단 게임 제목, 중복 상태, 장식 여백 제거. 제목은 필요 정보(판본/케이스 등)와 구분. 일반 플레이 페이지 스크롤 0을 목표로 하되 필수 정보·합법 행동을 잘라 숨기지 않는다. 큰 지도/긴 손패·로그는 해당 영역에서 팬/줌/스크롤/팝업. 예외 사유 보고.
- 말풍선은 게임별 오버레이/팝업, 전용 행/칸 및 레이아웃 밀림 금지. 대사 전문은 로그에서 읽을 수 있게 한다. 터치 핵심 조작 목표 44 CSS px 이상; 과밀 카드/격자는 확대나 대체 조작을 제공한다. PC 1080p/태블릿에서 카드가 너무 작고 빈 공간이 남지 않게 설계.
- 카드 기본 비율 5:7, 판본/승인 시안의 다른 비율 허용. 신규 카드 앞/뒷면은 각각 완성 이미지 한 장으로 표시하며 고정 문구·비용·숫자·프레임을 런타임에 합성하지 않는다. 클릭 시 동일 카드 자체 확대. 무자산 fallback은 기능 검수용이며 완성 아트에 덧그리지 않는다.
- 주문서: gameId, 그룹 ID, 크기/비율, 슬롯 수·번호 의미, 투명도, 사용처, fallback. 고정 카드/버튼/게임 내 팝업 시각 요소는 전용 이미지, 동적 글·숫자·좌표와 실제 조작은 코드. 기존 ID 보존.
- 개인 자산 JSON은 공개 GitHub에 올리지 않는다. 순수 데이터만: boardarchive-assets/schemaVersion:1, gameId, assetVersion, art/sound/text/images. ctx.artAt(group)[slot-1]로 정확한 번호를 사용, null 슬롯 유지. 누락 시 SVG/CSS/텍스트/합성음. 코드 수정마다 JSON을 재설치시키지 않는다.
- **숫자 규정:** 실제 변화하는 HUD·점수·자원 값은 코드/폰트, 공용 숫자 이미지는 일시적 FX. 신규 카드 내부 고정 숫자·문구·비용은 완성 이미지에 포함. 기존 카드 에셋/합성/ID는 임의 변경하지 않는다.

### 필수 지시 — 기존 공용 엔진 최대 활용 및 실감형 연출 (2026-12-06)

- 신규 게임 및 기존 게임 개선 시 최신 main의 공용 엔진과 FX/SFX 자산을 우선 조사하고, 게임에 적합한 기능을 최대한 활용한다. 동일 기능의 자체 엔진 재개발이나 단순 API 연결만으로 완료 처리 금지.
- 카드 뽑기·배분·뒤집기·버리기·거래, 타일/패 이동·회전·착지, 토큰/자원 획득·지불, 주사위 굴림은 실제 출발점에서 도착점까지 자연스럽게 움직이도록 구현한다. 단순 순간이동·숫자 교체·깜빡임으로 대체하지 않는다(빠른 모드·효과 OFF 제외).
- 충돌·착지·뒤집기와 효과음의 타이밍을 맞추고, 중요한 득점·콤보·화료·전투·승패에는 게임 특성에 맞는 강한 FX, 숫자 모션, 컷씬 등을 적극 활용한다. 일상 행동은 짧고 자연스럽게, 결정적 순간은 화려하고 실감 나게 연출한다.
- 실물 보드게임의 무게감·관성·재질·쌓임을 지향한다. 공용 카드/타일/토큰/주사위/지도·드래그 엔진의 지원 범위 내에서 선택 적용하며, 게임 고유 레이아웃·규칙·AI·자산 ID·저장·연결 계약은 보존한다. 현행 운영 엔진(V4 포함)을 우선 적용한다. 실제로 실험 단계인 기능만 승인·지원 범위 안에서 적용한다.
- 모바일 S25 Ultra 기준 가독성, 조작 반응, 프레임 안정성 우선. 과도한 연출 대기, 중복 효과음, 입력 차단, 화면 밀림, 랙을 금지하고 효과 OFF·저사양·모션 감소 설정을 유지한다.
- 검수는 호출 문법이 아니라 실제 화면에서의 움직임·타격감·음향·자연스러움·성능을 기준으로 한다. 구형 API도 최신 공용 엔진의 동작을 이용하면 미적용으로 판정하지 않는다. 적용 기능과 실제 검수 결과, 미적용 사유를 담당방 보고에 명시한다.

## 6. 기능별 상세 필독
- 카드: [CARD-ENGINE.md](CARD-ENGINE.md). 지도·드래그·슬라이딩: [BOARD-INTERACTION-ENGINE.md](BOARD-INTERACTION-ENGINE.md). 연결망/물류: [NETWORK-ENGINE.md](NETWORK-ENGINE.md). 토큰: [TOKEN-ENGINE.md](TOKEN-ENGINE.md). 주사위: [DICE-INTEGRATION.md](DICE-INTEGRATION.md).
- 숫자: [NUMBER-KIT.md](NUMBER-KIT.md), AI-GAME-RULES 7-A/7-B 최신 정책. 시각 UI: [THEME-STANDARD.md](THEME-STANDARD.md); 신규 게임 독립 테마, 구형 테마는 호환 전용.
- FX/SFX: [FX-GUIDE.md](FX-GUIDE.md). 공용 34 SFX 슬롯과 사용자 보유 63개 음원 파일은 다른 개념. 기존 ID/alias 사용; 동일 사건 fx.play와 sfx 이중 호출 금지. 이벤트 ID는 동일 사건에 동일 값, 다른 사건에 다른 값.
- 대사: [DIALOGUE-GUIDE.md](DIALOGUE-GUIDE.md). ctx.dialogue.say(seat,key,{eventId,targetSeat,fallback})와 선택형 createDisplay. ctx.readMs 기준; 인간/원격 참가자 봇 대사 생성 금지. 캐릭터 AI 수치 수정 없이 사건별 한국어 대사 작성.
- 성능: [SDK-1.0-DEVELOPMENT.md](SDK-1.0-DEVELOPMENT.md). 주사위 약 60Hz 표시, FX 예산 및 캐시 상한 유지. 무한 RAF, 전체 DOM 재생성, 불필요한 연출 중첩 금지. 화면이 사라지면 자체 타이머/리스너/RAF/observer/애니메이션/Blob URL 해제. 실제 기기 성능 별도.
- 연결: [MULTIPLAYER-STANDARD.md](MULTIPLAYER-STANDARD.md). 사용자 용어 연결/멀티플레이, 온라인/로컬; QR/WIFI 표기 신규 도입 금지. 6자리 방번호, 최대 인간 4명(원작 2인 전용은 2명); 인원 지원을 검사한 뒤 등록. 방장만 상태·RNG를 소유, guest viewFor(state,seat)만 전달, 이전 연결의 행동 차단, 대타/재접속. 방장 새로고침 복구 미지원. 연결 미지원 게임에 강제 도입 금지.
- 기존 UI 실험 문서의 "공용 배치", 옛 Wi-Fi, 과거 테스트 수·활성 목록은 역사적 맥락으로만 읽는다.

## 7. 필수 검사와 제출
- [SDK-NEW-GAME-CHECKLIST.md](SDK-NEW-GAME-CHECKLIST.md)를 게임별 PR에 작성. N/A는 이유 필수. 브라우저 테스트는 390×844 등 재현용 viewport, 실기 S25 Ultra 결과와 구분.
- 사용자 승인 전 독립 HTML에서 룰 전체, 인원별 smoke 및 200판 정밀/시드 반복, AI 난이도별 시뮬레이션, 모바일/PC/태블릿 실제 UI, 자산 적용/미설치 및 지원 연결 재접속을 확인한다. 기존 고위험 계약, intake/보호 규칙 유지. 승인 이후 최신 main 충돌·등록·manifest·Pages 및 설치 연동 확인. 공용 전체 회귀 유지.
- 새 영구 ID는 node tools/permanent-ids.mjs --add 후 기존 ID 삭제 없는지 검토. 런타임 배포 파일 변경은 node tools/build.mjs로 precache.json 새로 생성(충돌 시 최신 main 기준 재생성). docs/tests/tools/.github만 변경하고 빌드 입력이 같으면 manifest 불필요. 루트 README.md도 실제 빌드 지문에 포함되므로 수정 시 재생성한다.
- PR에는 고정 기준 SHA, 변경 파일, 사용자 승인 범위, 확인한 원작 규칙, 선택/미사용 SDK, 통과/실패/미실행, 제한과 임의 결정, 설치 자산 필요 여부, 기기 검수 포인트를 기록한다.
- 실제 실행과 소스 조사, 자동 대전과 UI 완주, 모의 네트워크와 실제 서버, 브라우저와 실기 검증을 혼용하지 않는다. [SDK-RELEASE-GATE.md](../../docs/SDK-RELEASE-GATE.md)의 자동 검수 및 관리자 배포 설정을 따른다. 현재 문서 및 링크 검사만으로 게임의 품질을 인증하지 않는다.

## 아카이브·성능 운영 계약 (담당 마스터용)

- 시작 시 공용 이미지·스킨 조회 재사용, 독립 설정/기록 조회 병렬화, UI LAB 동적 로딩, 표지 lazy/async 로딩. ImageBitmap 항상 해제.
- 게임 아트 cold index, 필요 시 조회, 종료 시 참조 해제 및 세대 번호로 늦은 조회 무시. 기존 원본/슬롯/투명도/저장 키 보호.
- 오디오 선택 조회 및 기존 SFX/BGM 정책 유지. 오프라인 캐시 동시 다운로드 최대 6개, 동일 precache 쿼리 키, 성공 후에만 관리 캐시 정리, 사용자 IndexedDB/백업 보존. 주문형 UI/공용 질감 보존, 질감 첫 사용 네트워크 우선 캐시·오프라인 CSS fallback 및 배포 지문 포함. 중복 자산은 해시 조사 후 판단.
- 설정 6개 분류와 기존 호환 키 유지. 조건부 DOM에는 null/undefined 삽입 금지. 누락 통계는 미확인 표시.
- 세부 단계별 구현·검수는 [기존 SDK 원문](https://github.com/darkru2004/Boardarchive/blob/dd399cf065dbb8e60a446576bfcdf0943fe53cc7/docs/SDK-1.0-DEVELOPMENT.md)에 보존한다. 아래 성능 예산·현행 회귀 계약은 그대로 적용한다.

## 문서·릴리스 마스터 관리 원칙 (2026-12-06)
- 새로운 규칙·설계·검수 기준은 기존 담당 MD에 추가/수정한다. 단계별 작업 보고서·중간 실험·인수인계·완료 기록은 PR/커밋과 기존 담당 문서로 남기고 새 MD를 기본 산출물로 만들지 않는다. 새 규격 문서가 정말 필요한 경우 총괄/문서 마스터와 중복 여부를 확인한다.
- 기존 규격의 유효한 계약을 통합하고 폐기 시 원본은 Git 이력의 고정 SHA 링크로 보존한다. 현행과 역사 기록을 분리하며 오래된 미병합·등록 수·검사 결과를 현재로 주장하지 않는다. 링크·실행 참조 및 동시 변경을 확인한 후 문서를 제거한다. 다른 마스터의 진행 중인 현행 계약은 임의 폐기하지 않는다.
- 배포/검수 정책은 SDK-RELEASE-GATE.md, 게임 현황은 GAME-STATUS.md, UI는 THEME-STANDARD.md와 AI-GAME-RULES.md, 카드와 토큰은 각 대표 MD를 유지한다. 문서 수 증가는 목표가 아니다. 신규 MD 없이 기존 문서 갱신을 우선한다.


### 문서 자동 관리
- `tools/docs-policy.json`은 현행 추적 MD 목록 및 상한(현재 28개)을 관리한다. 기존 문서 수정을 우선한다. 새 MD/폐기 문서 부활은 사용자 명시 승인 후 문서 마스터가 허용 목록 및 INDEX를 변경해야 하며, 감축할 때는 목록과 상한도 함께 낮춘다. `node tools/docs-policy.mjs`는 추적 Markdown 수·목록·로컬 MD 링크 대상을 검사한다. 승인 자체를 자동 증명하지는 않는다. 외부 링크, 문서 내 앵커 및 코드 경로는 별도 검수한다.


## 성능·수명 현행 기준
### SDK stage 5 — rendering budget
2026-12-05. Focused source review: dice/presenter, FX/SFX, card hand/kit, board drag, network rendering, layout viewport, number motion, tokens, host/app lifecycle. Most already have explicit cleanup and frame batching; no blanket rewrite. Changes target verified structural hotspots, not measured device bottlenecks.
- Dice simulation still advances on every animation callback; presentation draws at ~60 Hz maximum, always drawing the final state. Same-key presenter updates no longer redraw while a roll is running or reinsert an already positioned wrapper.
- Canvas FX and WebGL limit backing pixels to approximately 2M on coarse-pointer screens (DPR <=1.5) and 4M elsewhere. 2D particle queue per surface retains newest 1024; shared glow-sprite cache retains at most 96 entries. These defaults are engineering choices, not measured S25 results. Extreme particle floods lose oldest cosmetic effects only.
- Disposing the last active 2D FX surface cancels the shared pending animation callback without cancelling another owner's active effects.
- No changes to game logic, AI, protocol, asset IDs, game layout, or user sound options. Map/card/token/drag behavior unchanged; their performance has not been physically benchmarked.
- Test synthetic 120Hz rendering, authoritative dice faces, bounded pixels, scoped cleanup, existing unit/browser contracts. Real device FPS, long-session heap profile and broad game-by-game measurements remain separate.

## OPERATION LIGHTWEIGHT 7~9차 — 100게임 및 장기 성능 기준 (2026-12-06)
- 실제 Chromium 카탈로그 100개 항목(가상 등록은 메모리 내에서만), 검색·초기화·갤러리/목록 및 가로 넘침 검사. 100개 가상 게임/2,000개 게임 아트 슬롯 + 기존 2개 슬롯, 전체 100개 범위 2회 순환(200회), 동시 상주 20개/홈 0개 계약. 이는 가상 카탈로그/상주 테스트이지 실게임 100개 완주·실기 힙 시험이 아니다.
- 고정 측정값을 저장하는 대신 배포 manifest를 매번 실제 파일 크기로 측정한다. 압축 전 바이트 기준, 임시 다운로드·개인 IndexedDB·브라우저 힙·외부 폰트는 제외한다.
- 초기 엔지니어링 예산(1 MiB=1,048,576 bytes): 게임 소유 파일을 제외한 precache 3 MiB, games/ 및 검증된 게임 전용 정적 미디어 합계 1 MiB + 등록 1종당 128 KiB, registry 64 KiB + 등록 1종당 8 KiB, 최대 개별 게임 파일·전용 미디어 512 KiB(registry 제외), 주문형 sdk/assets/ui 및 sdk/assets/common/backgrounds 합계 4 MiB. 등록 수는 활성/보관 ID 중복 제외. 예산은 100개를 상한으로 제한하지 않는다. 실제 사용자 기기 수치가 아닌 여유 있는 정적 배포 기준이다.
- `node --test tests/performance-budget.test.mjs`는 모든 PR/main의 기존 release intake에서 빠르게 실행한다. 기존 전체 회귀는 배포 뒤 유지한다. 초과하면 먼저 공용 중복/불필요한 정적 파일을 조사하고, 불가피한 예외나 기준 변경은 사용자/총괄 승인과 기존 문서의 근거를 남긴다. 아트·게임 데이터를 임의 제거하거나 검사를 완화하지 않는다.
- 전용 정적 미디어의 소유권: 실제 게임 참조가 확인된 `games/draftosaurus/assets/original/*.webp`, `games/draftosaurus/assets/tokens/*.png`, `games/suzume-jong/assets/fx/*.png`만 등록된 해당 게임의 예산으로 합산한다(`gameAssetBytes` 별도 표시). 그 외 공용 코드·데이터·미디어는 기존 예산 유지. 전체 precache 합계·각 용량 상한·오프라인 캐시·파일 경로·ID는 그대로 유지한다. 새 소유권은 실제 참조 및 등록 ID 확인 후 명시적으로 추가하고 검사로 보호한다.
- 기존 `node tools/performance-asset-audit.mjs`로 미디어 해시/용량 조사. 렌더 60Hz/픽셀 예산, 아트 cold index, FX/소리/주사위 수명, 캐시 6개 동시 다운로드 계약을 유지한다. 성능 실패는 담당 마스터에게 정확한 SHA·지표·재현 시나리오와 함께 넘긴다.
- 실기 S25 Ultra에서 냉/온 시작, 대표 카드·지도·주사위·FX 게임의 FPS·발열·배터리·장시간 메모리를 별도 측정한다. 임시 Chromium 실행시간은 참고 지표이며 실기 SLA로 사용하지 않는다.


## 아카이브 탐색·카테고리 계약
### 역사적 작업 및 현행 기능 — SDK stage 9 — archive navigation
2026-12-05. Latest main b98010c. Archive only, no existing game rules, AI, layout, protocol, saved data or asset IDs changed.
- Existing home favorite shelf, BGG sorting, setup dialog, resume and settings retained.
- Composable search (whitespace, punctuation, Unicode normalization), supported player count, weight and mode filters; all favorites including those beyond shelf limit, unplayed, recent/play count/name sort, one-click reset. Existing storage keys preserved; one new local preference ba_homeplayers. Favorite badge counts refresh after edits.
- Activity count/last time computed in one pass, no record writes. Records search, played/unplayed filter and sorting; retired games remain visible when recorded.
- Asset search normalization, missing-cover-or-group filter and result count. Group inventory is not full art slot verification.
- Unit and Chromium tests, actual results in CI. Real S25 device, full installed asset set, large record library performance not certified.
- Stage 8 is separate: legacy browser failures and admin activation remain unresolved; this branch must not overwrite that work.

## 카테고리 마스터 (2026-12-06)
- 주 장르 7개, 복수 기믹 tags; family는 내부 추천. 활성 등록 목록에서 자동 분류하며 미분류 fallback은 누락 표시용.
- 기존 검색·인원·웨이트·정렬과 장르/빠른 선택 결합; 등록순 전체 보기만 장르별 그룹, 선택 정렬은 전체 순위 유지. 최근 등록 8종은 games 배열 끝 기준(과거 등록일 미확보, 실제 날짜로 표시하지 않음).
- BGG 원작 사용자 평균과 웨이트, 판본 기준·출처 URL 저장. SEALED는 자체 제작 추정 웨이트 유지. 기존 데이터/게임 ID·AI·에셋 계약 변경 금지.


## 공용 배경·문서 인덱스
[현행 인덱스](../../docs/INDEX.md)와 [아트 표준](ART-STANDARD.md), [테마·UI](THEME-STANDARD.md), [기록·가족](../../docs/PLAYER-SYSTEMS.md), [게임별 근거](../../docs/GAME-REFERENCES.md). 공용 배경 10종은 기존 호환 기록이며 신규 게임에 강제하지 않는다. 게임별 배경을 목표 시안에 맞춰 제작한다. 신규 MD 사용자 승인 필수.


### 아카이브 마스터 P1 — 홈·공용 아트 레이아웃
- 기본 필터 6종, 상세 필터에 나머지 6종과 장르/인원/웨이트/정렬. 기존 저장 키 및 검색 의미 유지. 접혀도 적용 조건/결과 수 표시.
- 홈 프로필·연결 참가를 대문 안 공용 액션 영역으로 정리. 본체 아트 18종 ID와 원본 유지. 모바일/PC 배너 중 하나만 설치된 경우 대체 표시, 즐겨찾기 전용 프레임이 없으면 공용 프레임 사용. 배경 및 패널 질감은 텍스트 대비를 위한 어두운 오버레이 적용. 게임 테마/카드/저장 데이터 변경 금지. 실제 사용자 아트와 합성 검사 이미지를 구별한다.
