# BOARD ARCHIVE SDK 1.0 — 신규 게임 개발 표준

**공통 응답 지침 (2026-12-06):** 모든 개발·검수·아트·시스템·총괄 채팅방은 필요한 정보만 간결하게 전달한다. 불필요한 인사, 반복 설명, 진행 예고, 장황한 배경, 형식적인 마무리 및 불필요한 확인 질문은 생략한다. 다만 작업 결과, 진행 상태, 핵심 수치, 남은 작업, 오류·위험·제약, 검수 근거, 사용자 판단이 필요한 사항은 생략하지 않는다. 필요한 상세 설명·코드·주문서·인수인계서는 충분한 분량으로 제공한다. 간결함을 이유로 필수 정보를 누락하거나 미완료를 완료로 보고하지 않는다.
2026-12-06 · 현행 통합 표준 · [문서 인덱스](INDEX.md)
이 문서는 신규 게임 개발의 첫 진입점이다. [AI-GAME-RULES.md](AI-GAME-RULES.md)는 상세 규격으로 유지한다. 현재 사용자 지시와 최신 통합 표준이 과거 단계별 실험·인계 문서보다 우선한다. 단, 기존 규칙·저장·영구 ID·프로토콜 계약을 임의로 변경하는 권한을 부여하지 않는다. API의 실제 존재와 현재 지원 범위는 작업 시작 당시 main 소스로 확인한다. 오래된 문서의 "미병합", "실험 중", 게임 수는 당시 기록이지 현재의 증명이 아니다.

## 1. 작업 범위와 양산 방침
- 총괄이 후보와 우선순위를 정하고 사용자 승인 후 개별 게임방이 개발한다. 솔로/퍼즐과 초등 저학년 가족용 우선; 복잡한 전략·협상·심리전 AI는 별도 판단한다. 빠른 80% 완성은 장식 및 추가 모드의 범위 축소를 뜻하며 규칙 오류, 데이터 손상, 불법 수, 진행 중단을 허용하지 않는다.
- GitHub darkru2004/Boardarchive 최신 main SHA를 고정해 시작한다. 게임별 브랜치, 해당 게임 파일 및 등록·테스트·추가 ID만 수정한다. 다른 게임의 규칙·AI·프로토콜·저장·기존 자산 ID 및 공용 엔진을 임의 변경하지 않는다. 공용 결함은 재현 사례와 작은 수정 PR을 총괄로 분리한다.
- 새 엔진을 만들기 전에 아래 API를 조사하고 재사용 여부를 기록한다. 적용할 이유 없는 SDK는 N/A; 기존 엔진으로 구현할 수 없는 게임 규칙까지 억지로 공용화하지 않는다.
- 사용자 승인 범위 안의 병합은 전체 대상 검사와 최신 main 충돌 검증 후 수행한다. CI 실패·미실행을 완료로 기록하지 않는다. 새 게임은 기존 게임방과 중복 등록하지 않는다.

## 2. 개발 순서 (게이트)
| 단계 | 산출물 / 통과 조건 |
|---|---|
| A. 착수 | 원작 판본·규칙 근거·불명확한 규칙, 인원/모드, 솔로/봇/연결 여부, SDK 선택표, gameId 확정 |
| B. 규칙 | 순수 엔진·합법 수·정산·시드 재현·JSON 상태, 대표 규칙 단위 검사 |
| C. AI | 합법 수 선택, 실제 전략·난도별 비교, 인원별 200판 계약 검사(기존 기준), 교착/불법 수 0 |
| D. 화면 | 게임별 모바일 세로 UI, PC/태블릿, 자산 없이 정상 플레이, 핵심 행동과 기록/결과 |
| E. 아트 | 게임별 고정 ID 주문서, 프레임/그림/심볼/숫자 분리 여부, 합성·투명도·가독성 검사, 자산 JSON |
| F. 이식 | 테마 추천·수치 역할·공용 효과/대사·저장/기록·영구 ID 추가, 필요할 때만 연결 |
| G. 검수/배포 | 최신 main 재검사, 규칙 및 브라우저 회귀, 변경 ID/파일 확인, 빌드·PR·병합 확인; 실기 미검증 명시 |

규칙 엔진 및 UI는 아트가 오기 전에도 실행 가능해야 한다. 단계별로 같은 브랜치에서 이어갈 수 있다. 복잡한 AI가 필요한 경우 C를 독립 작업으로 분리하되 인터페이스와 규칙은 동결한다.

