# MOBILE UI RESET — Stage 7
2026-12-05 | Base 6ddb7322ba47d670cfc9e6cef54088a1a10dc0c8

Four native mobile portrait CSS-only changes. Board-first, no document-scroll target, local scroll or page fallback where necessary. No map coordinate, route, zoom, movement, engine, AI, network, asset ID or game-data changes.
- Flash Point: full available map width with native 10:8 SVG, compact mission meters and active firefighter, four-column action controls, crew and speech overlays. Expert-mode extra actions remain available.
- Maquis: preserve scaled 1.4156 map and location hit geometry, compact resource/track HUD, quick actions first and local HUD scroll. Existing log popup remains available. No map stretching.
- Mint Delivery: independent iframe portrait styles; preserve native 5:3 map and zoom, compact cargo/action area, local market/player scrolling, speech overlay. Existing iframe messaging and sandbox untouched.
- Ticket to Ride: board camera/filter/route selection retained; map panel gains flex space, compressed seats, non-interactive speech (only active utterances, not history), horizontal local market/hand navigation, tickets/log local scroll. All map editions retain existing assets and logic.
- 4/4 exact reversible CSS-only changes. No browser or S25 Ultra tests executed. Fullscreen scroll, route selection and hit targets, expert actions, delivery modes, large player counts and local-scroll reachability must be verified. 29/34 game-specific patches after merge.
