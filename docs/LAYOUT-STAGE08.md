# Stage 08 — LAYOUT LAB
2026-12-04 | layout-engine-v1 | main and existing game/host files untouched.

## 실행
- labs/layout-lab.html: modular real-engine fixture. From repo root: python3 -m http.server 8000; open http://localhost:8000/labs/layout-lab.html.
- labs/layout-lab-offline.html: portable single HTML containing the same module bodies and CSS; download raw file and open in a browser. No external assets/network needed. Storage availability depends on browser/file origin. Regenerate after module changes: node tools/build-layout-lab.mjs.
- The preview is scaled visually only; virtual layout viewport remains the selected CSS dimensions. Hand/seat planners use actual fixture element client sizes, bubble anchor converts from scaled screen coordinates. Real device/browser viewport behavior is separate, not proven by this virtual preview.
- Ten device presets, manual dimensions, rotation, pointer mode, eight layout presets, 1–10 seats, 0–50 hand cards, four card ratios, overlap, mock turns/board selection, bubble, actual menu and storage adapter, fullscreen browser request. Preset switch/reset intentionally remounts mock fixture; rotation does not. No original game rules or art.
- Diagnostics: geometry bounds, required zones, overlap, registered DOM hidden states and root horizontal overflow; scroll fallback is not an automatic fault. Geometry matrix 80/80 pass, 11 need vertical page scroll. 96 new JS assertions (matrix, viewport and diagnostic checks). Earlier 4527 assertions were executed in Stage07; total 4623 unique assertions across stages. Browser tests written but not executed: container has Chromium but cannot resolve github.com to fetch actual branch modules. Do not claim browser/physical device acceptance.
- Test: node tests/layout-lab.test.mjs; python3 tests/layout-lab.browser.py. Full visual checks, native fullscreen, real mobile and game integration remain open.
- Stage09: copy pilot game(s) into isolated adapters/fixtures; do not alter original code without integration approval. Pilot selection Patchwork, Flash Point, Azul, UNO. Compare latest main at intake. No main merge, deploy, SDK host hookup in Stage08.
