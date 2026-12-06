# 테마·UI·레이아웃 통합 표준

테마는 표현만 소유. 게임별 네이티브 UI 기본, 공용 레이아웃 강제 금지. `core/theme-spec.js`, `core/theme-engine.js`, `src/theme-host.js`, `src/ui-kit.js`, `src/theme-v3-flip7-host.js` 실제 활성화 조건 확인. 선택/OFF, 기존 사용자 자산, 의미색, 원본 비율·좌표·영구 ID 보존. 한 역할에 중복 paint 금지. V3는 검증된 대상만. 숫자는 [NUMBER-KIT](NUMBER-KIT.md) 및 [SDK](SDK-1.0-DEVELOPMENT.md) 최신 사용자 정책 우선.

S25 Ultra 실제 CSS viewport, 모바일 세로 전체화면, 불필요 제목 제거, 일반 화면 문서 스크롤 최소화, 국소 스크롤/줌/팝업 예외. 말풍선은 비차단 오버레이로 배치 밀림 금지. PC/태블릿 빈 공간 최소화. 공용 배경은 [INDEX](INDEX.md#공용-배경) 참조.

## 선택형 레이아웃 런타임 계약
2026-12-05 (KST). Source: isolated review branch layout-review-v1; production integration branch layout-sdk-v1.
## Runtime
- core/layout-geometry.js, core/layout-panel-plan.js, src/layout-viewport.js, src/layout-engine.js, src/layout-presets.js, src/layout-zones.js, src/layout-panels.js, src/layout-policy.js, src/layout-game-adapters.js and scoped CSS.
- src/layout-host.js: attachArchiveLayout({entry,host,menuMount,network,onError}); returns policy/getSnapshot/refresh/dispose or null. ctx.layout is presentation-only. Host attaches after successful game mount; disposes on exit/result. Existing guest and network host retain original UI pending network-specific verification.
- All games default to their original layout. The 11 previously reviewed local IDs offer an explicitly optional experimental layout for the current play session only ("실험 배치 (선택)" / "원래 화면 복귀"). Legacy persisted enable flags are ignored. A new game always starts native. "화면 설정" controls density, orientation recommendation, optional panels and fullscreen. Failure returns to native presentation. Unknown/retired/remaining 21 active games preserve original layout. No forced orientation.
- Direct: patchwork, flash-point, azul, uno, ticket-to-ride, splendor, project-l, six-nimmt, kingdomino. Shell only: maquis, mint-delivery; iframe sandbox unchanged. Existing card/dice/character/map/drag renderers own internals. No game data, AI, rules, network protocol, save schema or art changes.
- Public APIs: createLayout, registerZone, updateZone, getZoneRect (client CSS px), subscribe, getSnapshot, setPreferences, setPanelState, refresh, dispose; createZoneLayouts, planHand, planOpponentSeats, placeDialogue; resolveLayoutPreset; createLayoutPreferences; createLayoutMenu.
- Offline precache includes runtime files. Test fixtures and duplicate games from prior branches not imported. Only tests/layout-sdk.browser.py and branch-limited CI workflow accompany production intake.

## 설계·검증 이력 (현행 지시 아님)
- [THEME-ENGINE-V2](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/THEME-ENGINE-V2.md)
- [THEME-ENGINE-HOST-INTAKE](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/THEME-ENGINE-HOST-INTAKE.md)
- [THEME-ENGINE-PAINT-OWNERSHIP](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/THEME-ENGINE-PAINT-OWNERSHIP.md)
- [UI-KIT-SPEC](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/UI-KIT-SPEC.md)
- [UI-UPGRADE](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/UI-UPGRADE.md)
- [LAYOUT-ENGINE-SPEC](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/LAYOUT-ENGINE-SPEC.md)
- [LAYOUT-SDK](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/LAYOUT-SDK.md)
