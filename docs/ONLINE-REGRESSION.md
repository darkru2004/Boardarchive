# Online integration regression audit — 2026-12-04

Candidate source fb460b71bed9adb18fb2c369498f5c40f9e1df37. Actual source evaluated in a V8 harness (ESM import/export adapted, UI-only dice presenter stub, import.meta.url substituted for No Thanks). Not native Node, browser, or a live Cloudflare test. 15/15 game modules ran.

| Game | Base games | Legal actions | Per-seat views | Takeover/restore |
|---|---:|---:|---:|---:|
| No Thanks | 9 | 455 | 2040 | 3/3 |
| Kingdomino | 9 | 792 | 2985 | 3/3 |
| Splendor | 9 | 1447 | 5497 | 3/3 |
| Exploding Kittens | 9 | 1258 | 4671 | 3/3 |
| UNO | 9 | 6368 | 23149 | 3/3 |
| The Game | 9 | 168 | 717 | 3/3 |
| Sushi Go | 9 | 846 | 3492 | 3/3 |
| Flip 7 | 9 | 3363 | 15785 | 3/3 |
| Skyjo | 9 | 1651 | 7724 | 3/3 |
| Lama | 9 | 269 | 1239 | 3/3 |
| Six nimmt | 9 | 3148 | 14436 | 3/3 |
| Point Salad | 9 | 831 | 3944 | 3/3 |
| Qwixx | 9 | 1398 | 5890 | 3/3 |
| Patchwork | 3 | 137 | 280 | 3/3 |
| Azul | 9 | 1302 | 4889 | 3/3 |
| Total | 129 | 23433 | 96738 | 45/45 |

Base random legal actions, three seeds per configuration, 2-6 total seats, up to 4 humans (Patchwork two). Hidden-information checks are explicit projections, not an exhaustive adversarial security audit. Takeover uses actual 20-character catalog and runner, validates one legal bot action after takeover, then restores original player without mutating game state. This does not exercise game mount timers, UI event handlers or network reconnection for every title.

Additional variants: The Game fire/extreme/expert/expert-hard, Flip 7 vengeance/brutal, Qwixx color/number/big/doubleA/doubleB/bonusA/bonusB/steps/chain/xchange, Azul gray. Three 4-human-configured random legal runs per variant, 51 games, 7615 actions, 30460 views, no failure. Combined: 180 games, 31048 actions, 127198 projection checks. No claim of official rule accuracy for reconstructed variants.

Reproducible test sources updated: tests/four-player-games.test.mjs, tests/takeover.test.mjs, tests/online-variants.test.mjs. The V8 harness ran equivalent engine loops; native files not executed in Node here. Existing online integrated mock result 64 assertions, relay pure protocol 82 assertions from previous stage, not counted again. Remaining release gates: actual Worker deployment and WSS, Chrome/UI multi-seat e2e, guest reconnect during actual game actions, host loss policy and page reload persistence, timeout/heartbeat, latest main reconciliation, precache rebuild. Main unchanged. Do not treat code review or these simulations as live multiplayer certification.
