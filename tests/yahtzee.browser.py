# Actual archive route, full local play and recorded result at mobile and desktop sizes.
import os, re, shutil, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT=8167
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(1)
    with sync_playwright() as p:
        chrome=os.environ.get('CHROME') or shutil.which('google-chrome')
        browser=p.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox'])
        for w,h,n in [(390,844,1),(412,892,4),(1920,1080,4)]:
            context=browser.new_context(viewport={'width':w,'height':h})
            context.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.fulfill(status=200,body='',content_type='text/css'))
            page=context.new_page()
            errors=[]
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{PORT}/?fast=1')
            page.locator('.gcard[data-id=yahtzee]').first.click()
            page.locator(f'#setup button[data-n="{n}"]').click()
            if n>1: assert page.locator('#btnHostNet').is_visible()
            page.locator('#btnStart').click()
            page.locator('.g-yahtzee').wait_for()
            page.wait_for_function("document.querySelector('.yz-roll')&&!document.querySelector('.yz-roll').disabled")
            assert page.locator('.yz-player').count()==n
            assert page.locator('.yz-score').count()==13
            page.locator('.yz-roll').click()
            page.wait_for_function("document.querySelector('.yz-die')&&!document.querySelector('.yz-die').disabled")
            d=page.locator('.yz-die').first
            old=d.get_attribute('aria-label').split(' 고정')[0]
            d.click()
            assert d.get_attribute('aria-pressed')=='true'
            page.locator('.yz-roll').click()
            page.wait_for_function("document.querySelector('.yz-die')&&!document.querySelector('.yz-die').disabled")
            assert d.get_attribute('aria-label').split(' 고정')[0]==old
            assert d.get_attribute('aria-pressed')=='true'
            bounds=page.locator('.g-yahtzee').evaluate("""e=>({top:e.getBoundingClientRect().top,bottom:e.getBoundingClientRect().bottom,width:e.scrollWidth,client:e.clientWidth,view:innerHeight,doc:document.documentElement.scrollHeight})""")
            assert bounds['width']<=bounds['client']+2,bounds
            assert bounds['bottom']<=h+2,bounds
            assert bounds['doc']<=h+2,bounds
            deadline=time.monotonic()+120
            scored=0
            while not page.locator('.yz-foot .yz-bank').count():
                assert time.monotonic()<deadline,'game did not complete'
                ready=page.locator('.yz-score.yz-ready')
                if ready.count():
                    ready.first.click()
                    page.locator('.yz-actions .yz-bank').click()
                    scored+=1
                elif page.locator('.yz-roll').is_enabled():
                    page.locator('.yz-roll').click()
                else: page.wait_for_timeout(10)
            assert scored==13,scored
            page.locator('.yz-foot .yz-bank').click()
            page.wait_for_function("window.__ba.storage.all('records').then(a=>a.some(x=>x.value.gameId==='yahtzee'))")
            assert not errors,errors
            print('PASS archive Yahtzee',w,h,n,scored,bounds,flush=True)
            context.close()
        browser.close()
finally:
    srv.terminate();srv.wait(timeout=5)
