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

## P1 — network rollout
- First candidate: Qwirkle, seat-specific projection, host-only mutation, guest action validation, AI takeover and recovery scheduling, no save schema/asset/rule changes. Candidate 4-human support subject to native and mounted-browser gates. The other four P1 titles remain unregistered pending their own integration.

- P1 candidate expanded: Labyrinth masks other treasure objectives; Las Vegas masks wallet contents and the private bank/deck. Guest actions are seat-validated; setup and review are host-controlled. Rule/AI engines unchanged. Registration is candidate-only until gates pass.

- P1 implementation candidate: Ohanami collects a host-private per-seat draft batch and applies the existing engine in seat order; Project L sends masked deck counts and public puzzle/worktable projections, keeping mutation on the host. All five titles now have candidate registrations; not yet deployed or certified.

- P1 native checks now cover 2–4 humans, recipient privacy, supported Vegas variants, and selected setup modes. Dedicated mounted host/guest smoke is wired in SDK connectivity; candidate results must be read from CI. Deployment deliberately deferred until all P1 games are ready, per user instruction.
