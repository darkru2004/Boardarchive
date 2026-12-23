from playwright.sync_api import sync_playwright,expect
with sync_playwright() as p:
    browser=p.chromium.launch()
    for w,h,n in [(360,800,2),(412,915,5),(1440,900,3)]:
        page=browser.new_page(viewport={'width':w,'height':h})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route("**/draft-test-host.html",lambda r:r.fulfill(content_type="text/html",body='<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="sdk/src/token-engine.css"><link rel="stylesheet" href="sdk/src/board-interaction.css"><style>body{margin:0}</style><main id="host"></main>'))
        page.goto('http://127.0.0.1:8000/draft-test-host.html')
        page.evaluate("""async n=>{
          const {default:game}=await import('./games/draftosaurus/draftosaurus.js');
          const {default:core}=await import('./games/draftosaurus/draftosaurus-rules.js');
          const c=document.createElement('canvas');c.width=1200;c.height=1800;const cx=c.getContext('2d');cx.fillStyle='#8eac4e';cx.fillRect(0,0,1200,1800);const url=c.toDataURL();
          const players=Array.from({length:n},(_,seat)=>({seat,human:seat===0,name:seat?'AI':'나',traits:{}}));
          window.instance=game.mount(document.querySelector('#host'),{players,rng:{next:()=>.25},resumeState:core.newGame({count:n,seed:23,firstSeat:0}),delay:()=>25,art:id=>id==='board-summer'?[url]:[],autosave:x=>window.saved=x,say:()=>null,finish:x=>window.finished=x});
        }""",n)
        base=page.locator('.d-base')
        expect(base).to_have_attribute('data-art-id','board-summer')
        expect(page.locator('.g-drafto')).to_have_attribute('data-summer-portrait','true')
        expect(base.locator('.d-portrait-outline polygon')).to_have_count(7)
        box=base.bounding_box()
        assert abs(box['height']/box['width']-1.5)<.02,box
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        for key,xy in [('same',(23,23)),('king',(76,23)),('trio',(23,48)),('different',(76,48)),('love',(23,79)),('solitary',(76,79)),('river',(48,48))]:
            actual=page.evaluate("""([x,y])=>document.elementFromPoint(x,y)?.closest('[data-drop]')?.dataset.drop""",[box['x']+box['width']*xy[0]/100,box['y']+box['height']*xy[1]/100])
            assert actual==key,(key,actual)
        hand=page.locator('.d-hand [data-token-id]')
        expect(hand).to_have_count(6)
        for turn in range(2):
            hand.first.click()
            expect(base.locator('polygon[data-area=river]')).to_have_attribute('data-legal','true')
            target=base.locator('.d-river .d-label')
            if turn==0:target.click()
            else:
                a=hand.first.bounding_box();b=target.bounding_box()
                page.mouse.move(a['x']+a['width']/2,a['y']+a['height']/2);page.mouse.down();page.mouse.move(b['x']+b['width']/2,b['y']+b['height']/2,steps=15);page.wait_for_timeout(100);page.mouse.up()
            sel=page.locator('.d-actions select')
            if sel.is_enabled():sel.select_option(index=1)
            expect(page.locator('.d-confirm')).to_be_enabled()
            page.locator('.d-confirm').click()
            page.wait_for_function('window.saved?.turn==='+str(turn+1))
        expect(base.locator('.d-river .ba-token')).to_have_count(2)
        page.locator('.d-player').nth(1).click()
        expect(hand).to_have_count(0)
        page.locator('.d-player').first.click()
        expect(hand).not_to_have_count(0)
        assert not errors,errors
        page.evaluate('window.instance.destroy()')
        print('PASS portrait',w,h,n,box,flush=True)
        page.close()
    browser.close()
