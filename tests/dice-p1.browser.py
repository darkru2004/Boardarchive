"""Real Chromium: Qwixx V4 mount, shared adapter fallback, packed worker and mixed dice."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=srv.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
        page=browser.new_page(viewport={'width':412,'height':915},device_scale_factor=3,has_touch=True,is_mobile=True)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/__dice_fixture__',lambda route:route.fulfill(status=200,content_type='text/html',body='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><main id="root"></main>'))
        page.goto(f'http://127.0.0.1:{srv.server_port}/__dice_fixture__')
        page.evaluate("""async()=>{
          const {default:game}=await import('/games/qwixx/qwixx.js');
          const {makeRng}=await import('/sdk/core/rng.js');
          const rng=makeRng(8),players=[{seat:0,human:true,name:'나'},{seat:1,name:'AI',traits:{skill:5}}];
          const s=game.newGame({players,rng,options:{mode:'base'}});s.active=0;s.cursor=0;
          window.qx={saved:null};
          window.qx.handle=game.mount(document.querySelector('#root'),{players,rng,resumeState:s,themeMaster:{mode:'v4',components:{dice:{owner:'v4',themeId:'industrial'}}},fast:false,delay:()=>60000,autosave:s=>window.qx.saved=s,finish:()=>{}});
        }""")
        page.get_by_role('button',name='주사위 굴리기',exact=True).click()
        page.wait_for_selector('.ba-dice-presenter canvas[data-dice-planner="worker"]',timeout=5000)
        assert int(page.locator('.ba-dice-presenter canvas').get_attribute('data-dice-plan-bytes'))==187*6*7*8
        assert page.locator('.ba-dice-presenter canvas').get_attribute('data-dice-material')=='metal'
        assert page.locator('.ba-dice-presenter canvas').get_attribute('data-dice-surface')=='felt'
        page.wait_for_function("!document.querySelector('.qx-status').textContent.includes('주사위 굴리는 중')",timeout=6000)
        assert len(page.evaluate('window.qx.saved.dice'))==6
        assert page.locator('.ba-dice-presenter canvas').count()==1
        page.evaluate('window.qx.handle.destroy()')
        report=page.evaluate("""async()=>{
          const {createDicePresenter,flashSpecs,qwixxSpecs}=await import('/sdk/src/dice-presenter.js');
          const {DiceCanvas}=await import('/sdk/src/dice.js');
          const assert=(v,m)=>{if(!v)throw Error(m)};
          const root=document.querySelector('#root');root.replaceChildren();
          const fallback=document.createElement('div');root.append(fallback);
          const adapter=createDicePresenter({engine:'v4',ctx:{diceSpeed:2}});
          const specs=qwixxSpecs([1,2,3,4,5,6],1);
          await new Promise(resolve=>adapter.attach(fallback,specs,{key:'locked',animate:true,onSettled:resolve}));
          let c=root.querySelector('canvas');assert(c.dataset.dicePlanner==='worker','locked V4');assert(+c.dataset.dicePlanBytes===187*5*7*8,'locked die omitted');
          const next=document.createElement('div');root.append(next);adapter.attach(next,specs,{key:'locked'});
          assert(fallback.style.display!=='none','replaced fallback restored');assert(root.querySelectorAll('canvas').length===1,'persistent canvas');
          adapter.destroy();assert(next.style.display!=='none','destroy restores fallback');
          const mixed=createDicePresenter({engine:'v4',surface:'leather',ctx:{diceSpeed:2,themeMaster:{mode:'v4',components:{dice:{owner:'v4',themeId:'classic'}}}}});await new Promise(resolve=>mixed.attach(next,flashSpecs([6,8]),{key:'mixed',animate:true,onSettled:resolve}));
          assert(root.querySelector('canvas').dataset.dicePlanner==='worker','D8 V4 worker');assert(+root.querySelector('canvas').dataset.dicePlanBytes===187*2*7*8,'D8 packed poses');assert(root.querySelector('canvas').dataset.diceSurface==='leather','explicit tray preserved');assert(root.querySelector('canvas').dataset.diceMaterial==='ivory','D8 themed material');await new Promise(resolve=>mixed.attach(next,flashSpecs([2,8]),{key:'mixed-held',animate:true,heldIds:[1],onSettled:resolve}));assert(root.querySelector('canvas').dataset.dicePlanner==='worker','held D8 reroll');mixed.destroy();
          const canvas=document.createElement('canvas');canvas.style.cssText='width:360px;height:200px';root.append(canvas);
          const dice=new DiceCanvas(canvas,{visualProfile:'v4',diceSpeed:2,reducedMotion:false});
          const big=Array.from({length:12},(_,id)=>({id,result:id%6+1}));
          const out=await dice.roll(big,{engine:'v4',largeBatch:true,duration:1.55,seed:93});
          assert(out.status==='settled'&&out.results.length===12,'12 dice settled');
          assert(canvas.dataset.dicePlanner==='worker','large worker');
          assert(dice.world.width===10.8&&dice.world.height===5.8,'large tray dimensions');
          const bytes=+canvas.dataset.dicePlanBytes;assert(bytes===187*12*7*8,'packed bytes');dice.dispose();
          const {createVegasDice}=await import('/games/las-vegas/las-vegas-dice.js');
          const vegas=createVegasDice({ctx:{diceSpeed:2,themeMaster:{mode:'v4',components:{dice:{owner:'v4',themeId:'fantasy'}}}}});
          vegas.attach(next,big,{key:'theme-static'});
          const themed=root.querySelector('.lv-dice-canvas');assert(themed.dataset.diceSurface==='leather'&&themed.dataset.diceMaterial==='crystal','Vegas V4 finish');vegas.destroy();
          return {lockedDice:specs.length,largeDice:out.results.length,bytes,themed:true};
        }""")
        assert not errors,errors
        print('Dice P1 browser:',report)
        browser.close()
finally:srv.shutdown()
