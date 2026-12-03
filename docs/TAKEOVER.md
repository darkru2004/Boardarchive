# Automatic guest substitution
- Immediate, permanent handoff for this game on bye/closed/failed/disconnected/error; no reconnect grace until reconnect is implemented.
- Preserve seat and rules state, hand, scores, resources and round. Select an unused active archive character; fallback baseline AI if no character is available.
- Original record stays remote, with substituteId/substituteName fields, excluded from full-game character stats.
- Update runtime player in place before game-specific lost handlers; public takeover message does not increment game revision. Guests update identity and portrait; older clients ignore new message.
- Changes to cached game identity: Flip 7, The Game, Sushi Go, No Thanks, Point Salad and Six nimmt. No restart or new deck.
- V8 isolated source execution: 29 common assertions passed, 14/14 game-specific replacement moves legal and state intact at handoff. Native Node regression script tests/takeover.test.mjs added, not executed in Node here. These tests exercise the runtime manager and game engines, not mounted browser UI or actual WebRTC. Android devices, browser regression, full games after handoff and expansion modes remain unverified.
- Host disconnect ends session; no reconnect or external network in scope. Run node tools/build.mjs before deployment.
