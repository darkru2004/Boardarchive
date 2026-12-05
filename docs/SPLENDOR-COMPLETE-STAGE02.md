# SPLENDOR COMPLETE — Stage 02: expansion data and engine design

Status: design and component transcription; not implemented or tested. Baseline main 044812fe7b064e816e5858335e718efc73517644; games/splendor.js blob feb6a023b9d5e28ad648d246a7cfd80e5bc64bb6 (unchanged from stage 01).
Scope: refreshed classic Splendor, four independently selectable modules, 2–4 players. Duel and Marvel out of scope. Do not change existing game, data, AI, protocol or asset IDs in this stage.

## Sources / provenance
- Publisher: https://www.spacecowboys-games.com/game/the-silk-road/ and https://www.spacecowboys-games.com/game/the-sun-never-sets/
- Official Silk Road rules (20241002): https://cdn.svc.asmodee.net/production-spacecowboys/uploads/2025/11/SCSPL03EN_SILKROAD_RULES_20241002_WEB.pdf
- Official Sun Never Sets rules (20241126): https://cdn.svc.asmodee.net/production-spacecowboys/uploads/2025/10/SCSPL04EN_SPLENDOR_SNS_RULES_20241126.pdf
- Face-by-face visual transcription, new edition, secondary source (not publisher master data): https://bodoge.hoobby.net/games/splendor-sun-never-sets/instructions/53067 ; https://bodoge.hoobby.net/games/splendor-silk-road/instructions/53066
- Official PDFs both pages inspected visually. All 30 Orient faces and 14 City faces inspected on secondary reference images. Independent verification against physical cards/publisher data still required before release. No source artwork copied. Do not substitute the 2017 edition.

## Stable data contract
Keep original 90 IDs 0–89 and noble IDs 0–9. Existing color index order W U G R K = white blue green red black. Gold index 5. New IDs proposed, not yet registered: orient-1-01…10, orient-2-01…10, orient-3-01…10; city physical ID + side A/B; post power stable semantic ID. Separate registry accessor, do not index legacy CARDS with expansion IDs. Base IDs, art groups and save/network compatibility preserved.
Card definition: id, level, deck (base/orient), prestige, printedColor nullable, bonusUnits (0/1/2 or copy), cost {kind:gem, values:[W,U,G,R,K]} OR {kind:sacrifice, color,count:2}, effect (none/virtualGold2/copy/copyThenFree1/free2). Owned cards track id, resolvedColor, resolvedBonusUnits, copiedFromId for audit; copying a bonus of 2 copies that bonus per rule wording; confirm disputed interpretation with publisher if needed. Resolve at acquisition; no dynamic link to sacrificed original. Maintain separate discount vector, physical colored-card count vector, card count and prestige. Double card counts once for noble/city/post/sacrifice. Colorless gold card counts once total, zero colored cards.

## Orient transcription (30/30, provisional IDs in displayed order)
Cost vector W,U,G,R,K; points; bonus; effect.
| ID | Cost | Pts | Bonus | Effect |
|---|---|---:|---|---|
| O1-01 | 3,0,0,0,0 | 0 | none | virtualGold2 |
| O1-02 | 0,3,0,0,0 | 0 | none | virtualGold2 |
| O1-03 | 0,0,3,0,0 | 0 | none | virtualGold2 |
| O1-04 | 0,0,0,3,0 | 0 | none | virtualGold2 |
| O1-05 | 0,0,0,0,3 | 0 | none | virtualGold2 |
| O1-06 | 3,0,0,2,0 | 0 | copy | copy |
| O1-07 | 0,3,2,0,0 | 0 | copy | copy |
| O1-08 | 0,0,3,0,2 | 0 | copy | copy |
| O1-09 | 0,2,0,3,0 | 0 | copy | copy |
| O1-10 | 2,0,0,0,3 | 0 | copy | copy |
| O2-01 | 0,0,3,4,0 | 1 | W×2 | none |
| O2-02 | 0,0,0,3,4 | 1 | U×2 | none |
| O2-03 | 4,0,0,0,3 | 1 | G×2 | none |
| O2-04 | 3,4,0,0,0 | 1 | R×2 | none |
| O2-05 | 0,3,4,0,0 | 1 | K×2 | none |
| O2-06 | 4,3,0,0,1 | 1 | copy | copyThenFree1 |
| O2-07 | 0,4,0,1,3 | 1 | copy | copyThenFree1 |
| O2-08 | 3,1,4,0,0 | 1 | copy | copyThenFree1 |
| O2-09 | 1,0,3,4,0 | 1 | copy | copyThenFree1 |
| O2-10 | 0,0,1,3,4 | 1 | copy | copyThenFree1 |
| O3-01 | 0,6,3,1,0 | 1 | W×1 | free2 |
| O3-02 | 0,0,6,3,1 | 1 | U×1 | free2 |
| O3-03 | 1,0,0,6,3 | 1 | G×1 | free2 |
| O3-04 | 3,1,0,0,6 | 1 | R×1 | free2 |
| O3-05 | 6,3,1,0,0 | 1 | K×1 | free2 |
| O3-06 | sacrifice G×2 | 3 | W×1 | none |
| O3-07 | sacrifice R×2 | 3 | U×1 | none |
| O3-08 | sacrifice K×2 | 3 | G×1 | none |
| O3-09 | sacrifice W×2 | 3 | R×1 | none |
| O3-10 | sacrifice U×2 | 3 | K×1 | none |

