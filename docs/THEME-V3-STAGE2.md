# THEME MASTER V3 — Stage 2 integrated design standard

2026-12-04 | isolated branch theme/v3-stage2-spec | no main or game changes.

Stage 1 evidence retained. New single registry core/theme-v3-spec.js extends the ten existing V2 palettes with explicit font slots, numeric roles, material, asset scope, dice/token intent and role-neutral geometry. Existing ID keys are preserved; no new art or installed font assumed. Ten themes are visual families with distinct finishes, not ten game skins. Token materials are design intents only; the token engine was not present at the inspected main paths. Adapter compatibility is Stage 4.

## Numeric & font contract

Every authoritative live numeric role is text by default, with tabular lining digits, explicit semantic role and shared size/weight (never based on player identity). Score totals 24px/800, target 14px/600, round and projected 16px/700, deck/round/count/progress 14px/600, resources 16px/700, delta 28px/800. Image atlas optional only on isolated temporary delta/celebration at >=28px, same value accessible, exact selected theme atlas; not a mixture within authoritative score. This is a deliberate stricter design decision compared to Stage 1 draft; user may approve a different single policy for all seats at Stage 5, not a human-only exception. Existing ten atlas asset keys retained. Text fallback uses selected theme number font. No automatic font downloads or font file claims; font stacks are system fallback candidates, actual Korean and digit font availability must be tested on devices. Body 14px line 1.45, button 16px line 1.4, title 24px, label 12px, log/speech 13px. Same role metrics across all themes. Glyphs on game cards are game identity. No automatic replacement of numbers in arbitrary strings.

## Scene and geometry

theme-lab-v3/index.html: fixed Flip7-like reference state based on screenshot; original card art not bundled, neutral card stand-ins are kept identical across themes. No actual game logic, AI, state or DB writes. Header, draw area, three player panels, scores and targets, round/projected/counts, actions, log. Extra sample roles show speech/thought, resource, delta, slot, die, chip, disabled/danger/icon. Dice/token samples are CSS placeholders, NOT verified engine materials. 360/390/430 mobile and 1280/1920 landscape. Mobile two opponents below one full-width player; score line independent of name width. At >=760 all three seats side by side. 44px button minimum. Existing game layout not modified. Proposed appearance uses 10 distinct finish tokens, palette, font/number stacks and radius; actual procedural texture approximations not new art. Color contrast checked for 5 text pairs per theme, no claim of full visual accessibility certification.

## Acceptance

Node contract tests: IDs, asset scopes, materials, type/number contract, text color contrast >=4.5, geometry. Chromium 50 fixed-scene cases: matching score font/size/weight/mode across players, same round/projected size, no critical overflow, 44px targets, distinct background/panel paint and identical card identity. Screenshots for 10 mobile themes plus casino 1280/1920. No actual device tests, actual theme atlas loading, gameplay, installed user fonts, or real game rendering claimed. Stage 3 single resolver; Stage 4 engine adapters; Stage 5 real Flip7 acceptance before bulk migration.
