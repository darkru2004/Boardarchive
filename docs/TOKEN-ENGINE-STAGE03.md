# Stage 03 — core renderer
Implemented single visual token per logical ID, HTML/SVG fallback, owner/state overlays, keyed reconciliation, masked input validation, keyboard and click intents, destruction. Load src/token-engine.css in the owning document. resolveAnchor(location,zone) must return a dedicated descendant of root or root itself; SVG board coordinates are in that layer's local world units. Use game-specific anchors for SVG zones. No global host changes.

Stage 04 will add stack layout, slots, numeric adapter and render budgets. Stage 05 will add FX/drag adapters and events. setPreferences currently stores preferences only; setView animate/events are not consumed yet. No browser performance or real game integration claim.

Executed 34 checks against the source functions in the isolated JavaScript tool runtime (model and synthetic DOM). Node test files are committed for later execution, not claimed as locally executed. The fake DOM cannot test browser layout, CSS, real image loading, accessibility tree or GPU performance.

No merge.