Source images correspond to six groups of five; no inferred rotation substituted for visual reading. Use actual IDs mapping O1-01 -> orient-1-01 etc. 6 families × 5 cards; level counts 10 each.

## City transcription (14/14)
| Physical tile | A: pts; W,U,G,R,K; other same-color count | B: pts; W,U,G,R,K; other same-color count |
|---|---|---|
| Madrid | 12;3,0,3,3,3;0 | 12;0,3,3,3,3;0 |
| Amboise | 13;0,0,3,0,4;0 | 13;0,0,0,4,3;0 |
| Timbuktu | 13;3,4,0,0,0;0 | 13;4,0,0,3,0;0 |
| Delhi | 13;0,3,4,0,0;0 | 14;2,2,2,2,2;0 |
| Samarkand | 14;4,0,0,0,0;4 | 14;0,0,0,0,4;4 |
| Seoul | 15;0,0,0,0,0;5 | 13;0,0,0,0,0;6 |
| Krakow | 16;1,1,1,1,1;0 | 17;0,0,0,0,0;0 |

Timbuktu B uses the visible tile (white 4, red 3), not the contradictory caption on secondary page. Select 3 different physical IDs then random side, never sample 14 faces independently. Same-color wildcard cannot reuse any printed required color. Cities remain public goals, not exclusive awards. At round end only qualifying players can win; then compare prestige, fewer cards, joint victory if tied. Nonqualifying players ranked separately for archive reporting (implementation policy, not official tie rule).

## Trading posts: 5/5 verified from official PDF
| Power ID | Physical card requirement W,U,G,R,K | Effect |
|---|---|---|
| buy-gem | 1,0,0,3,0 | choose non-gold token after each paid purchase, before refill |
| take-two-extra | 2,0,0,0,0 | after take2 choose available different non-gold color |
| gold-double | 0,3,0,0,1 | each gold pays up to two of ONE color, excess lost |
| post-prestige | 0,0,5,0,0 | dynamic +1 per owned post, including itself |
| reserve-choice | 0,0,0,0,3 | privately draw up to two from chosen deck, reserve one, bottom the other |

Each type once per seat; max one new post per turn, choose if several qualify. Keep acquired powers after losing prerequisite cards. No post acquisition retroactive effects. Empty bank extra choice and one-card deck fallback proposed natural handling; verify at release. Extra nobles: Sun Never Sets photo shows white4/red4, 3 points; Silk Road extra noble face not yet verified. Keep optional noble pool disabled until verified; cities always remove nobles. Decide activation per package or independent promo option explicitly before implementation; do not alter base 10-noble mode.

## State / compatibility
Use one public game ID splendor; flags bitmask city=1, post=2, stronghold=4, orient=8; immutable for match lifetime. Base mask 0 retains legacy v1 engine path and serialized state/actions. Extended v2 proposed fields: modules, six deck/market groups when Orient enabled; pending refill slots; owned records; retired cards; per-seat posts; strongholds mapped by seat+card ID (sum reserve+placed=3); private pending choices; standard/conquest action context; event queue. State serializable, seeded RNG only. Keep original classic move format; expanded moves include deck family + slot/card ID and explicit choices. Separate legal enumeration and validation; applyMove rejects invalid action atomically. Avoid huge Cartesian products via staged payment choices. No global changes to common SDK without separate approval. Verify config propagation into newGame, save schema, archive selection, and room negotiation before coding. No silent old-client support for expansion state: match version/mask at handshake, reject incompatible clients while preserving classic behavior.

