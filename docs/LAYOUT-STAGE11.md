# Stage 11 — Whole archive layout review
2026-12-04 | independent layout-review-v1 branch | baseline a4b449c1831ac729ce3f9dfb75c1bb5f85389f64 | production main untouched.

## Policy
Registry: 35 entries, 32 active, 3 retired (loveletter, regicide, qoc). All 32 active source files audited. Policy is defined in src/layout-policy.js and requires explicit approved game IDs; unknown/retired games default to native.
- Direct managed pilot (9): patchwork, flash-point, azul, uno, ticket-to-ride, splendor, project-l, six-nimmt, kingdomino.
- Shell only (2): maquis, mint-delivery; retain native coordinate system / iframe sandbox.
- Native, optional future adapter (11): sprawlopolis, friday, agentdecker, sushigo, skyjo, thirteen-clues, qwixx, orchard, grove, forage, bohnanza.
- Native portrait priority (10): nothanks, regicide-inferno, exploding-kittens, the-game, flip7, lama, point-salad, sealed, embalming-girl, onirim.
- Ticket to Ride Nordic recommendation is portrait; orientation is recommendation only. UNO retains portrait recommendation.
- Approval is not automatic or implied by the policy. Production HOST remains untouched. Native-option does not currently mean a working managed adapter.
- Verified all 11 pilot copy blob hashes against originals at the baseline.

## Tests
All ten JS suites pass: 6,294 assertions (prior 6,153 plus 141 policy checks). Actual Node execution in GitHub Actions.
First native browser run 47337081606: 18/21 pass; no recorded horizontal overflow on completed cases. Harvest trilogy uses open Shadow DOM; original diagnostic looked only at light DOM. Changed only the test to traverse open shadow roots and require visible controls, commit e62cb12b21256bd61a075ec347bb34583ab899da.
Second run 47337322580: native 21-game test step passed; managed pilot regression steps are checked separately in the same run. See https://github.com/darkru2004/Boardarchive/actions/runs/47337322580 for authoritative final run status.
Tests use four viewports (1280x800,844x390,390x844,640x360), local fallback art, local game context, no production save/net. Native smoke checks visible content, runtime errors, page overflow and dispose; SEALED built-in child-friendly case only. Project L uses contract fixture. All variants, full gameplay, native touch, real assets, production HOST/guest and visual quality are not certified.
Stage12: SDK handoff; cherry-pick only approved engine modules and production integration separately, never blanket merge pilot copies, isolated workflows or test hosts. Review latest main before intake. No production deployment performed.
