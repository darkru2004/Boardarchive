# Draftosaurus precision audit — 2026-12-05
Branch feature/draftosaurus-sdk only. No existing games, common SDK, registry or main modified.
## Evidence
Official base PDF pp.2–5: https://cdn.1j1ju.com/medias/e1/9f/12-draftosaurus-rulebook.pdf
Official Marina PDF pp.2–3: https://cdn.1j1ju.com/medias/48/c2/f5-draftosaurus-marina-rulebook.pdf
Official Aerial PDF pp.2–3: https://cdn.1j1ju.com/medias/30/38/db-draftosaurus-aerial-show-rulebook.pdf
BGA base scoring: https://en.boardgamearena.com/gamepanel?game=draftosaurus
Physical components (five nests each side): https://boardgamegeek.com/boardgame/320778/draftosaurus-aerial-show
2a/2b path distinction: https://boardgoats.org/2023/07/11/27th-june-2023/
Physical board variants: https://www.ankama-shop.com/fr/tous-les-jeux-de-societe/2891-draftosaurus-marina-extension-version-francaise.html and https://zatu.com/en-us/blogs/reviews/draftosaurus-marina-aerial-show-expansions-review
## Corrections
- Base pen classifications/scoring cross-checked. Original physical youngest-player choice represented digitally by a configurable first seat, default module uses supplied seeded RNG.
- Aerial both sides now five nests: two 1, two 2, one 3; alternate side 1, two 2a, one 2b, one 3a; 2b does not unlock 3a. Representative effects and stable logical keys, not all five physical boards.
- Marina canonical straight side four bridges including two alternative-species bridges; fork side checked against rulebook illustration. Straight terminal score transcribed as 6; exact all-board symbols still require independently readable reference. Canonical variants currently common to all seats. No claim of complete physical board parity. Quarantine relocation triggers bridge as interpretation of placement wording; confirmation of this edge case still needed.
- Egg species are public; rival internal IDs remain private. Prior saves from isolated prototype are not certified compatible after changed expansion coordinates; start new games.
- UI exposes both sides, compact hand slots, scoring hints, public egg species, correct die immunity status, token animation option. Actual rendering pending.
## Test results
Fetched exact revised JS sources and executed 1,008 games (72 scenarios ×14), 48,789 actions and privacy checks, 62,277 token snapshots, 3,486 dice checks, 2 scoring and 4 camera fixtures. 18 independent targeted fixtures passed. JS UI syntax parsed. No browser execution in local environment: repository network unavailable.
Native and browser CI created at 37d1ee71; run https://github.com/darkru2004/Boardarchive/actions/runs/47515485517 observed in progress, not certified. Native suite target 10,080 games; browser test 360x800, 412x915, 900x600, 1440x900 with tap, drag, rival view, overflow and destroy. No physical phone test.
## Release gate
Art: species ID/color and base board semantic areas may be used for preliminary art planning only. Final board art/coordinates require visual browser verification and exact five board variant mapping; no public release of experimental expansions yet. Combined summer/winter match remains unimplemented. 20-character balancing, dialogue, actual online play and integrated archive regression pending. Main moved since branch baseline; revalidate before intake. No merge/deploy.
