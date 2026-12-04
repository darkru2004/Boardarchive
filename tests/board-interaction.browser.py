"""Mount the actual archive modules; no original art, no rule replacement."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess, sys, time
root=Path(__file__).resolve().parent.parent
port=8131
base=f"http://127.0.0.1:{port}/"
server=subprocess.Popen([sys.executable,"-m","http.server",str(port),"--bind","127.0.0.1"],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(0.5)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,args=["--no-sandbox"])
        for width,height in [(390,844),(1280,800)]:
            page=browser.new_page(viewport={"width":width,"height":height})
            errors=[]
            page.on("pageerror",lambda e: errors.append(str(e)))
            page.goto(base+"README.md")
            page.evaluate("""async () => {
              document.body.innerHTML='<main id="app"></main>';
              document.body.style.margin='0';
              const {default:g}=await import('/games/ticket-to-ride.js');
              const {makeRng}=await import('/core/rng.js');
              const players=[{seat:0,human:true,name:'나'},{seat:1,human:false,name:'AI',traits:{skill:3}}];
              const ctx={players,rng:makeRng(123),art:()=>[],delay:()=>10,finish:()=>{},autosave:()=>{},clearAutosave:()=>{}};
              window.mounted=g.mount(document.querySelector('#app'),ctx);
            }""")
            page.locator('#edition').select_option('usa-2004')
            page.locator('#start').click()
            page.locator('#map.bm-main').wait_for()
            page.locator('#keep').click()
            page.locator('#ticketDialog').wait_for(state='hidden')
            page.locator('#plus').click()
            page.wait_for_function("parseInt(document.querySelector('#zoomlabel').textContent)>100")
            page.locator('.bm-mini').wait_for()
            page.locator('#fit').click()
            page.wait_for_function("parseInt(document.querySelector('#zoomlabel').textContent)===100")
            assert page.locator('#bm-direct option').count()>1
            page.locator('#bm-direct').select_option(index=1)
            page.locator('#actionDialog').wait_for()
            page.locator('#actionClose').click()
            page.locator('#bm-filter').select_option('mine')
            assert page.locator('#bm-direct option').count()==1
            page.evaluate("window.mounted.destroy()")
            assert page.locator('.bm-root').count()==0
            page.evaluate("""async () => {
              const {default:g}=await import('/games/the-game.js');
              const {makeRng}=await import('/core/rng.js');
              const players=[{seat:0,human:true,name:'나'}],rng=makeRng(123);
              const s=g.newGame({players,rng});
              window.legal=g.legalMoves(s).find(m=>m.kind==='play');
              window.mounted=g.mount(document.querySelector('#app'),{players,rng,resumeState:s,art:()=>[],delay:()=>0,finish:()=>{},autosave:state=>{window.saved=structuredClone(state)},clearAutosave:()=>{}});
            }""")
            page.locator('.tg-common-drag [data-card]').first.wait_for()
            legal=page.evaluate('window.legal')
            src=page.locator('[data-card="%s"]'%legal['n'])
            dst=page.locator('[data-pile="%s"]'%legal['i'])
            before=page.locator('.tg-hand [data-card]').count()
            src.scroll_into_view_if_needed()
            a=src.bounding_box(); b=dst.bounding_box()
            assert a and b
            page.mouse.move(a['x']+a['width']/2,a['y']+a['height']/2)
            page.mouse.down()
            page.mouse.move(b['x']+b['width']/2,b['y']+b['height']/2,steps=12)
            page.wait_for_timeout(80)
            assert page.locator('.tg-drag-hover').count()==1
            page.mouse.up()
            page.wait_for_function('window.saved?.total===1')
            assert page.locator('.tg-hand [data-card]').count()==before-1
            page.evaluate("window.mounted.destroy()")
            assert page.locator('.ba-drag-ghost').count()==0
            assert not errors,errors
            print('PASS production pilots',width,height,flush=True)
            page.close()
        browser.close()
finally:
    server.terminate()