## 3. 공용 SDK 선택표
| 시스템 | 현재 진입점 (main 기준) | 사용할 때 / 금지 |
|---|---|---|
| 규칙·AI·기록 | [core/runner.js](../core/runner.js), [src/host.js](../src/host.js) | 모든 신규 정식 게임의 기본 계약. 자체 홈/결과/저장 시스템 금지 |
| 테마·UI·폰트 | [core/theme-spec.js](../core/theme-spec.js), [src/theme-host.js](../src/theme-host.js), [src/ui-kit.js](../src/ui-kit.js) | RECOMMENDED 등록, 사용자 OFF/선택 보존. V3는 현행 적용 대상만; 강제 전 게임 전환 금지 |
| 주요 숫자 | [src/number-kit.js](../src/number-kit.js), [src/number-motion.js](../src/number-motion.js) | 점수·핵심 자원 전용 슬롯; 카드 인쇄 수치/주사위/로그를 일괄 치환하지 않음 |
| 카드 | [src/card-kit.js](../src/card-kit.js) createCardKit, [core/card-engine.js](../core/card-engine.js) | 손패·덱·공개 영역·선택·확대가 필요한 게임에서 검토. 게임이 상태/비공개 정보 소유 |
| 지도·격자 | [src/board-space-map.js](../src/board-space-map.js) mountBoardMap, [src/board-space-grid.js](../src/board-space-grid.js) mountGrid | 지도/타일/격자 카메라, 좌표·팬/줌. 게임이 점유/합법 위치 소유 |
| 드래그·슬라이딩 | [src/board-drag.js](../src/board-drag.js) BoardDrag.mount, [core/board-slide.js](../core/board-slide.js) BoardSlide | 이동/회전/삽입. 서버 송신만으로 성공 판정 금지. 클릭/키보드 대안 보존 |
| 토큰·미니어처 | [src/token-host.js](../src/token-host.js) ctx.tokens.mount, [src/token-engine.js](../src/token-engine.js) | 자원·칩·말·트레이/스택. 공개 뷰만 전달, 게임별 자산 우선 |
| 두꺼운 패 / 마작패 | [src/tile-kit.js](../src/tile-kit.js) createTileKit, [core/tile-model.js](../core/tile-model.js) | 앞/뒷면·두께·정렬·이동; 선택형, 비공개 패 식별자 보호. [TILE-ENGINE.md](TILE-ENGINE.md) |\n| 주사위 | [src/dice-presenter.js](../src/dice-presenter.js) createDicePresenter, [core/dice.js](../core/dice.js) | 확정된 값만 표시. 표시 RNG와 게임 RNG 분리, 첫/복원 뷰 정적 |
| FX·SFX·BGM | [src/fx.js](../src/fx.js), [src/fxscenes.js](../src/fxscenes.js), [core/sounds.json](../core/sounds.json) | ctx.fx.scope(root), fx.play, fx.sfx, ctx.bgm. 동일 사건 중복 효과 금지 |
| 캐릭터·대사 | [core/characters.js](../core/characters.js), [core/dialogue.js](../core/dialogue.js) | 20인 원본 유지; 경쟁/심리전에는 사건별 대사, 솔로에 무의미한 강제 적용 금지 |
| 연결망/물류 | [core/network-engine.js](../core/network-engine.js), [core/network-flow.js](../core/network-flow.js), [src/network-renderer.js](../src/network-renderer.js) | 그래프·노선·자원 흐름; 멀티플레이와 별개. 게임 규칙과 AI 검증 후 도입 |
| 멀티플레이 | [core/netplay.js](../core/netplay.js), [core/online-link.js](../core/online-link.js), [src/netui.js](../src/netui.js) | 지원 대상으로 승인된 게임만. 방장 권위, 좌석별 뷰, 재접속/대타 |
| 성능·수명 | [core/render-budget.js](../core/render-budget.js), [src/host.js](../src/host.js) | 공용 렌더 예산, destroy/dispose, 타이머·리스너·RAF 정리 |

선택형 SDK는 실제 필요한 경우만 mount한다. 이미 이식된 게임이라도 API 호출 흔적만으로 정상 동작을 보증하지 않는다. [LAYOUT-SDK.md](THEME-STANDARD.md)는 실험 참고용이다. 공용 배치 강제 적용 및 신규 게임 자동 활성화 금지. 화면의 위치/정보 위계는 게임이 결정한다.

