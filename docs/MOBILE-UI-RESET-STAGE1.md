# MOBILE UI RESET — Stage 1
2026-12-05 | Base 6f10129fb242aecc17a0e2575c3c9398e257f9c7

- Scope: all 32 active games; mobile portrait only, <=700 CSS px. Existing desktop/landscape styles untouched.
- Host title hidden for non-immersive mobile games; already-immersive games retain existing behavior. Preserve exit, BGM, and other controls. Fullscreen parity belongs to Stage 2.
- Confirmed redundant play-header labels: No Thanks, Skyjo, LAMA, Point Salad, Sushi Go, Azul, 13 Clues, Flash Point, Maquis, Onirim; separate Shadow DOM/iframe CSS for Orchard, Grove, Forage, Bohnanza and Mint Delivery.
- Preserve Flip 7 mode, Ticket to Ride map/edition, SEALED scenario name, setup/modal/rule titles, card artwork, scores, counters and buttons. No rule/AI/data/art-ID or protocol changes. Flip 7 remains a priority for game-specific redesign; speech fix alone is not UI completion.
- Static review only; browser/S25 Ultra visual regression and measured reclaimed pixels are pending. Stage 2 must retain mobile exit and guest/reconnect accessibility. Do not classify any game as visually passed yet.
