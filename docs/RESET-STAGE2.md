# Operation Reset — stage 2, 2026-12-04

Baseline: f3023b3707c17a92f549cf77a14dbcc1a240b7dd. Existing open PRs #33, #27, #24, #20, #19 diverge from main by 60, 158, 291, 340, 343 commits respectively. Do not bulk merge or close without checking unique changes and ongoing jobs.

## First stabilization batch
- Host/guest: release UI kit, number atlas and motion on exit, mount failure, and guest reconnect. No game-state, AI, compatibility or transport changes.
- UI kit: explicitly release owned modal/shadow/root scopes; cleanup is idempotent; closing a modal preserves its original callback, teardown does not trigger gameplay callbacks.
- Dice: reduced motion directly displays authoritative result; slow rendering settles after configured duration + 0.5 s; draw errors reject without retaining active lock; cancellation always resolves; no-dice fallback restored.
- PWA: cache identifier changed; file list unchanged. Native build hash regeneration required before main merge.

## Verification
Six targeted tests executed against actual module bodies in V8 (ESM imports adapted, mocked DOM/requestAnimationFrame/drawing): 6/6. Syntax checked for four JS changes. Native Node, real browser/phone, full integration suite and live multiplayer not run. Do not claim deployment or frame-rate improvement before tests. No game files, rules, asset IDs or player data modified.

## Remaining gates
1. Compare unique changes in stale PRs; preserve ongoing work.
2. Browser UI regression: No Thanks fixed-seat CSS (already present), Patchwork avatar, Splendor legacy skin collision; AUTO/OFF/asset fallback at 390px and desktop.
3. Number atlas: game-by-game HUD, text fallback, signed values and popup consistency.
4. Dice: actual Qwixx six-die frame pacing, background/return, Flash Point, low-power phone.
5. Character/FX/SFX: timers, portraits, dialogue and transitions; preserve existing profiles and records.
6. Multiplayer: current main, 2/3/4 human seats, concurrent reconnect, hidden information, real external network.
7. Full regression and cache build on reconciled main before release.

## Follow-up: automatic typography and legacy settings
- All 32 active games use 10 profile groups, existing number theme mapping reused; Ticket to Ride vintage. Readable Korean body and thematic headings; no new font files or external requests. Fonts depend on device or existing webfont CSS.
- Existing per-game uploaded settings > theme > common > automatic; album independent. Original mode opt-out. One scope preview; no eager loading of full font library. Backup includes settings-only font preferences.
- Legacy skin control collapsed under advanced; no user data deleted. UI LAB is the primary shared UI tool.
- Six font tests passed in V8 (actual module bodies with mock FontFace/DOM); syntax checks passed. Native/browser/phone and full suite still pending. No main merge.

## Sound and regression follow-up
- Pin common decoded audio and cache at most three game scopes; share concurrent decode and invalidate stale results. Stored sound assets are untouched. Playback start failure releases active counter and voice ducking; pending voice timer cancelled on completion.
- Preserve settings-only font preferences in common asset export as well as image backup. Update old browser selectors for scope-based font/advanced skin UI. Legacy skin browser scenario explicitly opts out of shared UI to test old skins; old UI unit expectations now reflect the already shipped CLASSIC AUTO policy, and migrated skin isolation has a separate assertion.
- Four sound scope cache tests and four focused UI policy/scope tests passed in V8 using actual code (mock DOM); browser tests adapted, not executed. Native full regression and device performance remain release gates.

## Character and FX lifetime follow-up
- Explicit FX owner disposal on host/guest leave and mount failure; reusable scope per node; owned layers, locks, particles, timers and material listeners cleaned. No detached scope creates body overlays. Hitstop pauses only animations tracked by its owner. Skip clears owned locks and waits. Pending animation work cannot restart after disposal; voice stopped for its game only. Existing card/game logic unchanged.
- Avatar fallback for unknown character and preserve existing portrait DOM element, CSS class, and size on takeover/reconnect. Shared read time, optional reading speed, unchanged default. No blanket character frame resize or dialogue content change before game-specific checks.
- Low/standard/high motion presets explicitly chosen, sound/haptic settings preserved. Existing settings unchanged until selection.
- Six focused lifecycle/preset/reading tests passed in V8 with mock DOM; syntax checked. Visual, actual WebGL/audio, network and whole browser regression remain pending. No main merge.

## 2-7 option consolidation
- Preserve previous four tab keys and all existing manual settings/asset IDs; labels now play/home/design/assets-backup. Overview links to design and assets. Shared UI and number mode now have a common scope selector, with global and per-game overrides. Number text-only preference applies only to Number Kit clients; existing individual art rendering is unchanged. Ticket to Ride aligns with vintage.
- Asset inventory counts stored known slots, groups and covers; filters by cover/group/search. Missing optional art is not an error. Asset import promoted in data tab; per-game audio list folded. Existing backup, art and UI LAB actions preserved.
- Theme BGM is explicitly assigned from installed existing main tracks; precedence game own > selected theme > common. No duplication, no automatic music assignment, no theme fallback for SEALED or special/win/lose tracks. Only local device prefs; no new media. Actual playback is not yet verified.
- Six focused tests passed in V8 using actual module code with mocked storage/renderer, syntax checked. No browser run, native suite or main merge. New settings currently device-local; portability is a follow-up. Precache includes two new modules; final hash must be rebuilt before release.

## 2-8 multiplayer core
- Isolate seat projection failures without falling back to full state; preserve healthy peer delivery. Freeze first end result and prevent late state/note publication. Ignore lost-session messages, prevent sync on lost sessions, clean up listeners/tokens on close, and isolate transport close failures. One accepted move handled once; reject moves before initial state. Host/guest mount failures release session and FX resources. No changes to protocol version, server or game modules.
- Six focused netplay tests passed in V8 against actual client modules (queueMicrotask adapted to Promise). Existing online integration: not verified in this run. Real server/browser/device tests not performed. Per-game view/engine regression remains separate.
