# MOBILE UI RESET — Stage 3 representative games
2026-12-05 | Base 4c241fa70e7406a60a0633a878ace48f9924baf7
Mobile portrait only, native per-game CSS. Galaxy S25 Ultra available CSS viewport, no page scroll target; no document overflow lock. Speech overlays do not reserve space. Existing artwork, rules, AI, protocol, game IDs unchanged.
- Flip 7: compact visible opponent seats first; larger central deck/latest and own cards; history collapsible in portrait; center speech overlay above decision (no reserved speech column). Existing long-dialogue geometry test adjusted to use center panel bounds in portrait. Speech near the specific speaker avatar and 6-seat device fit remain visual validation targets.
- UNO: expanded center cards/hand; compact opponents; viewport-filling min-height with visible overflow fallback; speech non-interactive overlay. 
- Splendor: larger market cards with width/height constraints, compact resources, flex market region; modal fixed in mobile portrait. No art redraw.
- Kingdomino: compact opponent previews; two draft columns; own kingdom prioritized, native SVG/drop geometry untouched. Both draft rows remain accessible.
- Qwixx: own score sheet and 4:1 dice tray prioritized; compact rival sheets, speech overlay, log/rules side by side. All variants retain their controls.
- Stage 1/2 are separate unmerged PRs #67/#69. Verify combined behavior after integration.
- Static patch checks only; no browser or real-device pass asserted. Test 360x800, 390x844, 412x915, 430x932 and actual S25 Ultra; all player counts, modes, maximal cards, scrollHeight/Width, overlay geometry, controls and network role. Do not merge on assumption of visual success.
