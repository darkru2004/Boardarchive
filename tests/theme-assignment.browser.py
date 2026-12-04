"""Real app AUTO assignment opt-in and OFF, existing explicit UI choices preserved."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import re
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/?fast=1'
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=['--no-sandbox'])
        page=b.new_page(viewport={'width':390,'height':844})
        page.route(re.compile(r'https://fonts\\.(googleapis|gstatic)\\.com/.*'),lambda r:r.fulfill(status=200,body='',content_type='text/css'))
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url);page.wait_for_selector('.gcard[data-id=nothanks]')
        def settings():
            page.click('#nav a[data-tab=settings]');page.click('[data-st=deco]');page.wait_for_selector('#themeV2PilotCard')
        def home():
            page.click('#nav a[data-tab=home]');page.wait_for_selector('.gcard[data-id=nothanks]')
        def launch(id,selector):
            page.click(f'.gcard[data-id={id}]');page.wait_for_selector('#btnStart');page.click('#btnStart');page.wait_for_selector(selector)
        def leave():
            if page.locator('.gmenu .gm').count():
                page.click('.gmenu .gm');page.click('.gmenu .gp button:last-child');page.click('.gmenu .gp button:last-child')
            else:
                page.click('.gamebar .row button:last-child');page.click('.gamebar .row button:last-child')
            page.wait_for_selector('.gcard[data-id=nothanks]')
        settings()
        expect(page.locator('#themeV2PilotStatus')).to_contain_text('시험 OFF')
        expect(page.locator('#themeV2Assignment summary')).to_contain_text('31/35')
        assert page.locator('[data-theme-assignment]').count()==35
        before=page.evaluate("Promise.all(['uiKitPrefs','fontPrefs','presentationPrefs','themeEnginePrefs','themeEngineMigrationBackup'].map(k=>window.__ba.storage.get('settings',k)))")
        page.click('#themeV2AutoEnable')
        expect(page.locator('#themeV2PilotStatus')).to_contain_text('자동 배정 시험 ON')
        home();launch('nothanks','.g-nt2')
        page.wait_for_selector('[data-ba-theme-v2=auto] [data-te-theme=casino]')
        leave()
        # Explicit existing UI choice takes precedence over AUTO.
        page.evaluate("window.__ba.uiKitPrefs={default:'auto',games:{nothanks:'classic'}}")
        launch('nothanks','.g-nt2')
        assert page.locator('[data-ba-theme-v2]').count()==0
        leave()
        page.evaluate("window.__ba.uiKitPrefs={default:'auto',games:{nothanks:'off'}}")
        launch('nothanks','.g-nt2')
        assert page.locator('[data-ba-theme-v2]').count()==0
        leave()
        page.evaluate("window.__ba.uiKitPrefs={default:'auto',games:{}}")
        settings();page.click('#themeV2PilotOff')
        expect(page.locator('#themeV2PilotStatus')).to_contain_text('시험 OFF')
        after=page.evaluate("Promise.all(['uiKitPrefs','fontPrefs','presentationPrefs','themeEnginePrefs','themeEngineMigrationBackup'].map(k=>window.__ba.storage.get('settings',k)))")
        assert before==after,(before,after)
        home();launch('nothanks','.g-nt2')
        assert page.locator('[data-ba-theme-v2]').count()==0
        assert not errors,errors
        print('AUTO assignment: actual No Thanks CASINO, user theme/OFF priority, master OFF and unchanged persistent settings passed')
        b.close()
finally:
    srv.shutdown()
