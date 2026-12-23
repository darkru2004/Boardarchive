import asyncio, subprocess, time, sys, base64, pathlib
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        try:
            b=await p.chromium.launch(channel="chrome",headless=True)
        except Exception:
            b=await p.chromium.launch(headless=True)
        pathlib.Path("preview").mkdir(exist_ok=True)
        for w,h in [(390,844),(1280,800)]:
            page=await b.new_page(viewport={"width":w,"height":h},device_scale_factor=1)
            errors=[]
            page.on("pageerror",lambda e: errors.append(str(e)))
            await page.goto("http://127.0.0.1:8765/tests/cascadia-preview.html")
            await page.evaluate("""async () => {
                const m=await import('/games/cascadia/cascadia.js');
                const {rules}=await import('/games/cascadia/cascadia-rules.mjs');
                let seed=56;
                const rng={next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}};
                const players=[{seat:0,human:true,name:'나'},{seat:1,name:'라피',characterId:'rapi'},{seat:2,name:'프리렌',characterId:'frieren'}];
                const s=m.newGame({players,rng,options:{mode:'A'}});
                for(let i=0;i<18;i++){
                    const move=m.botChoose(s,{skill:6},rng,{characterId:players[s.active].characterId}).move;
                    if(move.t==='wipe'){m.applyMove(s,move,rng);i--;continue;}
                    m.applyMove(s,move,rng);
                }
                while(s.active!==0){const move=m.botChoose(s,{skill:6},rng,{characterId:players[s.active].characterId}).move;m.applyMove(s,move,rng);}
                window.testGame=m.mount(document.body,{players,rng,resumeState:s,delay:()=>600,finish:r=>window.done=r,autosave:s=>window.saved=s});
            }""")
            await page.locator(".ca-market-tile").first.click()
            await page.wait_for_timeout(200)
            await page.screenshot(path=f"preview/cascadia-{w}.png")
            if w==390:
                # Compact real browser screenshot for connector viewing.
                jpeg=await page.screenshot(type="jpeg",quality=45)
                b64=base64.b64encode(jpeg).decode()
                for i in range(0,len(b64),3000):
                    print("PREVIEW_CHUNK:"+b64[i:i+3000],flush=True)
            assert not errors,errors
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
