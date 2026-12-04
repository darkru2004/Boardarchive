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

### Follow-up verification (same game module versions)
- All 16 registered network game modules completed 3 seeded legal-move games each (48 total, 7499 moves, 29908 seat-specific view checks). Four seats except Patchwork (two). Default/base game options only; no browser mount or actual human interaction. Selected hidden-information assertions used existing four-player test patterns plus TTR own/opponent hand and ticket checks. This is not exhaustive privacy certification or a test of every map/expansion.
- Existing online integration test rerun successfully against actual netplay/online-link source with mocked relay and V8 adapters for queueMicrotask, URL subset and UTF-8 byte count. Earlier unverified result was caused by missing runtime APIs, not a demonstrated browser defect. Native Node, WebRTC, actual Cloudflare and real-device regression still pending.

| Game | Completed | Moves | Seat views |
|---|---:|---:|---:|
| nothanks | 3 | 140 | 572 |
| kingdomino | 3 | 288 | 1164 |
| splendor | 3 | 613 | 2464 |
| exploding-kittens | 3 | 445 | 1792 |
| uno | 3 | 732 | 2940 |
| the-game | 3 | 60 | 252 |
| sushigo | 3 | 288 | 1164 |
| flip7 | 3 | 1089 | 4368 |
| skyjo | 3 | 675 | 2712 |
| lama | 3 | 82 | 340 |
| six-nimmt | 3 | 969 | 3888 |
| point-salad | 3 | 258 | 1044 |
| qwixx | 3 | 444 | 1788 |
| patchwork | 3 | 137 | 280 |
| azul | 3 | 438 | 1764 |
| ticket-to-ride | 3 | 841 | 3376 |

## 2-9 integration follow-up (not release approval)
- Modal close is idempotent; disposed UI kits cannot attach new shadow scopes. Full data wipe invalidates decoded audio and FontFace cache, reloads UI/number settings; backup restore refreshes current settings and album typography. Route navigation now invokes game cleanup instead of just replacing its DOM; pending font loads cannot mount an exited game. Result display suppressed if host leaves while saving. Two focused integration tests passed in V8 (mock DOM/storage). Native/browser regression remains required.

### Native regression preparation
- Existing number-kit and number-bind tests now import the actual module graph, rather than a data URL that cannot resolve the new relative policy import. Verify explicit theme coverage against active game registry, not an obsolete fixed count of 31. No test assertions removed for rendering or motion. Build manifest emitted in CI even if a test fails; its generation is independent of release approval.

## 2-9 CI repair iteration
- Native run 47270335415: 123/128 passing, 5 failed files. Browser test stopped before playing No Thanks because it waited for obsolete .g-nt selectors; no gameplay failure established. Native build generated cb1ff7bcc1, 127 files.
- Append 168 permanent ID additions using existing mergeIds; missing/shrunk 0. Preserve all prior IDs. Reconcile Flip7 module net metadata with existing registry and replace undefined event target with null, preserving game rules and old save compatibility.
- Correct offline manifest list from actual CI output; final content hash must be regenerated after source changes. Manifest test uses same on-demand assets/ui exclusion as builder; still checks exact listed files and all game modules. Query strings stripped for existence check.
- Four named independent engines (Orchard/Grove/Forage/Mint) have mount interfaces, not the shared turn-runner. Verify their actual interface; harvest dedicated rule tests remain mandatory. Add separate browser smoke for all four. Mint lacks dedicated pure engine tests; full game/record validation remains stage 3/11.
- Update No Thanks browser selectors, current version from registry, use actual score hint, verify nonempty speech and dialogue log. Print actual page errors if first record missing. No change to No Thanks gameplay.
- Full native and browser rerun required. Main remains untouched; no merge yet.

### Second browser iteration
- Run 47276234954 browser: first No Thanks game and record completed; independent-engine smoke passed all 4. Legacy harness stopped at missing /tmp PNG; outdated achievement 2.0 DOM and hard-coded roster 17 vs actual 20. Generate self-contained valid PNG fixtures, select achieved filter for first-game, verify all registry achievement IDs/group count, exact roster IDs and locate installed TTF. No production code change in this iteration; latest native job not yet complete. Continue actual browser failures, do not claim green.