## Turn resolution / queue design
1. Standard take/reserve/purchase. Pay physical colors and legal gold allocations; virtual gold discard is atomic part of purchase, not bank tokens. Sacrifice cost selects two distinct owned matching-color cards, copied cards first; retain earned nobles/posts. Distinguish purchase vs free acquisition events.
2. Paid purchase: remove source card (return own strongholds), mark refill pending, resolve immediate copy/free effect and purchase-only post/stronghold choices before refill. Free acquisition may cascade L3 -> L2 -> L1, cannot select hidden/refill cards, or cards occupied by opponent; check copy eligibility. Return own strongholds on acquisition. Free acquisition does not trigger paid-purchase hooks. Allow necessary choice ordering within pre-refill effects (in particular removal of single opponent stronghold before free acquisition, verified secondary example). Official docs do not fully specify all sequencing permutations; formalize against examples/FAQ before coding, not a rigid invented ordering.
3. After standard action, offer at most one optional Conquest (3 own strongholds on same accessible card; pay normal cost including allowed virtual gold/sacrifice). Hooks for paid purchase run again; pieces obtained earlier may fund it. Delay bought-card refill as required; both purchases in official example refill at end. Reservation replaces matching deck under normal rules; confirm interaction with Conquest before implementation.
4. Restore pending slots from correct family/level at official timing; no mid-chain refill leakage.
5. Token cap 10 physical tokens after conquest, return excess.
6. Noble selection if enabled, then one qualifying post if enabled, then city or 15-point trigger. End round at last seat. City conditions checked again for ranking. Base semantics unchanged.

### Payment and occupancy invariants
Gold-double: sum ceil(shortfall[color]/2), not ceil(sum/2). Explicit payment vectors allow alternate gold usage where legal; no change returned. Virtual gold card contributes 2 virtual gold units to one transaction; leftover expires, no bank mutation, does not count toward cap; combination with gold-double works. Reject payment with unnecessary discarded cards unless expressly permitted; confirm optional payment ambiguity. Copy requires prior owned bonus card; selecting free copy must obey same restriction. If no legal free target or stronghold target remains, skip only with recorded reason; rare edge handling provisional, FAQ verification needed. Opponent occupied card never buy/reserve/free; remove only exactly one opponent piece; stronghold placement targets public faceup cards only, not purchased card or new refill.

## AI / hidden information / UI contracts
Preserve chooseAct and bot parameters for classic. For expansion use legal action beam evaluation: city goal distance, physical card targets for post, permanent bonus value, sacrifice opportunity cost including points, gold consumable value, occupancy threat and conquest affordability, free chain value. Prioritize actual winning moves, then deny immediate opponent threats from public info; no hidden deck inspection. Choose pending decisions with bounded lookahead; use seeded jitter and character traits. For reserve-choice the acting player sees only the drawn candidates, other clients see count/phase but not IDs; redact deck, private candidate choices, hidden reservations, logs, last/fx payloads, reconnect snapshots. Host validates every phase; bot takeover must resume pending choice. No protocol edits before implementation approval.
Card presentation adapter returns cost type/value, prestige, bonus shape/count/color, effects, module and level, stronghold owner/count, actionable state. Stage 03 evaluates base 12 and expanded 18 cards on S25 Ultra actual CSS viewport; compare six-column compact and separated market without hiding information; no baked numbers; card IDs and legacy asset groups untouched. Use existing token/FX/SFX/number/text dialogue SDK where appropriate; speech overlay never changes layout. No shared layout engine. Provide code-generated fallback without JSON.

## Verification gates (not run)
- Data validators: 90 base unchanged, 30 Orient unique IDs, 10 per level, 14 City faces/7 physical tiles, 5 posts; exact data review from source images, extra noble decision.
- Regression: original splendor.test.mjs, splendor.net.test.mjs, token tests and browser checks; seeded base mode move/result parity; v1 save still resumes.
- Unit cases: dual bonus counts once for noble/city/post/sacrifice, copy freeze after source removed, gold same-color rounding, virtual gold conservation, paid vs free triggers, triple chain without refill, conquest second purchase and end-of-turn cap, single enemy removal only, same city shared goal, post-before-city score, retained post/noble after sacrifice, private reserve two choices and bottom return, exhausted deck.
- Integration: 16 masks × 2/3/4 seats × 500 seeded games = 24,000 planned matches; log hangs/illegal moves/duplicate cards/physical token conservation/stronghold conservation/invalid score/win eligibility. Benchmark skill spread, not arbitrary winrate guarantee. Net replay and reconnect each mask, private candidate redaction; profile mobile animation and layout at 360/390/actual S25 CSS viewport, PC separate. Compare screenshot and text size, no clipped costs/overlap or page scroll at target where feasible.
- Stage 03 can proceed with visual contract. Stage 05–10 release blocked on independent data/edge adjudication and actual tests. No game files changed by this document.
