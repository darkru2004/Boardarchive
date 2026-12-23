"""Production HOST integration smoke: real Archive app, original game files, isolated browser storage."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
thread=Thread(target=server.serve_forever,daemon=True);thread.start()
base=f"http://127.0.0.1:{server.server_port}"
games={"patchwork":None,"flash-point":"text=출동 시작","azul":"text=기본판","uno":None,"ticket-to-ride":"#start","splendor":None,"mint-delivery":None,"project-l":".pl-solo-choice button","six-nimmt":None,"kingdomino":".kd-start","maquis":"[data-do=start]","lama":None}
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,args=["--no-sandbox"])
  failures=[]
  for id,start in games.items():
   context=browser.new_context(viewport={"width":1280,"height":800},service_workers="block")
   page=context.new_page();page.set_default_timeout(12000);errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
   try:
    page.goto(base+"/?fast=1#/")
    page.wait_for_function("window.__ba?.games?.length>0&&document.querySelector('#view .archive-shell')")
    await_result=page.evaluate("""async id=>{
      const app=window.__ba,g=app.games.find(g=>g.id===id);
      localStorage.setItem('layout:v1:enabled:'+id,'1');
      const {launchGame}=await import('/platform/src/host.js');
      if(id==='project-l'){
       const {contractData}=await import('/games/project-l/project-l.js'),d=contractData();
       const strings=Object.fromEntries([['pieces',JSON.stringify(d.pieces)],...d.puzzles.map(p=>['puzzle.'+p.id,JSON.stringify(p)])]);
       await app.storage.put('settings','txt:project-l',{strings});
      }
      const n=g.players.min===1?1:Math.min(g.players.max,Math.max(g.players.min,4)),chars=app.characters.filter(c=>c.status!=='retired');
      const seats=Array.from({length:n},(_,seat)=>({seat,human:seat===0,characterId:seat?chars[seat-1].id:null}));
      await launchGame(app,g,seats,'normal');
      return true;
    }""",id)
    assert await_result
    if start: page.locator(start).first.click()
    if id=="mint-delivery":
     iframe=page.locator("iframe");assert iframe.get_attribute("sandbox")=="allow-scripts allow-modals"
     page.frame_locator("iframe").get_by_role("button",name="게임 시작",exact=True).click()
    if id=="lama":
     assert not page.locator("[data-ba-layout-host]").count()
    else:
     assert not page.locator("[data-ba-layout-host],[data-ba-layout-grid]").count(),id
     if page.locator(".gmenu .gm").is_visible():page.locator(".gmenu .gm").click()
     page.locator("[data-ba-layout-controls]>button").click()
     page.wait_for_selector("[data-ba-layout-grid]",state="attached")
     if page.locator(".gmenu .gm").is_visible() and page.locator(".gmenu").evaluate("e=>e.classList.contains('open')"):page.locator(".gmenu .gm").click()
     if id=="ticket-to-ride" and page.locator("#keep").is_visible():page.locator("#keep").click()
     for w,h in [(1280,800),(844,390),(390,844),(640,360)]:
      page.set_viewport_size({"width":w,"height":h});page.wait_for_timeout(200)
      data=page.evaluate("""()=>{const root=document.querySelector('[data-ba-layout-grid]');const zones=[...root.querySelectorAll(':scope>[data-ba-zone]:not([hidden])')].map(e=>{const r=e.getBoundingClientRect();return [e.dataset.baZone,r.width,r.height]});return {zones,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth)}}""")
      assert data["zones"] and all(z[1]>0 and z[2]>0 for z in data["zones"]),(id,w,h,data)
      print("SDK DOM",id,w,h,json.dumps(data),flush=True)
     page.evaluate("window.keepLayoutNode=document.querySelector('[data-ba-layout-grid]')")
     if page.locator(".gmenu .gm").is_visible():page.locator(".gmenu .gm").click()
     toggle=page.locator("[data-ba-layout-controls]>button");toggle.click()
     assert not page.locator("[data-ba-layout-grid]").count()
     assert page.evaluate("keepLayoutNode.isConnected"),id
     toggle.click();page.wait_for_selector("[data-ba-layout-grid]",state="attached")
     # Old enable flag is ignored; experimental activation never persists.
     assert page.evaluate("(id)=>localStorage.getItem('layout:v1:enabled:'+id)==='1'",id)
    await_result=page.evaluate("window.__ba.goHome().then(()=>true)")
    assert await_result and not page.locator("[data-ba-layout-host],[data-ba-layout-controls],[data-ba-layout-grid]").count()
    assert not errors,errors
    print("SDK PASS",id,flush=True)
   except Exception as e:
    failures.append([id,str(e),errors]);print("SDK FAIL",id,repr(e),errors,flush=True)
   finally: context.close()
  browser.close();print("SDK SUMMARY",json.dumps(failures,ensure_ascii=False),flush=True);assert not failures,failures
finally:
 server.shutdown();server.server_close();thread.join(timeout=2)
