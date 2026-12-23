"""Draftosaurus isolated SDK browser regression; start HTTP server at repository root."""
import os
from playwright.sync_api import sync_playwright, expect

base=os.getenv("BOARDARCHIVE_TEST_URL","http://127.0.0.1:8000").rstrip("/")
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for width,height,count,side,marina,aerial in [(360,800,2,"summer",False,False),(412,915,5,"winter",False,False),(900,600,4,"winter",True,True),(1440,900,3,"summer",True,True)]:
        page=browser.new_page(viewport={"width":width,"height":height})
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.route("**/draft-test-host.html",lambda route:route.fulfill(content_type="text/html",body='<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="sdk/src/token-engine.css"><link rel="stylesheet" href="sdk/src/board-interaction.css"><style>body{margin:0;background:#183c2a}</style><main id="host"></main>'))
        page.goto(base+"/draft-test-host.html")
        page.evaluate("""async opts=>{
          const {default:game}=await import('./games/draftosaurus/draftosaurus.js');
          const {default:core}=await import('./games/draftosaurus/draftosaurus-rules.js');
          const players=Array.from({length:opts.count},(_,seat)=>({seat,human:seat===0,name:seat?'AI '+seat:'나',traits:{}}));
          const s=core.newGame({...opts,seed:17,firstSeat:0});
          const rng={next:()=>0.25};
          window.instance=game.mount(document.querySelector('#host'),{players,rng,resumeState:s,delay:()=>25,fast:true,autosave:x=>window.saved=x,say:()=>null,finish:x=>window.finished=x});
        }""",dict(count=count,side=side,marina=marina,aerial=aerial))
        hand=page.locator(".d-hand [data-token-id]")
        expect(hand).to_have_count(8 if count==2 and marina else 7 if marina else 6)
        expect(page.locator(".d-player")).to_have_count(count)
        expect(page.locator(".d-base [data-drop=river]")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        # Click path uses shared drag tap / token keyboard intent.
        hand.first.click()
        river=page.locator(".d-river .d-label")
        expect(page.locator(".d-river")).to_have_attribute("data-legal","true")
        river.click()
        choices=page.locator(".d-actions select")
        if choices.is_enabled():
            choices.select_option(index=1)
        confirm=page.locator(".d-confirm")
        expect(confirm).to_be_enabled()
        confirm.click()
        page.wait_for_function("window.saved?.turn===1")
        assert page.evaluate("window.saved.parks[0].placed===1")
        # Repeated interaction via actual mouse dragging.
        a=hand.first.bounding_box()
        b=river.bounding_box()
        assert a and b
        page.mouse.move(a["x"]+a["width"]/2,a["y"]+a["height"]/2)
        page.mouse.down()
        page.mouse.move(b["x"]+b["width"]/2,b["y"]+b["height"]/2,steps=12)
        page.wait_for_timeout(120)
        page.mouse.up()
        if choices.is_enabled():
            choices.select_option(index=1)
        expect(confirm).to_be_enabled()
        confirm.click()
        page.wait_for_function("window.saved?.turn===2")
        # Rival view must remove own hand, then restore it.
        page.locator(".d-player").nth(1).click()
        expect(hand).to_have_count(0)
        page.locator(".d-player").first.click()
        expect(hand).not_to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        assert not errors,errors
        page.evaluate("window.instance.destroy()")
        expect(page.locator(".g-drafto")).to_have_count(0)
        page.close()
    # Complete a nearly finished summer game, exercise the real winter rebuild and dummy art lookup.
    page=browser.new_page(viewport={"width":412,"height":915})
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.route("**/draft-test-host.html",lambda route:route.fulfill(content_type="text/html",body='<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="sdk/src/token-engine.css"><link rel="stylesheet" href="sdk/src/board-interaction.css"><style>body{margin:0}</style><main id="host"></main>'))
    page.goto(base+"/draft-test-host.html")
    page.evaluate("""async()=>{
      const {default:game}=await import('./games/draftosaurus/draftosaurus.js');
      const {default:core}=await import('./games/draftosaurus/draftosaurus-rules.js');
      const s=core.newGame({count:2,series:true,seed:18});
      while(s.turn<11){const p=s.pending.findIndex(x=>!x);if(!core.submit(s,p,core.choices(s,p).find(a=>a.area==='river'),s.turn))throw Error('fixture');}
      const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jHioAAAAASUVORK5CYII=';
      const players=[{seat:0,human:true,name:'나',traits:{}},{seat:1,human:false,name:'AI',traits:{}}];
      window.instance=game.mount(document.querySelector('#host'),{players,rng:{next:()=>.25},resumeState:s,delay:()=>25,fast:true,art:id=>[png],autosave:x=>window.saved=x,say:()=>null,finish:x=>window.finished=x});
    }""")
    expect(page.locator(".d-base")).to_have_attribute("data-art-id","board-summer")
    page.locator(".d-hand [data-token-id]").first.click()
    page.locator(".d-river .d-label").click()
    if page.locator(".d-actions select").is_enabled():
        page.locator(".d-actions select").select_option(index=1)
    page.locator(".d-confirm").click()
    page.wait_for_function("window.saved?.mode.side==='winter'")
    expect(page.locator(".d-base")).to_have_attribute("data-art-id","board-winter")
    expect(page.locator(".d-base [data-drop=alternate]")).to_be_visible()
    assert page.evaluate("window.saved.series.summer.length===2")
    assert not errors,errors
    page.evaluate("window.instance.destroy()")
    expect(page.locator(".g-drafto")).to_have_count(0)
    page.close()
    browser.close()
print("Draftosaurus isolated SDK browser regression: 4 viewports + seasonal rebuild/art lookup")
