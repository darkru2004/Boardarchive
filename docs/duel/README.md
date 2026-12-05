# DUEL PROJECT | Stage 1 data draft v0.2

Status: DATA POPULATED / not release-ready. Both titles are base games only. No GitHub changes. ES modules are executable data imports; no artwork JSON or copied artwork. Internal IDs are proposed, not frozen.

## Contents
- `layouts.mjs`: 3 shared 20-slot covering graphs, directly transcribed from both official diagrams (7 Wonders Duel p20; Middle-earth p3). Coordinates are logical half-card units, not pixels. `coveredBy` lists immediate lower-row blockers. Once all blockers are removed, reveal a hidden card; only unobstructed cards may be taken. The 3 layouts have 6, 2, 2 initial available cards respectively.
- `seven-wonders-data.mjs`: 73 building/guild records, 12 wonder records, 10 progress tokens, 17 chain edges. Building costs/effects/chains transcribed from official card charts and compared visually with a secondary physical-copy transcription. Wonder costs are secondary-source values pending original-component check; wonder effects from official p17. IDs and English display names are preliminary, Korean name mapping deferred. `ready:false` intentionally.
- `middle-earth-data.mjs`: all 69 chapter card records, 17 chain links, all 7 landmark costs and effects, 18 alliance token effects, 7 regions and 10 edges, 14-step ring tracks with bonuses at 3/6/9/12. Card and landmark costs cross-compared across public secondary transcriptions; actual card faces not fully inspected. Discrepancies and adopted values are documented in `CROSSCHECK.md`. `dataComplete:true`, `ready:false` intentionally.
- `validate.mjs`, `validation.txt`: structural checks including populated deck, skill costs, chain links, race and color distributions. Run `node validate.mjs`. This is not a rules engine, exhaustive semantic validation, or gameplay simulation.

## Data contract for Stage 2
Static fields `id`, `name`, `stage`, `color`, `cost`, `effects`, `chainFrom` where applicable. Effects are typed descriptors, not JavaScript closures; each rules adapter interprets its own opcodes and target choices. `cost.resources` (Seven Wonders) or `cost.skills` (Middle-earth) is a quantity map, `cost.coins` nonnegative; absent or null cost in incomplete records must fail closed. `stage` is 1..3; guilds are drawn from a separate pool. No image assets required. Persist versioned state, not source data copies. Use separate authoritative state and player observation; never hand actual facedown card identities or undisclosed setup/discard lists to AI or remote client. Preserve per-player knowledge; Middle-earth alliance tokens are revealed to BOTH players, while choosing a discarded card is private. No automatic release while readiness false.

## Engine requirements / edge cases
| System | 7 Wonders Duel | Duel for Middle-earth |
|---|---|---|
| Deck | 23/23/20 + 7 guilds; remove 3 per age and add 3 random guilds to age III | 23 each chapter; remove 3 into facedown discard each chapter |
| Sale | 2 + owned yellow cards | current chapter number; human alliance may double |
| Special construction | consume one available card; build max 7 wonders combined | select displayed landmark without consuming draft card; surcharge based on fortresses currently on map; refill only at new chapter |
| Cost | missing resource price 2 + opponent brown/grey production; discounts override; flexible sources allocated optimally; reusable production | missing skills cost 1 coin each; flexible symbols allocated once per turn; surcharge can be waived |
| Start next stage | militarily weaker player chooses; if center, last active player chooses per official current English p11 | alternate normally, honor replay |
| Hidden discard | setup removals outside recoverable discard | setup removals go into recoverable discard, private selection |
| Victory | military 9 steps toward enemy, science 6 distinct, final VP then blue VP tie-break then shared | ring completion/capture, 6 races (Eagle counts), presence in all 7 regions, final most regions or shared |
| Choice effects | progress pair, wonder draft, free discard build, Great Library private choice, destroy card, next-age chooser | region choice, alliance choice, movement/resolve combat each step, private discard build, landmark and token effects |

Stage 2 tests: DAG availability and face-up reveal; deterministic shuffle; perspective/observation masking; cost solver with choice resources and discounts; pending choices block turn completion; instant victories stop action queue; per-game stage transition; effect replay cannot accidentally run twice; serialization; no art dependency.

## Remaining release gates
1. Middle-earth has a populated 69-card deck and 7 landmark costs suitable for engine development. Cross-check the original faces to close the authenticity gate, focusing on flagged discrepancies in `CROSSCHECK.md`.
2. Verify printed wonder costs from original components for all 12 Seven Wonders wonders. Ring geometry and map links have been rechecked against official Middle-earth rules pages 6–7.
3. Verify localized labels, exact action timing and interaction edge cases before freezing IDs.
4. Both base-game engines may be built using provisional data; no public release while readiness remains false. No GitHub changes have been made.

## Sources
- Official 7 Wonders Duel rulebook: https://cdn.svc.asmodee.net/production-rprod/storage/downloads/games/7wonders-duel/en/7du-rules-us-15990558193s5I6.pdf (pp 8–20)
- Official FAQ: https://www.rprod.com/en/7-wonders-duel/faq
- Secondary comparison: https://github.com/JrCrespi/AI-7-Wonders-Duel/tree/main/data (facts only, not third-party engine code)
- Official Middle-earth rulebook: https://cdn.svc.asmodee.net/production-rprod/storage/games/7-wonders-LOTR/rules/7dume-en01-rules-1725540544zdnes.pdf (pp 2–8)
- Official Middle-earth aid: https://cdn.svc.asmodee.net/production-rprod/storage/games/7-wonders-LOTR/7dume-en01-player-aid-1726668186R5ckw.pdf (pp 1–2)
- Missing card chart candidate (not accessed): https://boardgamegeek.com/filepage/288416/chaining-map-fanmade (2025-02-19 version)
- Alternate candidate (not accessed): https://boardgamegeek.com/filepage/315948/cards-list

Public distribution of the original IP, artwork and branding is not authorized by this research. Verify rights before public deployment. No expansion or official solo data in this stage.

- v0.2 additional source records and reconciliation: see `CROSSCHECK.md`.
