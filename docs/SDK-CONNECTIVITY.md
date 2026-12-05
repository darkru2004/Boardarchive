# SDK stage 6 — connection regression
2026-12-05. Latest registry observed 16 active network titles, 15 up to four humans and Patchwork two. Ticket to Ride is now included. No game rule, AI, UI, protocol, server, or asset changes.
- Native registered engine matrix, variants, takeover, private views, invalid moves, TTR dedicated map/person-count checks; actual results come from CI, not this plan.
- Common mock protocol, simultaneous picks, reconnect, wrong credential rejection, disconnect isolation.
- One real production Worker WSS room with four clients in Chromium, using candidate core modules under the permitted Pages origin. Room is temporary and closed on completion/failure. Tests shared transport and game-session projection with synthetic hands, not actual UNO game UI or separate physical devices. No room code or credential is logged.
- Still separate: complete per-game UI multiplayer sessions, physical cross-network devices, sustained real-world network quality, actual bot scheduler in every mounted game. Host page reload or connection migration remains unsupported. No support expansion based on this audit.
