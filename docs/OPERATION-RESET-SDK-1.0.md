# OPERATION RESET & BOARD ARCHIVE SDK 1.0
Updated 2026-12-04. This is the integrated master plan, not a release certificate.

## Authority and safety
- Single integration lead for cleanup and SDK. Specialist rooms build and verify independently; no main modifications/merge without integration review.
- Preserve PR #42, permanent IDs, existing game rules, save data, and installed user art. SEALED completed cases remain unchanged. No new game intake until stage 15; already-running projects are kept isolated.
- Do not repeat whole-source census. Track deltas and distinguish static references, engine simulation, browser execution, physical devices, and live multi-device validation.
- Scope per-game adapters, lifecycle cleanup, bounded caches, reduced motion, mobile responsiveness, low-spec fallback, version compatibility and testability are mandatory.

## Baseline
35 registered, 32 active; 32 UI traces, 25 FX scene references, 16 multiplayer registrations, 5 number motion references, 5 dice presentations. Static results from the two lead rooms, not runtime quality ratings. Prior engine check: 48/48 games across 16 network titles, 7499 legal moves, 29908 seat view checks. Simulated relay is not production networking.

## Stages and gates
1. Combine existing census (baseline recorded).
2. Stabilize existing common systems (current; draft PR #42, CI not green).
3. Critical runtime/save/progression defects; prioritize reproducible errors; protect SEALED scenarios.
4. Generic map/board viewport (map specialist prototype, independent until accepted).
5. Input/drag system.
6. Card system.
7. Token/miniature system.
8. Responsive layout and unified themes.
9. Action guide/accessibility/convenience.
10. Integrate common systems selectively across existing games.
11. Per-game comprehensive verification.
12. Archive home/settings.
13. Performance/regression/multiplayer verification.
14. SDK 1.0 API/asset/implementation/checklist MD and release gate.
15. Resume mass production (solo/puzzle and grade-2 family titles first).

## Immediate handoff
- Repository darkru2004/Boardarchive; integration branch maintenance/reset-stage2-presentation; PR #42 remains draft. Main last observed 4222f324; inspect current head/diff before merge. Do not overwrite independent work.
- Original CI 47270335415: 123/128 native pass; 5 failing files; browser stale No Thanks selectors. Fixes in ea3d8bb: append-only 168 IDs, Flip7 null event target/metadata, offline manifest list from native build, named independent engine contract + dedicated browser smoke, current No Thanks selectors.
- CI 47276234954: browser completed failure after first No Thanks game/record; independent Orchard/Grove/Forage/Mint smoke PASS 4/4. Legacy browser stopped at absent /tmp image and old achievement/roster assertions. Native still running when checked. Next revision generates PNG fixtures and validates current achievement groups/roster, no production code changes in that revision.
- Remaining: inspect latest CI jobs/logs (do not assume success), repair actual failures without disabling checks, regenerate final precache from CI (after all runtime changes), verify exact current head, merge only when appropriate; then stage 3. Physical/live-server validation pending.
- Status log: docs/RESET-STAGE2.md. Keep permanent IDs append-only, save schema stable; separate full engine and independent-engine tests. No claim of exhaustive play from mount smoke.
- Completion notifications via existing task; task reports CI only, does not patch or merge.

## Latest checkpoint
CI 47276544353: unit 127/128, browser failed at Sprawlopolis, independent smoke 4/4. Third repair: actual Bohnanza rule factory and dedicated rule tests, Sprawlopolis click routing/mode save, compact Kingdomino/Splendor portrait CSS, modern browser selectors and registry versions. Rerun full checks; no merge until verified. Native/physical distinction maintained.

## Sharded CI checkpoint
Run 47279910858 stopped at Kingdomino disabled place after raw coordinate click; Bohnanza smoke invalid CSS numeric selector. Browser regression now split into ten parallel independent groups; preserve every test and use per-game results, not one early-aborting monolith. No main merge yet. Independent SDK design and specialist isolated branches may continue while CI runs; do not integrate into main until stage 2 gate.

## Run 6 checkpoint
Independent 5/5, retired game smoke and records shards pass. Splendor and Sprawlopolis functional checks pass; unresolved common console 404 and Kingdomino/home test harness failures remain. Follow latest CI; no main merge yet.

## Run 7 checkpoint
All functional browser tests except valid-resume fixture pass. Root cause of remaining HTTP errors: relative CSS URLs resolved under src instead of assets. Eighth repair fixes absolute built-in asset paths and valid-resume fixture compatibility version. Rerun, verify actual UI images and generated build hash before main merge.

## Run 8 checkpoint
All ten browser jobs passed, unit 129/130. Remaining failure caused by AI QA adapter referencing extracted Bohnanza factory without binding. Inject imported factory; focused negotiation AI replay passed. Commit CI-generated manifest c628c4e0d0. Await latest complete CI before merge; physical-device tests remain separate.
