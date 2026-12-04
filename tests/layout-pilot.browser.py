"""Stage09 real-game pilot smoke and orientation regression (not production HOST).
Run with Playwright/Chromium: python3 tests/layout-pilot.browser.py.
"""
import os
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
thread=Thread(target=server.serve_forever,daemon=True)
thread.start()
base=f"http://127.0.0.1:{server.server_port}"
try:
    with sync_playwright() as pw:
        opts={"headless":True,"args":["--no-sandbox"]}
        chrome=os.environ.get("CHROME_PATH","/usr/bin/chromium")
        if Path(chrome).is_file(): opts["executable_path"]=chrome
        browser=pw.chromium.launch(**opts)
        for game in ["patchwork","flash-point","azul","uno"]:
            ctx=browser.new_context(viewport={"width":1280,"height":800})
            page=ctx.new_page()
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(base+"/labs/layout-pilot.html?game="+game)
            page.wait_for_function("(g)=>window.layoutPilot?.getGame()===g",arg=game)
            if game=="flash-point":
                page.get_by_role("button",name="출동 시작",exact=True).click()
            elif game=="azul":
                page.get_by_role("button",name="기본판",exact=True).click()
            page.wait_for_function("layoutPilot.getSnapshot()?.plan.boxes.length>0")
            # Stable gameplay root and control nodes during layout-only changes.
            page.evaluate("window.keepGameRoot=document.querySelector('#pilot-host > .g-patchwork,#pilot-host > .g-flash-point,#pilot-host > .g-azul,#pilot-host > .g-uno')")
            for width,height in [(1280,800),(844,390),(390,844),(640,360)]:
                page.set_viewport_size({"width":width,"height":height})
                page.wait_for_function("(w)=>{const v=layoutPilot.getSnapshot()?.viewport;return v&&v.width<=w&&v.width>=w-60}",arg=width)
                assert page.evaluate("""() => {
                    const plan=layoutPilot.getSnapshot().plan;
                    const root=document.querySelector('[data-layout-pilot-grid]');
                    return plan.boxes.length>0&&plan.boxes.every(b=>{
                      const el=root.querySelector('[data-ba-zone="'+b.id+'"]');
                      return !!el&&(b.collapsed?el.hidden:!el.hidden);
                    });
                }"""),game
                assert page.evaluate("keepGameRoot.isConnected"),game
                # Report physical DOM rectangles, not just the mathematical plan.
                metrics=page.evaluate("""() => {
                    const root=document.querySelector('[data-layout-pilot-grid]');
                    const rect=root.getBoundingClientRect();
                    const items=[...root.querySelectorAll(':scope > [data-ba-zone]:not([hidden])')].map(el=>{
                      const r=el.getBoundingClientRect();
                      return {id:el.dataset.baZone,x:r.x,y:r.y,w:r.width,h:r.height,overflowX:Math.max(0,el.scrollWidth-el.clientWidth),overflowY:Math.max(0,el.scrollHeight-el.clientHeight)};
                    });
                    return {rootWidth:rect.width,rootScroll:Math.max(0,root.scrollWidth-root.clientWidth),items};
                }""")
                assert all(x["w"]>0 and x["h"]>0 for x in metrics["items"]),(game,width,height,metrics)
                print("DOM",game,width,height,metrics,flush=True)
            page.evaluate("window.originalRoot=document.querySelector('[data-layout-pilot-grid]')")
            page.locator("#pilot-toggle").click()
            assert page.evaluate("!document.querySelector('[data-layout-pilot-grid]')")
            if game!="flash-point": assert page.evaluate("originalRoot.isConnected")
            page.locator("#pilot-toggle").click()
            page.wait_for_function("layoutPilot.getSnapshot()?.plan.boxes.length>0")
            if game=="patchwork":
                before=page.evaluate("JSON.stringify(layoutPilot.getState())")
                page.locator('.pw-pass').click()
                page.wait_for_function("(b)=>JSON.stringify(layoutPilot.getState())!==b",arg=before)
            elif game=="flash-point":
                before=page.evaluate("JSON.stringify(layoutPilot.getState())")
                page.get_by_role("button",name="턴 종료  »",exact=True).click()
                page.wait_for_function("(b)=>JSON.stringify(layoutPilot.getState())!==b",arg=before)
            elif game=="uno":
                before=page.evaluate("JSON.stringify(layoutPilot.getState())")
                page.locator('.un-deck[aria-disabled="false"]').click(timeout=15000)
                page.wait_for_function("(b)=>JSON.stringify(layoutPilot.getState())!==b",arg=before)
            assert not page.evaluate("layoutPilot.getErrors()"),game
            page.evaluate("layoutPilot.dispose()")
            assert not errors,(game,errors)
            ctx.close()
            print(game,"PILOT PASS")
        browser.close()
finally:
    server.shutdown()
    server.server_close()
    thread.join(timeout=2)
