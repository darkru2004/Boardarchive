# Number Kit — FONT first / numeric FX only

**2026-12-06 사용자 확정 (현행):** HUD·점수판·자원·체력·공격력·정산의 정적 숫자 및 고정 슬롯 카운터는 선택된 폰트로 표시한다. 공용 이미지 아틀라스 10종은 `ctx.numberMotion.popup` 등 일시적인 숫자 FX 전용이다. `tier:'hero'`만으로 이미지를 활성화하지 않는다. **카드 내부 숫자 이미지 변경 절대 금지:** 완성 카드 이미지 및 분리 숫자 PNG 합성, 비용·점수·기호, 기존 렌더러와 에셋 ID를 그대로 보존한다. 지폐·타일 등 구성품 아트도 적용 범위 밖이다. 기존 설정 `numberDefault:'text'`는 공용 FX만 텍스트로 표시하며 게임 고유 카드 이미지를 변경하지 않는다. 아래 과거 단계별 기록 중 HUD 정적 이미지 우선 규칙만 폐기되었다.

Stage 2 only. Game logic, existing card artwork and dice are not changed.
Host and Wi-Fi guest contexts expose `ctx.numbers`. Games opt in explicitly; no DOM-wide scanning or replacement.

## API

- `ctx.numbers.theme` — resolved theme; 31 active game IDs mapped, unknown IDs use classic.
- `ctx.numbers.render(value, {tier:'hero'|'standard'|'text', size?, color?, precision?, image?})` — returns a dedicated span.
- `ctx.numbers.update(span, value, options)` — update the same dedicated node; identical render signatures skip DOM changes.
- `await ctx.numbers.ready()` — optional non-blocking atlas preload; true only after image dimensions validate. First render before completion uses text. Re-render/update after readiness to display artwork.
- `dispose()` — host and guest call on exit and mount failure. Cancels pending callback and releases any owned Blob URL.

HERO uses the selected font except for explicit temporary delta FX (`effect:true`, `semanticRole:'delta'`), where supported strings up to 24 characters may use the atlas; explicit color forces text to preserve readable semantic colors. STANDARD uses a tabular numeric face with existing custom title-font preference. TEXT inherits the existing font. Invalid numeric values display an em dash; string inputs are preserved. Precision is opt-in, 0–6 decimal places. No automatic grouping.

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

## Stage 5 — numeric motion

Host and Wi-Fi guest expose `ctx.numberMotion` alongside `ctx.numbers`. All methods operate on dedicated numeric spans. Initialize using set() to seed the displayed value. The authoritative game state must be updated independently; do not await animations in the game loop.

```js
const scoreNode=ctx.numbers.render(120,{tier:'hero',size:42});
container.append(scoreNode);
ctx.numberMotion.set(scoreNode,120,{tier:'hero',size:42});
// State has already changed to 150; the following is presentation only.
void ctx.numberMotion.change(scoreNode,150,{tier:'hero',size:42,duration:480});
// Damage or recovery:
void ctx.numberMotion.change(hpNode,8,{kind:'health',from:12,tier:'hero'});
// Standalone floating delta:
ctx.numberMotion.popup(anchor,-4,{kind:'score'});
// Final score: running totals by default, or deltas with explicit baseline:
void ctx.numberMotion.settle(totalNode,[12,20,-4],{deltas:true,from:0,duration:300});
```

- count(node,to,opts) animates without popup; change adds a delta popup by default (popup:false suppresses it). On retarget, the counter resumes at its displayed intermediate value, while popup delta compares the last target with the new target unless from is explicitly supplied.
- settle uses up to 32 entries, total animation duration capped at 6 seconds. Larger numeric lists jump directly to final value. Returns {completed,value}; canceled jobs resolve with completed:false. For decimal counts specify precision explicitly.
- set(node,value,opts) cancels in-flight motion; flush() finishes counters immediately and removes popups. dispose() cancels without writing detached game DOM and removes visibility listener.
- Single RAF scheduler per game; 20 Hz maximum intermediate numeric paints, 24 active counter jobs, 6 floating popups; excess jobs snap to final value. No per-counter timers. Popup uses transform/opacity WAAPI and removes itself on completion/cancellation. Background tabs flush. FX motion-off, fast mode, reduced-motion and speed preferences respected.
- Popup defaults: positive gold, negative red with small horizontal shake, positive health green; large absolute deltas (20 by default) get stronger scale. art defaults to true for temporary delta FX; art:false forces text. Existing FX float API remains unchanged; games should use one popup path per event. Sound remains the existing game/FX responsibility, avoiding duplicate SFX.
- Stage 5 tests: 24 deterministic mocked scheduler/DOM checks. Run: node tests/number-motion.test.mjs. Real browser/FPS verification and actual game adoption are stage 6–7.

