"""A minimal non-game fixture used only to exercise the acceptance harness."""
from playwright.sync_api import expect

def play_single(page,cfg):
    page.locator('#advance').click()
    expect(page.locator('#status')).to_have_text('Saved')

def reconnect(frame,cfg):
    frame.locator('#retry').click(timeout=45000)

def play_network(frames,cfg):
    for seat in sorted(cfg['seats']):
        frame=frames[cfg['seats'].index(seat)]
        expect(frame.locator('#advance')).to_have_attribute('data-seat',str(seat),timeout=30000)
        frame.locator('#advance').click(timeout=30000)
