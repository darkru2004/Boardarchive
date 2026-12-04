# Stage 10 — Landscape-priority pilot expansion
2026-12-04 | branch layout-landscape-v1 | main untouched.
Base main snapshot 22eb5309f05c0087c4ca95ac8748836a443fcc76. PR #54 integrated the additive stage09 branch into this separate branch only (223778d6c73c4af820fa9bd081a27426dbd74613).

## Original snapshots (verified exact blob SHA)
- ticket-to-ride: 43735b75e1554c35621c9ef42fe1cf793415e9bb
- splendor: aabc19c09b85cc1e409108657032f079c9af5585
- mint-delivery: 5907c56430ad44cdf62ab19c3e273f0a6048df85
- project-l: 97547641d889ed5018ac28a2ac9b5b315298c2e4
- 6-nimmt: f8ae077a0542ac43f9d73573b90611aa9e7d9f5f
- kingdomino: c41131632ae54887433aeb18fe47b3f6c3b76a37
- maquis: 8f7b39faf0721b88b91ae100b490a1ac8f7abcec
Existing production source files remain unmodified. Copies located at games/layout-pilot-*.js.

## Adapters
- TTR: shared panel geometry for board/desk/sidebar; existing map widget, ticket dialog and map gestures remain owner of internal layout.
- Splendor: grouped market/resources/opponents; scoped override of legacy mobile display:contents.
- Project L: market/workbench; existing drag, buttons and puzzle renderers; contractData() supplied by original module for standalone testing only. Actual installed art/puzzle pack not tested. Pilot shows both panels instead of legacy mobile tabs.
- Six nimmt: board, reveal, hand, seats, status, actions, collapsible log; no change to card rules.
- Kingdomino: board, draft, actions, opponent board, optional log/rules; existing SVG board/rotation.
- Maquis: outer shell only, native stage geometry retained. Pilot confines native fixed screen so comparison controls remain reachable.
- Mint Delivery: outer iframe shell only; keep sandbox allow-scripts allow-modals; no origin relaxation, internal DOM access from adapter or game rewrite. Browser test may inspect iframe using Playwright.
- Launcher: labs/layout-pilot.html on local HTTP server, all eleven games. Not deployed on main Pages. Local test host still uses fallback art/avatar and no network or production save. Comparison controls are pilot-only.

## Validation
- 9 previous JavaScript suites, 6153 assertions (including current 1530 pilot geometry assertions).
- Geometry matrix 110/110 across 11 games and 10 modeled viewport sizes, 23 use vertical scroll fallback.
- Stage09 deep browser check: https://github.com/darkru2004/Boardarchive/actions/runs/47332964885 succeeded.
- Stage10 first Chromium run: https://github.com/darkru2004/Boardarchive/actions/runs/47335236124 — original four regression pass; five of seven additional games pass. Splendor mobile panel wrappers become display:contents; Maquis fixed native layer blocks re-enable button and overflows during managed mode. Corrected scoped CSS in 7173299c502b62e33436b8009d63da212ec5044e, second run https://github.com/darkru2004/Boardarchive/actions/runs/47335513641.
- Stage10 browser tests cover local game launch, four actual viewport sizes, nonzero panel rects, visible required regions, restore/re-enable, page errors; log page overflow. These are smoke checks, not visual acceptance or complete move/AI/gesture/network regression.
- CI only runs on isolated branch push; never merge the pilot copies/labs/workflow into production. Production intake should select engine modules/approved adapters only after current main review.
- Stage11 remaining active games audit and regression; physical touch, all game variants, installed art, host/guest and fullscreen behavior still need verification.
