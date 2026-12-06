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

## P2 network implementation candidate
- Suzume Jong: private hands and stock, host-only round progression; ron/pass and discard validated by seat/revision. String rules actions are wrapped only at the wire boundary.
- 13 Clues: recipient-only evidence, private questions, own case concealed until result; no host case detail in shared finish result.
- Flash Point: hidden POI identities and deck masked; host chooses initial deployment; all regular AP and captain commands remain under the active seat; takeover updates crew bot flags.
- Sprawlopolis: private hands, only existing public deck top exposed, host resolves placement and draw, cooperative scoring and records preserved.
- Four-title candidate, four humans maximum; not deployed. P1 is kept in separate PR #193 pending combined release. Candidate checks and actual browser sessions required before registration in production.

- P2 tests added: 24 seat/mode projection cases, common registered game and takeover checks, and mounted host/three guest Chromium smoke. No physical-device verification. Exact cache and full CI are deferred to combined candidate release.
