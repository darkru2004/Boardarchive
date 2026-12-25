"""Board Archive V2.4 UI driver for single-player SCOUT (standalone/scout/index.html).
Loaded by tools/standalone-acceptance.py — never launches its own browser/server or mutates DB.
"""
from playwright.sync_api import expect


def _take_turn_ui(container, seat):
    """Perform one legal human move through real DOM buttons/cards."""
    root = container.locator('#gameRoot.g-scout')
    legal_range = root.get_attribute('data-legal-show-range') or ''
    if legal_range:
        start_s, end_s = legal_range.split('-')
        start_i, end_i = int(start_s), int(end_s)
        # Click every card in the contiguous range right-to-left on its exposed left edge
        # because #handRail fans cards with negative margin-left and selected cards lift with z-index: 15.
        # data-idx lives on the button wrapper (.hand-card-btn), not on .scard.
        for idx in range(end_i, start_i - 1, -1):
            btn = container.locator(f'#handRail .hand-card-btn[data-idx="{idx}"]')
            expect(btn).to_be_enabled(timeout=10000)
            btn.scroll_into_view_if_needed()
            btn.click(position={'x': 12, 'y': 42})
        show_btn = container.locator('#btnShow')
        expect(show_btn).to_be_enabled(timeout=10000)
        show_btn.click()
        return

    # Otherwise Scout from stage end card and insert at position 0
    scout_btn = container.locator('#btnScout')
    expect(scout_btn).to_be_enabled(timeout=10000)
    scout_btn.click()
    container.locator('#activeCardsWrap [data-scout-side="left"]').click(timeout=10000)
    insert_slot = container.locator('#handRail .insert-slot').first
    insert_slot.scroll_into_view_if_needed()
    insert_slot.click(timeout=10000)


def play_single(page, cfg):
    """Play a complete single-player + AI match through real UI until finish/record save."""
    count = cfg['count']
    root = page.locator('#gameRoot.g-scout')
    expect(root).to_be_visible(timeout=30000)
    expect(page.locator('#opponentsRow .opp-pod')).to_have_count(count - 1, timeout=15000)
    expect(page.locator('#comboGuideBar')).to_be_visible(timeout=10000)
    # Verify no horizontal overflow on mobile viewport
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), 'horizontal overflow detected'

    local_seat = int(root.get_attribute('data-local-seat') or '0')
    max_steps = 400
    for _ in range(max_steps):
        if root.get_attribute('data-match-over') == '1':
            break
        if root.get_attribute('data-round-over') == '1':
            next_btn = page.locator('#btnNextRound')
            if next_btn.is_visible():
                next_btn.click()
            page.wait_for_timeout(150)
            continue
        turn = int(root.get_attribute('data-turn') or '-1')
        if turn == local_seat:
            _take_turn_ui(page, local_seat)
            page.wait_for_timeout(180)
        else:
            page.wait_for_timeout(220)

    expect(page.locator('#resultModal')).to_be_visible(timeout=20000)
    assert root.get_attribute('data-match-over') == '1', 'match did not reach matchOver'
