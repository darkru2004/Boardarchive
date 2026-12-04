# MOBILE UI RESET — Stage 8
2026-12-05 | Base 9de85681d5648bbd5dab769ae1a0b5d487035d5d

Five native portrait CSS-only changes. S25 Ultra fullscreen and no document scroll target; local scroll or page fallback where content cannot fit. No rule, AI, protocol, data, scenario, art ID, or card geometry changes.
- Bohnanza: trade and own hand prioritized, compact opponent fields and negotiation history, speech overlay with visual fade; existing historical negotiation voice stays inline. Existing bubble may reappear on rerender because its source is the most recent event; timing requires validation.
- 13 Clues: compact visible cases and notebook, 44px deduction/action buttons, speech overlay, preserve investigation history.
- Embalming Girl: absolute bubble slots (no reserved space), retain public claims and private/action logs, larger scrollable hand, final reveal unchanged.
- SEALED: case name retained, compact card table and combination controls, preserve density choice and reader; SE2 separate presentation tuned, shelf and adult lock unchanged.
- Ohanami: preserve existing viewport fit, card engine and garden scroll; compact seats and larger destination targets, empty destination space removed.
- Exact reversible CSS-only diff 5/5. Browser/real device tests not executed. Verify 34/34 integrated mobile layouts in stage 9, including maximal player counts, speech, full game turns, dialogs, scroll and drag/zoom.
