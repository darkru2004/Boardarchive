from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch()
    for w,h in [(390,844),(412,915),(1440,900)]:
        for gid in ['7-wonders-duel','duel-middle-earth']:
            ctx=browser.new_context(viewport={'width':w,'height':h})
            page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto('http://127.0.0.1:8000/?fast=1')
            page.locator(f'.gcard[data-id="{gid}"]').first.click()
            if page.locator('#setup button[data-n="2"]').count():page.locator('#setup button[data-n="2"]').click()
            page.locator('#btnStart').click()
            page.locator('.g-duel').wait_for()
            for i in range(20):
                if page.locator('.duel-card:enabled').count():break
                b=page.locator('.duel-actions button').first
                if b.count():b.click()
                else:page.wait_for_timeout(100)
            page.locator('.duel-card:enabled').first.wait_for()
            assert page.locator('.duel-card .ba-card').count()>0
            assert page.locator('.duel-token-anchor .ba-token').count()>0
            if gid=='duel-middle-earth':assert page.locator('.duel-map .bm-main').count()==1
            else:assert page.locator('.duel-military-cell').count()==19
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
            assert page.locator('.duel-card[data-face=back] .ba-card[data-face=back]').count()>0
            page.locator('.duel-card:enabled').first.click()
            page.get_by_role('button',name='확대',exact=True).click()
            page.locator('.ba-card-inspector[open]').wait_for()
            page.locator('.ba-card-inspector-close').click()
            if w==390:
                card=page.locator('.duel-card[data-chosen=true]')
                slot=card.get_attribute('data-slot')
                dest=page.locator('[data-duel-drop="discard"]')
                src=card.bounding_box();dst=dest.bounding_box()
                assert src and dst
                page.mouse.move(src['x']+src['width']/2,src['y']+src['height']*.8)
                page.mouse.down()
                page.mouse.move(dst['x']+dst['width']/2,dst['y']+dst['height']/2,steps=18)
                page.wait_for_timeout(120)
                page.mouse.up()
                page.locator(f'.duel-card[data-slot="{slot}"]').wait_for(state='detached',timeout=5000)
                print('PASS real card drag',gid,flush=True)
            else:page.locator('.duel-actions button').first.click()
            assert not errors,errors
            print('PASS duel SDK',gid,w,h,flush=True)
            ctx.close()
    browser.close()
