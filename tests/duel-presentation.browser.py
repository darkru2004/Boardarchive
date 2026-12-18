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
            if gid=='7-wonders-duel':
                assert page.locator('.duel-owned-row[data-owned="건물"]').count()==2
                assert page.locator('.duel-owned-row[data-owned="불가사의"]').count()==2
                assert page.locator('.duel-card[data-face=front] .duel-face b').first.inner_text()
                owned=page.locator('.duel-owned-row[data-owned="건물"][data-empty="false"] .duel-owned-all').first
                if owned.count():
                    owned.click()
                    page.locator('dialog[open]').get_by_role('button',name='닫기',exact=True).click()
                else:
                    assert page.locator('.duel-city').filter(has_text='건물 0').count()==2
                    wonder=page.locator('.duel-owned-row[data-owned="불가사의"][data-empty="false"] .duel-wonder').first
                    wonder.click()
                    page.locator('dialog[open]').get_by_role('button',name='닫기',exact=True).click()
            assert page.locator('.duel-token-anchor .ba-token').count()>0
            if gid=='duel-middle-earth':
                assert page.locator('.duel-map .middle-map-routes').count()==1
                assert page.locator('.duel-map [data-duel-region]').count()==7
                assert page.locator('.duel-map .middle-region').count()==7
            else:assert page.locator('.duel-military-cell').count()==19
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
            if gid=='7-wonders-duel' and w<701:
                geometry=page.evaluate("""()=>{
                    const r=document.querySelector('.g-7-wonders-duel').getBoundingClientRect(),d=document.querySelector('.duel-draft').getBoundingClientRect();
                    const cards=[...document.querySelectorAll('.duel-card')].map(n=>n.getBoundingClientRect());
                    return {height:r.height,viewport:innerHeight,scroll:document.documentElement.scrollHeight,
                      contained:cards.every(c=>c.left>=d.left-1&&c.right<=d.right+1&&c.top>=d.top-1&&c.bottom<=d.bottom+1),
                      ratio:cards.every(c=>Math.abs(c.width/c.height-5/7)<.03)};
                }""")
                assert geometry['height']>=h-25 and geometry['scroll']<=h+2 and geometry['contained'] and geometry['ratio'],geometry
            assert page.locator('.duel-card[data-face=back] .ba-card[data-face=back]').count()>0
            page.locator('.duel-card:enabled').first.click()
            if gid=='7-wonders-duel':
                assert page.locator('.duel-actions .duel-sell-action').count()==1
                assert '주화' in page.locator('.duel-actions .duel-sell-action').inner_text()
                assert page.locator('.seven-select-line .seven-selected').count()==1
            if gid=='7-wonders-duel' and w<701:
                assert page.evaluate('document.documentElement.scrollHeight<=innerHeight+2'), 'selected card caused page overflow'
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
