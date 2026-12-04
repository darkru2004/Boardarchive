"""Stage08 real browser smoke test, modular and offline variants.
Run: python3 tests/layout-lab.browser.py (Playwright + Chromium required).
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
        chrome=os.environ.get("CHROME_PATH","/usr/bin/chromium")
        opts={"headless":True,"args":["--no-sandbox"]}
        if Path(chrome).is_file(): opts["executable_path"]=chrome
        browser=pw.chromium.launch(**opts)
        for name in ("layout-lab.html","layout-lab-offline.html"):
            context=browser.new_context(viewport={"width":1280,"height":900})
            page=context.new_page()
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(base+"/labs/"+name)
            page.wait_for_function("window.layoutLab?.getSnapshot()?.plan.boxes.length>0")
            page.locator("#diagnostic").wait_for()
            assert "통과" in page.locator("#diagnostic").inner_text()
            page.locator("#matrix").click()
            assert "80 / 80" in page.locator("#matrix-result").inner_text()
            page.locator("#preset").select_option("hand")
            page.wait_for_function("layoutLab.getSnapshot().preset==='hand'")
            page.locator("#cards").evaluate("(e)=>{e.value=20;e.dispatchEvent(new Event('input'))}")
            page.locator("#players").evaluate("(e)=>{e.value=10;e.dispatchEvent(new Event('input'))}")
            assert page.locator(".lab-card").count()==20
            assert page.locator(".lab-seat").count()==9
            page.evaluate("window.keep=document.querySelector('.lab-card');window.tile=document.querySelector('.lab-board-grid button');keep.click();tile.click();")
            assert page.evaluate("layoutLab.getSelection()") == 0
            page.locator("#rotate").click()
            page.wait_for_function("layoutLab.getSnapshot().viewport.orientation==='portrait'")
            assert page.evaluate("keep===document.querySelector('.lab-card')&&tile===document.querySelector('.lab-board-grid button')")
            assert page.evaluate("layoutLab.getSelection()") == 0
            assert page.evaluate("tile.getAttribute('aria-pressed')") == "true"
            page.locator("#speak").click()
            assert page.locator("#bubble").count()==1
            page.get_by_role("button",name="화면 설정",exact=True).click()
            page.get_by_label("진행 로그 패널 설정").select_option("collapsed")
            page.wait_for_function("document.querySelector('[data-fixture=log]').hidden")
            page.get_by_label("진행 로그 패널 설정").select_option("expanded")
            page.wait_for_function("!document.querySelector('[data-fixture=log]').hidden")
            for preset in ["board","workbench","market","hand","social","puzzle","battle","dice"]:
                page.locator("#preset").select_option(preset)
                page.wait_for_function("(p)=>layoutLab.getSnapshot()?.preset===p",arg=preset)
                assert "통과" in page.locator("#diagnostic").inner_text(),(preset,page.locator("#diagnostic").inner_text())
            page.evaluate("layoutLab.dispose();layoutLab.dispose()")
            assert not errors,errors
            context.close()
            print(name,"PASS")
        browser.close()
finally:
    server.shutdown()
    server.server_close()
    thread.join(timeout=2)
