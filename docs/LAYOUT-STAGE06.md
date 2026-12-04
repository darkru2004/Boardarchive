# Stage 06 — HAND & CHARACTER ZONE
2026-12-04 | layout-engine-v1 | 독립 개발, 원본 게임/host/main 미수정.

## 공개 API
src/layout-zones.js exports planHand, revealHandCard, planOpponentSeats, placeDialogue, createZoneLayouts.
src/layout-engine.js adds getZoneRect(id): live content-box rect in client CSS pixels; null before layout, hidden, collapsed, detached, disposed, zero size. Excludes padding/border/scrollbar. Dedicated untransformed layout root required.

```js
import {createZoneLayouts,revealHandCard} from './layout-zones.js';
const zones = createZoneLayouts({layout});
const hand = zones.hand({count:visibleHandCount,aspectRatio:5/7});
const opponents = zones.opponents({seats:publicSeatIds,localSeat:mySeatId});
const anchor = zones.seatAnchor(opponents,speakerId,{scrollLeft:0,scrollTop:0});
const bubble = anchor && zones.dialogue({bounds:overlayClientBounds,anchor,width:180,height:80});
const off = zones.subscribe(() => { /* repaint geometry only after layout */ });
```
- Hand: input only count and visual aspect ratio (default width/height 5/7); accepts arbitrary positive ratio. Defaults min card width 48px, max 140px, exposed strip 28px, gap 6px. Card order unchanged. Overlap optional, local scroll if constraints cannot fit. revealHandCard returns scroll offsets to bring target rect into view; card renderer owns focus, selected-card elevation, keyboard, pointer and actual scroll/DOM updates. Empty hand valid. Card count max 1000 is geometry guard, not game rule.
- Opponents: ordered unique public seat IDs, 1–10 total, local seat explicit. Local seat excluded by default. Fixed geometry independent of turn, score, avatar, dialogue; min 84x48, max 200x120 CSS px defaults. Grid adapts; local horizontal or vertical scrolling if insufficient space. IDs/order never inferred from game state. Solo no opponents. Existing public seat order passed by game. Renderer owns avatar/turn indicator/scrolling; no AI or hidden data.
- Dialogue: four candidate sides, clamps to supplied overlay client bounds, prefers non-overlap with anchor. Long content height constrained with scroll flag. Visible anchor is clipped to opponents scrollport; offscreen seat returns null. Overlay renderer must requery on scroll, resize, or actual avatar anchor change; no seat relayout on dialogue. Coordinates are client CSS px, convert to overlay local coordinates as necessary. The caller provides overlay bounds respecting safe area and existing modal/FX ownership. Simultaneous multi-bubble collision management is not implemented. For actual avatar rather than seat anchor, character renderer can pass its measured rect.
- Adapter does not create or mutate card/seat DOM, draw avatars, change game state, read secrets, or send network messages. It exposes geometry and events to CARD/CHARACTER/DRAG/FX. Actual game renderer hookup is deferred to pilot and SDK integration, not performed here.
- Defaults and max count are implementation choices; visual sizing subject to LAB validation. For readable full card on selection, CARD ENGINE must elevate/expand it and use reveal offsets; overlap alone cannot expose the entire face.

## Verification
Executed exact branch JavaScript function bodies and test bodies in JS isolate (ES import/export wrappers removed, no real browser). Stage06 3102 geometry assertions + 8 mock-DOM integration assertions. Regression: viewport 53, panel 208, preset 1103, preset integration 15, total 4489 assertions. Tests saved: tests/layout-zones.test.mjs, tests/layout-zone-integration.test.mjs. Node commands: node tests/layout-zones.test.mjs; node tests/layout-zone-integration.test.mjs. Actual browser/mobile, game rendering, cross-engine integration pending. Stage07 panel/menu controls and fullscreen/preferences adapter; retain branch isolation.
