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
        # COMPLETE package must win over legacy art, with and without the SDK.
        page=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url);page.wait_for_selector('.gcard[data-id=splendor]')
        page.evaluate("""()=>{const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');const make=color=>{x.fillStyle=color;x.fillRect(0,0,16,16);return c.toDataURL()};window.__old=make('#ff00ff');window.__chip=make('#bc982e');window.__gem=make('#1122aa');window.__ba.portraits.set('art:splendor:token-w:01',window.__old);for(let i=1;i<=5;i++){const n=String(i).padStart(2,'0');window.__ba.portraits.set('art:splendor:complete-cost-chip:'+n,window.__chip);window.__ba.portraits.set('art:splendor:complete-gem:'+n,window.__gem)}for(const k of ['complete-universal-frame','complete-card-bg'])window.__ba.portraits.set('art:splendor:'+k+':01',window.__gem)}""")
        page.click('.gcard[data-id=splendor]');page.wait_for_selector('#setup .seat');page.click('#btnStart')
        page.wait_for_selector('.g-splendor.sp-token-live')
        assert page.locator('.sp-board .sp-complete-card').count()==12
        for i in range(5):
            assert page.locator(f'[data-token-id=bank-{i}] img').evaluate("e=>e.src===window.__chip")
            assert page.locator(f'.sp-me .sp-new-empty .sp-complete-complete-cost-chip-{i}').is_visible()
        assert page.locator('.sp-me .sp-new-bonus .sp-new-gem').count()==5
        assert page.locator('.sp-bank [data-g="0"]').evaluate("e=>getComputedStyle(e).backgroundImage==='none'")
        for i in range(3): page.click(f'[data-g="{i}"]')
        page.click('[data-a=take]')
        for i in range(3):
            assert page.locator(f'.sp-me [data-token-id$="-{i}"] img').evaluate("e=>e.src===window.__chip")
        assert page.get_by_role('button',name='확장 선택',exact=True).count()==0
        page.goto(url);page.wait_for_selector('.gcard[data-id=splendor]')
        page.evaluate("""()=>{const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');const make=color=>{x.fillStyle=color;x.fillRect(0,0,16,16);return c.toDataURL()};window.__old=make('#ff00ff');window.__chip=make('#bc982e');window.__gem=make('#1122aa');window.__ba.portraits.set('art:splendor:token-w:01',window.__old);for(let i=1;i<=5;i++){const n=String(i).padStart(2,'0');window.__ba.portraits.set('art:splendor:complete-cost-chip:'+n,window.__chip);window.__ba.portraits.set('art:splendor:complete-gem:'+n,window.__gem)}for(const k of ['complete-universal-frame','complete-card-bg'])window.__ba.portraits.set('art:splendor:'+k+':01',window.__gem)}""")
        page.click('.gcard[data-id=splendor]');page.wait_for_selector('#setup .seat');page.click('[data-sp-mode="15"]');page.click('#btnStart');page.wait_for_selector('.sx-root')
        assert page.locator('.sx-bank .sx-art-gem').count()==5
        assert page.locator('.sx-self .sx-art-gem').count()==10
        assert not errors,errors
        page.close()
        browser.close()
finally:
    srv.shutdown()
print('Splendor native host token pilot: fallback, art priority, selection, cancel, take, 390/1280 passed')
