# THEME MASTER RESET — Stage 1: evidence and design ownership

2026-12-04 | main a4b449c1831ac729ce3f9dfb75c1bb5f85389f64

Status: audit and baseline only. Stage 1 supersedes previous "theme complete" claims, NOT production behavior. Preserve current live code and user settings until validated replacement. No per-game edits during this phase.

## 1. Failure sample: user's Flip 7 mobile portrait screenshot (709 × 1536)

Visible evidence: casino-green/orange illustrated background and card faces; brown/gold ornate frames and buttons; human cumulative score uses decorative orange image 0 while /200 is white text, opposing totals white text; human round 26 uses decorative digits while the same line contains text count and projected score; opponent round 46/12 are text; names/status and scores compete for width; button and panel borders dominate; top bar, draw area, cards, score, action and log lack a common typographic hierarchy. Card art identity is valid and must not be recolored. Screenshot alone cannot determine device cache, selected theme, installed asset keys, computed font family or exact CSS owner. Do not claim these measured.

Source corroboration (games/flip7.js): lines 112/117 card and board art are separate; 114 seat panel/score roles; 119 header and other direct labels; 137 round/deck strings; 141 total tier human hero vs opponents standard, suffix literal /200; 143 round score same tier split, count and projected text. This is not a color-only defect. Identical semantic score fields must share a numeric contract regardless of seat.

## 2. Registered source census

35 entries / 32 active, all 32 active have common UI role references, 6 use direct shared number/numberMotion APIs, 28 reference common font variables, 1264 literal font-size declarations, 16 legacy skin-reference games, 4 Shadow DOM references, 1 iframe references. Numeric callers: regicide-inferno, UNO, Flip7, Flash Point, Qwixx, Azul. The other 26 active entry files have no direct common numeric API reference; may have literal text, separate art or transitive helper. These are static coverage indicators, not 32 live UI passes. No user IndexedDB access. Retired entries excluded from active denominator, Agent Decker remains active but AUTO excluded. Mint Delivery renderer hold remains.

Evidence files: docs/THEME-V3-STAGE1-AUDIT.json; tools/theme-v3-audit.mjs. Run node tools/theme-v3-audit.mjs --check-baseline on baseline source.

## 3. Current decision conflicts

- core/theme-spec.js: RECOMMENDED is V2 recommendations, 8 component domains, but no numeric semantic role taxonomy/token policy. core/ui-kit.js: v1 AUTO resolves CLASSIC; geometry and paint are coupled. src/host.js lines 193–201, 297–305: legacy skins, fonts, UI kit and number kit initialize before V2; old kit remains for role geometry. src/theme-host.js: pilot selection, auto excludes, installed legacy atlas/font can pin old theme; old explicit UI choice can prevent V2. CSS overlays cannot reliably own all unannotated content. src/options.js lines 24/34: legacy recommendation displayed separately. src/number-kit.js: GAME_THEMES duplicate; tier hero vs standard determines atlas; number-motion delegates to this tier; fontkit.js: FONT_PROFILES and fontThemeFor independent including TTR special-case; theme adapter separate profiles and font selection. Dice common presenter partially consumes ctx.design. No unified token theme contract yet. Frame/photo/card identities distinct from decorative theme.

## 4. Proposed master contract (implementation starts Stage 2)

Single immutable resolved ThemeContext per game launch, passed to every renderer and settings display. Separate semantic game state/identity from visual tokens. Priority: explicit OFF -> original renderer; explicit user game+component preference -> game theme -> global component -> global theme -> recommended -> safe neutral fallback. User asset resolution separately: valid per-game slot -> valid global slot -> selected-theme slot -> selected-theme built-in -> procedural fallback. Installed atlas/font for OTHER theme is not a reason to pin whole component; only explicit preference may pin. Don't delete old assets, old settings or saved games. Clarify explicit migrated overrides separately, preview diff before writes. No duplicate active owner per semantic role; don't use CLASSIC as global geometry/paint marker in final architecture. Layout metrics are theme-neutral. No blanket DOM rewriting of gameplay text.

