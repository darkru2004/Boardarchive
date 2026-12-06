# Dice system integration v0.3
- Qwixx: persistent Canvas, six D6 colors, omitted locked colors, public authoritative values, deterministic presentation seed from turn and values. Host/guest reuse existing game state, no new transport or RNG calls. First/resumed view static; only new roll animates. Existing legal controls and game state do not wait for animation.
- Flash Point: D6/D8, animate end/gun/reroll actions; non-rerolled die held when available. Only last fire spread roll is shown as before. No new WiFi capability.
- Orchard/Grove/Forage: static SVG score dice, preserve special art, tokens and board placement rules.
- Core v0.3 from standalone network lab, exported as ES modules; no CDN. Existing common SFX via tap/chip, obeys existing preferences. Service-worker precache includes new modules.
- Presenter is optional and falls back to old DOM on renderer errors. Rules engine files changed only in mount/presentation sections. No gameplay RNG calls in presenter.
- Check: 500 displayed dice via V8, seven board score values, five game syntax checks. Full existing test suite and real browser/actual WiFi still required before merging.
- Use createDicePresenter in mount, attach after committed state/render, pass stable key and authoritative values; call destroy at unmount. Use diceSnapshot/DiceReplica for games needing explicit serialized roll snapshots. Qwixx uses existing authoritative state path instead, not a second transport.

## Additional regression checks
Rule source prefixes before mount verified byte-for-byte identical (five games). Executed existing Orchard/Grove/Forage module smoke tests, Qwixx network/variant test with 3 runs per seat count and variant (132 games), and Flash Point test with 1 run per player count plus two deterministic repeats (8 games), via equivalent V8 assert shim. All passed. Existing Flash Point tests updated to import actual ES module files rather than data: URLs, which cannot resolve relative imports. Full Node and integrated browser run still pending. No actual WebRTC/phone test performed.

Qwixx final release adjustment: local human inputs and bot scheduling are blocked during rolling; animation settlement redraws and resumes scheduling. Remote authoritative moves remain valid during the local presentation (do not reject legal network moves based on device animation). Existing fast/reduced-motion preferences honored. Legacy reveal FX only used when 3D presenter is unavailable.

Las Vegas full V4: explicit largeBatch opt-in expands the shared D6 planner to 12 dice (four columns, same SAT and trajectory). Default cap and existing games unchanged. Worker receives opt-in and has longer timeout only for this path. Single tray, no legacy physics switch. Static fallback remains for renderer failure/reduced motion. Tests cover 7–12 and actual 8/12-dice first rolls.

## Archive-wide dice playback speed
- Settings → Play → 주사위 굴림 속도: 0.5× / 1× (default) / 1.5× / 2×. Persisted in presentationPrefs.diceSpeed; invalid or missing values normalize to 1.
- Host captures the setting on game launch and passes it in the existing netplay start.options.diceSpeed envelope; guests and rejoining guests use that value only for the room. Guest preferences are not overwritten. Older rooms without the option fall back to 1.
- Pass ctx.diceSpeed to DiceCanvas; createDicePresenter already forwards it. Scale playback clock and watchdog only, never planner duration, seed, rules RNG, values, held state or network move timings. Yahtzee cup and Can't Stop inline spectator roll use the same multiplier. Local reduced-motion/fast mode remains honored; static board dice are unaffected.
- No protocol/compatVersion bump; existing start options field is reused.


## V4.1 P0 — roll lifecycle and worker failure containment
- While rolling, a visibility change to hidden settles the already committed authoritative values immediately. A wall-clock watchdog also covers an absent/stalled animation frame and pending worker planning. Hidden initial rolls use the static path.
- V4 worker unavailable/error/timeout uses static authoritative results, preserving valid held dice; never retry V4 planning synchronously on the UI thread. Normal visible worker playback remains unchanged. The planner/fallback reason is exposed on the canvas for diagnostics.
- Settle, cancel and dispose clear the watchdog, visibility listener and frame; cancellation terminates a pending worker, and late responses cannot affect the new roll. No game rules, RNG, network protocol, assets or game layout change.
- Regression: tests/dice-lifecycle.test.mjs (worker failure/unavailability, hidden, held, cancelled/late completion, normal playback, stalled frame, disposal). Physical device validation remains separate.

## V4.1 P1 — shared presenter / Qwixx / transfer
- The common presenter accepts explicit engine:'v4' for D6 games; Qwixx opts in. Flash Point retains legacy D6/D8 rendering, board score dice stay static. The adapter uses the existing V4 collision audio, preserves held dice on static/fallback paths and restores replaced DOM fallbacks. Rules, bot logic, networking and asset IDs are unchanged.
- Worker V4 frame poses travel in one transferable Float64Array (7 doubles per die per frame) rather than structured-cloning nested arrays/objects. Keep events and all pose precision; direct physics lab plans retain the original representation. Playback accepts both. This reduces transfer/allocation overhead, not the physical simulation workload; mobile FPS still needs physical measurement.
- Explicitly use 10.8×5.8 for >6 dice, matching the legacy large-tray dimensions and existing 7–12-die tests. Planner, playback and static fallback now agree on tray size.
- Tests: exact packed/unpacked pose and impact parity for 2/4/5/6/8/12 dice; real Chromium Qwixx presenter/worker and mixed D6/D8 adapter smoke; Vegas actual 8/12-die rolls.

## V4.1 P2 — shared finish and collision audio
- One finish resolver reads the active Theme Master V4 dice domain first (V2 only when no V4 context exists). Disabled V4 delegates to the game rather than reviving V2 paint. Dice material and tray surface apply to Qwixx, Flash Point, Yahtzee, Las Vegas and Can't Stop rolling canvases. Explicit game surfaces and Yahtzee's installed felt art win. Static board art, color identity, labels, layout and game rules remain game-owned.
- All common rolling presenters route floor/wall/die/settle to the existing dice.floor/dice.wall/dice.clack/dice.settle slots; material-specific pitch and gain are bounded and the four-events/100ms cap remains. No additional audio context or asset IDs. Existing imported sounds and global mute/volume remain authoritative.
- Tests cover ten theme profiles, V4 off, explicit tray, semantic color/label preservation, bounded material sound and burst cap, plus real Chromium themed Qwixx, mixed D6/D8 and Vegas. Actual material appearance and sound balance on the user's phone need manual validation.

## V4.1 P3 — D8 / Flash Point
- Opt-in V4 accepts a D8 or mixed pair (maximum two dice); D6-only cap and original box SAT remain. D8 uses octahedral face normals, edge-cross SAT, actual support height, and proper shape symmetries to preserve the authoritative result without changing flight positions. Mixed-pair settling uses conservative horizontal clearance; held dice stay fixed. No generic large-batch D8 support claimed.
- Flash Point uses V4 for the existing committed D6/D8 pair and re-rolls; keeps its leather tray, coordinate labels, game UI, rules, timing contract and existing fallback. Worker transfer includes held type. P0 static fallback and P2 theme/sound remain.
- Tests: D8 faces, mixed pair, bounds, support, held poses, deterministic positions, packed worker playback and original D6 regression. No new swipe/throw controls or game result ordering imposed.
