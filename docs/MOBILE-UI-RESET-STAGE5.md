# MOBILE UI RESET — Stage 5
2026-12-05 | Base 79754e112dbc69913118dd6336a0858ed2fd72cb

Five native mobile portrait styles. S25 Ultra available CSS viewport; no document scroll target. Keep all actionable elements accessible; local horizontal scroll for long collections and existing inner battle scroll for Friday. No global page clipping, no changes to game rules, AI, protocol, data or art IDs.
- Regicide Inferno: enemy/combat fields, persistent deck controls, full-width hand, compact action area. Existing fitHand sizing overridden by portrait-specific tracks; no engine changes.
- Friday: compact five deck stacks and status, maintain existing internal battle scroll; choose/fight/lose actions remain available. 
- Onirim: compact doors and labyrinth, five-card horizontal hand with 44px actions; extension information retained and document scroll fallback permitted when necessary.
- Agent Decker: keep six obstacle cards in 3x2 rows, maximize workspace and hand, compact equipment and log; existing fit function untouched.
- The Game: four piles and hand prioritized. Separate persistent tactical requests/communication-ban from transient dialogue in the presentation markup. Preserve silence and request text and all actions; desktop inline text equivalent.
- Active registry now 34 games: Ohanami and Qwirkle added to follow-up UI workload. Stage 5 cumulative 17/34 after merge.
Static checks: all five modifications reversible to original sources, exact injection anchors and tactical markup replacement. Browser/S25 Ultra and regression tests not executed; inspect actual overflow, selection, hit targets, rare modes and speech expiry before final acceptance.
