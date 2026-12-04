"""Stage 10 real Chromium smoke test for seven landscape-priority games."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import json, os
ROOT=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
thread=Thread(target=server.serve_forever,daemon=True)
thread.start()
base=f"http://127.0.0.1:{server.server_port}"
games={
 "ticket-to-ride":"#start","splendor":None,"mint-delivery":None,
 "project-l":".pl-solo-choice button","six-nimmt":None,"kingdomino":".kd-start","maquis":"[data-do=start]"
}
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,args=["--no-sandbox"])
  failures=[]
  for game,start in games.items():
   ctx=browser.new_context(viewport={"width":1280,"height":800})
   page=ctx.new_page()
   page.set_default_timeout(10000)
   errors=[]
   page.on("pageerror",lambda e:errors.append(str(e)))
   try:
    page.goto(base+"/labs/layout-pilot.html?game="+game)
    page.wait_for_function("(g)=>window.layoutPilot?.getGame()===g",arg=game)
    if start: page.locator(start).first.click()
    if game=="mint-delivery":
     frame=page.frame_locator("#pilot-host iframe")
     frame.get_by_role("button",name="게임 시작",exact=True).click()
     assert page.locator("#pilot-host iframe").get_attribute("sandbox")=="allow-scripts allow-modals"
    page.wait_for_function("layoutPilot.getSnapshot()?.plan.boxes.length>0")
    if game=="ticket-to-ride":
     keep=page.locator("#keep")
     if keep.is_visible(): keep.click()
    for width,height in [(1280,800),(844,390),(390,844),(640,360)]:
     page.set_viewport_size({"width":width,"height":height})
     page.wait_for_function("(w)=>{const v=layoutPilot.getSnapshot()?.viewport;return v&&v.width<=w&&v.width>=w-80}",arg=width)
     page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
     data=page.evaluate("""()=>{
       const root=document.querySelector('[data-layout-pilot-grid]');
       const p=layoutPilot.getSnapshot().plan;
       const nodes=p.boxes.map(b=>{const e=root.querySelector(':scope > [data-ba-zone="'+b.id+'"]');const r=e?.getBoundingClientRect();return {id:b.id,required:!b.canCollapse,collapsed:b.collapsed,hidden:e?.hidden,w:r?.width??0,h:r?.height??0}});
       return {nodes,scroll:Math.max(0,document.documentElement.scrollWidth-innerWidth),plan:p.kind};
     }""")
     assert all(x["collapsed"] or x["w"]>0 and x["h"]>0 for x in data["nodes"]),(game,width,height,data)
     assert all(not x["required"] or not x["collapsed"] for x in data["nodes"])
     print("STAGE10 DOM",game,width,height,json.dumps(data),flush=True)
    # Switch off and back on without a new game. Native shell keeps iframe sandbox.
    if game=="ticket-to-ride":
     for d in page.locator("dialog[open]").all(): d.evaluate("e=>e.close()")
    page.locator("#pilot-toggle").click()
    assert not page.locator("[data-layout-pilot-grid]").count()
    page.locator("#pilot-toggle").click()
    page.wait_for_function("layoutPilot.getSnapshot()?.plan.boxes.length>0")
    assert not page.evaluate("layoutPilot.getErrors()")
    assert not errors,errors
    print("STAGE10 PASS",game,flush=True)
   except Exception as e:
    failures.append((game,str(e),errors))
    print("STAGE10 FAIL",game,repr(e),errors,flush=True)
   finally:
    ctx.close()
  browser.close()
  assert not failures,failures
finally:
 server.shutdown();server.server_close();thread.join(timeout=2)
