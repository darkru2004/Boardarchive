"""Stage11 native-layout smoke review of the 21 non-managed games.
Read-only original modules; no game/host edits. Horizontal overflow reported, not silently waived.
"""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
thread=Thread(target=server.serve_forever,daemon=True)
thread.start()
base=f"http://127.0.0.1:{server.server_port}"
games=["nothanks","regicide-inferno","sprawlopolis","friday","agentdecker","exploding-kittens","the-game","sushigo","flip7","skyjo","lama","point-salad","thirteen-clues","sealed","embalming-girl","onirim","qwixx","orchard","grove","forage","bohnanza"]
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,args=["--no-sandbox"])
  failures=[]; overflows=[]
  for game in games:
   ctx=browser.new_context(viewport={"width":1280,"height":800})
   page=ctx.new_page();page.set_default_timeout(8000)
   errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
   try:
    page.goto(base+"/labs/layout-native-review.html?game="+game)
    page.wait_for_function("window.layoutNativeReview&&(layoutNativeReview.getGame()||layoutNativeReview.getErrors().length)")
    assert page.evaluate("layoutNativeReview.getGame()")==game,page.evaluate("layoutNativeReview.getErrors()")
    if game=="onirim":page.locator("[data-start]").click()
    if game=="sealed":
     # Only the built-in child-friendly case; no adult lock bypass or imported content.
     page.locator(".sl-case button[data-start]").filter(has_text="시작").first.click()
     page.wait_for_selector(".sl-play-root")
    for w,h in [(1280,800),(844,390),(390,844),(640,360)]:
     page.set_viewport_size({"width":w,"height":h})
     page.wait_for_timeout(180)
     data=page.evaluate("""()=>{
       const root=document.querySelector('#review-host');
       const scopes=[root];for(let i=0;i<scopes.length;i++)for(const e of scopes[i].querySelectorAll('*'))if(e.shadowRoot)scopes.push(e.shadowRoot);
       const visible=scopes.flatMap(scope=>[...scope.querySelectorAll('button, [role=button], svg, canvas, section, article, input, select')]).filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'});
       const buttons=visible.filter(e=>e.matches('button,[role=button]'));
       const text=scopes.flatMap(s=>s===root?[root.innerText]:[...s.querySelectorAll('header,main')].map(e=>e.innerText)).join(' ').trim();
       return {shadowScopes:scopes.length-1,visible:visible.length,buttons:buttons.length,text:text.length,scrollX:Math.max(0,document.documentElement.scrollWidth-innerWidth),scrollY:Math.max(0,document.documentElement.scrollHeight-innerHeight),excerpt:text.slice(0,90)};
     }""")
     assert data["visible"]>0 and data["text"]>0,(game,w,h,data)
     if game in ["orchard","grove","forage"]:assert data["shadowScopes"]==1 and data["buttons"]>=4,(game,w,h,data)
     if data["scrollX"]>2:overflows.append([game,w,h,data["scrollX"]])
     print("NATIVE DOM",game,w,h,json.dumps(data,ensure_ascii=False),flush=True)
    assert not page.evaluate("layoutNativeReview.getErrors()")
    page.evaluate("layoutNativeReview.dispose();layoutNativeReview.dispose()")
    assert not errors,errors
    print("NATIVE PASS",game,flush=True)
   except Exception as e:
    failures.append((game,str(e),errors));print("NATIVE FAIL",game,repr(e),errors,flush=True)
   finally:ctx.close()
  browser.close()
  print("NATIVE SUMMARY",json.dumps({"passed":len(games)-len(failures),"total":len(games),"overflow":overflows,"failures":failures},ensure_ascii=False),flush=True)
  assert not failures,failures
finally:
 server.shutdown();server.server_close();thread.join(timeout=2)
