> **과거 설계 계약:** 현재 적용은 [LAYOUT-SDK.md](LAYOUT-SDK.md) 및 [SDK](SDK-1.0-DEVELOPMENT.md) 우선. 공용 배치 강제 적용 금지.

# LAYOUT ENGINE 1.0 — 공용 규격 (Stage 02)
2026-12-04 | Stage 02 설계 확정, 구현 전 | 근거: [당시 조사](https://github.com/darkru2004/Boardarchive/blob/c3fd1f49638778ded32c5d638ef99c8d64eee2dd/docs/LAYOUT-AUDIT-20261204.md), AI-GAME-RULES.md, src/host.js (7172030d613d85f7b8b3f48f532d41a176777fdb), src/style.css.
이 문서는 구현 계약이며 런타임이 이미 제공된다는 뜻이 아니다. 다른 마스터의 개발 브랜치와 총괄 SDK 통합 시 충돌 여부를 확인한다. 기존 32개 게임과 호스트는 현 단계에서 수정하지 않는다.

## 1. 모듈 구조
- core/layout-geometry.js: 순수 함수, 뷰포트 분류·패널 제약 및 계산. DOM/저장/게임 규칙 의존 금지.
- src/layout-viewport.js: root/실사용 영역 관찰, 방향, 입력, safe area, fullscreen/visualViewport.
- src/layout-engine.js: 수명주기 및 등록/재배치.
- src/layout-presets.js: 순수 프리셋 8종.
- src/layout-zones.js: 손패·좌석 영역 배치.
- src/layout-panels.js: 접이식 메뉴/패널 및 전체화면 어댑터.
- src/layout-engine.css: root에만 스코프된 배치. 다른 테마와 독립.
- src/layout-lab.js: 독립 테스트 LAB.
- tests/layout-*.test.mjs 및 tests/layout-*.browser.py: 단계별 테스트.
- 호스트 연결은 SDK 총괄 통합 단계에서. 그 전 standalone import로 검증 가능하게 한다.

## 2. 뷰포트 계약
단위는 CSS px. devicePixelRatio 또는 UA로 기기명을 단정하지 않는다. 컨테이너 client rect와 visual viewport의 교차 영역, host chrome 및 safe-area를 중복 차감하지 않도록 실제 content rect를 사용한다. root가 내용 높이로 늘어나는 경우 host가 제공한 가용 높이를 우선; 스크롤 콘텐츠 높이를 viewport로 오인하지 않는다.
초기 분류 (유효 w/h > 0; landscape iff w>h, 정사각형은 portrait):
- portrait: w<380 compact-portrait, 380<=w<768 portrait, w>=768 tablet-portrait.
- landscape: h<560 또는 w<700 compact-landscape, 아니면 w<1440 tablet-landscape, 1440<=w<1920 desktop, w>=1920 desktop-wide. 이 ID는 배치 능력 이름이며 물리 기기 종류가 아님.
- fine pointer 및 w>=1024,h>=700이면 tablet-landscape 구간에서 desktop 사용 가능; w>=1920은 wide 유지. 짧은 높이 우선 조건은 override 불가.
- pointer: coarse|fine|none; hover 별도; 터치/마우스 혼용 가능. preferredOrientation은 추천만. 가로 강제/자동 회전 금지. orientation 실제 값은 장치/화면 상태 그대로.
- viewport snapshot: {width,height,orientation,mode,pointer,hover,fullscreen,safeArea:{top,right,bottom,left},revision}. readonly; 동일 값 변경은 revision 증가 금지. 보이는 영역 일시 0은 last valid 유지, 최초 0이면 준비 대기. SSR/DOM 없는 계산 가능.
- ResizeObserver, window resize, visualViewport resize/scroll, fullscreenchange 및 pointer media 변경을 필요한 경우 사용. rAF coalesce, 읽기/쓰기 분리, 반복 ResizeObserver loop 방지. dispose시 observer/listener/rAF 제거. keyboard/zoom 시 실사용 영역 재산정. 페이지 줌 비활성화 금지.

## 3. 공개 API v1 (구현 예정)
```js
import { createLayout } from './layout-engine.js';
const layout = createLayout({
  root, gameId: 'patchwork', preset: 'workbench',
  preferredOrientation: 'landscape',
  preferences, onPreferenceChange,
  zones: {
    board: { priority:100, required:true, minWidth:220, minHeight:220 },
    market: { priority:90, required:true, scroll:'auto' },
    actions: { priority:100, required:true },
    opponents: { priority:50, collapsible:true },
    log: { priority:20, collapsible:true }
  }
});
const unregister = layout.registerZone('board', boardEl);
const unsubscribe = layout.subscribe(event => { /* read new geometry after commit */ });
layout.setPreferences({density:'compact'});
layout.setPanelState('log','collapsed');
const snapshot = layout.getSnapshot();
layout.refresh();
layout.dispose();
```
- API: createLayout(options) -> instance; registerZone(id, element) -> idempotent unregister; updateZone(id, partialSpec); getSnapshot(); subscribe(fn) -> unsubscribe; setPreferences(partial); setPanelState(id,state); refresh(); dispose(). Return sync, no game remount. subscribe receives {type:'before-layout'|'after-layout',previous,current,reason}; before event permits drag cancel/FX coordinate invalidation; after event occurs once geometry committed, caller recalculates via DOM rect. No rules/state/move callback.
- Layout instance scoped root; duplicate zone ID with different node rejected explicitly, no global body mutation. attach actual child nodes or scoped wrappers; CSS order/grid only by default, no clone/move outside root. register existing DOM; unregister does not destroy game-owned element. Node replaced by game re-render: unregister then register. dispose idempotent, own attributes/classes/styles restored, registered nodes not destroyed. No layout after dispose. Listener exception isolated; no repeated synchronous layout from subscriber.
- Future host exposes optional ctx.layout through createLayout adapter; game may run with missing ctx.layout and retain existing CSS. Both launchGame and launchGuestGame create only after root is ready, disposePresentation and mount failure/reconnect/exit cleanup include layout. Actual host is unchanged in this stage.

## 4. Zone schema
Stable IDs: status, board, market, hand, opponents, inventory, actions, deck, objectives, log, dialogue, overlay. Optional extension IDs x-<game-id>-<name> (never collide). Required zone ID may be used by custom game.
ZoneSpec = {priority:0..100, required:boolean, collapsible:boolean, minWidth:number, minHeight:number, preferredWidth?:number, preferredHeight?:number, maxWidth?:number, maxHeight?:number, aspectRatio?:number, scroll:'auto'|'none'|'x'|'y', label?:string}. Missing numeric minima default 0; priority default 50; required false; collapsible false; scroll auto. Invalid nonfinite/negative or max<min reject during development, safe fallback + diagnostic in production. required means reachable and never auto-hidden or collapsed; cannot declare required+collapsible. Optional non-collapsible also never auto-hidden. Missing optional zones consume no space. Aspect ratio is for presentation bounds, never changes underlying card/tile or logical coordinates. Card design/original aspect remains owned by CARD ENGINE.
- Priority higher -> retain usable space first; deterministic tie = preset order then zone ID. If minima cannot all fit, change to compact/tab/stack layout; use local scroll or accessible tab/drawer with persistent essential actions; if still impossible use vertical page scroll rather than clipping or tiny text. Required zones cannot be removed by tab/panel collapse policy; game-specific deliberate tab navigation is opt-in and must keep actionable controls accessible.
- Panel state: expanded, collapsed, auto. Runtime effective state separate from stored preference. collapsed must leave labeled reopen control; focus restored and aria-expanded/controls set; no hidden interactive focus.
- Main page no unintended horizontal scroll. Interactive standalone buttons target >=44x44 CSS px where feasible; 24x24 minimum or equivalent spacing/accessibility, dense board cells can be smaller with zoom/alternate interaction. Do not scale entire game via transform. overlay uses existing modal and FX stacking ownership; no universal high z-index.
- Styling: data-ba-layout, data-ba-layout-mode, data-ba-zone and CSS vars --ba-layout-* scoped within root. Preserve data-ui-role,data-skin,theme vars and game CSS fallback. Prefer CSS Grid/Flex and min-width/min-height:0, local container queries where supported.

## 5. Presets
| ID | primary | default companion | portrait fallback |
|---|---|---|---|
| board | board | actions, inventory, objectives | board then compact commands |
| workbench | board | market, inventory, actions | stacked work area/opt-in panel switch |
| market | market | inventory, board, actions | compact market, own resources |
| hand | hand | deck, actions, opponents | opponents/piles/hand |
| social | opponents | dialogue, board, hand | seat strip, dialogue, hand |
| puzzle | board | objectives, hand, actions | board dominant |
| battle | board | hand, inventory, actions | target/status/hand |
| dice | board | actions, inventory | dice controls + scoresheet |
All may declare status/log/overlay etc. No missing zone placeholder. Each has seven mode profiles or explicit shared fallback. Layout is preference, not automatic rule. Per game can override template/minima/priority with opt-in validation.

## 6. Preferences and hand/seat contract
preferences = {density:'auto'|'compact'|'comfortable', panels:{[id]:'auto'|'expanded'|'collapsed'}, preferredOrientation?:'auto'|'portrait'|'landscape'}.
Priority: accessibility and required reachability > explicit user global or game override (game override wins for that game) > game recommendation > preset defaults. Actual mode always constrained by real viewport. No physical forced rotation; if incompatible show dismissible suggestion. Persistence injected via host adapter, versioned key proposed layout:v1:<gameId>, UI prefs only, not autosave/game state or art JSON. Stage 2 does not write settings keys.
Hand zone owns only usable rect, alignment, allowed overlap/scroll container space; CARD ENGINE owns card ratios, content, selection, drag. Never infer concealed hand data from state. Active/hover card must remain reachable and focusable.
Opponent zone takes stable seat IDs (1–10 total players, local seat explicit), public view data only. Seat order stable per game. Current turn highlight cannot change seat geometry. Character engine owns avatars/dialogue; anchor rect provided without modifying avatar. Bubble overlay placement may request space but cannot expand seats on every utterance.

## 7. Engine boundaries
MAP: container rect and after-layout refresh; map transforms remain map-owned.
DRAG: before-layout cancel active gesture safely (restore original preview, no move), after-layout recompute hit rects; never send gameplay move during layout.
CARD: hand/market rect, no card render or deck logic.
CHARACTER: seats and anchor rect, no character AI/dialogue generation.
DICE/TOKEN/NUMBERS: zone bounds only; animation, symbols, values unchanged.
UI/THEME: geometry and spacing only; skin/font/style unchanged. FX: before invalidates stale coordinates, after provides fresh DOM targets; no scene replay.
NETWORK: no transport, state or hidden information; resize is local presentation only. Host and guest independently choose mode.
Fullscreen: user gesture only, capability detection, promise rejection handled; actual fullscreenchange is truth; existing host controls remain until integration. PWA/browser unsupported -> normal layout and no false success. Mint Delivery sandbox iframe remains separate adapter; do not weaken sandbox or inspect cross-origin DOM.

## 8. Verification / rollout
Test matrix CSS viewport 360x640,390x844,430x932,640x360,844x390,800x1280,1280x800,1920x1080,2560x1440,3840x2160; boundary ±1 for classifiers, input hybrid, zero rect, keyboard, orientation/FS changes, dispose twice, multiple roots, missing/invalid zones, impossible minima, focus/scroll, all 1..10 seat counts. Verify rule-state hash, pending selection and game instance unchanged after resize; only transient drag may be cancelled. Test host and guest, hidden hand, reconnect, mount fail, old games with no ctx.layout. Real browser and mobile checks reported separately.
Pilot: Patchwork -> Flash Point -> Azul -> UNO; A cohort then others as approved. No runtime integration, game files, version changes, precache regeneration or deployment in Stage 02. Stage 03 implements viewport classification/measurement plus pure and browser tests; no host integration until total system intake.
