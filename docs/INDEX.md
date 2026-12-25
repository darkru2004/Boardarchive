# BOARD ARCHIVE — 현행 문서 인덱스

**신규 개발 V2.3:** 완성 HTML 직접 등록 + 데이터 브리지 V1(전적·업적·캐릭터) + 멀티플레이 V1(2인 이상 필수). 기존 상세 SDK/아트 JSON 문서는 레거시 참고용.

**현행 2026-12-25:** [신규 게임 개발 표준 V2.3](../sdk/docs/SDK-1.0-DEVELOPMENT.md) 적용. 독립 HTML 한 개에 엔진·아트·효과 내장 → 데이터 브리지·온라인/로컬 멀티플레이 연동 및 검수 → 개발 담당의 실검수·시뮬레이션·오류 수정·증빙 제출 → 최종 사용자 승인 → 통합 담당 무수정 등록·배포. 기존 게임 보호.


2026-12-06. 109개에서 28개로 통합. 현재 게임 수와 지원 상태는 [GAME-STATUS](GAME-STATUS.md) 및 최신 registry 확인. 단계별 보고서와 통폐합 원문 87개는 [HISTORY](HISTORY.md)에 보존.

## 문서 유지관리 최종 규칙 (2026-12-06 사용자 확정)
- 신규 규칙·공지·개발 기준·API 변경·검수 결과는 담당 기존 MD의 관련 항목에 추가하거나 수정한다. 규칙 추가를 이유로 새 MD를 생성하지 않는다.
- 기존 내용과 충돌하면 구형 지침을 교체·삭제하고 현행 기준을 하나로 유지한다. 중복 전문은 작성하지 않고 필요한 경우 기존 담당 문서를 링크한다.
- 단계별 보고서, 날짜별 공지, 임시 인수인계 MD를 새로 만들지 않는다. 작업 경과는 PR/커밋/이슈에 남기고, 지속적으로 필요한 정보만 기존 문서에 통합한다.
- 신규 MD가 불가피한 경우에만 사용자 명시 승인을 먼저 받는다. 이때 문서 인덱스, 관련 참조, tools/docs-policy.json 허용 목록을 함께 갱신한다. 상한 28개를 기준으로 자동 검사하며 임의 신규 생성·폐기 문서 부활은 실패한다.
- 이 규칙은 모든 게임·아트·엔진·총괄 작업방에 적용한다.
- 외부 Gemini 전용 작업 기록은 GitHub MD 신설이 아니라 [Google Drive의 Gemini MD](https://drive.google.com/drive/folders/1zOZEJgJNUHMAb-zNrhdPvX8y5TxgeamD)에 업로드·갱신한다. 공식 관리 문서 28개와 분리하며, 기준과 운용 방법은 [SDK 연동 V1.0](../sdk/docs/SDK-1.0-DEVELOPMENT.md)을 따른다.

## 채팅방 교체 (사용자 확정)
모든 작업방은 컨텍스트 60% 도달/추정 시 사용자 요청 없이 교체 경고와 인수인계 전문을 제공한다. 정확한 사용률 미제공 시 보수적 판단으로 조기 인계하며 허위 측정 금지. [공통 규칙](AI-GAME-RULES.md) 및 [인수인계 양식](HANDOFF.md) 참조. 새 MD 생성 금지.

## S1 완성 동결 — 모든 담당 필독
[GAME-STATUS §0](GAME-STATUS.md)의 현행 전체 동결 목록을 모든 작업 전 확인한다. 해당 게임은 S2급 대격변 사용자 승인 전 모든 직접·간접 수정 대상에서 제외한다.

## 필독 — 신규 게임 착수 순서
[SDK 신규 개발 표준](../sdk/docs/SDK-1.0-DEVELOPMENT.md) → [체크리스트](../sdk/docs/SDK-NEW-GAME-CHECKLIST.md) → [상세 규칙](AI-GAME-RULES.md) → [릴리스 게이트](SDK-RELEASE-GATE.md). 외부 AI는 개발 표준 §2-1 및 §4-1의 독립형 네트워크·실검수·고정 SHA·현행 API·정식 산출물 규격을 적용한다. 개발 담당이 검수 결과까지 제출하며 통합 담당은 원형 등록·배포만 한다. 사용자 최신 지시와 실제 코드/테스트가 과거 문서보다 우선. 기존 게임 규칙·AI·프로토콜·저장·자산 ID 보호.

## 공용 배경
신규 공용 배경 정책 폐기. 기존 자산과 런타임은 호환용으로 보존하며 신규 게임은 전용 배경을 사용한다.

## 담당별 편집 위치

| 담당 | 갱신할 기존 문서 |
|---|---|
| 총괄·게임 개발 | [GAME-STATUS](GAME-STATUS.md), [GAME-REFERENCES](GAME-REFERENCES.md), [SDK](../sdk/docs/SDK-1.0-DEVELOPMENT.md) |
| UI·테마 | [THEME-STANDARD](../sdk/docs/THEME-STANDARD.md), [AI-GAME-RULES](AI-GAME-RULES.md) |
| 아트 | [ART-STANDARD](../sdk/docs/ART-STANDARD.md), 게임별 근거 |
| 카드·토큰·타일·주사위 | [CARD-ENGINE](../sdk/docs/CARD-ENGINE.md), [TOKEN-ENGINE](../sdk/docs/TOKEN-ENGINE.md), [TILE-ENGINE](../sdk/docs/TILE-ENGINE.md), [DICE-INTEGRATION](../sdk/docs/DICE-INTEGRATION.md) |
| 지도·입력·물류 | [BOARD-INTERACTION-ENGINE](../sdk/docs/BOARD-INTERACTION-ENGINE.md), [NETWORK-ENGINE](../sdk/docs/NETWORK-ENGINE.md) |
| 연결 | [MULTIPLAYER-STANDARD](../sdk/docs/MULTIPLAYER-STANDARD.md) |
| 연출·숫자 | [FX-GUIDE](../sdk/docs/FX-GUIDE.md), [NUMBER-KIT](../sdk/docs/NUMBER-KIT.md) |
| 캐릭터·AI | [AI-QUALITY](AI-QUALITY.md), [DIALOGUE-GUIDE](../sdk/docs/DIALOGUE-GUIDE.md), [PLAYER-SYSTEMS](PLAYER-SYSTEMS.md) |
| 아카이브·성능 | [SDK](../sdk/docs/SDK-1.0-DEVELOPMENT.md), [THEME-STANDARD](../sdk/docs/THEME-STANDARD.md) |
| 문서·릴리스 | 이 인덱스, [SDK-RELEASE-GATE](SDK-RELEASE-GATE.md), [HISTORY](HISTORY.md) |

모든 작업방은 변경 전 최신 main과 담당 문서를 확인한다. 동시 작업의 최신 문단을 보존하고, 기존 규정 변경 시 구형 문구를 대체한다. 폐기 경로를 다시 생성하지 않는다. 배포 정책은 릴리스 게이트를 단일 기준으로 사용한다.

## 전체 문서
- [README.md](../README.md)
- [docs/AI-GAME-RULES.md](AI-GAME-RULES.md)
- [docs/AI-QUALITY.md](AI-QUALITY.md)
- [sdk/docs/ART-STANDARD.md](../sdk/docs/ART-STANDARD.md)
- [sdk/docs/BOARD-INTERACTION-ENGINE.md](../sdk/docs/BOARD-INTERACTION-ENGINE.md)
- [sdk/docs/CARD-ENGINE.md](../sdk/docs/CARD-ENGINE.md)
- [sdk/docs/DIALOGUE-GUIDE.md](../sdk/docs/DIALOGUE-GUIDE.md)
- [sdk/docs/DICE-INTEGRATION.md](../sdk/docs/DICE-INTEGRATION.md)
- [sdk/docs/FX-ANNOUNCE.md](../sdk/docs/FX-ANNOUNCE.md)
- [sdk/docs/FX-GUIDE.md](../sdk/docs/FX-GUIDE.md)
- [docs/GAME-REFERENCES.md](GAME-REFERENCES.md)
- [docs/GAME-STATUS.md](GAME-STATUS.md)
- [docs/HANDOFF.md](HANDOFF.md)
- [docs/HISTORY.md](HISTORY.md)
- [sdk/docs/MULTIPLAYER-STANDARD.md](../sdk/docs/MULTIPLAYER-STANDARD.md)
- [sdk/docs/NETWORK-ENGINE.md](../sdk/docs/NETWORK-ENGINE.md)
- [sdk/docs/NUMBER-KIT.md](../sdk/docs/NUMBER-KIT.md)
- [docs/PLAYER-SYSTEMS.md](PLAYER-SYSTEMS.md)
- [sdk/docs/SDK-1.0-DEVELOPMENT.md](../sdk/docs/SDK-1.0-DEVELOPMENT.md)
- [sdk/docs/SDK-NEW-GAME-CHECKLIST.md](../sdk/docs/SDK-NEW-GAME-CHECKLIST.md)
- [docs/SDK-RELEASE-GATE.md](SDK-RELEASE-GATE.md)
- [docs/STRUCTURE-MAP.md](STRUCTURE-MAP.md)
- [sdk/docs/THEME-STANDARD.md](../sdk/docs/THEME-STANDARD.md)
- [sdk/docs/TILE-ENGINE.md](../sdk/docs/TILE-ENGINE.md)
- [sdk/docs/TOKEN-ENGINE.md](../sdk/docs/TOKEN-ENGINE.md)
- [labs/multiplayer/README.md](../labs/multiplayer/README.md)
- [tools/fxkit/README.md](../tools/fxkit/README.md)
