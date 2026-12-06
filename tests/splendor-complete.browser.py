"""Offline expansion UI smoke test using actual archive host and optional mock art."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import re
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/?fast=1'
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
        for width,height,art in [(360,740,False),(390,844,True),(1280,800,True)]:
            page=browser.new_page(viewport={'width':width,'height':height},reduced_motion='reduce')
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.fulfill(status=200,body='',content_type='text/css'))
            page.goto(url);page.wait_for_selector('.gcard[data-id=splendor]')
            if art:
                page.evaluate("""()=>{const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.fillStyle='#b79b65';x.fillRect(0,0,16,16);const u=c.toDataURL();for(const g of ['complete-universal-frame','complete-card-bg'])window.__ba.portraits.set('art:splendor:'+g+':01',u)}""")
            page.click('.gcard[data-id=splendor]');page.wait_for_selector('#setup .seat');page.click('#btnStart')
            page.wait_for_selector('.g-splendor .sp-tb')
            page.get_by_role('button',name='확장 선택',exact=True).click()
            page.click('[data-mode=all]');page.click('[data-mode=start]')
            page.wait_for_selector('.sx-root')
            assert page.locator('.sx-market .sx-slot').count()==18
            assert page.locator('.sx-decks button').count()==6
            assert page.locator('.sx-objective').count()==3
            assert page.locator('.sx-posts button').count()==5
            if art: assert page.locator('.sx-market .sp-complete-card').count()==18
            else: assert page.locator('.sx-market .sx-fallback').count()==18
            page.locator('.sx-market [data-sx=card]').first.click()
            page.wait_for_selector('.sx-overlay .sx-zoom')
            page.click('.sx-overlay [data-sx=close]')
            page.wait_for_function("document.querySelector('.sx-status b')?.textContent==='행동 선택'")
            page.click('[data-sx=gem][data-color="0"]');page.click('[data-sx=gem][data-color="1"]');page.click('[data-sx=gem][data-color="2"]')
            page.get_by_role('button',name='보석 받기 흰·파·초',exact=True).click()
            page.wait_for_function("document.querySelector('.sx-self .sx-player').textContent.includes('보석') || document.querySelector('.sx-self .sx-player>div:last-child').textContent.includes('1')")
            page.wait_for_function("document.querySelector('.sx-status b')?.textContent==='행동 선택'")
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            assert not errors,errors
            page.close()
        browser.close()
finally: server.shutdown()
print('Splendor expansion actual host: 3 viewport configurations; art/no-art, full market, zoom, take and AI return passed')
