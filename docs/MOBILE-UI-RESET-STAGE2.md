# MOBILE UI RESET — Stage 2 / acceptance standard
2026-12-05 | Base 4c241fa70e7406a60a0633a878ace48f9924baf7

## Mandatory mobile portrait standard
- Galaxy S25 Ultra, actual available CSS viewport in fullscreen; no device-pixel hardcoding. Fully use the visible area with no document scrolling by default. If an essential game action/board cannot reasonably fit, prefer local scroll/zoom/overlay; document scrolling is an explicit per-game last resort, never blanket overflow:hidden.
- Speech is a transient non-modal overlay, outside layout flow. No reserved speech-only rows, columns, or empty boxes. Must not move avatars, cards, board or action buttons. Avoid covering touch targets; long text wraps/clamps with history accessible. Apply in individual games during stages 3–8, not as a forced shared layout.
- Flip 7 speech stability fix is not an overall UI pass; retain as first redesign candidate.
- Keep native layouts, card proportions, existing rules/AI/network/data/art IDs. No change to existing desktop/landscape layout.

## Stage 2 implementation
- Single host/guest floating game menu in mobile portrait, retaining immersive behavior and ordinary desktop bar.
- Browser fullscreen always targets document.documentElement. One toggle item reports current state, unsupported API or failure; manual user gesture. Existing menu position retained, so opening menu then tapping fullscreen is intentionally two taps, pending game-specific hit-target/overlap validation.
- Exit confirmation and BGM mirror their existing buttons; observers and fullscreen listeners disposed on cleanup, reconnect and mount failure. 13 Clues delegates to the same function, redundant mobile button hidden.
- Keep the reconnect button and existing routing/exit-fullscreen policy. No global scroll locking, no game layout edits.
- Stage 1 is separate PR #67; this branch starts at current main. Static checks only. Browser full-screen and S25 Ultra validation pending.
