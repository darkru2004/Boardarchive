# Number Kit v1 — shared numeric presentation contract

Stage 2 only. Game logic, existing card artwork and dice are not changed.
Host and Wi-Fi guest contexts expose `ctx.numbers`. Games opt in explicitly; no DOM-wide scanning or replacement.

## API

- `ctx.numbers.theme` — resolved theme; 31 active game IDs mapped, unknown IDs use classic.
- `ctx.numbers.render(value, {tier:'hero'|'standard'|'text', size?, color?, precision?, image?})` — returns a dedicated span.
- `ctx.numbers.update(span, value, options)` — update the same dedicated node; identical render signatures skip DOM changes.
- `await ctx.numbers.ready()` — optional non-blocking atlas preload; true only after image dimensions validate. First render before completion uses text. Re-render/update after readiness to display artwork.
- `dispose()` — host and guest call on exit and mount failure. Cancels pending callback and releases any owned Blob URL.

HERO uses atlas only for supported strings up to 24 characters; explicit color forces text to preserve readable semantic colors. STANDARD uses a tabular numeric face with existing custom title-font preference. TEXT inherits the existing font. Invalid numeric values display an em dash; string inputs are preserved. Precision is opt-in, 0–6 decimal places. No automatic grouping.

## Atlas contract

Common asset JSON: format boardarchive-assets, schemaVersion 1, gameId all, images map.
Key: number:<theme>:atlas. Value: PNG/WebP data URL (or {dataUrl: ...}).
Uses existing common asset import/export and portraits store. No executable code in asset files.
Themes: classic, casino, retro, casual, mystery, modern, industrial, fantasy, nature, vintage.
Runtime atlas is exactly 800 x 960 px, five columns and four rows, 160 x 240 px per cell, transparent background. Maximum encoded data URL length 2 MiB.
Order is fixed (left to right, top to bottom):

| row | c1 | c2 | c3 | c4 | c5 |
|---|---|---|---|---|---|
| 1 | 0 | 1 | 2 | 3 | 4 |
| 2 | 5 | 6 | 7 | 8 | 9 |
| 3 | + | − | × | ÷ | = |
| 4 | % | : | / | . | , |

ASCII hyphen aliases minus. Use shared baseline, optical alignment, transparent cell gutters, and no borders or labels. Check small sizes; standard text should remain legible at 12–16 px. Hero glyphs are intended for larger numbers. Check dark and light surfaces before shipping artwork.

## Integration example

```js
const node = ctx.numbers.render(score, {tier:'hero',size:42});
container.append(node);
ctx.numbers.ready().then(ok => {
  if (ok && node.isConnected) ctx.numbers.update(node, currentScore, {tier:'hero',size:42});
});
// On actual score updates:
ctx.numbers.update(node, currentScore, {tier:'hero',size:42});
```

Use a dedicated span; do not pass an existing counter container with labels or other children to update().
Shadow DOM works with returned nodes because presentation styles are local; do not blindly style all numeric text.
Never replace SEALED puzzle clues, existing card digits, dice pips, rules text or logs automatically.
Existing FX float remains unchanged until stage 5. Do not play audio or advance game state from presentation code.

## Verification and remaining work

Stage 2 uses a single shared module. 20 checks run against saved source using pure functions and mocked DOM/Image: theme map, glyph positions, formatting, invalid input, load/missing/invalid-size fallback, mode transitions, explicit colors, cleanup, pending disposal. Browser and visual tests are still required. No actual atlas artwork is included in stage 2. Stage 3 creates the ten atlases; later stages integrate selected games and benchmark mobile performance.
