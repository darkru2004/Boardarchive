"""Standalone browser layout regression. Run from repository root:
python3 tests/labyrinth-layout.browser.py
Fixture tests the actual game module, not full archive host or physical devices.
"""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
import functools, os, shutil
from playwright.sync_api import sync_playwright

repo = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(SimpleHTTPRequestHandler, directory=str(repo)))
Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}"
fixture = """<!doctype html><html lang="ko"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
*{box-sizing:border-box}body{margin:0;padding:8px;font-family:system-ui}
header{height:46px} main{width:100%;padding:2px}
</style><header>Archive host fixture</header><main id="game"></main><script type="module">
import game from '/games/labyrinth.js';
window.init=(n)=>{
 window.instance?.destroy();
 let z=18;const rng={int(n){z=(Math.imul(z,1664525)+1013904223)>>>0;return Math.floor(z/4294967296*n)},shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=this.int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}};
 const players=Array.from({length:n},(_,i)=>({seat:i,human:i===0,name:i===0?'나':'아주 긴 상대 캐릭터 이름 '+i,traits:{skill:6}}));
 const s=game.newGame({players,rng});s.seat=0;
 window.instance=game.mount(document.querySelector('main'),{players,rng,resumeState:s,autosave:()=>{}});
};
</script></html>"""
measure = """() => {
 const r=s=>{const a=document.querySelector(s).getBoundingClientRect();return {x:a.x,y:a.y,w:a.width,h:a.height,right:a.right,bottom:a.bottom}};
 return {width:innerWidth,height:innerHeight,scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight,board:r('.lb-board'),stage:r('.lb-stage'),dock:r('.lb-dock'),rotate:r('.lb-rotate'),self:r('.lb-self'),op:r('.lb-opponents'),arrows:document.querySelectorAll('.lb-arrow').length,cells:document.querySelectorAll('.lb-cell').length}
}"""
try:
 with sync_playwright() as p:
  exe=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
  browser=p.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox'])
  for w,h in [(360,780),(390,844),(412,915),(412,892),(768,1024),(1920,1080)]:
   page=browser.new_page(viewport={'width':w,'height':h},reduced_motion='reduce')
   errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
   page.route('**/__labyrinth_test__',lambda route:route.fulfill(content_type='text/html',body=fixture))
   page.goto(url+'/__labyrinth_test__');page.wait_for_function('typeof window.init === "function"')
   for n in (2,3,4):
    page.evaluate('(n)=>window.init(n)',n);page.wait_for_timeout(60)
    a=page.evaluate(measure)
    assert a['scrollW']<=w and a['scrollH']<=h,(w,h,n,a)
    assert a['arrows']==12 and a['cells']==49,(w,h,n,a)
    assert abs(a['board']['w']-a['board']['h'])<=1,(w,h,n,a)
    assert abs(a['board']['w']-min(a['stage']['w'],a['stage']['h']))<=2,(w,h,n,a)
    assert a['rotate']['h']>=44 and a['rotate']['w']>=44,(w,h,n,a)
    assert a['self']['bottom']<=h and a['dock']['bottom']<=h,(w,h,n,a)
    page.locator('.lb-rotate').click()
    page.locator('.lb-arrow:not([disabled])').first.click()
    page.wait_for_selector('.lb-reach')
    b=page.evaluate(measure)
    assert a['board']==b['board'] and a['op']==b['op'],(w,h,n,a,b)
    assert b['scrollH']<=h and b['scrollW']<=w,(w,h,n,b)
    assert not errors,errors
    print(f'PASS {w}x{h} / {n} seats / board {a["board"]["w"]:.0f}px')
   page.close()
  browser.close()
finally:
 server.shutdown();server.server_close()
