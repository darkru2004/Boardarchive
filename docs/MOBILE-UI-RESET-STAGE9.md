# MOBILE UI RESET — Stage 9 verification
2026-12-05 | Base 4bc220bfda301cb7e30c3989a825b0967d2339cd

34 active games (registry parity asserted). Prior stage 5 and 7 board interaction jobs, stage 8 Ohanami mobile job and latest main Pages deployment succeeded. Those do not certify all-game no-scroll acceptance.

## New executable audit
- Actual Archive host, not a mock. Max registered seat count, separate browser context per game; special initial setup actions for the relevant titles. Initial game-state screenshot and measured page overflow, nested scroll, visible title candidates, menu visibility, JavaScript errors, and fullscreen enter/exit target in portrait.
- 412x915 and 390x844 CSS portrait proxies plus 915x412 landscape. 34 x 3 = 102 initial-state cases. These are emulated viewports, not measured S25 Ultra hardware.
- Each game reports PASS (no detected issue), REVIEW (candidate issue), or FAIL (runtime/setup error); review is non-green so a scroll exception cannot silently become acceptance. Results and screenshots persist in CI artifacts even on failure. Explicit syntax job checks all active game files and host.
- Limitations: initial-state audit, not full-turn coverage; title candidates need semantic review; transient speech may not be present at sample time, no full geometry drift assertion; iframe metrics are measured separately. Real device, maximal late-game contents, guest/host multiplayer, PC desktop, drag/pan and action-specific tests remain separate acceptance items. Setup selector failures must be distinguished from game failures. Never certify a game simply because this test file exists.
- Stage 9 test-only branch. Do not merge an unreviewed red audit as a completed verification. Fix confirmed defects individually, re-run affected cases, retain data and rules.
