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
        frame.locator('#advance').click(timeout=45000)
