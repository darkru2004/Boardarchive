import asyncio, subprocess, time, sys
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(headless=True)
        for w,h in [(390,844),(430,932),(1280,800)]:
            page=await b.new_page(viewport={"width":w,"height":h})
            errors=[]
            page.on("pageerror",lambda e: errors.append(str(e)))
            await page.goto("http://127.0.0.1:8765/tests/cascadia-preview.html")
            await page.evaluate("""async () => {
                const m=await import('/games/cascadia/cascadia.js');
                document.body.replaceChildren();
                document.body.style.margin='0';
                let seed=56;
                window.done=null;
                window.testGame=m.mount(document.body,{players:[{seat:0,human:true,name:'나'}],rng:{next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}},delay:()=>1,finish:r=>window.done=r,autosave:s=>window.saved=s});
            }""")
            await page.get_by_role("button",name="기본 A",exact=True).click()
            # First pickup must show legal hexes without replacing the drag source.
            tile=page.locator(".ca-market-tile").first
            rect=await tile.bounding_box()
            assert rect
            assert await page.locator(".ca-empty").count()==0
            x,y=rect["x"]+rect["width"]/2,rect["y"]+rect["height"]/2
            await page.mouse.move(x,y)
            await page.mouse.down()
            await page.mouse.move(x+12,y,steps=3)
            await page.wait_for_function("document.querySelectorAll('.ca-empty').length > 0")
            await page.mouse.move(x,y)
            await page.mouse.up()
            await page.wait_for_function("document.querySelectorAll('.ca-empty').length === 0")
            # A new pickup can stage a legal tile directly, without a prior click.
            await page.mouse.move(x,y)
            await page.mouse.down()
            await page.mouse.move(x+12,y,steps=3)
            await page.wait_for_function("document.querySelectorAll('.ca-empty').length > 0")
            rect=await page.locator(".ca-empty").first.bounding_box()
            assert rect
            await page.mouse.move(rect["x"]+rect["width"]/2,rect["y"]+rect["height"]/2,steps=8)
            await page.mouse.up()
            await page.wait_for_function("document.querySelector('.ca-cell[data-preview=true]') !== null")
            await page.get_by_role("button",name="동물 반환",exact=True).click()
            await page.get_by_role("button",name="배치 확정",exact=True).click()
            await page.wait_for_function("window.saved && window.saved.turn === 1")
            for i in range(1,20):
                await page.locator(".ca-market-tile").first.click()
                # Actual camera input: DOM centers after map transformation.
                target=page.locator(".ca-empty").first
                rect=await target.bounding_box()
                assert rect
                await page.mouse.click(rect["x"]+rect["width"]/2,rect["y"]+rect["height"]/2)
                await page.get_by_role("button",name="동물 반환",exact=True).click()
                await page.get_by_role("button",name="배치 확정",exact=True).click()
                if i<19:
                    await page.wait_for_function(f"window.saved && window.saved.turn === {i+1}")
            await page.get_by_role("button",name="결과 기록",exact=True).click()
            await page.wait_for_function("window.done !== null")
            assert not errors, errors
            assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            await page.evaluate("window.testGame.destroy()")
            await page.close()
        await b.close()
if __name__ == "__main__":
    server=subprocess.Popen([sys.executable,"-m","http.server","8765","--bind","127.0.0.1"])
    try:
        time.sleep(1)
        asyncio.run(main())
    finally:
        server.terminate()
