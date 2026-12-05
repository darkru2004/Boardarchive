import re
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as p:
    browser=p.chromium.launch()
    for w,h,n in [(390,844,2),(412,915,5),(1440,900,3)]:
        ctx=browser.new_context(viewport={'width':w,'height':h})
        ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.fulfill(status=200,body='',content_type='text/css'))
        page=ctx.new_page();errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:8000/?fast=1')
        page.locator('.gcard[data-id=draftosaurus]').first.click()
        page.locator(f'#setup button[data-n="{n}"]').click()
        page.locator('#btnStart').click()
        page.locator('.g-drafto').wait_for()
        page.locator('.d-setup button').click()
        hand=page.locator('.d-hand [data-token-id]')
        expect(hand).to_have_count(6)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
        for i in range(12):
            if not page.locator('.g-drafto').count():break
            if not hand.count():break
            hand.first.click()
            page.locator('.d-river .d-label').click()
            select=page.locator('.d-actions select')
            if select.is_enabled():select.select_option(index=1)
            page.locator('.d-confirm').click()
            page.wait_for_timeout(180)
        page.wait_for_function("window.__ba.storage.all('records').then(a=>a.some(x=>x.value.gameId==='draftosaurus'))",timeout=15000)
        assert not errors,errors
        print('PASS archive Draftosaurus',w,h,n,flush=True)
        ctx.close()
    browser.close()