### Third repair iteration (run 47276544353)
- Node 127/128; only bohnanza mount-only contract failed. Lift its unchanged rules factory out of mount, reuse it in UI; add actual independent rules tests (12 seeded complete games, 4321 actions, replay, trades, card conservation, JSON, private views verified in V8). Browser smoke extended to Bohnanza.
- Browser reached Sprawlopolis, then stopped; prior independent smoke 4/4 passed. Found actual event-routing defect: root data-view attribute matched closest('[data-view]') for every click; restrict to view buttons. Save selected mode at begin. Browser drag test uses current visible preview selector and zero mouse lift; retains real pointer gesture, cancellation, resume and complete games. Current registry supplies recorded versions.
- Kingdomino portrait board height cap 414px/48dvh; SVG height bounded. Splendor compact portrait spacing/card sizing without removing content. These UI fixes require actual browser verification and do not certify all phone sizes or device performance.
- Full native and browser CI rerun mandatory; final build hash pending. No main merge.

### Sharded regression (run 47279910858)
- Browser stopped at Kingdomino: highlighted tile raw mouse coordinates could be outside viewport, place stayed disabled. Test now resolves the exact interactive SVG rect for highlighted cell and uses Playwright click (scroll and hit-testing); assert place enabled. No rule changes. Bohnanza smoke invalid unquoted numeric CSS attribute fixed.
- Split all legacy browser assertions into independent fresh-context shards: base, nothanks, loveletter, kingdomino, splendor, regicide, sprawlopolis, records, home. Matrix fail-fast disabled, independent-engine shard separate. One shard failure no longer hides downstream failures. Full default local execution still runs every shard. All existing assertions retained (except mechanical input selector changes); final JS error check retained. No runtime code touched in this revision.
- CI run uses ten parallel browser jobs and one native job; no merge until current head results reviewed. Failed screenshots retained 3 days. Physical devices still pending.

### Sixth run result and seventh repair
- Run 47282108277: independent, loveletter, regicide, records succeeded; Sprawlopolis 8/8 functional checks, Splendor 10/10, No Thanks 12/12, base 31/31, each failed final console 404 check; kingdomino blocked on animated moving draft tile stable-click check; home 13/17 (collapsed resume and skin panels, font test synchronization). Unit still running when inspected.
- Keep all checks. Kingdomino gameplay test emulates reduced motion (actual click and hit testing retained); No Thanks FX real-speed unchanged. Open native details if closed and verify it opened; wait exact persisted game/album font IDs and old file input detached. Capture HTTP error URLs and console source locations on every browser page. Do not suppress 404 or page errors. No production code modified in this iteration.

### Seventh run / eighth repair
- Run 47283921050: all functional browser assertions passed except home valid resume fixture (No Thanks compatVersion 2, old fixture omitted compatibility and therefore correctly treated as 1). Use registry compat in valid fixture; keep incompatibility test. Kingdomino 9/9, Splendor 10/10, Sprawlopolis 8/8, No Thanks 12/12, base 31/31, home 15/16 before console check. Independent/retired/records shards pass.
- HTTP diagnostics identify actual production bug: stylesheet resolves relative custom-property image URLs to /src/assets/ui/..., absent on disk. Resolve built-in UI asset URLs absolutely relative to module for CSS, preload, and iframe; GitHub Pages subpath preserved. Add focused regression. No rules/save schema changes. All 404 checks retained; actual loaded-art browser regression mandatory.

### Run 8 / QA adapter repair
- Run 47284659115: all 10 browser shards passed; unit 129/130, sole failure ai-special.test.mjs ReferenceError createBohnanzaRules after the earlier extraction. Fix tools/ai-special.mjs to inject the real imported rules factory into the existing trusted-source negotiation QA adapter. No game source or runtime rules changed. Focused V8 negotiation AI: 6 full games (including deterministic repeats), 3874 steps, all complete; performance.now instrumentation shim only. Native Node rerun remains required.
- Commit exact generated production manifest c628c4e0d0 from successful build step, 127 files plus './'. Tools/tests/docs/precache excluded from build fingerprint. Main merge still subject to latest checks and main comparison.

## Final CI and merge checkpoint
- Run 47287370549: 10/11 jobs succeeded. Home failed four backup/art tests due to unstable or detached settings tabs. The route-generation guard in src/app.js prevents stale asynchronous renders from replacing the latest route. Run 47291887283 on 912a701 passed all 11 jobs, home 17/17; generated manifest 05ebd45b1e (127 files).
- PR #42 merged as c3a786d at 17:17 KST on 2026-12-04. Pages deploy run 47296219157 passed build, report and deploy. Main additionally contains theme files; rebuild manifest on current head rather than applying the earlier artifact. Actual installed-app cache update and device/network verification remain pending.
