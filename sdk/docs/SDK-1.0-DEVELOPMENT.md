# BOARD ARCHIVE SDK 1.0 — 신규 게임 개발 표준

**공통 응답 지침 (2026-12-06):** 모든 개발·검수·아트·시스템·총괄 채팅방은 필요한 정보만 간결하게 전달한다. 불필요한 인사, 반복 설명, 진행 예고, 장황한 배경, 형식적인 마무리 및 불필요한 확인 질문은 생략한다. 다만 작업 결과, 진행 상태, 핵심 수치, 남은 작업, 오류·위험·제약, 검수 근거, 사용자 판단이 필요한 사항은 생략하지 않는다. 필요한 상세 설명·코드·주문서·인수인계서는 충분한 분량으로 제공한다. 간결함을 이유로 필수 정보를 누락하거나 미완료를 완료로 보고하지 않는다.
2026-12-05 · 통합 총괄 7단계 · 기준 main a02e65c
이 문서는 신규 게임 개발의 첫 진입점이다. [AI-GAME-RULES.md](../../docs/AI-GAME-RULES.md)는 상세 규격으로 유지한다. 현재 사용자 지시와 최신 통합 표준이 과거 단계별 실험·인계 문서보다 우선한다. 단, 기존 규칙·저장·영구 ID·프로토콜 계약을 임의로 변경하는 권한을 부여하지 않는다. API의 실제 존재와 현재 지원 범위는 작업 시작 당시 main 소스로 확인한다. 오래된 문서의 "미병합", "실험 중", 게임 수는 당시 기록이지 현재의 증명이 아니다.

