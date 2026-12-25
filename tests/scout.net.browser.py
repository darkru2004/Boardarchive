"""Board Archive V2.4 UI driver for multiplayer SCOUT (standalone/scout/index.html).
Loaded by tools/standalone-acceptance.py — implements play_network(frames, cfg) and reconnect(frame, cfg).
"""
from playwright.sync_api import expect


def _take_turn_ui(frame, seat):
    """Perform one legal human move through real DOM buttons/cards on the seat's iframe."""
    root = frame.locator('#gameRoot.g-scout')
    legal_range = root.get_attribute('data-legal-show-range') or ''
    if legal_range:
        start_s, end_s = legal_range.split('-')
        start_i, end_i = int(start_s), int(end_s)
        frame.locator(f'#handRail .scard[data-idx="{start_i}"]').click(timeout=15000)
        if end_i > start_i:
            frame.locator(f'#handRail .scard[data-idx="{end_i}"]').click(timeout=15000)
        show_btn = frame.locator('#btnShow')
        expect(show_btn).to_be_enabled(timeout=10000)
        show_btn.click()
        return

    scout_btn = frame.locator('#btnScout')
    expect(scout_btn).to_be_enabled(timeout=10000)
    scout_btn.click()
    frame.locator('#activeCardsWrap .scard').first.click(timeout=10000)
    frame.locator('#handRail .insert-slot').first.click(timeout=10000)


def reconnect(frame, cfg):
    """Click the game's reconnect button (#baV23Retry) after host shows disconnect state."""
    frame.locator('#baV23Retry').click(timeout=45000)


def play_network(frames, cfg):
    """Drive every human seat through real WebRTC/Worker UI moves until match completion."""
    seats = list(cfg['seats'])
    seat_to_frame = {seat: frames[idx] for idx, seat in enumerate(seats)}
    host_frame = frames[0]
    host_root = host_frame.locator('#gameRoot.g-scout')

    for f in frames:
        expect(f.locator('#gameRoot.g-scout')).to_be_visible(timeout=30000)
        expect(f.locator('#opponentsRow .opp-pod')).to_have_count(cfg['count'] - 1, timeout=15000)

    max_steps = 500
    for _ in range(max_steps):
        if host_root.get_attribute('data-match-over') == '1':
            break
        if host_root.get_attribute('data-round-over') == '1':
            next_btn = host_frame.locator('#btnNextRound')
            if next_btn.is_visible():
                next_btn.click()
            host_frame.locator('#gameRoot.g-scout').wait_for(timeout=10000)
            continue
        turn = int(host_root.get_attribute('data-turn') or '-1')
        if turn in seat_to_frame:
            active_frame = seat_to_frame[turn]
            active_root = active_frame.locator('#gameRoot.g-scout')
            expect(active_root).to_have_attribute('data-turn', str(turn), timeout=20000)
            _take_turn_ui(active_frame, turn)
            active_frame.locator('#gameRoot.g-scout').wait_for(timeout=10000)
        else:
            host_frame.locator('#gameRoot.g-scout').wait_for(timeout=10000)

    expect(host_frame.locator('#resultModal')).to_be_visible(timeout=30000)
    assert host_root.get_attribute('data-match-over') == '1', 'network match did not finish'
