# Actual Chromium: shared card/coin SDKs, roll settlement, native modal, host/guest.
from pathlib import Path
import subprocess,sys,time
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
PORT=8199
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
  for w,h in [(390,844),(430,932),(1280,800)]:
   page=browser.new_page(viewport={'width':w,'height':h},reduced_motion='no-preference')
   errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(f'http://127.0.0.1:{PORT}/tests/cascadia-preview.html')
   page.evaluate("""async () => {
     const [{default:m},E,{createNumberKit},{createNumberMotion},{makeFx},{createTokenHost}]=await Promise.all([import('/games/machi-koro-2/machi-koro-2.js'),import('/games/machi-koro-2/machi-koro-2-engine.js'),import('/sdk/src/number-kit.js'),import('/sdk/src/number-motion.js'),import('/sdk/src/fx.js'),import('/sdk/src/token-host.js')]);
     document.body.replaceChildren();document.body.style.cssText='margin:0;background:#241c17;';
     const root=document.createElement('div');document.body.append(root);
     const players=[{seat:0,human:true,name:'나'},{seat:1,name:'AI',traits:{skill:5}},{seat:2,name:'AI2',traits:{skill:5}},{seat:3,name:'AI3',traits:{skill:5}}];
     const state=E.newGame({players,rng:()=>.34});state.phase='roll';state.seat=0;
     state.players[0].coins=6;state.players[0].city={bakery:2,wheat:1};state.players[1].city={cafe:1};state.market[0]={wheat:2,bakery:2,cafe:1,flower:1,store:1};
     const app={portraits:new Map()},numbers=createNumberKit(app,'machi-koro-2'),numberMotion=createNumberMotion(numbers,{root}),fx=makeFx({game:'machi-koro-2'});
     const ctx={players,rng:()=>.34,resumeState:state,delay:()=>2500,fx,numbers,numberMotion,autosave:s=>window.saved=s,finish:r=>window.done=r};
     ctx.tokens=createTokenHost({app,ctx,root});
     window.testCtx=ctx;window.game=m.mount(root,ctx);window.E=E;window.state=state;
   }""")
   page.wait_for_selector('.mk-market .ba-card-hand-item')
   page.wait_for_function("document.querySelectorAll('.mk-deck-slot .ba-card[data-face=back]').length === 3")
   assert page.locator('.mk-market .ba-card-hand-item').count()>=5
   assert page.locator('.mk-own .ba-card[data-face=front]').count()==2
   assert page.locator('.mk-wallet .ba-token-tray').count()==4
   assert page.locator('.mk-bank .ba-token-tray').count()==1
   assert page.locator('.mk-wallet-own .ba-token').count()>=1
   assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
   page.locator('.mk-grid button[data-card=wheat]').click()
   page.get_by_role('button',name='카드 확대',exact=True).click()
   assert page.locator('dialog[open]').count()==1
   page.keyboard.press('Escape')
   page.get_by_role('button',name='닫기',exact=True).click()
   page.get_by_role('button',name='⚄ 1개 굴림',exact=True).click()
   page.wait_for_function("window.saved?.phase==='build'")
   page.wait_for_function("!document.querySelector('.mk-roll-overlay')",timeout=8000)
   assert page.evaluate("window.saved.players[0].coins")==8
   assert page.evaluate("window.testCtx.numberMotion.stats().popups")>0
   page.wait_for_function("document.querySelector('.mk-wallet-own').closest('.mk-city-head').querySelector('.mk-balance').textContent.includes('8')",timeout=2000)
   page.locator('.mk-grid button[data-card=wheat]').click()
   page.get_by_role('button',name='건설 · 1 코인',exact=True).click()
   page.wait_for_function("window.saved.players[0].city.wheat===2")
   assert page.locator('.mk-own button[data-card=wheat] .mk-qty').inner_text()=='×2'
   page.evaluate("window.game.destroy();window.testCtx.tokens.dispose();window.testCtx.numberMotion.dispose();window.testCtx.numbers.dispose();window.testCtx.fx.dispose?.()")
   assert page.locator('.ba-card-zone,.ba-token-tray,.ba-card-inspector[open]').count()==0
   assert not errors,errors
   print(w,h,'Machi Koro 2 shared presentation PASS')
   page.close()
  # Two real game mounts using native memory transport, not an Internet relay.
  page=browser.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{PORT}/tests/cascadia-preview.html')
  page.evaluate("""async () => {
    const [{default:m},{makeNetHost,makeNetGuest,memoryLinkPair}]=await Promise.all([import('/games/machi-koro-2/machi-koro-2.js'),import('/sdk/core/netplay.js')]);
    document.body.replaceChildren();document.body.style.cssText='margin:0;display:flex;gap:5px';
    const a=document.createElement('div'),b=document.createElement('div');a.id='host';b.id='guest';a.style.width=b.style.width='49%';document.body.append(a,b);
    const ps=[{seat:0,human:true,name:'방장'},{seat:1,remote:true,name:'손님'}],pair=memoryLinkPair();
    const host=makeNetHost({guests:[{seat:1,link:pair[0]}],players:ps,viewFor:m.viewFor,compat:null}),guest=makeNetGuest({link:pair[1],compat:null});
    window.H=host;window.G=guest;
    window.hm=m.mount(a,{players:ps,net:host,rng:()=>0,fast:true});
    guest.on('view',()=>{if(!window.gm)window.gm=m.mount(b,{players:[{seat:0,name:'방장',remote:true},{seat:1,human:true,name:'손님'}],net:guest,fast:true})});
  }""")
  page.locator('#host').get_by_role('button',name='기본판',exact=True).click()
  page.wait_for_selector('#guest .mk-grid .ba-card-hand-item')
  page.locator('#host').get_by_role('button',name='건설 패스',exact=True).click()
  page.locator('#guest').get_by_role('button',name='건설 패스',exact=True).click()
  page.wait_for_function("window.G.view.serial===2 && window.G.view.seat===0")
  assert page.locator('#guest .mk-wallet .ba-token-tray').count()==2
  page.evaluate("window.gm.destroy();window.hm.destroy();window.G.close();window.H.close()")
  assert not errors,errors
  print('Machi Koro 2 mounted host/guest PASS')
  browser.close()
finally:
 srv.terminate();srv.wait(timeout=10)
