import re
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch()
    ctx=browser.new_context(viewport={'width':390,'height':844})
    ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.fulfill(status=200,body='',content_type='text/css'))
    page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:8000/?fast=1')
    page.locator('.gcard[data-id="7-wonders-duel"]').first.click()
    if page.locator('#setup button[data-n="2"]').count():page.locator('#setup button[data-n="2"]').click()
    page.locator('#btnStart').click()
    page.get_by_role('button',name='공식 SOLO',exact=True).click()
    page.get_by_role('button',name='빌키스',exact=True).click()
    page.get_by_text('SOLO · 빌키스',exact=False).first.wait_for()
    for i in range(220):
        page.wait_for_function("()=>document.querySelector('.duel-actions button')||document.querySelector('.duel-card:enabled')",timeout=15000)
        if page.get_by_role('button',name='최종 결과').count():
            page.get_by_role('button',name='최종 결과').click();break
        if page.locator('.duel-actions button').count():page.locator('.duel-actions button').first.click()
        else:
            page.locator('.duel-card:enabled').first.click()
            page.locator('.duel-actions button').first.click()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
    else:raise AssertionError('solo did not end')
    page.wait_for_function("()=>window.__ba.storage.all('records').then(a=>a.some(x=>x.value.gameId==='7-wonders-duel'))",timeout=15000)
    assert not errors,errors
    print('PASS official solo browser',flush=True)
    ctx.close();browser.close()
