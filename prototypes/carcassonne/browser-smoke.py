"""Isolated render lab smoke; start from repository root: python -m http.server 8765."""
import os
from playwright.sync_api import sync_playwright
url=os.environ.get("CARCASSONNE_LAB_URL","http://127.0.0.1:8765/prototypes/carcassonne/index.html")
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=["--no-sandbox"])
    for width,height in [(390,844),(1440,900)]:
        page=browser.new_page(viewport={"width":width,"height":height},device_scale_factor=1)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto(url,wait_until="load")
        page.locator(".cell").first.wait_for()
        page.locator("#draw .ba-tile-v1").wait_for()
        page.locator("#motion").uncheck()
        assert page.locator(".cell").count()==1
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight")
        page.get_by_role("button",name="배치 가능 방향").click()
        page.locator(".target").first.wait_for()
        target=page.locator(".target").first
        target.click()
        page.get_by_role("button",name="미플 생략").wait_for()
        assert page.locator(".cell").count()==2
        page.get_by_role("button",name="미플 생략").click()
        page.get_by_role("button",name="배치 가능 방향").wait_for()
        assert page.locator(".cell").count()>=3
        page.get_by_role("button",name="배치 가능 방향").click()
        page.locator(".target").first.wait_for()
        t=page.locator(".target").first.bounding_box()
        d=page.locator("#draw .ba-tile-v1").bounding_box()
        page.mouse.move(d["x"]+d["width"]/2,d["y"]+d["height"]/2)
        page.mouse.down()
        page.mouse.move(t["x"]+t["width"]/2,t["y"]+t["height"]/2,steps=12)
        page.mouse.up()
        page.get_by_role("button",name="미플 생략").wait_for(timeout=4000)
        page.get_by_role("button",name="미플 생략").click()
        page.get_by_role("button",name="배치 가능 방향").wait_for()
        page.locator("#players").select_option("5")
        page.locator("#restart").click()
        assert page.locator(".seat").count()==5
        assert page.locator(".cell").count()==1
        assert not errors,errors
        page.screenshot(path=f"carcassonne-lab-{width}.png")
        print(f"PASS {width}x{height}: draw, tap, drag, bot turn, restart and no page errors")
        page.close()
    browser.close()
