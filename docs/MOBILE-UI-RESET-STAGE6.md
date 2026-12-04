# MOBILE UI RESET — Stage 6
2026-12-05 | Base cef5e4f49e504162a295b9e55b52c2abdefe93d2

Eight native portrait CSS-only changes. S25 Ultra available fullscreen viewport; page scroll is a fallback, not a goal. Preserve original board geometry, SVG viewBox, drag/drop handlers, snap/rotation, zoom, game rules, AI, network and asset IDs.
- Project L: compact market and actions, maximize active puzzle workspace; retain existing portrait tile artwork ratio and inventory input.
- Patchwork: compact opponent preview/time track/market; own 9x9 board gets priority, speech overlay, expanded opponent remains accessible.
- Azul: factories/central market and player board compressed, own tile sizes use board container width; opponent expand retained, speech overlay.
- Orchard/Grove/Forage: shared existing independent Shadow DOM UI retained, larger playable board, compact hand and controls, local overflow for recipe/options; identical treatment because they already share the same UI design. No rules changed.
- Sprawlopolis: flexible taller map, retain board view/zoom/drag, compact goals and controls, speech non-interactive.
- Qwirkle: keep existing VisualViewport measurement, enlarge board allocation, preserve rack and pan/zoom; remove root overflow clipping in portrait, note remains accessible.
- Static source-diff reversibility 8/8; browser/real device tests not executed here. Check maximum board extent, expanded opponent, recipe/special placement, Project L full workbench, drag hit tests and tiny screens before visual acceptance. 25/34 game-specific patches after merge.
