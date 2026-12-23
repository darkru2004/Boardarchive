"""Independent Stage 6 smoke test. Run from repo root with Playwright Chromium."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import os
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass
server = ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/labs/theme-v2/lab.html'
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=['--no-sandbox'])
        page = browser.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=1)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url, wait_until='domcontentloaded')
        try:
            expect(page.locator('#gallery .fixture')).to_have_count(10, timeout=15000)
        except Exception:
            print('gallery count:',page.locator('#gallery .fixture').count(), 'status:',page.locator('#status').inner_text(),'pageerrors:',errors,flush=True)
            os.makedirs('/tmp/theme-lab-shots',exist_ok=True)
            page.screenshot(path='/tmp/theme-lab-shots/initial-failure.png',full_page=True)
            raise
        page.wait_for_function("document.querySelector('#status').textContent.includes('Canvas 준비')", timeout=25000)
        assert page.locator('#inspector canvas').count() == 1
        assert page.locator('#gallery canvas').count() == 0
        page.select_option('#theme','industrial')
        page.wait_for_function("document.querySelector('#status').textContent.includes('INDUSTRIAL')")
        assert page.locator('#inspector [data-ui-role=button-primary]').get_attribute('data-te-theme') == 'industrial'
        page.select_option('#component-avatar','off')
        page.wait_for_function("document.querySelector('#inspector .avatar-frame').getAttribute('data-te-role')===null")
        page.select_option('#component-avatar','inherit')
        page.wait_for_function("document.querySelector('#inspector .avatar-frame').getAttribute('data-te-role')==='avatar-active'")
        page.click('#active')
        assert page.locator('#inspector .avatar-frame').get_attribute('data-te-role') == 'avatar-inactive'
        page.click('#thought')
        assert page.locator('#inspector .bubble').get_attribute('data-te-role') == 'bubble-thought'
        page.select_option('#theme','off')
        page.wait_for_function("document.querySelector('#status').textContent.includes('선택 OFF')")
        assert page.locator('#inspector [data-te-role]').count() == 0
        page.uncheck('#compare')
        page.wait_for_function("document.querySelectorAll('#gallery .fixture').length===0")
        page.uncheck('#builtins')
        page.wait_for_function("document.querySelector('#status').textContent.includes('0종 비교')")
        page.click('#check')
        page.wait_for_function("document.querySelector('#report').textContent.includes('44/44 완료')",timeout=120000)
        result=page.locator('#report').inner_text()
        print(result)
        assert '오류 0건' in result, result
        assert not errors, errors
        os.makedirs('/tmp/theme-lab-shots',exist_ok=True)
        page.screenshot(path='/tmp/theme-lab-shots/mobile.png', full_page=True)
        page.set_viewport_size({'width':1280,'height':800})
        page.select_option('#theme','classic')
        page.check('#compare')
        page.check('#builtins')
        page.wait_for_function("document.querySelector('#status').textContent.includes('10종 비교')")
        page.screenshot(path='/tmp/theme-lab-shots/desktop.png',full_page=True)
        browser.close()
finally:
    server.shutdown()
