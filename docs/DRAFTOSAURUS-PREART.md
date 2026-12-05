# Draftosaurus — pre-art handoff

## Scope
Implementation and pre-art freeze on `feature/draftosaurus-sdk`. No main merge, production registry entry or art generation. The art manifest is `docs/draftosaurus-art-manifest.json` (17 fixed IDs). The runtime supports missing art.

## Completed
- Summer and winter, 2–5 seats, base consecutive summer/winter match with aggregate scores and aggregate T-rex tie-break (digital interpretation).
- Marina and Aerial Show representative sides, including per-seat expansion profiles. The five exact printed board assignments are not independently verified; defaults remain representative, not a claim of original-board parity.
- Shared board, drag/drop, token and dice integration; season rebuild and optional asset lookup. All rule indicators, paths and species symbols are code overlays, separate from background imagery.
- 20 character traits integrated; 120 dialogue lines across 6 events. Host dialogue loading requires the future registry entry with `dialoguePack: true`.
- 480 two-player AI pilot games; 288 revised regression games in JS isolate; 32 seasonal matches and asset/profile/dialogue assertions passed. The earlier full SDK CI passed. Revised native precision/pre-art tests and browser job passed as of this checkpoint; full revised SDK regression was still running: https://github.com/darkru2004/Boardarchive/actions/runs/47518443435

## Art production
Eight transparent 512×512 wooden dinosaur meeples; two 1200×1200 season boards; two Marina backgrounds; two Aerial backgrounds; background, cover and logo. No UI marks, score numbers, printed species requirements or embedded slots on board art. Follow exact IDs and dimensions in the manifest. Cover/logo are archive-facing assets, not gameplay requirements.

## Remaining release gates
Check final revised regression result; verify physical expansion board assignments when reference material is available; after art import, perform device/visibility and actual dialogue-host checks. Online play, production registry integration and main merge are separate release work. Latest main SDK interfaces inspected, not merged into this branch.
