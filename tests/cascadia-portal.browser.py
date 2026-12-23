"""Art-enabled portal regression: real drag ghost and real FX flight."""
import asyncio, subprocess, time, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(headless=True)
        for w,h in [(390,844),(1280,800)]:
            page=await b.new_page(viewport={"width":w,"height":h})
            errors=[]
            page.on("pageerror",lambda e: errors.append(str(e)))
            await page.goto("http://127.0.0.1:8765/tests/cascadia-preview.html")
            await page.evaluate("""async()=>{const m=await import('/games/cascadia/cascadia.js');const {rules}=await import('/games/cascadia/cascadia-rules.mjs');const {makeFx,fxPrefs}=await import('/sdk/src/fx.js');fxPrefs.set('ba_fx',true);fxPrefs.setVal('ba_fxlv',2);fxPrefs.set('ba_sfx',false);let seed=56;const rng={next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}};const players=[{seat:0,human:true,name:'나'}];const s=m.newGame({players,rng,options:{mode:'A'}});const a=rules.defs[s.marketTiles[0]].wildlife[0],old=s.marketWildlife[0],i=s.bag.indexOf(a);if(a!==old&&i>=0){s.bag[i]=old;s.marketWildlife[0]=a;}const art=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#b99864';x.fillRect(0,0,w,h);return c.toDataURL('image/png')};const assets={'hex-frame':[art(444,512)],wildlife:Array(5).fill(art(512,512)),symbol:Array(5).fill(art(256,256)),habitat:Array(5).fill(art(512,512)),pinecone:[art(256,256)]};window.fx=makeFx({game:'cascadia'});window.testGame=m.mount(document.body,{players,rng,resumeState:s,fx:window.fx,artAt:g=>assets[g]||[],autosave:s=>window.saved=s,finish:()=>{}});window.inspectPortal=sel=>{const n=document.querySelector(sel),r=n?.getBoundingClientRect();if(!n||!r)return false;const shape=n.querySelector('.ca-hex,.ca-animal'),sr=shape?.getBoundingClientRect();if(!sr||sr.width>r.width+2||sr.height>r.height+2||r.width>160||r.height>180)return false;if(shape.classList.contains('ca-hex')&&getComputedStyle(shape).clipPath==='none')return false;return [...n.querySelectorAll('img')].length>0&&[...n.querySelectorAll('img')].every(im=>{const x=im.getBoundingClientRect();return x.width<=r.width+2&&x.height<=r.height+2})};}""")
            tile=page.locator(".ca-market-tile").first
            await tile.click()
            target=page.locator(".ca-empty").first
            a=await tile.bounding_box(); z=await target.bounding_box()
            await page.mouse.move(a["x"]+a["width"]/2,a["y"]+a["height"]/2)
            await page.mouse.down()
            await page.mouse.move(z["x"]+z["width"]/2,z["y"]+z["height"]/2,steps=8)
            await page.wait_for_selector(".ba-drag-ghost .ca-portaled")
            assert await page.evaluate("window.inspectPortal('.ba-drag-ghost')"),"drag art escaped bounds"
            await page.mouse.up()
            await page.wait_for_timeout(180)
            if not await page.locator(".ca-cell[data-preview=true]").count():
                z=await page.locator(".ca-empty").first.bounding_box()
                await page.mouse.click(z["x"]+z["width"]/2,z["y"]+z["height"]/2)
            target=page.locator(".ca-cell[data-preview=true][data-target=true]").first
            z=await target.bounding_box()
            assert z,"no legal wildlife destination"
            await page.mouse.click(z["x"]+z["width"]/2,z["y"]+z["height"]/2)
            assert await page.locator(".ca-ghost-token").count()==1,"wildlife preview missing"
            await page.get_by_role("button",name="배치 확정",exact=True).click()
            await page.wait_for_function("document.querySelectorAll('.fx-ghost.ca-portaled').length===2")
            assert await page.evaluate("window.inspectPortal('.fx-ghost.ca-portaled:has(.ca-hex)')"),"tile flight art escaped bounds"
            assert await page.evaluate("window.inspectPortal('.fx-ghost.ca-portaled:has(.ca-animal)')"),"animal flight art escaped bounds"
            await page.wait_for_function("window.saved?.turn===1 && !document.querySelector('.fx-ghost.ca-portaled')")
            assert await page.evaluate("window.saved.last.target===window.saved.last.pos && !!window.saved.boards[0][window.saved.last.target].animal"),"wildlife placement not persisted"
            assert not errors,errors
            assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            await page.evaluate("window.testGame.destroy();window.fx.dispose()")
            await page.close()
        await b.close()
if __name__=="__main__":
    server=subprocess.Popen([sys.executable,"-m","http.server","8765","--bind","127.0.0.1"])
    try:
        time.sleep(1)
        asyncio.run(main())
    finally:
        server.terminate()