### Proposed semantic numeric roles

- card-face: game identity/art and readability; preserve printed digit/symbol art, not a theme atlas target.
- score-total: same renderer, baseline, size tier and number policy for every player; target/denominator aligned as distinct supporting token; no hero-only-by-human.
- score-round, score-projected: same number renderer and typography per semantic role across seats.
- resource/count, turn/round, deck-remaining, objective/progress: standard tabular numeral text with common font; resource icons retain semantic colors.
- delta/celebration: temporary motion, decorative atlas optional; never change authoritative numbers or input.
- Body/table/log/labels: no image digits embedded in prose, use consistent text. Atlas only complete numeric token at sufficiently large visible size, uniform glyph height/width/spacing, accessible text equivalent, fallback same type scale; no decorative atlas on 12px tiny stat.
- Distinguish minus/plus/decimal/percent/fraction and score cap, don't silently substitute ambiguous glyphs. Leading zeros follow game rule.
- Proposed mobile logical px baseline at 390 CSS px: title 22–26, total 22–28, round score 16–18, body/buttons 14–16, label/log 12–14; same role uses same size per view, exceptions documented for layout rather than seat. Body line-height ≥1.35; log 1.45; standard digits tabular lining; no horizontal clipped critical values. Touch controls target 44×44 CSS px when applicable. These are candidate standards pending Stage 2 and visual tests, not a measured screenshot CSS size.
- UI semantic roles: screen chrome, panel-player, panel-table, panel-log, button primary/secondary/danger/disabled, avatar states, speech/thought, counter/slots. Palette, corner treatment, outlines, shadows, material, spacing tokens and typography must be intentionally paired. Target contrast 4.5:1 standard text, 3:1 large text and meaningful nontext where applicable; do not recolor semantic player/dice/card/terrain colors.
- Theme palettes and material definitions in one registry; numeric atlas and fonts are assets within it, not alternate selectors. 10 themes remain, code-first reuse existing assets, only missing assets requested. Token/dice appearance adapter follows same ThemeContext; never change token type or dice result.
- Device baseline mobile portrait 360/390/430, tablet landscape 1280×800, desktop 1920×1080 (plus existing layout modes); screenshot comparing same deterministic state with OFF and changed theme. Compare bounding boxes, overflow, text contrasts, numeric role/style, actual asset source, interactive state and focus. Preserve board/card geometry and touch targets.
- Per-role runtime trace must report requested/resolved theme, owner, source, number role/mode, font family, reasons for fallback. Do not call a game passed merely because data attribute contains theme name.

## 5. Reboot sequence / stop criteria

1 Audit evidence + baseline (this change).
2 Design system specification: reference scene with ALL semantic roles, type scale, 10 palette/material/asset contracts; make Flip7 reference with fixed state. No production edits.
3 One resolver & preference contract; numeric/font/icon/media/token registry integration. Validate user overrides and OFF.
4 Shared presentation renderer + host ownership; legacy is explicit fallback, not a second concurrent paint owner; shadow and iframe contracts; no rule/AI/network changes.
5 Real Flip7 reference pilot: total, target, round, projected, deck, counters, status/labels, buttons and log all tested; image/text fallback. User acceptance before bulk migration.
6 Role-only adapters/game UI instrumentation when necessary, with scoped, explicitly approved presentation-only changes. Shared host alone cannot repair literal numeric fields or missing roles. Preserve original game logic and data.
7 All eligible game visual/interaction/performance test by viewport; screenshot artifacts per theme; exceptions explicit. Real device and online tests tracked separately.
8 Migration and release only after evidence; atomic compare-write, rollback, no user settings lost. No unvalidated global activation.

Stage 1 acceptance: audited every registered source, exact reference numbers, identified decision ownership defects, proposed semantic numeric/type/role standards and staged proof. No claim of a corrected production screenshot.
