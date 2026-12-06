"""Production host intake smoke: actual No Thanks launch, opt-in, OFF and data isolation."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import os,re
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/?fast=1&themeV4=off'
os.makedirs('/tmp/theme-lab-shots',exist_ok=True)
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
        page=browser.new_page(viewport={'width':390,'height':844})
        page.route(re.compile(r'https://fonts\\.(googleapis|gstatic)\\.com/.*'),lambda r:r.fulfill(status=200,body='',content_type='text/css'))
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url)
        page.wait_for_selector('.gcard[data-id=nothanks]')
        def launch():
            page.click('.gcard[data-id=nothanks]')
            page.wait_for_selector('#setup .seat')
            page.click('#btnStart')
            page.wait_for_selector('.g-nt2')
        def leave():
            if page.locator('.gmenu .gm').count():
                page.click('.gmenu .gm')
                page.click('.gmenu .gp button:last-child')
                page.click('.gmenu .gp button:last-child')
            else:
                page.click('.gamebar .row button:last-child')
                page.click('.gamebar .row button:last-child')
            page.wait_for_selector('.gcard[data-id=nothanks]')
        def settings():
            page.click('#nav a[data-tab=settings]')
            page.click('[data-st=advanced]')
            page.wait_for_selector('#themeV2PilotCard');page.locator('#themeV2Compatibility').evaluate('e=>e.open=true')
        def home():
            page.click('#nav a[data-tab=home]')
            page.wait_for_selector('.gcard[data-id=nothanks]')
        settings()
        assert '자동 배정 시험 ON' in page.locator('#themeV2PilotStatus').inner_text()
        before=page.evaluate("Promise.all(['uiKitPrefs','fontPrefs','presentationPrefs','themeEnginePrefs','themeEngineMigrationBackup'].map(k=>window.__ba.storage.get('settings',k)))")
        page.locator('#themeV2PilotGame').select_option('nothanks')
        page.locator('#themeV2PilotTheme').select_option('industrial')
        page.click('#themeV2PilotEnable')
        assert '시험 ON' in page.locator('#themeV2PilotStatus').inner_text()
        home();launch()
        page.wait_for_selector('[data-ba-theme-v2=pilot] [data-te-theme=industrial]')
        assert page.locator('[data-ui-theme]').count()>0
        assert page.locator('[data-te-role]').count()>0
        page.screenshot(path='/tmp/theme-lab-shots/host-pilot.png',full_page=True)
        leave()
        assert page.locator('[data-ba-theme-v2]').count()==0
        settings();page.click('#themeV2PilotOff')
        assert '시험 OFF' in page.locator('#themeV2PilotStatus').inner_text()
        after=page.evaluate("Promise.all(['uiKitPrefs','fontPrefs','presentationPrefs','themeEnginePrefs','themeEngineMigrationBackup'].map(k=>window.__ba.storage.get('settings',k)))")
        assert before==after,(before,after)
        home();launch()
        assert page.locator('[data-ba-theme-v2]').count()==0
        assert page.locator('[data-te-role]').count()==0
        assert page.locator('[data-ui-theme]').count()>0
        page.screenshot(path='/tmp/theme-lab-shots/host-original.png',full_page=True)
        assert not errors,errors
        print('Production host pilot ON/OFF, actual game mount and legacy settings unchanged')
        browser.close()
finally:
    srv.shutdown()