## Stage 6 — five-game pilot

Use `ctx.numberMotion.bind(parent,key,value,options)` after parent is connected. It retains a dedicated number span across wholesale board redraws; the key is stable per game session. Optional prefix/suffix are static per key. Defaults to counter animation without popup; set popup:true only when no existing score/damage popup is used. Never bind an interactive control or card number. Atlas preloads asynchronously; missing art stays readable. Keep active counter numbers separate from labels.

| Game | HERO / animated | STANDARD / animated | protected |
|---|---|---|---|
| Flip 7 | own total and current round | rival scores | card art, target 200, logs |
| Azul | own score | rival scores | tiles, existing wall and floor effects |
| Flash Point | rescued, lost, structure, active AP | duplicate sidebar AP | board SVG, dice, action pips |
| Qwixx | own total | rival scores | 44-cell sheet, variant marks and dice |
| Regicide Inferno | current enemy HP and attack, damage and healing popups | HP maximum | HP bar, nonnumeric combat FX, card art |

All legacy counters still render if context is absent. Do not pass legacy FX a value where the new motion engine owns the counter. The generic archive final-results overlay is not changed. Full browser and mobile FPS checks remain stage 7. Ten deterministic redraw checks in tests/number-bind.test.mjs supplement the 44 foundation checks.

Pilot v2 was ported onto main commit 9991f906b57cbdbe97ee082ae2e8d472f61f6b9a to avoid reverting concurrent UI/league work. Review against current main again before merging.

## Release v3

Regicide Inferno now separates the large HP readout from a thin progress bar. HERO current HP and attack use the fantasy atlas; damage and cleric recovery popups use the atlas with legacy FX fallback. The existing maximum HP, attack/damage arithmetic, card artwork and nonnumeric FX are preserved. Requires the common number-kit asset JSON imported on the local device for actual artwork. No automatic art download is implied. Ported all five pilot integrations to main snapshot 2f8ccb18733bd4d2601495d1660229e7b0b5dd82 without reverting later game changes.

## Regicide Inferno consistency v4

All live numeric HUD readouts (HP/max HP, attack/shield, turns, four pile counts, enemy-zone total), selection preview values, damage payment/selection counts, jester attack, pile/detail dialogs and end summary now use the same HERO fantasy atlas. Static informational values snap; live counters retain motion. Numeric combat popups (damage, multiplier, shield, recovery, retaliation, attack increase) use atlas artwork with plain-text labels and legacy FX fallback. Rules prose, logs, card faces and fallback card indices remain intact. Pile FX reads counts from state instead of rendered text. The shared popup helper adds optional prefix/suffix, signed:false, glyphPrefix:'×', offsetY, and an async atlas-ready repaint guarded by popup lifetime. 10 extra mocked popup tests. Browser/device visual validation remains required; import the common asset JSON on the device.


**2026-12-07 소유권:** 일반 정적 숫자 서체는 테마 마스터가 활성 UI 테마로 결정. 아틀라스·FX 선택 및 렌더링·모션·팝업·카운트업은 통합 연출 마스터 단독 담당. 기존 숫자 FX 데이터/계약 유지. 디자인 탭의 독립 숫자 테마 선택 금지.

## LOBO 77 — 일시적 합계 공개 예외 (2026-12-11)
사용자 요청에 따라 로보77의 중앙 합계는 카드 제출마다 잠깐 공개되는 숫자 FX로 분류한다. 추천 테마 `casino`의 기존 아틀라스를 사용하며, 선택한 테마 및 숫자 텍스트 전용 설정과 미설치 fallback을 존중한다. `transient-total`은 로보77에서만 허용한다. 기존 350ms 카운트와 1.6초 표시/450ms 페이드, 카드·나머지 HUD·규칙은 유지한다.
