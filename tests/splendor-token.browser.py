"""Splendor shared token pilot: real host, preserved buttons, art priority, public counts."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import re,os
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/?fast=1'
os.makedirs('/tmp/splendor-token-shots',exist_ok=True)
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
        for width,height,art in [(390,844,False),(1280,800,True)]:
            page=browser.new_page(viewport={'width':width,'height':height},reduced_motion='reduce')
            page.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.fulfill(status=200,body='',content_type='text/css'))
            errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(url)
            page.wait_for_selector('.gcard[data-id=splendor]')
            if art:
                page.evaluate("""()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=32;const c=canvas.getContext('2d');c.fillStyle='#b8b8b8';c.fillRect(2,2,28,28);const common=canvas.toDataURL();window.__ba.portraits.set('art:token-engine:token-chip-plastic:01',common);c.fillStyle='#ff00ff';c.fillRect(5,5,22,22);window.__ba.portraits.set('art:splendor:token-w:01',canvas.toDataURL())}""")
            page.click('.gcard[data-id=splendor]');page.wait_for_selector('#setup .seat');page.click('#btnStart')
            page.wait_for_selector('.g-splendor.sp-token-live')
            page.wait_for_selector('.sp-bank.live')
            assert page.locator('.sp-bank [data-token-id]').count()==6
            assert page.locator('.sp-me [data-token-id]').count()==6
            assert page.locator('.sp-bank button [role=button]').count()==0
            assert page.locator('.sp-bank button').count()==6
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            if art:
                page.wait_for_function("document.querySelector('[data-token-id=bank-0] img')?.naturalWidth>0 && document.querySelector('[data-token-id=bank-1] img')?.naturalWidth>0")
                assert page.locator('[data-token-id=bank-0] img').evaluate("e=>!e.style.filter")
                assert 'hue-rotate' in page.locator('[data-token-id=bank-1] img').evaluate("e=>e.style.filter")
            else:
                assert page.locator('.sp-bank .ba-token-image').count()==0
            page.evaluate("window._spFirst=document.querySelector('[data-token-id=bank-0]')")
            count=int(page.locator('[data-g="0"]>b').inner_text())
            page.click('[data-g="0"]');assert int(page.locator('[data-g="0"]>b').inner_text())==count-1
            assert page.evaluate("window._spFirst===document.querySelector('[data-token-id=bank-0]')")
            page.click('[data-a=cancel]');assert int(page.locator('[data-g="0"]>b').inner_text())==count
            page.click('[data-g="0"]');page.click('[data-g="1"]');page.click('[data-g="2"]')
            assert page.locator('[data-a=take]').is_enabled()
            page.click('[data-a=take]')
            page.wait_for_function("document.querySelector('.sp-me [data-token-id^=\"seat-\"][data-token-id$=\"-0\"]')?.getAttribute('aria-label').includes('다이아몬드') && document.querySelector('.sp-me .sp-mh').textContent.includes('보석 3/10')")
            assert page.locator('.sp-bank [data-token-id]').count()==6
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            page.screenshot(path=f'/tmp/splendor-token-shots/{width}.png',full_page=True)
            assert not errors,errors
            page.close()
        browser.close()
finally:
    srv.shutdown()
print('Splendor native host token pilot: fallback, art priority, selection, cancel, take, 390/1280 passed')
