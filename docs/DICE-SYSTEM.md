# DICE SYSTEM v0.1 — stages 1–3
## Scope
Isolated prototype. Existing game files, game RNG, host, network and service worker are unchanged. Branch only.
## Integration contract
- core/dice.js exports DiceWorld, makeStatic, topFace, facePose, rotate, shapes.
- src/dice.js exports DiceCanvas(canvas).
- Call after authoritative game state has committed a roll. Do not use the renderer to decide the outcome or consume ctx.rng.
- On host/guest use the same authoritative results; seed is presentation-only. Match roll identity in adapter, not implemented here.
- await renderer.roll([{id:'red',type:'d6',result:4,color:'#bd3434',style:'pips'}],{seed:123,onImpact:({kind,strength,id})=>{/* future SFX */}});
- D6 accepts 6 labels, D8 accepts 8. Use faceIndex for repeated labels or nonstandard face layouts. result resolves first matching label. Standard D6 face pairs sum to 7. D8 defaults are provisional, not verified against physical game numbering.
- renderer.show(specs) displays fixed pieces; makeStatic provides a face-up pose for future board adapters.
- renderer.cancel() resolves active promise with cancelled; dispose() stops animations and observer. Reduced-motion and instant mode return settled without animation.
- 1–16 simultaneous dice; simulation fixed 120 Hz. No dependency/CDN needed.
## Survey
Qwixx: six D6, locked colors omitted, state already holds values; CSS tray/die animation currently in game. Flash Point: D6/D8, gunPending separate reroll state. Orchard/Grove/Forage: dice represent deterministic board values, not random roll; use static pose or future state transition adapter. Host has ctx.rng and ctx.fx; avoid touching these from physics.
## Verification
node tests/dice.test.mjs (Node 22+): 160 simulations / 1280 dice, 14 static orientations, seed determinism, target match, bounds, final collision separation, duplicate custom face, invalid input and input labels isolation. Test also executed via JS runtime with equivalent assert shim. Renderer lifecycle and finite Canvas coordinates checked with mocked Canvas and animation frames; actual browser / visual / mobile FPS checks not yet performed.
## Limits
Physics uses quaternion rotation, gravity, approximate floor response based on rotated vertices, horizontal circular collision envelopes, friction and wall bounce. Not a full convex rigid-body solver; airborne collisions use horizontal separation, and the final 0.4s blends to authoritative orientation. Canvas projection is 3D math with 2D drawing, not WebGL; basic polygons/shadows and placeholder glyphs only. No individual locked reroll orchestration, SFX playback, custom artwork, final tray, live network sync or game integration yet.
## Next
Real-browser visual review of bounce, face orientation and clipping; improve rigid-body contacts/settle as needed before final art. Phase 4–6 material/lighting, tray, SFX, interaction. Phase 7–8 device performance/network and full lab. Phase 9–10 integration, offline precache, shared host API.
## Demo
dice-lab/index.html (serve checkout over HTTP, e.g. python -m http.server 8000, then /dice-lab/). Four modes: Qwixx, Flash Point, symbols, 16 dice. Branch preview is not deployed to Pages.
