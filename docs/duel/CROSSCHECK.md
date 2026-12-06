# Middle-earth Stage 1 v0.2 — source reconciliation

## Source inventory
- Q: https://github.com/qiumh2323/middle-earth-duel-playtest/blob/HEAD/chapter-cards.json — full 69-row data, basis of normalized IDs and values.
- V: https://github.com/Vermihunter/lotr-duel-for-middle-earth/blob/HEAD/src/main/resources/DefaultConfig.json — full rules configuration. Card ordering and schema strongly resemble Q; not assumed independent.
- R: https://github.com/Reilynn-Olsen/lotr-duel-for-middle-earth-text-server/blob/HEAD/cards.json and https://github.com/Reilynn-Olsen/lotr-duel-for-middle-earth-text-server/blob/HEAD/landmark_tiles.json — full deck and landmark definitions in a different schema.
- U: https://github.com/uYu/MiddleEarthDuel/blob/HEAD/data/cards.json — full deck; its completeness manifest explicitly says machine-readable data is not fully validated. Treat as provisional corroboration only.
- S: https://github.com/szuperszilard/LotR_Game/tree/HEAD/LotRpics/Done — chapter CSVs with paths to component images. CSV facts compared, not image pixels.
- J: https://github.com/jhbhan/lotr-duel-online/blob/HEAD/reference/landmarks-reference.json — seven landmark costs described as physical-photo transcription; not a direct photo inspection by this assistant. Chapter 1 photo transcription also available in src/data/cards.json.
- Official rules pp. 3–7 and official aid pp. 1–2: general card effects, movement, map, ring, alliance effects and landmark effects. The publisher does not list all card faces in those documents.

All sources were read as game-fact references. No external game engine code or original card artwork has been included. Source URLs use HEAD and may change; source independence is not established. BGG full card scans/chart located but not retrieved. The data is suitable for provisional engine development, not an assertion of original-component verification. Internal names are numerical labels, not printed names. Canonical chain identifiers are descriptive aliases; use IDs for rule matching rather than relying on literal icon names.

## Discrepancies and decisions
| ID | Adopted value | Reason |
|---|---|---|
| ch1-21 | 1 ruse | R omitted cost; Q/V/U/S and J chapter 1 transcription support cost |
| ch2-02 / ch2-04 | hobbits grant acorn; humans grant scroll | Q/V/U/S agree; R swaps these chains |
| ch2-17 | 1 coin + 1 ruse; knowledge OR leadership | Q/R/U/S agree; V omits ruse cost and incorrectly adds ruse to output |
| ch3-03 | strength 2 + knowledge 2, acorn | Q/V/U/S agree; R attaches acorn to other row |
| ch3-04 | Ents, courage 2 + knowledge 1 + leadership 1 | Q/U/S agree; V says dwarves, R uses different cost |
| ch3-05 | advance 2, campfire | Q/V/R/U agree; S CSV lists advance 1; prioritize direct card-face verification |
| ch3-10 | 5 coins | Q/V/U/S agree; R lists 2 |
| ch3-11 | chest incoming chain only here | Q/V/R/S agree; U permits chain for both yellow cards |
| ch3-21 | strength 1 + courage 1 + knowledge 2 | Q/V/U/S agree; R gives leadership 2 |
| barad-dur | courage 3 + leadership 2 + knowledge 1 | V and J agree; R gives strength 3 |

These are the discrepancies detected in the reviewed records, not a claim that all source pairs were exhaustively mechanically compared. Unverified original-component discrepancies could remain. No unknown costs are silently treated as free. All landmarks have six printed skill requirements and one coin per existing friendly fortress; Dwarf token can waive the surcharge only.

## Official rule corrections / confirmations
- Opponent coin loss is not theft: return coins to reserve, do not transfer to active player.
- Revealed alliance choices are public to both players; private discard choice is different.
- Each side has 14 independent ring advances to its own victory; when Fellowship advances the physical Nazgul track moves with it. Bonuses at 3/6/9/12. Do not award Sauron bonus progress for Fellowship movement.
- Movements are separate adjacent steps with conflict resolved each step, not a single leap.
- Graph is verified against the official map in rules p.7; the prior chat's illustrative SVG contained wrong edges. The actual module's 10 edges were already correct.
- Both types of green-card race triggers may use the same symbol, and the three-distinct trigger occurs once per player per game. Eagle is relevant to victory; token trigger behavior needs rules clarification if the engine encounters a borderline situation.

## Verification gate
`dataComplete:true` means 69 cards and seven landmark costs are populated. `ready:false` means do not treat the deck as certified or publish it yet. Verify printed cards/tiles, then run engine simulations and rule-case tests. Existing Seven Wonders data and common layouts are unchanged in this update. No repository change.
