# 현행 저장소 구조

## Direct source layout (V2.3, 2026-12-25)
- `standalone/<id>/index.html`: 신규 독립 HTML 원본. 공용 UI를 적용하지 않는다.
- `platform/src/standalone-network.js`: 독립 HTML 전용 온라인·로컬 방/권위 동기화·대타·재접속·전적 어댑터.
- `platform/core/standalone-bridge.js`: 전적·업적·캐릭터 데이터 브리지 V1.
- `sdk/`: shared runtime core, UI SDK, built-in assets, shared character data and engine documentation. Extract this directory or run `python3 tools/export-sdk.py BA-SDK.zip`.
- `platform/`: Archive host, shell, settings, records/league views and archive-specific data. SDK ZIP은 platform을 포함하지 않는다. 외부 개발자에게 실제 host/netguest 공개 계약과 등록 항목 예제를 별도로 제공한다. [신규 독립형 개발 V2.3](../sdk/docs/SDK-1.0-DEVELOPMENT.md) 참조.
- `games/<id>/`: owned entry modules, rules, AI, dialogue and media. Shared UNO/Duel variants use their family directories. Registry `games/index.json` uses nested paths; game IDs, art IDs and compatibility versions stay unchanged.
- `labs/`: independent engine experiments. SEALED scenarios and Junior are under `games/sealed/`.
- Root `index.html`, `sw.js`, `manifest.webmanifest`, `precache.json` and `.github/workflows/` remain at deployment-required paths. No materialization step.
- `tools/layout-paths.json` records the prior paths for release scope compatibility. Old standalone lab/SEALED bookmark URLs are not deployment entrypoints.


최신 main의 실제 경로 및 공개 API는 작업 전 확인한다. 모든 호출·실기 품질을 보증하는 목록은 아니다.

| 경로 | 역할 |
|---|---|
| games/index.json, games/ | 등록·게임별 규칙/AI/화면·자산 슬롯 |
| sdk/core/runner.js, sdk/core/schema.js, sdk/core/compat.js, sdk/core/storage.js | 실행·저장 계약 |
| platform/src/app.js, platform/src/host.js, platform/src/netguest.js | 아카이브/호스트/게스트 |
| sdk/core/netplay.js, sdk/core/online-link.js, platform/src/netroom.js | 연결 계층 |
| sdk/src/card-kit.js, sdk/src/token-host.js, sdk/src/board-drag.js, sdk/src/dice-presenter.js | 공용 표현·입력 |
| sdk/core/theme-master.js, sdk/src/theme-host.js, sdk/src/number-kit.js, sdk/src/layout-host.js | 테마·숫자·선택형 레이아웃 |
| sdk/src/fx.js, sdk/src/fxscenes.js, sdk/core/sounds.json, sdk/core/dialogue.js, sdk/data/dialogue/ | 연출·음향·대사 |
| sdk/assets/, sdk/src/art.js, sdk/core/assets.js | 공용 및 개인 자산 |
| tests/, .github/workflows/, tools/build.mjs, precache.json, sw.js | 검사·배포·캐시 |
| tools/docs-policy.json, tools/docs-policy.mjs | MD 수·허용 목록·링크 자동 검사 |
| docs/ | [현행 인덱스](INDEX.md), [이력](HISTORY.md) |

[상세 구형 구조 지도](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/STRUCTURE-MAP.md)는 역사 기록이다. 실제 코드 및 현재 SDK 표준을 우선한다.
