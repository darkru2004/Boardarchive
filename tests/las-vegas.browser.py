"""Direct module Chromium smoke, not archive registration or physical-device verification."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from functools import partial
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parent.parent
srv=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=srv.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{srv.server_port}"
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=["--no-sandbox"])
  for width,height,n,mode in [(390,844,2,"클래식"),(360,800,4,"클래식 + 중립"),(390,844,5,"로얄 입문"),(1280,800,4,"로얄 입문"),(390,844,4,"로얄 특수 · 내부 검수")]:
   page=browser.new_page(viewport={"width":width,"height":height})
   errors=[]
   page.on("pageerror",lambda e:errors.append(str(e)))
   page.route("**/__lv_fixture__",lambda route:route.fulfill(status=200,content_type="text/html",body="<!doctype html><html><head></head><body></body></html>"))
   page.goto(url+"/__lv_fixture__")
   page.evaluate("""async ({n})=>{
    document.body.replaceChildren();document.body.style.cssText='margin:0;overflow:hidden';
    const root=document.createElement('main');document.body.append(root);
    const M=await import('/games/las-vegas.js');const {makeRng}=await import('/core/rng.js');const {mountTokenEngine}=await import('/src/token-engine.js');
    const players=Array.from({length:n},(_,seat)=>({seat,human:seat===0,name:seat===0?'나':'AI '+seat,traits:{skill:5,aggression:5,risk:5}}));
    window.lv={saved:null,finished:null,fx:[]};
    window.lv.handle=M.mount(root,{players,rng:makeRng(73),fast:true,developmentSpecial:true,tokens:{mount:(node,options)=>mountTokenEngine(node,options)},fx:{scope:()=>({on:false,play:async (k)=>window.lv.fx.push(k),sfx:()=>{}})},autosave:s=>window.lv.saved=s,finish:r=>window.lv.finished=r,artAt:()=>[],readMs:()=>30});
   }""",{"n":n})
   page.get_by_role("button",name=mode,exact=True).click()
   page.wait_for_selector(".lv-casino")
   assert page.locator(".lv-casino").count()==6
   assert page.locator(".lv-notes .lv-note").count()>=6
   if mode.startswith("로얄"):
    assert page.locator('.lv-chip .ba-token').count()==n
   # Play to finish using the currently visible legal human actions.
   for step in range(300):
    if page.get_by_role("button",name="최종 결과",exact=True).count():
     page.get_by_role("button",name="최종 결과",exact=True).click()
     page.wait_for_function("window.lv.finished!==null")
     break
    page.wait_for_function("""()=>[...document.querySelectorAll('.lv-actions button,.lv-casino,.lv-tile-buttons button')].some(b=>!b.disabled&&b.offsetWidth>0)""",timeout=15000)
    state=page.evaluate("window.lv.saved")
    if state["phase"]=="review":
     page.locator(".lv-actions > button").click()
    elif state["phase"]=="tile" and state["seat"]==0:
     confirm=page.get_by_role("button",name="두 더미 분할 확정",exact=True)
     if confirm.count(): confirm.click()
     else: page.locator(".lv-tile-buttons button:not([disabled])").first.click()
    elif state["phase"]=="roll" and state["seat"]==0:
     page.get_by_role("button",name="주사위 굴리기",exact=True).click()
    elif state["phase"]=="place" and state["seat"]==0:
     if page.get_by_role("button",name="다시 굴리기",exact=True).count(): page.get_by_role("button",name="다시 굴리기",exact=True).click()
     else: page.locator(".lv-casino:not([disabled])").first.click()
    else:
     page.wait_for_timeout(25)
    # Geometry: board and action controls must stay inside the game root.
    geom=page.evaluate("""()=>{const r=document.querySelector('.g-las-vegas').getBoundingClientRect();const a=document.querySelector('.lv-actions').getBoundingClientRect();const b=document.querySelector('.lv-board').getBoundingClientRect();return {x:r.left,right:r.right,bottom:r.bottom,actions:a.bottom,board:b.width,overflow:document.documentElement.scrollWidth-innerWidth}}""")
    assert geom["overflow"]<=1,geom
    assert geom["actions"]<=geom["bottom"]+2,geom
   else: raise AssertionError("game did not finish")
   assert page.evaluate("window.lv.finished.ranking.length")==n
   if mode.startswith("로얄 특수"): assert page.evaluate("window.lv.saved.bankIssues.length")==0
   assert not errors,errors
   page.evaluate("window.lv.handle.destroy()")
   assert page.locator(".g-las-vegas").count()==0
   page.close()
   print(f"PASS {mode} {n} players {width}x{height}")
  # Explicit development-only resumed state: hidden Lucky Punch choice.
  page=browser.new_page(viewport={"width":390,"height":844})
  page.route("**/__lv_fixture__",lambda route:route.fulfill(status=200,content_type="text/html",body="<!doctype html><html><head></head><body></body></html>"))
  page.goto(url+"/__lv_fixture__")
  page.evaluate("""async ()=>{
    const M=await import('/games/las-vegas.js');const {makeRng}=await import('/core/rng.js');
    const players=Array.from({length:3},(_,seat)=>({seat,human:seat===0,name:'P'+seat,traits:{skill:5}}));
    const rng=makeRng(19);const s=M.newGame({players,options:{mode:'royale',specialTiles:['A1','C1','D1']},rng});
    s.seat=0;s.phase='place';s.rolled=[{face:1,big:false}];M.applyMove(s,{type:'place',face:1},rng);
    window.lv={saved:null};
    window.lv.handle=M.mount(document.body,{players,rng,resumeState:s,fast:false,artAt:()=>[],autosave:s=>window.lv.saved=s,finish:()=>{}});
  }""")
  page.get_by_role("dialog",name="특수 카지노 선택").wait_for()
  assert page.locator(".lv-tile-buttons button").count()==3
  page.get_by_role("button",name="2개 숨기기",exact=True).click()
  page.wait_for_function("window.lv.saved!==null")
  assert page.evaluate("window.lv.saved.pendingTile?.secret")==2
  assert page.locator(".lv-tile-choice").count()==0
  page.get_by_role("button",name="기록 / 규칙").click()
  assert "2개 숨기기" not in page.locator(".lv-help").inner_text()
  page.evaluate("window.lv.handle.destroy()")
  page.close()
  print("PASS isolated special-tile choice overlay and hidden choice log")
  # Galaxy S25 Ultra CSS viewport proxy; actual FX/dice renderer with motion on.
  page=browser.new_page(viewport={"width":412,"height":891},device_scale_factor=3.5,has_touch=True,is_mobile=True)
  errors=[]
  page.on("pageerror",lambda e:errors.append(str(e)))
  page.route("**/__lv_fixture__",lambda route:route.fulfill(status=200,content_type="text/html",body='<html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"></body></html>'))
  page.goto(url+"/__lv_fixture__")
  page.evaluate("""async ()=>{
    const M=await import('/games/las-vegas.js');const {makeRng}=await import('/core/rng.js');
    const {makeFx,fxPrefs}=await import('/src/fx.js');
    const rng=makeRng(19),players=[{seat:0,human:true,name:'플레이어'},{seat:1,human:false,name:'AI'}];
    const s=M.newGame({players,options:{mode:'classic'},rng});
    s.starter=0;s.seat=0;s.phase='roll';s.remaining=[{own:1,neutral:0},{own:0,neutral:0}];
    s.casinos[0].counts[0]=7;s.casinos[1].counts[1]=8;
    fxPrefs.set('ba_fx',true);fxPrefs.set('ba_sfx',false);fxPrefs.setVal('ba_fxspd',1.3);
    const fx=makeFx({game:'las-vegas',fast:false});
    window.lv={fx,saved:null};
    window.lv.handle=M.mount(document.body,{players,rng,resumeState:s,fast:false,fx,artAt:()=>[],autosave:s=>window.lv.saved=s,finish:()=>{}});
  }""")
  page.get_by_role("button",name="주사위 굴리기",exact=True).tap()
  page.wait_for_function("window.lv.saved?.phase==='place'")
  page.locator(".lv-casino:not([disabled])").first.wait_for(timeout=30000)
  page.locator(".lv-casino:not([disabled])").first.tap()
  page.get_by_role("button",name="다음 라운드",exact=True).wait_for(timeout=45000)
  assert page.evaluate("window.lv.saved.phase")== "review"
  assert page.evaluate("window.lv.saved.wallets.flat().length")>=2
  geometry=page.evaluate("""()=>{const r=document.querySelector('.g-las-vegas').getBoundingClientRect();const a=document.querySelector('.lv-actions').getBoundingClientRect();return {width:r.width,bottom:r.bottom,actions:a.bottom,overflow:document.documentElement.scrollWidth-innerWidth}}""")
  assert geometry["width"]<=413 and geometry["overflow"]<=1 and geometry["actions"]<=geometry["bottom"]+2,geometry
  page.evaluate("window.lv.handle.destroy();window.lv.fx.dispose()")
  assert page.locator(".g-las-vegas").count()==0
  assert not errors,errors
  page.close()
  print("PASS 412x891 touch viewport with actual motion and round settlement FX")
  # Installed bill glyphs: 0..9 and comma rendered as separate images, text fallback retained when absent.
  page=browser.new_page(viewport={"width":390,"height":844})
  page.route("**/__lv_fixture__",lambda route:route.fulfill(status=200,content_type="text/html",body='<html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"></body></html>'))
  page.goto(url+"/__lv_fixture__")
  page.evaluate("""async ()=>{
    const M=await import('/games/las-vegas.js');const {makeRng}=await import('/core/rng.js');
    const players=[{seat:0,human:true,name:'나'},{seat:1,human:false,name:'AI'}],rng=makeRng(7);
    const canvas=document.createElement('canvas');canvas.width=240;canvas.height=360;const cx=canvas.getContext('2d');cx.fillStyle='green';cx.fillRect(15,20,210,310);const art=canvas.toDataURL();
    const s=M.newGame({players,options:{mode:'classic'},rng});s.seat=0;
    window.lv={handle:M.mount(document.body,{players,rng,resumeState:s,fast:true,artAt:g=>g==='bill-glyph'?Array(11).fill(art):[],finish:()=>{},autosave:()=>{}})};
  }""")
  page.wait_for_selector('[data-bill-glyphs="1"]')
  first=page.locator('[data-bill-glyphs="1"]').first
  assert first.locator('img.lv-bill-comma').count()==1
  assert first.locator('img.lv-bill-glyph').count()>=6
  assert first.inner_text()=='$'
  page.evaluate("window.lv.handle.destroy()")
  page.close()
  print("PASS installed PNG banknote glyphs and comma composition")
  browser.close()
finally:
 srv.shutdown()
