"""Actual archive-host smoke for the user-supplied offline build."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import re

root = Path(__file__).resolve().parent.parent
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=root))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=['--no-sandbox'])
        for width, height, count in [(390, 844, 2), (1280, 800, 5)]:
            page = browser.new_page(viewport={'width': width, 'height': height})
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Century card kit:' in m.text else None)
            page.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r: r.fulfill(status=200, body='', content_type='text/css'))
            page.goto(f'http://127.0.0.1:{server.server_port}/?fast=1')
            page.click('.gcard[data-id="century-spice-road"]')
            page.wait_for_selector('#setup .seat')
            page.click(f'#setup [data-n="{count}"]')
            assert page.locator('#btnHostNet').count() == 0
            page.click('#btnStart')
            page.wait_for_selector('.g-century-spice-road .csr-z-hand .ba-card')
            assert page.locator('.csr-opp').count() == count - 1
            assert page.locator('.csr-z-points .ba-card').count() == 5
            assert page.locator('.csr-z-market .ba-card').count() == 6
            starter = page.locator('.csr-z-hand button[data-card-id$="_p"]')
            starter.wait_for()
            page.wait_for_selector('.csr-z-hand button.is-selectable[data-card-id$="_p"]')
            starter.click()
            page.wait_for_selector('.csr-z-played [data-card-id$="_p"]')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
            assert not errors, errors
            page.close()
        browser.close()
finally:
    server.shutdown()
print('Century actual archive host: 2/5 players, mobile/desktop, no-art, starter move passed')
