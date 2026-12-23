# Wi-Fi multiplayer v1 (experimental)

- `sdk/core/multiplayer.js`: native WebRTC ordered data channel. No signaling service, external CDN, STUN or TURN by default. Non-trickle ICE and manual offer/answer exchange.
- `labs/multiplayer/index.html`: standalone two-device test; no existing game, record, settings, storage, service worker or manifest changed.
- Start both devices on the same Wi-Fi. Host creates an offer, guest pastes it and creates an answer, host pastes the answer. Share via OS share sheet or clipboard. Use HTTPS or localhost.
- The host owns the state and RNG; the guest submits actions, not state. A monotonically increasing revision rejects stale requests. Each game must provide a pure reducer that validates the actual sender seat and legal move, and an explicit per-seat view projection. Only guest view is transmitted; never send the full state, RNG or deck. The host is trusted.
- Two human endpoints (seat 0 host, seat 1 guest); AI may be run by the game host. For integration, map transport seat IDs to actual game seats. Existing sdk/core/seating.js currently supports one human, so no existing games are opted in automatically.
- On disconnect the demo disables play. Reconnect, host migration, QR pairing, assets sync, game integration, and PWA precache inclusion are not implemented in this prototype. Browser/network restrictions can prevent direct LAN connections. Keep both devices awake.
- Before merging into production: test actual Android and tablet LAN connection and disconnection; run current archive regression tests and regenerate precache with node tools/build.mjs if enabling offline installation.
