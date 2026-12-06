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

## V4 rollout (all active rolling games)
- Existing Yahtzee and Las Vegas custom V4 paths remain intact.
- Qwixx, Flash Point and Draftosaurus use shared V4 Canvas, worker planner and contact SFX; authoritative results, locked colors, held rerolls, custom face labels, fast/effects-off/reduced-motion and fallback retained. Flash Point mixed D6/D8 uses actual octahedral geometry and shape-preserving local rotation. No rules, AI, RNG, save, network or asset IDs change.
- Draftosaurus has a non-interactive, fixed roll overlay only while animating; original compact result slot remains visible, no board reflow.
- Orchard/Grove/Forage score dice stay static. Newly registered dice titles should opt into the shared V4 presenter.
- Native tests cover mixed faces, held rerolls and symmetry; SDK browser test exercises actual presenter V4, worker or sync planning, and compact cleanup. Physical device/live peer verification remains separate.
