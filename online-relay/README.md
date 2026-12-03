# Online relay (stage 1, not yet connected to the games)

This Worker is an isolated transport service. Host remains authoritative. Existing WebRTC paths and game engines are unchanged. SQLite Durable Object per six-digit room, maximum four humans, fixed 6h expiry, Hibernation WebSockets. Server persists seat credential hashes and room metadata only; no hands, game snapshots or action history are stored. The room code is an invitation, NOT a credential; anyone who guesses it before lock can request a free seat. Host must check lobby participants before starting and may remove unknown seats. Do not publicly post room codes. No production claim until integration and external tests.

## Deploy only after review
- Cloudflare Free account; no domain or payment required for this configuration.
- GitHub repository root directory `online-relay`; branch `feature/online-relay`.
- Wrangler 4.36+ (prefer current stable). From online-relay: `npx wrangler@latest deploy`. Set ALLOWED_ORIGINS to the actual Pages origin (default https://darkru2004.github.io; no path or trailing slash). Use a distinct rate-limit namespace ID if account already uses these IDs. No API token is required in the game code.
- Health check GET /health; expect {"ok":true,"protocol":1}.
- Local pure tests: `node online-relay/protocol.test.mjs` from repo root. Real Workers/Miniflare tests and deployment remain required.

## Client protocol
POST /v1/rooms {game,capacity} -> {code,seat:0,token,game,capacity,expires}.
POST /v1/rooms/:code/join {game} -> {seat,token,...}; seat reserved until host kick before lock or room expiry.
POST /v1/rooms/:code/ticket {seat,token} -> {ticket,expires}; use within 30s; only newest ticket per seat, single-use.
WebSocket /v1/rooms/:code/socket with subprotocols ["ba-v1","ticket."+ticket]. Server replies ba-v1. Do not put long-lived tokens in URL, logs or invite links. Store token locally for reattach; client integration pending.
Events welcome, presence, data, unavailable, error, pong. Send {type:"data",to:seat,payload:{kind,payload,...}}; actual sender bound to socket, only host<->guest allowed. Host lock prevents fresh joins, kick frees a pre-start reservation, end deletes room. Ping optional. Replacement closes old socket. No buffering while offline; host must republish seat view on reattach. Limits: 64KiB UTF-8 frame, 30 frames/s/socket; approximate per-IP Worker limits. Hibernation restores attachment.
No host migration or game persistence; host refresh recovery requires separate client snapshot/checkpoint implementation. Cloudflare receives transient message contents over TLS; not end-to-end encrypted. Actual cross-origin, Durable Object, WebSocket upgrade and browser behavior need deployment verification.

## Cloudflare Git build
Production branch: `feature/online-relay`; root directory: `online-relay`; build command: `npm test`; deploy command: `npx wrangler deploy`. Retry of a prior main build may retain its original ref; trigger a fresh build from the configured branch instead.

Connection generation: presence.seats[].connection is a fresh public random ID on each accepted socket. Clients retire old virtual links when this changes, even if no offline presence is seen. Host sends {type:'lock',slots:[1,3]} to atomically seal exact online seats and remove other reservations; empty or invalid selections rejected. Existing bare lock remains supported. Live Cloudflare execution must be checked after auto-deploy.
