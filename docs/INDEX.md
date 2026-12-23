# BOARD ARCHIVE — 현행 문서 인덱스

2026-12-06. 109개에서 28개로 통합. 현재 게임 수와 지원 상태는 [GAME-STATUS](GAME-STATUS.md) 및 최신 registry 확인. 단계별 보고서와 통폐합 원문 87개는 [HISTORY](HISTORY.md)에 보존.

## 문서 유지관리 최종 규칙 (2026-12-06 사용자 확정)
- 신규 규칙·공지·개발 기준·API 변경·검수 결과는 담당 기존 MD의 관련 항목에 추가하거나 수정한다. 규칙 추가를 이유로 새 MD를 생성하지 않는다.
- 기존 내용과 충돌하면 구형 지침을 교체·삭제하고 현행 기준을 하나로 유지한다. 중복 전문은 작성하지 않고 필요한 경우 기존 담당 문서를 링크한다.
- 단계별 보고서, 날짜별 공지, 임시 인수인계 MD를 새로 만들지 않는다. 작업 경과는 PR/커밋/이슈에 남기고, 지속적으로 필요한 정보만 기존 문서에 통합한다.
- 신규 MD가 불가피한 경우에만 사용자 명시 승인을 먼저 받는다. 이때 문서 인덱스, 관련 참조, tools/docs-policy.json 허용 목록을 함께 갱신한다. 상한 28개를 기준으로 자동 검사하며 임의 신규 생성·폐기 문서 부활은 실패한다.
- 이 규칙은 모든 게임·아트·엔진·총괄 작업방에 적용한다.

## 채팅방 교체 (사용자 확정)
모든 작업방은 컨텍스트 60% 도달/추정 시 사용자 요청 없이 교체 경고와 인수인계 전문을 제공한다. 정확한 사용률 미제공 시 보수적 판단으로 조기 인계하며 허위 측정 금지. [공통 규칙](AI-GAME-RULES.md) 및 [인수인계 양식](HANDOFF.md) 참조. 새 MD 생성 금지.

## S1 완성 동결 — 모든 담당 필독
[GAME-STATUS §0](GAME-STATUS.md#0-사용자-완성-선언-및-s1-동결-현행-2026-12-11)의 동결 목록을 모든 작업 전 확인한다. 현재 로보77·오노99·플립7·라마·젝스님트·킹도미노는 S2급 대격변 사용자 승인 전 모든 직접·간접 수정 대상에서 제외한다.

## 필독 — 신규 게임 착수 순서
[SDK 신규 개발 표준](../sdk/docs/SDK-1.0-DEVELOPMENT.md) → [체크리스트](../sdk/docs/SDK-NEW-GAME-CHECKLIST.md) → [상세 규칙](AI-GAME-RULES.md) → [릴리스 게이트](SDK-RELEASE-GATE.md). **2026-12-24 선완성·후병합:** 게임 선정·100% 구현 검토·모바일 이미지 목표 시안·독립 HTML·기능 엔진·전용 아트·최종 사용자 승인 후 병합. 공용 테마/배경/시각 UI 폐기. 코드와 아트 JSON 분리; 기존 게임 보호.

## 공용 배경
2026-12-24 신규 개발 공용 배경/테마/UI 정책 폐기. 각 게임별 목표 시안과 전용 배경을 제작한다. 기존 공용 에셋 및 설정은 호환용으로 남기며 코드 정리는 별도 작업. 과거 [공지 #155](https://github.com/darkru2004/Boardarchive/issues/155)는 역사 기록으로만 참조.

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
