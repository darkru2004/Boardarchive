"""Opt-in browser smoke: python tests/token-lab.browser.py (server started by script)."""
from pathlib import Path
import subprocess
import sys
import time
import socket
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with socket.socket() as sock:
    sock.bind(("127.0.0.1",0)); port=sock.getsockname()[1]
server=subprocess.Popen([sys.executable,"-m","http.server",str(port),"--bind","127.0.0.1"],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(.5)
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        page=browser.new_page(viewport={"width":390,"height":844},reduced_motion="reduce")
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{port}/labs/token/")
        page.wait_for_function("document.querySelector('#revision').textContent==='0' && document.querySelectorAll('[data-token-id]').length>0")
        assert page.locator("#privacy-result").inner_text().startswith("PASS")
        page.wait_for_function("document.querySelector(\"#art-status\").textContent.includes(\"/ 27\")")
        assert page.locator("[data-token-tray]").count()==2
        page.locator("#state").select_option("protected")
        assert page.locator("[data-token-state=protected]").count()==6
        page.locator("#art-enabled").uncheck()
        assert page.locator("#token-root .ba-token-image").count()==0
        page.locator("#art-enabled").check()
        page.locator("[data-qty='1000']").click()
        assert page.locator('[data-token-id="stack"]').get_attribute("data-token-pieces")=="5"
        page.locator("#take3").click()
        assert page.locator("#bank-out").inner_text()=="5"
        assert page.locator("#player-out").inner_text()=="5"
        page.locator("#choose-crew").click()
        page.locator("#move-next").click()
        assert page.locator('[data-token-id="crew-map"]').get_attribute("transform")=="translate(155 55)"
        page.locator("#invalid").click()
        assert "PASS" in page.locator("#log").inner_text()
        page.locator("#stress").select_option("300")
        assert int(page.locator("#groups").inner_text())>=300
        page.locator("#stress").select_option("0")
        page.locator("#remount").click()
        assert "PASS" in page.locator("#log").inner_text()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        page.set_viewport_size({"width":1280,"height":800})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        assert not errors, errors
        browser.close()
finally:
    server.terminate();server.wait(timeout=5)
print("TOKEN LAB browser smoke passed")
