# Stage 05 — 표준 레이아웃 프리셋 8종
2026-12-04 | layout-engine-v1 | 독립 개발, main/기존 게임/호스트 미수정.

## 구현
src/layout-presets.js exports LAYOUT_PRESETS, LAYOUT_MODES, resolveLayoutPreset(id,mode,override), applyPresetZones(id,mode,zones).
| preset | primary | main ratio (기본 가로) | companion growth |
|---|---|---:|---|
| board | board | .70 | actions |
| workbench | board | .57 | market |
| market | market | .65 | board |
| hand | hand | .69 | opponents |
| social | opponents | .59 | board |
| puzzle | board | .74 | hand |
| battle | board | .64 | actions |
| dice | board | .67 | actions |

7개 모드에 대해 각각 resolve. 좁은 세로는 stack, 짧은 가로는 하단 영역을 줄이고 측면으로 전환, 태블릿 세로는 최소 폭을 충족하면 split, 대형 desktop은 주 작업 영역 비율 확대. 실제 구역은 등록된 것만 배치한다. 필수/접힘 정책은 게임 선언을 따른다. 프리셋은 priority 및 최소 폭/높이 기본값만 보충하고 명시적 수치나 상한을 우선한다. 사용자 환경과 최소 제약으로 인해 profile은 fallback할 수 있다.

createLayout({root,viewportRoot,preset:'workbench',zones:{board:{required:true},market:{required:true},actions:{required:true}}}) 후 실제 직접 자식 DOM을 registerZone한다. 매 viewport commit마다 effective profile 및 기본값 재계산. mode별 defaults가 누적되어 기존 명시 값을 덮어쓰지 않는다. profile override는 선택 사항. 현재는 고정 geometry profile이며 사용자 프리셋 전환 UI는 후속 단계.
core/layout-panel-plan.js: profile mainRatio, forceStack, allowPortraitSplit, growSide 지원. src/layout-engine.js: 런타임 profile 연결.

## 검증
실제 저장소에서 읽은 Stage04 planner 본문과 Stage05 변경 본문을 JavaScript로 실행해 검사: 56 profile×mode 조합, 1103 assertions. Stage04 planner regression 208 assertions. 모의 DOM/viewport runtime integration 15 assertions (회전, 동일 노드, 업데이트, 이벤트, 복원). Node 실행 명령: node tests/layout-presets.test.mjs; node tests/layout-panels.test.mjs; node tests/layout-preset-integration.test.mjs. 실제 브라우저/실기 테스트와 게임 통합은 미실행. 프리셋의 실물 UI 가독성과 상호작용은 LAB 이후 평가.
Stage06: hand/opponents zone 내부 배치, 좌석 1~10인, anchor, card/character engine 연결 계약. 기존 게임/host/main 병합 금지.