## 4. 구현 계약
- 정식 모듈 기본: games/<id>.js, games/index.json, tests/<id>.test.mjs. 복잡한 순수 규칙은 필요한 경우 별도 모듈로 분리하되 하나의 등록 진입점을 유지한다. 새 통짜 HTML/iframe 패키지 방식 금지; 기존 예외는 그대로 유지.
- default export: meta, newGame, currentSeat, isOver, legalMoves, applyMove, botChoose, result, mount. meta와 registry의 id/name/version/players 및 연결 지원 계약 확인. 기존 legacy net.guests와 registry multiGuests 확장 의미는 연결 표준을 따른다. result에는 ranking을 포함하고 ctx.finish(result)로 공용 기록/결과 처리. mount는 destroy 반환.
- 규칙의 무작위는 전달받은 rng만 사용. state는 JSON 가능, UI 노드·함수·Map/Set·타이머·비공개 외부 상태 금지. AI는 legalMoves 내 선택, 불법 수 및 교착 금지. 원작 판본과 다른 부분은 명시.
- save/autosave, compatVersion, protocolVersion, asset schemaVersion은 독립 계약이다. 화면 수정만으로 연결 버전을 올리지 않는다. 신규 compatVersion 1; 기존 저장 및 ID 변경 금지.
- CSS는 게임 루트에 격리(.g-<id>), 공용 폰트 var(--fk)/var(--fd), data-skin/ctx.ui 적절히 사용. 공용 기능이나 설정을 덮어쓰지 않는다.
- 모든 게임은 SDK/이미지/음원 미설치 및 효과 OFF 상태에서 플레이 가능. 임의의 CDN/외부 런타임 의존성 추가 금지.

## 5. 모바일 및 아트 합격 기준
- Galaxy S25 Ultra 모바일 세로 전체화면 최우선. 불필요한 상단 게임 제목, 중복 상태, 장식 여백 제거. 제목은 필요 정보(판본/케이스 등)와 구분. 일반 플레이 페이지 스크롤 0을 목표로 하되 필수 정보·합법 행동을 잘라 숨기지 않는다. 큰 지도/긴 손패·로그는 해당 영역에서 팬/줌/스크롤/팝업. 예외 사유 보고.
- 말풍선은 게임별 오버레이/팝업, 전용 행/칸 및 레이아웃 밀림 금지. 대사 전문은 로그에서 읽을 수 있게 한다. 터치 핵심 조작 목표 44 CSS px 이상; 과밀 카드/격자는 확대나 대체 조작을 제공한다. PC 1080p/태블릿에서 카드가 너무 작고 빈 공간이 남지 않게 설계.
- 카드 기본 비율 5:7. 원작 또는 승인된 정사각형/가로형 등 다른 비율을 유지할 수 있다. 프레임/숫자/심볼/일러스트 분리 합성이 기본이며 기존 완성 카드·특수 아트는 예외. 임의 비율 강제, 숫자·기호 왜곡, 카드 밖 넘침 금지. 실물 보드게임 느낌, 읽기 쉬운 상태·색상 우선.
- 주문서: gameId, 각 그룹 ID, 크기/비율, 슬롯 수·번호 의미, 투명도, 레이어 위치, 사용처, fallback 명시. 도로/격자/좌표/동적 문자·숫자는 코드 소유. 기존 ID/번호 의미 재사용·삭제·축소 금지.
- 개인 자산 JSON은 공개 GitHub에 올리지 않는다. 순수 데이터만: boardarchive-assets/schemaVersion:1, gameId, assetVersion, art/sound/text/images. ctx.artAt(group)[slot-1]로 정확한 번호를 사용, null 슬롯 유지. 누락 시 SVG/CSS/텍스트/합성음. 코드 수정마다 JSON을 재설치시키지 않는다.
- 설치된 그림 숫자를 주요 점수/체력/자원에 우선 적용하고 동일 의미의 내/상대 수치는 비교 가능한 크기로 통일한다. 예: ctx.numberMotion?.bind(slot,key,value,{tier:'hero',semanticRole:'score-total',minDigits:3}). 텍스트만/미설치/공간·의미 문제는 fallback. 9→10, 99→100, 음수, 로딩 전후 위치 확인. 카드 인쇄 숫자는 자체 에셋 유지.

### 필수 지시 — 기존 공용 엔진 최대 활용 및 실감형 연출 (2026-12-06)

