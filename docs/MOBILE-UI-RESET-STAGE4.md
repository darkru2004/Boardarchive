# MOBILE UI RESET — Stage 4
2026-12-05 | Base 0a906a6b0d1d61f1a127dd74ce629e4c3d1b5d9b

Seven game-specific portrait CSS patches, no shared layout. S25 Ultra fullscreen, no document scroll by default; local horizontal scroll for long hands and rival panels, no global clipping. Speech out of flow and non-interactive. No rule/AI/protocol/data/art ID changes.
- No Thanks: remove the actual reserved fourth speech grid row, compact 3-column opponent lanes and enlarge central table.
- Skyjo: own tableau prioritized; rivals in horizontal strip, speech over log, round result overlay.
- LAMA: compact opponents, enlarged central cards and hand, speech overlay.
- 6 nimmt: retain four visible rows and large horizontal hand, compact up to ten seats, speech overlay.
- Point Salad: market width constrained, own cards and compact rivals, transient speech overlay.
- Sushi Go: horizontal rival collections, own collection and larger hand, speech overlay.
- Exploding Kittens: two main piles with status beneath, enlarged hand, non-blocking speech and fixed special-action modal.

Static checks: exact single injection anchor per game, reverting the CSS additions reproduces original source. Browser and device tests not executed. In particular verify maximum players, rare modes, card selection, scroll measurements and popup overlap. No visual acceptance claimed. User authorized direct merge after code review.