**완성 동결 필수 확인:** 작업 착수 및 병합 전에 [GAME-STATUS §0](../../docs/GAME-STATUS.md#0-사용자-완성-선언-및-s1-동결-현행-2026-12-11)의 S1 동결 목록을 확인한다. 로보77(`lobo-77`)·오노99(`ono-99`)·플립7(`flip7`)·라마(`lama`)는 사용자 S2급 대격변 승인 전 모든 직접·간접 수정에서 제외한다. 공용 엔진·공유 UI·AI 일괄 변경·자동 보정도 동일하게 적용한다. 기존 정기 검사와 플레이는 유지하되 문제는 보고만 하고 임의 수정하지 않는다.

## 0. 신규 게임 착수 카드 — 코드 작성 전 먼저 출력

**필독 순서:** 이 문서 0~7장 → [SDK-NEW-GAME-CHECKLIST.md](SDK-NEW-GAME-CHECKLIST.md) 착수표 → 해당 엔진 현행 API/실제 사용 게임 → [AI-GAME-RULES.md](../../docs/AI-GAME-RULES.md) 상세 규칙. 과거 실험 기록은 신규 구현 지시가 아니다.

- 최신 main SHA·게임 ID·판본/규칙 근거·승인 범위·지원 인원/모드.
- **AI 방식 선정 필수:** [AI 품질·설계 정책](../../docs/AI-QUALITY.md)의 S4 A~G 유형(C1/C2/C3 세분 포함), Lv.2 입문자 기준, 선택 근거, 재사용 엔진, 난이도별 판단·성격·평가지표·보호 범위를 규칙/AI 코드 작성 전 결정해 착수표에 기록한다. 심리·협상 등 ASTRA 인간형 설계가 필요한 경우 슈퍼마스터가 별도 투입 여부를 판단한다. 기존 보호 AI의 변경은 별도 사용자 승인. 솔로/협동은 해당 평가 방식 적용. 추가 배포 차단 없음.
- 엔진 선정표: 각 엔진의 적용할 실제 행동, API와 참고 구현, 미사용 기술 사유 또는 담당 마스터 개선 요청. 모든 항목을 명시한다.
- 세로 모바일 화면: 핵심 정보/조작 위치, 카드·보드 크기, 로컬 스크롤/확대, 말풍선 오버레이, 페이지 스크롤 예외.
- 카드게임 UI는 [카드 UI 프리셋](CARD-ENGINE.md#카드-ui-프리셋--사용자-지정-2026-12-11) 1(우노형) 또는 2(로보77·오노99·플립7형)를 기준으로 선택하고 착수표에 선택 이유 및 게임별 변형을 기록한다. 기존 게임 화면 강제 통일 금지.
- 엔진 기반 UI와 조작/FX까지 첫 구현에 포함. 사용자에게 별도 재지시를 요구하지 않고 같은 PR/인수인계에 계획과 실제 적용 결과의 차이를 기록한다. UI 사전 계획은 짧게 끝내고 실제 화면부터 구현한다. 별도 시안 승인 대기 금지.
- 착수표는 개발 산출물이다. 별도 CI 차단, 승인 대기 단계, 신규 MD를 만들지 않는다. 품질 검수는 운영 배포 후 기존 정책을 따른다.

## 1. 작업 범위와 양산 방침
- 총괄이 후보와 우선순위를 정하고 사용자 승인 후 개별 게임방이 개발한다. 솔로/퍼즐과 초등 저학년 가족용 우선; 복잡한 전략·협상·심리전 AI는 별도 판단한다. 빠른 80% 완성은 장식 및 추가 모드의 범위 축소를 뜻하며 규칙 오류, 데이터 손상, 불법 수, 진행 중단을 허용하지 않는다.
- GitHub darkru2004/Boardarchive 최신 main SHA를 고정해 시작한다. 게임별 브랜치, 해당 게임 파일 및 등록·테스트·추가 ID만 수정한다. 다른 게임의 규칙·AI·프로토콜·저장·기존 자산 ID 및 공용 엔진을 임의 변경하지 않는다. 공용 결함은 재현 사례와 작은 수정 PR을 총괄로 분리한다.
- **공용 엔진 첫 구현 강제 (2026-12-17 재확정):** [공통 규칙](../../docs/AI-GAME-RULES.md)과 이 문서 §3을 적용한다. 카드·타일·토큰·주사위·지도/격자/카메라·드래그·테마/폰트·FX/SFX·숫자 모션·캐릭터 AI/스탠딩/대사·기록/저장·승인된 멀티플레이·연결망/물류를 실제 기믹별로 조사한다. 지원되는 기능은 첫 UI/입력/연출 코드부터 공용 구현체로 연결한다. 자체 구현 후 엔진 이식, 사용자 지적 후 뒤늦게 연결, import만 하고 자체 경로로 처리하는 방식은 금지. 공용 API와 실제 참고 게임을 착수표에 기록하고 구현 후 행동→공용 API→상태/화면 반영의 호출 근거를 스스로 대조한다. N/A는 기믹 없음, 기술적 미사용은 API가 지원하지 않는 구체적 기능과 개선 요청으로 구분한다. 게임 고유 규칙·레이아웃·비공개 정보·기존 저장/연결·영구 ID·동결 범위는 그대로 유지한다. 추가 CI나 승인 게이트가 아닌 개발 자체의 책임이다.
- 사용자 승인 범위 안의 병합은 필수 최소 안전 확인과 최신 main 충돌 검증 후 즉시 운영 사이트에 배포한다. 변경 대상 집중 검사와 전체 정밀 회귀는 배포 성공 후 진행한다. 데이터/연결 고위험 변경은 관련 정밀검사를 배포 전에 수행한다. [SDK-RELEASE-GATE.md](../../docs/SDK-RELEASE-GATE.md)의 실제 전환 상태와 보호 규칙을 따른다. CI 실패·미실행을 완료로 기록하지 않는다. 새 게임은 기존 게임방과 중복 등록하지 않는다.

## 2. 개발 순서 (엔진 우선)
| 단계 | 산출물 / 작업 기준 |
|---|---|
| A. 착수·엔진 선정 | 원작 판본·규칙 근거·불명확한 규칙, 인원/모드, 솔로/봇/연결 여부, gameId 확정. 규칙 설계와 함께 공용 SDK별 적용 계획·미적용 사유·개선 요청을 먼저 작성 |
| B. 규칙·AI | 순수 규칙·합법 수·정산·시드 재현·JSON 상태, 합법 수 선택 및 난도별 전략. 기존 인원별 200판 계약 및 검사 기준 유지, 릴리스 순서는 현행 정책에 따름 |
| C. 엔진 기반 UI | 선택한 공용 SDK로 처음부터 실제 조작·카드/타일/토큰/주사위 구현. 모바일 세로 한 화면 우선, 모든 합법 행동·핵심 정보·기록/결과 접근 가능, 무자산 플레이. 별도 시안 승인 없이 사용 가능한 초판을 만든다 |
| D. 조작·연출 | 드래그/회전/배치 등 실제 동작, 테마·FX/SFX·숫자 모션·대사·승인된 연결 및 저장/기록 적용. 아트 제작 전 구현, 중복 자체 엔진 금지 |
| E. 운영 배포 | 최신 main, 기존 필수 최소 안전 확인·빌드·병합·Pages 성공 확인. 변경 대상 집중 검사와 정밀 회귀는 배포 후, 기존 고위험 예외 유지. 추가 배포 차단 검사는 만들지 않음 |
| F. UI 개선·아트 | 실사용/캡처로 UI를 반복 개선한다. 기존 공용 및 인터넷 아트 우선 확보(스플렌더 방식), 고정 슬롯·프레임/그림/심볼/숫자 합성, 부족분만 제작, 자산 JSON 및 이식. 코드 변경은 기존 릴리스 절차로 재배포. 자료 조사·확보는 A~E와 병행 가능 |

규칙 엔진 및 UI·조작·연출은 아트가 오기 전에도 실행 가능해야 한다. 공용 SDK 실제 화면 적용 결과와 미적용 기술 사유를 보고하며, 정밀 품질 확인은 기존 선배포·후검수 정책을 따른다. 단계별로 같은 브랜치에서 이어갈 수 있다. 복잡한 AI는 독립 작업으로 분리하되 인터페이스와 규칙은 동결한다.

## 3. 공용 SDK 선택표
| 시스템 | 현재 진입점 (main 기준) | 사용할 때 / 금지 |
|---|---|---|
| 규칙·AI·기록 | [sdk/core/runner.js](../core/runner.js), [platform/src/host.js](../../platform/src/host.js) | 모든 신규 정식 게임의 기본 계약. 자체 홈/결과/저장 시스템 금지 |
| 테마·UI·폰트 | [sdk/core/theme-spec.js](../core/theme-spec.js), [sdk/src/theme-host.js](../src/theme-host.js), [sdk/src/ui-kit.js](../src/ui-kit.js) | RECOMMENDED 등록, 사용자 OFF/선택 보존. V4 운영 경로와 예외는 THEME-STANDARD 기준; V2/V3는 호환 경로, 강제 전환 금지 |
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

선택형 SDK도 해당 기믹이 존재하고 지원 가능하면 적용한다. 해당 없는 기능은 N/A 사유를 기록하고 무의미한 mount는 금지한다. API 호출 흔적만으로 정상 동작을 인정하지 않는다. [THEME-STANDARD.md](THEME-STANDARD.md)의 현행 V4 운영 계약을 적용하고, 신규 ID의 추천 테마와 대상 목록/명시적 역할을 확인한다. 구형 실험 기록 및 공용 배치 강제 적용 금지와 신규 게임의 현행 V4 적용 의무를 혼동하지 않는다. 화면의 위치/정보 위계는 게임이 결정한다.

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
| 테마·정적 숫자·숫자 FX | [포 노스우드](../../games/for-northwood/for-northwood.js), [테마 표준](THEME-STANDARD.md) | ctx.ui.role, V4 추천/대상 등록, 정적 폰트, 실제 점수 delta에 popup. |
| FX/SFX·대사 | [미니빌 2](../../games/machi-koro-2/machi-koro-2.js), [FX 규격](FX-GUIDE.md) | ctx.fx.scope(root), 확정 사건에 play/sfx, 고유 eventId로 ctx.dialogue.say, 중복 금지. |
| AI·연결·연결망 | [레일로드 잉크](../../games/railroad-ink/railroad-ink.js), [미니빌 2 규칙](../../games/machi-koro-2/machi-koro-2-engine.js) | legalMoves 내 botChoose, 승인 시 host 권위/viewFor, 연결망은 createNetwork. |
| 두꺼운 패 | [타일 규격](TILE-ENGINE.md), [공용 타일](../src/tile-kit.js) | 공개 snapshot, 전용 zone, 실제 승인 event와 destroy. |

예제는 참고 구현이지 전체 품질 합격 인증이 아니다. 게임별 특수 레이아웃·원작 비율·비공개 정보·기존 계약을 유지한다. 스캐폴드는 기본 생명주기만 제공하고 규칙·AI·실제 UI를 생성하지 않는다.

## 4. 구현 계약
- 정식 모듈 기본: games/<id>.js, games/index.json, tests/<id>.test.mjs. 복잡한 순수 규칙은 필요한 경우 별도 모듈로 분리하되 하나의 등록 진입점을 유지한다. 새 통짜 HTML/iframe 패키지 방식 금지; 기존 예외는 그대로 유지.
- default export: meta, newGame, currentSeat, isOver, legalMoves, applyMove, botChoose, result, mount. meta와 registry의 id/name/version/players 및 연결 지원 계약 확인. 기존 legacy net.guests와 registry multiGuests 확장 의미는 연결 표준을 따른다. result에는 ranking을 포함하고 ctx.finish(result)로 공용 기록/결과 처리. mount는 destroy 반환.
- 규칙의 무작위는 전달받은 rng만 사용. state는 JSON 가능, UI 노드·함수·Map/Set·타이머·비공개 외부 상태 금지. AI는 legalMoves 내 선택, 불법 수 및 교착 금지. 원작 판본과 다른 부분은 명시.
- save/autosave, compatVersion, protocolVersion, asset schemaVersion은 독립 계약이다. 화면 수정만으로 연결 버전을 올리지 않는다. 신규 compatVersion 1; 기존 저장 및 ID 변경 금지.
- CSS는 게임 루트에 격리(.g-<id>), 공용 폰트 var(--fk)/var(--fd), data-skin/ctx.ui 적절히 사용. 공용 기능이나 설정을 덮어쓰지 않는다.
- 모든 게임은 SDK/이미지/음원 미설치 및 효과 OFF 상태에서 플레이 가능. 임의의 CDN/외부 런타임 의존성 추가 금지.

## 5. 모바일 및 아트 합격 기준
- 아트 명령은 [ART-STANDARD.md](ART-STANDARD.md)를 따른다. '찾아와'만 요청하면 이미지 표시, 실제 사용·합성·JSON 작업까지 요청되면 스플렌더의 GitHub Actions 패키징 절차로 원본 확보와 가공을 직접 수행한다. 공용 자산 → 이용 가능한 기존 인터넷 아트 → 필요한 합성 → 부족분만 신규 제작. 사용자에게 파일 다운로드·재업로드를 먼저 요구하지 않는다. 개인 자산·재배포 제한 자료는 공개 저장소/Pages/공개 아티팩트에 올리지 않는다.
- Galaxy S25 Ultra 모바일 세로 전체화면 최우선. 불필요한 상단 게임 제목, 중복 상태, 장식 여백 제거. 제목은 필요 정보(판본/케이스 등)와 구분. 일반 플레이 페이지 스크롤 0을 목표로 하되 필수 정보·합법 행동을 잘라 숨기지 않는다. 큰 지도/긴 손패·로그는 해당 영역에서 팬/줌/스크롤/팝업. 예외 사유 보고.
- 말풍선은 게임별 오버레이/팝업, 전용 행/칸 및 레이아웃 밀림 금지. 대사 전문은 로그에서 읽을 수 있게 한다. 터치 핵심 조작 목표 44 CSS px 이상; 과밀 카드/격자는 확대나 대체 조작을 제공한다. PC 1080p/태블릿에서 카드가 너무 작고 빈 공간이 남지 않게 설계.
- 카드 기본 비율 5:7. 원작 또는 승인된 정사각형/가로형 등 다른 비율을 유지할 수 있다. 프레임/숫자/심볼/일러스트 분리 합성이 기본이며 기존 완성 카드·특수 아트는 예외. 임의 비율 강제, 숫자·기호 왜곡, 카드 밖 넘침 금지. 실물 보드게임 느낌, 읽기 쉬운 상태·색상 우선.
- 주문서: gameId, 각 그룹 ID, 크기/비율, 슬롯 수·번호 의미, 투명도, 레이어 위치, 사용처, fallback 명시. 도로/격자/좌표/동적 문자·숫자는 코드 소유. 기존 ID/번호 의미 재사용·삭제·축소 금지.
- 개인 자산 JSON은 공개 GitHub에 올리지 않는다. 순수 데이터만: boardarchive-assets/schemaVersion:1, gameId, assetVersion, art/sound/text/images. ctx.artAt(group)[slot-1]로 정확한 번호를 사용, null 슬롯 유지. 누락 시 SVG/CSS/텍스트/합성음. 코드 수정마다 JSON을 재설치시키지 않는다.
- **2026-12-06 숫자 규정:** HUD·점수판·체력·자원·정산의 정적 숫자 및 고정 슬롯 카운터는 선택된 폰트. 공용 숫자 이미지는 `ctx.numberMotion.popup` 등 일시적 FX 전용. **카드 내부 숫자 이미지(완성형 및 분리 합성 PNG), 비용·점수·기호와 그 렌더러는 절대 변경 금지.** 지폐·타일 등 구성품 고유 아트도 보존한다. 기존 에셋 ID·설정 유지 및 9→10, 99→100, 음수, FX OFF/미설치 fallback 검증.

### 필수 지시 — 기존 공용 엔진 최대 활용 및 실감형 연출 (2026-12-06)

- 신규 게임 및 기존 게임 개선 시 최신 main의 공용 엔진과 FX/SFX 자산을 우선 조사하고, 게임에 적합한 기능을 최대한 활용한다. 동일 기능의 자체 엔진 재개발이나 단순 API 연결만으로 완료 처리 금지.
- 카드 뽑기·배분·뒤집기·버리기·거래, 타일/패 이동·회전·착지, 토큰/자원 획득·지불, 주사위 굴림은 실제 출발점에서 도착점까지 자연스럽게 움직이도록 구현한다. 단순 순간이동·숫자 교체·깜빡임으로 대체하지 않는다(빠른 모드·효과 OFF 제외).
- 충돌·착지·뒤집기와 효과음의 타이밍을 맞추고, 중요한 득점·콤보·화료·전투·승패에는 게임 특성에 맞는 강한 FX, 숫자 모션, 컷씬 등을 적극 활용한다. 일상 행동은 짧고 자연스럽게, 결정적 순간은 화려하고 실감 나게 연출한다.
- 실물 보드게임의 무게감·관성·재질·쌓임을 지향한다. 공용 카드/타일/토큰/주사위/지도·드래그 엔진의 지원 범위 내에서 선택 적용하며, 게임 고유 레이아웃·규칙·AI·자산 ID·저장·연결 계약은 보존한다. 현행 운영 엔진(V4 포함)을 우선 적용한다. 실제로 실험 단계인 기능만 승인·지원 범위 안에서 적용한다.
- 모바일 S25 Ultra 기준 가독성, 조작 반응, 프레임 안정성 우선. 과도한 연출 대기, 중복 효과음, 입력 차단, 화면 밀림, 랙을 금지하고 효과 OFF·저사양·모션 감소 설정을 유지한다.
- 검수는 호출 문법이 아니라 실제 화면에서의 움직임·타격감·음향·자연스러움·성능을 기준으로 한다. 구형 API도 최신 공용 엔진의 동작을 이용하면 미적용으로 판정하지 않는다. 적용 기능과 실제 검수 결과, 미적용 사유를 담당방 보고에 명시한다.

## 6. 기능별 상세 필독
- 카드: [CARD-ENGINE.md](CARD-ENGINE.md). 지도·드래그·슬라이딩: [BOARD-INTERACTION-ENGINE.md](BOARD-INTERACTION-ENGINE.md). 연결망/물류: [NETWORK-ENGINE.md](NETWORK-ENGINE.md). 토큰: [TOKEN-ENGINE.md](TOKEN-ENGINE.md). 주사위: [DICE-INTEGRATION.md](DICE-INTEGRATION.md).
- 숫자: [NUMBER-KIT.md](NUMBER-KIT.md), AI-GAME-RULES 7-A/7-B의 최신 정책 우선. 테마: [THEME-STANDARD.md](THEME-STANDARD.md); 실제 소스의 활성화 조건과 사용자 선택 우선.
- FX/SFX: [FX-GUIDE.md](FX-GUIDE.md). 공용 34 SFX 슬롯과 사용자 보유 63개 음원 파일은 다른 개념. 기존 ID/alias 사용; 동일 사건 fx.play와 sfx 이중 호출 금지. 이벤트 ID는 동일 사건에 동일 값, 다른 사건에 다른 값.
- 대사: [DIALOGUE-GUIDE.md](DIALOGUE-GUIDE.md). ctx.dialogue.say(seat,key,{eventId,targetSeat,fallback})와 선택형 createDisplay. ctx.readMs 기준; 인간/원격 참가자 봇 대사 생성 금지. 캐릭터 AI 수치 수정 없이 사건별 한국어 대사 작성.
- 성능: [SDK-1.0-DEVELOPMENT.md](SDK-1.0-DEVELOPMENT.md). 주사위 약 60Hz 표시, FX 예산 및 캐시 상한 유지. 무한 RAF, 전체 DOM 재생성, 불필요한 연출 중첩 금지. 화면이 사라지면 자체 타이머/리스너/RAF/observer/애니메이션/Blob URL 해제. 실제 기기 성능 별도.
- 연결: [MULTIPLAYER-STANDARD.md](MULTIPLAYER-STANDARD.md). 사용자 용어 연결/멀티플레이, 온라인/로컬; QR/WIFI 표기 신규 도입 금지. 6자리 방번호, 최대 인간 4명(원작 2인 전용은 2명); 인원 지원을 검사한 뒤 등록. 방장만 상태·RNG를 소유, guest viewFor(state,seat)만 전달, 이전 연결의 행동 차단, 대타/재접속. 방장 새로고침 복구 미지원. 연결 미지원 게임에 강제 도입 금지.
- 기존 UI 실험 문서의 "공용 배치", 옛 Wi-Fi, 과거 테스트 수·활성 목록은 역사적 맥락으로만 읽는다.

## 7. 필수 검사와 제출
- [SDK-NEW-GAME-CHECKLIST.md](SDK-NEW-GAME-CHECKLIST.md)를 게임별 PR에 작성. N/A는 이유 필수. 브라우저 테스트는 390×844 등 재현용 viewport, 실기 S25 Ultra 결과와 구분.
- 배포 전 문법·빌드·영구 ID·저장/연결 호환 등 최소 안전 확인을 수행한다. 배포 후 일반 변경의 Chromium 기본 부팅·변경 대상 집중 검사 및 전체 tests/core.test.mjs와 게임별/SDK/브라우저 회귀를 유지한다. 신규 게임 인원별 1판 smoke 및 기본 저장/시드 계약은 배포 전, 인원별 200판 정밀 계약은 배포 후 필수. 고위험 변경 관련 영향 안전 검사는 배포 전 필수. 공용 intake의 sdk/assets/compat 및 보호 규칙 유지; 일반 변경의 별도 게임 집중 검사는 배포 후; 고정 포트/공유 fixture 사용 시 격리.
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
[현행 인덱스](../../docs/INDEX.md)와 [아트 표준](ART-STANDARD.md), [테마·UI](THEME-STANDARD.md), [기록·가족](../../docs/PLAYER-SYSTEMS.md), [게임별 근거](../../docs/GAME-REFERENCES.md). 일반 배경은 기존 유지 및 공용 10종 선택, 지도·전용 게임판·시나리오 장소는 예외. 신규 MD는 사용자 명시 승인과 허용 목록 갱신 필수.


### 아카이브 마스터 P1 — 홈·공용 아트 레이아웃
- 기본 필터 6종, 상세 필터에 나머지 6종과 장르/인원/웨이트/정렬. 기존 저장 키 및 검색 의미 유지. 접혀도 적용 조건/결과 수 표시.
- 홈 프로필·연결 참가를 대문 안 공용 액션 영역으로 정리. 본체 아트 18종 ID와 원본 유지. 모바일/PC 배너 중 하나만 설치된 경우 대체 표시, 즐겨찾기 전용 프레임이 없으면 공용 프레임 사용. 배경 및 패널 질감은 텍스트 대비를 위한 어두운 오버레이 적용. 게임 테마/카드/저장 데이터 변경 금지. 실제 사용자 아트와 합성 검사 이미지를 구별한다.
