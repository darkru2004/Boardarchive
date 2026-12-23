from playwright.sync_api import sync_playwright,expect
import os
BASE=os.getenv('BOARDARCHIVE_TEST_URL','http://127.0.0.1:8000')
with sync_playwright() as p:
  browser=p.chromium.launch()
  for w,h,side,marina,aerial,ms,as_ in [(360,800,'winter',False,False,'fork','a'),(412,915,'winter',True,True,'fork','a'),(412,915,'summer',True,True,'straight','b'),(1440,900,'winter',True,True,'straight','b')]:
    page=browser.new_page(viewport={'width':w,'height':h})
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/draft-test-host.html',lambda r:r.fulfill(content_type='text/html',body='<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="sdk/src/token-engine.css"><link rel="stylesheet" href="sdk/src/board-interaction.css"><style>body{margin:0}</style><main id="host"></main>'))
    page.goto(BASE+'/draft-test-host.html')
    page.evaluate("""async o=>{
      const {default:game}=await import('./games/draftosaurus/draftosaurus.js');
      const {default:core}=await import('./games/draftosaurus/draftosaurus-rules.js');
      const art={};for(const [k,w,h] of [['board-summer',1200,1800],['board-winter',1200,1800],['marina-fork',1800,1200],['marina-straight',1800,900],['aerial-a',1200,1600],['aerial-b',1200,1600]]){const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').fillRect(0,0,w,h);art[k]=[c.toDataURL()]}
      const players=Array.from({length:3},(_,seat)=>({seat,human:seat===0,name:seat?'AI':'나',traits:{}}));
      window.instance=game.mount(document.querySelector('#host'),{players,rng:{next:()=>.25},resumeState:core.newGame({...o,count:3,seed:23,firstSeat:0}),delay:()=>25,art:id=>art[id]||[],autosave:x=>window.saved=x,say:()=>null,finish:x=>window.finished=x});
    }""",dict(side=side,marina=marina,aerial=aerial,marinaSide=ms,aerialSide=as_))
    root=page.locator('.g-drafto');expect(root).to_have_attribute('data-board-portrait','true')
    base=page.locator('.d-base');expect(base.locator('polygon')).to_have_count(7)
    if marina:
      expect(page.locator('.d-marina.d-illustrated')).to_have_count(1)
      expect(page.locator('.d-aviary.d-illustrated')).to_have_count(1)
      expect(page.locator('.d-marina .d-pen')).to_have_count(6 if ms=='fork' else 4)
      expect(page.locator('.d-aviary .d-pen')).to_have_count(5)
      page.locator('.d-map-nav button',has_text='수로').click()
      expect(page.locator('.d-map-nav button',has_text='수로')).to_have_attribute('aria-pressed','true')
      expect(page.locator('.d-base')).not_to_be_visible()
      expect(page.locator('.d-marina')).to_be_visible()
      expect(page.locator('.d-marina .d-bridge-require')).to_have_count(6 if ms=='fork' else 4)
      rect=page.locator('.d-marina').bounding_box()
      assert abs(rect['width']/rect['height']-(1.5 if ms=='fork' else 2))<.02,rect
      if w<h:
        expect(page.locator('.d-rotate')).to_be_visible()
        page.set_viewport_size({'width':h,'height':w})
        expect(page.locator('.d-rotate')).not_to_be_visible()
        expect(page.locator('.d-marina')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
        page.set_viewport_size({'width':w,'height':h})
      page.locator('.d-map-nav button',has_text='산악').click()
      expect(page.locator('.d-map-nav button',has_text='산악')).to_have_attribute('aria-pressed','true')
      rect=page.locator('.d-aviary').bounding_box()
      assert abs(rect['width']/rect['height']-.75)<.02,rect
      expect(page.locator('.d-aviary .d-aerial-paths path')).to_have_count(6 if as_=='a' else 5)
      for nest in page.locator('.d-aviary [data-drop]').all():
        box=nest.bounding_box()
        actual=page.evaluate("([x,y])=>document.elementFromPoint(x,y)?.closest('[data-drop]')?.dataset.drop",[box['x']+box['width']/2,box['y']+box['height']/2])
        assert actual==nest.get_attribute('data-drop'),(actual,box)
      page.locator('.d-map-nav button',has_text='공룡원').click()
    box=base.bounding_box();assert abs(box['height']/box['width']-1.5)<.02,box
    if side=='winter':
      expect(base.locator('.d-love-bridge')).to_have_count(1)
      expect(base.locator('[data-drop=pyramid][data-slot]')).to_have_count(6)
      # Verify actual visible slot coordinates resolve to pyramid slot, not the parent enclosure.
      slot=base.locator('[data-drop=pyramid][data-slot="0"]')
      b=slot.bounding_box()
      actual=page.evaluate("([x,y])=>document.elementFromPoint(x,y)?.closest('[data-slot]')?.dataset.slot",[b['x']+b['width']/2,b['y']+b['height']/2])
      assert actual=='0',(actual,b)
    hand=page.locator('.d-hand [data-token-id]');expect(hand).to_have_count(7 if marina else 6)
    hand.first.click();expect(base.locator('polygon[data-area=river]')).to_have_attribute('data-legal','true')
    base.locator('.d-river .d-label').click()
    if page.locator('.d-actions select').is_enabled():page.locator('.d-actions select').select_option(index=1)
    page.locator('.d-confirm').click();page.wait_for_function('window.saved?.turn===1')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
    assert not errors,errors
    page.evaluate('window.instance.destroy()')
    print('PASS board layouts',w,h,side,ms,as_,flush=True);page.close()
  browser.close()
