# Stage 04 — PANEL ENGINE
Branch layout-engine-v1; original main/game/host files untouched.
- core/layout-panel-plan.js: validated zone constraints; deterministic stack/split tracks; explicit collapse and low-priority auto collapse; required zones retained, impossible heights permit page scrolling; overlay geometry left to existing owner.
- src/layout-engine.js: createLayout opt-in, registration, revision events, preferences, accessible reopen, focus restoration, disposal. Root must be a dedicated grid containing registered direct children (non-grid overlays must be positioned separately). Use stable host-owned viewportRoot or injected viewport; keep the viewport sized independently of content to avoid resize feedback. Root is expected to already be within host safe-area bounds. Existing HOST is not integrated.
- src/layout-engine.css: optional scoped styles; no automatic global injection.
- Generic fallback profile only; Stage 05 will define and wire the eight presets. Stage 07 will add expanded-state collapse/menu controls, and full host safe-area integration remains pending.
- Planner tests: 208 assertions executed on identical function bodies in JavaScript; browser test source added but not executed in this environment. No claim of real-device/DOM compatibility yet.
- Run: node tests/layout-panels.test.mjs ; python3 tests/layout-panels.browser.py
- Scope: no game rule, AI, network, art, storage, or existing file changes. No merge/deploy.
