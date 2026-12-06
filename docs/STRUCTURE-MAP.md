# 현행 저장소 구조

2026-12-06, 조사 기준 `c3fd1f49638778ded32c5d638ef99c8d64eee2dd`. 실제 경로의 존재를 확인했으며 모든 호출 및 기기 품질의 보증은 아니다.

| 경로 | 역할 |
|---|---|
| `games/index.json`, `games/` | 정식 등록·게임별 규칙/AI/화면 및 자산 슬롯 |
| `core/runner.js`, `core/schema.js`, `core/compat.js`, `core/storage.js` | 게임 실행·저장 계약 |
| `src/app.js`, `src/host.js`, `src/netguest.js` | 아카이브/호스트/게스트 진입점 |
| `core/netplay.js`, `core/online-link.js`, `src/netroom.js` | 연결 계층 |
| `src/card-kit.js`, `src/token-host.js`, `src/board-drag.js`, `src/dice-presenter.js` | 공용 표현·입력 SDK |
| `core/theme-spec.js`, `src/theme-host.js`, `src/number-kit.js`, `src/layout-host.js` | 테마·숫자·선택형 레이아웃 |
| `src/fx.js`, `src/fxscenes.js`, `core/sounds.json`, `core/dialogue.js`, `data/dialogue/` | 연출·음향·대사 |
| `assets/`, `src/art.js`, `core/assets.js` | 공용 및 사용자 자산 경로 |
| `tests/`, `.github/workflows/`, `tools/build.mjs`, `precache.json`, `sw.js` | 검수·배포·캐시 |
| `docs/` | [현행 문서](INDEX.md) 및 [과거 이력](HISTORY.md) |

기존 게임은 네이티브 UI 기본. 게임 상태와 비공개 정보는 규칙 엔진 소유, 표현 SDK에 공개 가능한 뷰만 전달한다. 과거 리본 연결 및 파일 수는 [구형 구조 지도](https://github.com/darkru2004/Boardarchive/blob/c3fd1f49638778ded32c5d638ef99c8d64eee2dd/docs/STRUCTURE-MAP.md)에 보존한다.
