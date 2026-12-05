# MOBILE UI RESET — Stage 9 round 2
2026-12-05 | Base 5048b8c9631e24f2ceac29713e021eaa6d0d2a16

Round 1: https://github.com/darkru2004/Boardarchive/actions/runs/47452069608
412x915, max seats: 13 PASS, 11 REVIEW for measured vertical overflow, 10 incomplete (6 duplicate catalog locator, 3 game setup/selector, 1 modal intercepted fullscreen click). No measured horizontal overflow. All active JS syntax passed. At 390x844 LAMA also exceeds the viewport by 18px.

Corrections: use unique allGrid catalog selector; select The Game/Azul mode and Project L market view; handle normal Exploding Kittens modal through legal visible controls (blocked/obscured is REVIEW, not PASS); deterministic startup random seed. Remove redundant outer archive portrait padding; targeted individual CSS tuning for Flip7, Point Salad, LAMA, 6 nimmt, Patchwork, Flash Point, Ticket to Ride, 13 Clues, Embalming Girl, Mint Delivery. Small outer overflow in SEALED/Ohanami/Mint Delivery addressed by shared host padding adjustment, not by deleting content. 13 Clues notebook and opponents, Point Salad opponents and Mint Delivery side areas use local scroll when necessary. No hidden-page-overflow workaround. No rule/AI/data/asset changes.

Round 2 must actually run before claiming any improvement. Inspect clipping, scroll reachability, overlay geometry, forced modal and board aspect. Real S25 Ultra remains untested. This supersedes first audit PR #84; do not treat it as full acceptance.

## Round 2 result and round 3
Run 47453080586: syntax PASS; 412x915 27/34 PASS, 390x844 23/34 PASS, landscape initial mount 33/34 PASS (does not prove layout parity). 412x915 remaining: Embalming Girl 32px, Patchwork 56px, Flash Point 57px, TTR 10px, Mint iframe 21px; Friday level prompt blocked menu, Project L marker incomplete. Smaller viewport also found Flip7 45px, 6 nimmt 17px, Point Salad 19px, The Game 34px and Sprawlopolis 28px. Round 3 compacts measured areas and makes some opponent strips horizontally scrollable; board and card sizing constrained where necessary; Friday chooses real level, Project L waits for actual market rendering, failed cases record DOM diagnostics. No approval yet; no physical-device, full-turn or guest/host certification.
