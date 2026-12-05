# SPLENDOR COMPLETE — Stage 03 card/UI design
Status: responsive UI prototype validated in standalone Chromium; final artwork and game integration pending. Companion to Stage 02, added to existing design PR #123. Existing game files, IDs, AI, protocol and data unchanged.

## Decisions
- No per-card illustration for standard market. Render points, permanent bonus, color and shape-coded cost, level, module, effect, occupancy from game data. No baked text/numbers; legacy artwork remains stored.
- Base cards nominal 5:7, four per level. Full Orient market six per level: four base + two Orient, all 18 visible, compact tall information panels may use non-5:7 ratio; enlarged detail returns to 5:7. Split market alternative tested with toggle but not preferred because hiding six public cards adds navigation.
- Three separate level marks in addition to copper/silver/gold borders. Orient purple accent must coexist with visible level marks. Distinct shapes for all five gem colors, gold and copy. Points top left, bonus top right, costs bottom (base 3 columns, full 2 columns). Middle reserved for effects and stronghold occupancy. Keep details accessible by tap without confusing selection with actual purchase. Final integrated selection/confirmation semantics retain engine validation.
- Physical gem vs permanent card bonus clearly distinguished in player area; supply six tokens. Compact opponent panels, speech overlay independent of height. City replaces nobles; 5 nobles at four-player max. Show trading post powers and status in compact strip with detail, not giant boards. Bank, actions, own resources below market. No title header on actual game. Prototype mode controls are review-only.
- Deck controls in prototype are schematic; actual implementation MUST offer six individually selectable deck sources when Orient enabled, distinguish card family and remaining counts, and handle hidden reservation and reserve-choice.
- Base points 26 CSS px and costs 17 px (16 at short viewport). Full market points 24 px (20 at <=370 width) and costs 15 px (14 at <=370 width). Full compact height adapts to vertical room. Preserve color labels in accessible names and details; shapes as redundant visual cues. 44 px action targets in integrated design.
- Final art: restrained luxury gem/table aesthetic, not a giant empty decorative illustration. Use reusable gem art, frames, symbols, backs and texture only. Stage04 artwork order after user review. Reuse token and card SDK as compatible; no shared layout.
 
## Standalone prototype verification
Standalone HTML generated in chat runtime (not committed to repository). Sample data for visual test only, not official card dataset or a playable engine. Chromium Playwright with set_content, DPR1, CSS viewports. Checked three modes at each viewport, horizontal and vertical scroll dimensions equal viewport, expected market counts, no measured overflow >2 px within market card/cost/effect elements, open/close card detail, split toggle to 6 Orient cards. Earlier 360x740 full overflow fixed; white-card point contrast corrected.
| Viewport | Base width px | Full width px | Measured clipping | Page overflow |
|---|---:|---:|---|---|
| 360×740 | 84 | 54 | 0 | 0 |
| 390×844 | 91 | 59 | 0 | 0 |
| 412×892 | 97 | 63 | 0 | 0 |
| 480×960 | 114 | 74 | 0 | 0 |
| 1280×800 | 122 | 95 | 0 | 0 |
15 mode/viewport configurations checked. Real S25 Ultra browser chrome, actual archive shell, safe-area, expanded effects, opponent speech, animation, 5-cost/complex state fixtures, and final art require integration testing. Desktop prototype is portrait-like, not final desktop layout. No game/AI/network tests executed. Prototype HTML delivered separately in conversation; not deployed.

## Next stage
Stage 04 asset order: level frames, 5 gem bonus assets plus colorless/copy/gold markers, cost symbols, effect icon set, 6 deck backs, city/noble templates, 5 trading-post icons, 4 player stronghold colors, reusable background/cover as needed. Reuse existing asset IDs where possible and add new IDs only through approved manifest. Design canonical 5:7 frame; compact renderer must not stretch ornate borders or obscure costs. No manual illustration of 120 cards. Confirm exact data/extra noble and combined-rule ambiguities from Stage02 before release.