# SDK stage 6 — connection regression
2026-12-05. Latest registry observed 16 active network titles, 15 up to four humans and Patchwork two. Ticket to Ride is now included. No game rule, AI, UI, protocol, server, or asset changes.
- Native registered engine matrix, variants, takeover, private views, invalid moves, TTR dedicated map/person-count checks; actual results come from CI, not this plan.
- Common mock protocol, simultaneous picks, reconnect, wrong credential rejection, disconnect isolation.
- One real production Worker WSS room with four clients in Chromium, using candidate core modules under the permitted Pages origin. Room is temporary and closed on completion/failure. Tests shared transport and game-session projection with synthetic hands, not actual UNO game UI or separate physical devices. No room code or credential is logged.
- Still separate: complete per-game UI multiplayer sessions, physical cross-network devices, sustained real-world network quality, actual bot scheduler in every mounted game. Host page reload or connection migration remains unsupported. No support expansion based on this audit.

## 2026-12-06 — Network master inventory
- Source inventory: main `d36bfb10`; games/index.json: 43 active entries, 22 network registrations (19 up to four humans, Patchwork and both Duel titles up to two). Registration is not live certification. Six additions since the 16-title audit: Yahtzee, Draftosaurus, Seven Wonders Duel, Duel Middle-earth, Cascadia and Can't Stop.
- The registered and takeover engine matrices discover network entries dynamically. Run their current native CI plus actual per-game browser sessions; do not reuse the historic 180-game result as certification for new titles.
- Recovered the private LAN signaling regression from retired PR #19 into tests/reconnect.test.mjs: distinct retry namespaces/keys, wrong credential isolation, stale request rejection and cancellation. No production traffic or protocol changes. Execution results must come from CI.
- PR #110 rematch is unmerged and conflicts with current main. Historic native and browser jobs passed, but offline manifest intake failed (run 47523408073). Reconcile against current host lifecycle, family profiles, host dice settings and scoped resources; rebuild the exact manifest, then run high-risk predeployment checks. Do not merge stale branch wholesale.
- Separate outstanding certification: physical cross-network devices, mobile suspension/reconnect, actual mounted bot schedulers, rematch and full-game per-title UI. Host reload recovery remains unsupported.

- First run 47627819053: protocol passed including recovered signaling; 22-title takeover matrix passed 66/66; the four-player matrix stopped at Cascadia because its fixture supplied unsupported scoring mode `base`. Correct the fixture to official scoring set A, keep every game and existing seed/configuration. Rerun before certification.

## P3 candidates
- Embalming Girl: host keeps replay journal and seed; seat-specific UI projection contains only recipient hand, private evidence and own decision prompt. Remote private alien response remains a real human decision. Host AI retains seeded policy and public dialogue. Candidate only; deployment deferred.

- Mint Delivery: extracted normal-mode engine adapter, seat-specific initial order selection (6 points per seat, 12 orders total to preserve existing deck setup), original normal bot policy, host-only transitions and masked deck/order scores, existing sandbox frame as presentation-only in network games. Solo/local frame behavior retained. Requires parity and mounted tests before release.

- Bohnanza: reusable existing rules/negotiation runtime; multiple human seats in Exchange without changing local single-human scheduling; host-controlled bid queue, proposals/counteroffers, responses and compulsory planting; projected private hand, masked stock, private event filtering and existing card/field art. Network action scheduling is serialized; candidate only until full verification.

- P3 verification added: existing Mint core parity, 9 seat/mode privacy and action simulations, explicit four-human Bohnanza bid/accept flow, mounted host + three guests for all three titles. Shared random-walk full-game tests use the original bot policies for long-horizon Mint and Bohnanza (no forced game-ending rule). Previous Mint test failures were random-walk noncompletion and differing setup card order; native adapter now emits canonical hand-order setup choices. Results still require CI review.