- 신규 게임 및 기존 게임 개선 시 최신 main의 공용 엔진과 FX/SFX 자산을 우선 조사하고, 게임에 적합한 기능을 최대한 활용한다. 동일 기능의 자체 엔진 재개발이나 단순 API 연결만으로 완료 처리 금지.
- 카드 뽑기·배분·뒤집기·버리기·거래, 타일/패 이동·회전·착지, 토큰/자원 획득·지불, 주사위 굴림은 실제 출발점에서 도착점까지 자연스럽게 움직이도록 구현한다. 단순 순간이동·숫자 교체·깜빡임으로 대체하지 않는다(빠른 모드·효과 OFF 제외).
- 충돌·착지·뒤집기와 효과음의 타이밍을 맞추고, 중요한 득점·콤보·화료·전투·승패에는 게임 특성에 맞는 강한 FX, 숫자 모션, 컷씬 등을 적극 활용한다. 일상 행동은 짧고 자연스럽게, 결정적 순간은 화려하고 실감 나게 연출한다.
- 실물 보드게임의 무게감·관성·재질·쌓임을 지향한다. 공용 카드/타일/토큰/주사위/지도·드래그 엔진의 지원 범위 내에서 선택 적용하며, 게임 고유 레이아웃·규칙·AI·자산 ID·저장·연결 계약은 보존한다. V4 등 시험 엔진은 승인·검증된 대상에만 적용한다.
- 모바일 S25 Ultra 기준 가독성, 조작 반응, 프레임 안정성 우선. 과도한 연출 대기, 중복 효과음, 입력 차단, 화면 밀림, 랙을 금지하고 효과 OFF·저사양·모션 감소 설정을 유지한다.
- 검수는 호출 문법이 아니라 실제 화면에서의 움직임·타격감·음향·자연스러움·성능을 기준으로 한다. 구형 API도 최신 공용 엔진의 동작을 이용하면 미적용으로 판정하지 않는다. 적용 기능과 실제 검수 결과, 미적용 사유를 담당방 보고에 명시한다.

## 6. 기능별 상세 필독
- 카드: [CARD-ENGINE.md](CARD-ENGINE.md). 지도·드래그·슬라이딩: [BOARD-INTERACTION-ENGINE.md](BOARD-INTERACTION-ENGINE.md). 연결망/물류: [NETWORK-ENGINE.md](NETWORK-ENGINE.md). 토큰: [TOKEN-ENGINE.md](TOKEN-ENGINE.md), [TOKEN-ENGINE-HOST-INTAKE.md](TOKEN-ENGINE.md). 주사위: [DICE-INTEGRATION.md](DICE-INTEGRATION.md).
- 숫자: [NUMBER-KIT.md](NUMBER-KIT.md), AI-GAME-RULES 7-A/7-B의 최신 정책 우선. 테마: [THEME-ENGINE-V2.md](THEME-STANDARD.md), [THEME-V3-STAGE5.md](https://github.com/darkru2004/Boardarchive/blob/c3fd1f49638778ded32c5d638ef99c8d64eee2dd/docs/THEME-V3-STAGE5.md); 실제 소스의 활성화 조건과 사용자 선택 우선.
- FX/SFX: [SDK-FX-SFX.md](FX-GUIDE.md), [FX-GUIDE.md](FX-GUIDE.md). 공용 34 SFX 슬롯과 사용자 보유 63개 음원 파일은 다른 개념. 기존 ID/alias 사용; 동일 사건 fx.play와 sfx 이중 호출 금지. 이벤트 ID는 동일 사건에 동일 값, 다른 사건에 다른 값.
- 대사: [SDK-DIALOGUE.md](DIALOGUE-GUIDE.md), [DIALOGUE-GUIDE.md](DIALOGUE-GUIDE.md). ctx.dialogue.say(seat,key,{eventId,targetSeat,fallback})와 선택형 createDisplay. ctx.readMs 기준; 인간/원격 참가자 봇 대사 생성 금지. 캐릭터 AI 수치 수정 없이 사건별 한국어 대사 작성.
- 성능: [SDK-PERFORMANCE.md](FX-GUIDE.md). 주사위 약 60Hz 표시, FX 예산 및 캐시 상한 유지. 무한 RAF, 전체 DOM 재생성, 불필요한 연출 중첩 금지. 화면이 사라지면 자체 타이머/리스너/RAF/observer/애니메이션/Blob URL 해제. 실제 기기 성능 별도.
- 연결: [MULTIPLAYER-STANDARD.md](MULTIPLAYER-STANDARD.md), [SDK-CONNECTIVITY.md](MULTIPLAYER-STANDARD.md). 사용자 용어 연결/멀티플레이, 온라인/로컬; QR/WIFI 표기 신규 도입 금지. 6자리 방번호, 최대 인간 4명(원작 2인 전용은 2명); 인원 지원을 검사한 뒤 등록. 방장만 상태·RNG를 소유, guest viewFor(state,seat)만 전달, 이전 연결의 행동 차단, 대타/재접속. 방장 새로고침 복구 미지원. 연결 미지원 게임에 강제 도입 금지.
- 기존 UI 실험 문서의 "공용 배치", 옛 Wi-Fi, 과거 테스트 수·활성 목록은 역사적 맥락으로만 읽는다.

## 7. 필수 검사와 제출
- [SDK-NEW-GAME-CHECKLIST.md](SDK-NEW-GAME-CHECKLIST.md)를 게임별 PR에 작성. N/A는 이유 필수. 브라우저 테스트는 390×844 등 재현용 viewport, 실기 S25 Ultra 결과와 구분.
- 기존 검사: node --experimental-default-type=module --test tests/core.test.mjs tests/assets.test.mjs tests/compat.test.mjs 및 해당 게임별 tests/<id>.test.mjs. 선택 SDK의 기존 검사와 신규 실제 동작 회귀 추가. tests/browser.test.py 또는 해당 게임 전용 브라우저 검사; 고정 포트/공유 fixture 사용 시 격리.
- 새 영구 ID는 node tools/permanent-ids.mjs --add 후 기존 ID 삭제 없는지 검토. 런타임 배포 파일 변경은 node tools/build.mjs로 precache.json 새로 생성(충돌 시 최신 main 기준 재생성). docs/tests/.github만 변경하는 작업은 빌드 입력이 아니므로 manifest 불필요.
- PR에는 고정 기준 SHA, 변경 파일, 사용자 승인 범위, 확인한 원작 규칙, 선택/미사용 SDK, 통과/실패/미실행, 제한과 임의 결정, 설치 자산 필요 여부, 기기 검수 포인트를 기록한다.
- 실제 실행과 소스 조사, 자동 대전과 UI 완주, 모의 네트워크와 실제 서버, 브라우저와 실기 검증을 혼용하지 않는다. [SDK-RELEASE-GATE.md](SDK-RELEASE-GATE.md)의 자동 검수 및 관리자 배포 설정을 따른다. 현재 문서 및 링크 검사만으로 게임의 품질을 인증하지 않는다.

## 공용 배경 및 문서 수명
- 일반 배경은 신규 제작/게임별 복제 금지, 공용 10종 ID 선택. [배경 규격 및 등록 상태](INDEX.md#공용-배경). 기존 배경 유지; 지도·전용 게임판·시나리오 장소 예외. 등록 전 CSS fallback 사용.
- 폐기 문서는 [과거 기록](HISTORY.md)에 고정 커밋 링크로 보존한다. 과거 병합 상태와 수치를 신규 지침으로 사용 금지. 실제 현황은 [GAME-STATUS.md](GAME-STATUS.md)와 최신 registry/소스/CI를 대조한다.

- [아트 표준](ART-STANDARD.md), [테마·UI](THEME-STANDARD.md), [기록·가족](PLAYER-SYSTEMS.md), [게임별 근거](GAME-REFERENCES.md). 통합된 문서의 과거 수치 대신 최신 소스를 사용한다.


## 문서 유지관리 최종 규칙 (2026-12-06 사용자 확정)
- 신규 규칙·공지·개발 기준·API 변경·검수 결과는 담당 기존 MD의 관련 항목에 추가하거나 수정한다. 규칙 추가를 이유로 새 MD를 생성하지 않는다.
- 기존 내용과 충돌하면 구형 지침을 교체·삭제하고 현행 기준을 하나로 유지한다. 중복 전문은 작성하지 않고 필요한 경우 기존 담당 문서를 링크한다.
- 단계별 보고서, 날짜별 공지, 임시 인수인계 MD를 새로 만들지 않는다. 작업 경과는 PR/커밋/이슈에 남기고, 지속적으로 필요한 정보만 기존 문서에 통합한다.
- 신규 MD가 불가피한 경우에만 사용자 명시 승인을 먼저 받는다. 이때 문서 인덱스와 관련 참조도 함께 갱신한다.
- 이 규칙은 모든 게임·아트·엔진·총괄 작업방에 적용한다.
