# Actual archive route, full local play and recorded result at mobile and desktop sizes.
import os, re, shutil, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT=8167
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(1)
    with sync_playwright() as p:
        chrome=os.environ.get('CHROME') or shutil.which('google-chrome')
        browser=p.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox'])
        for w,h,n in [(360,740,1),(390,844,1),(412,892,4),(1920,1080,4)]:
            context=browser.new_context(viewport={'width':w,'height':h})
            context.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.fulfill(status=200,body='',content_type='text/css'))
            page=context.new_page()
            errors=[]
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{PORT}/?fast=1')
            page.locator('.gcard[data-id=yahtzee]').first.click()
            page.locator(f'#setup button[data-n="{n}"]').click()
            if n>1: assert page.locator('#btnHostNet').is_visible()
            page.locator('#btnStart').click()
            page.locator('.g-yahtzee').wait_for()
            page.wait_for_function("document.querySelector('.yz-roll')&&!document.querySelector('.yz-roll').disabled")
            assert page.locator('.yz-player').count()==n
            assert page.locator('.yz-score').count()==13
            page.locator('.yz-roll').click()
            page.wait_for_function("document.querySelector('.yz-die')&&!document.querySelector('.yz-die').disabled")
            assert page.locator('.yz-tray .yz-die').count()==5
            assert page.locator('.yz-tray canvas').count()==1
            tray=page.locator('.yz-tray').bounding_box()
            assert tray['height'] >= (140 if h<=760 else 180),tray
            assert page.locator('.yz-die').first.bounding_box()['width']>=44
            page.evaluate("window.yzStable = document.querySelector('.yz-tray')")
            d=page.locator('.yz-die').first
            old=d.get_attribute('aria-label').split(' 고정')[0]
            d.click()
            assert d.get_attribute('aria-pressed')=='true'
            assert page.evaluate("window.yzStable === document.querySelector('.yz-tray')"), 'hold rebuilt tray'
            page.locator('.yz-roll').click()
            page.wait_for_function("document.querySelector('.yz-die')&&!document.querySelector('.yz-die').disabled")
            assert d.get_attribute('aria-label').split(' 고정')[0]==old
            assert d.get_attribute('aria-pressed')=='true'
            bounds=page.locator('.g-yahtzee').evaluate("""e=>({top:e.getBoundingClientRect().top,bottom:e.getBoundingClientRect().bottom,width:e.scrollWidth,client:e.clientWidth,view:innerHeight,doc:document.documentElement.scrollHeight})""")
            assert bounds['width']<=bounds['client']+2,bounds
            assert bounds['bottom']<=h+2,bounds
            assert bounds['doc']<=h+2,bounds
            deadline=time.monotonic()+120
            scored=0
            while not page.locator('.yz-foot .yz-bank').count():
                assert time.monotonic()<deadline,'game did not complete'
                ready=page.locator('.yz-score.yz-ready')
                if ready.count():
                    ready.first.click()
                    page.locator('.yz-actions .yz-bank').click()
                    scored+=1
                elif page.locator('.yz-roll').is_enabled():
                    page.locator('.yz-roll').click()
                else: page.wait_for_timeout(10)
            assert scored==13,scored
            page.locator('.yz-foot .yz-bank').click()
            page.wait_for_function("window.__ba.storage.all('records').then(a=>a.some(x=>x.value.gameId==='yahtzee'))")
            assert not errors,errors
            print('PASS archive Yahtzee',w,h,n,scored,bounds,flush=True)
            context.close()
        # Normal-speed interaction: 3D rolling must settle within a bounded interval,
        # never animate the held die, and preserve the tray on hold and score selection.
        context=browser.new_context(viewport={'width':412,'height':892},is_mobile=True,has_touch=True,device_scale_factor=3)
        page=context.new_page()
        page.goto(f'http://127.0.0.1:{PORT}/')
        page.evaluate("localStorage.setItem('ba_fx','1')")
        page.wait_for_function("window.__ba && window.__ba.storage")
        page.evaluate("""async()=>{const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.fillStyle='#345b39';g.fillRect(0,0,16,16);const dataUrl=c.toDataURL();for(const id of ['cup-upright','cup-pour','yahtzee-emblem','yahtzee-burst','tray-felt','score-paper','bg','cover'])await window.__ba.storage.put('portraits','art:yahtzee:'+id+':01',{dataUrl,updatedAt:new Date().toISOString()})}""")
        page.reload()
        page.wait_for_function("window.__ba && window.__ba.storage")
        page.locator('.gcard[data-id=yahtzee]').first.click()
        page.locator('#setup button[data-n="1"]').click()
        page.locator('#btnStart').click()
        page.locator('.yz-cup').wait_for()
        assert page.locator('.yz-cup-pour').count()==1
        assert page.locator('.yz-sheet').evaluate("el=>getComputedStyle(el).backgroundImage.includes('data:image/png')")
        page.locator('.yz-roll').click()
        assert page.locator('.yz-tray.yz-cup-playing').count()==1
        page.wait_for_function("document.querySelector('.yz-tray').dataset.rolling==='true'",timeout=1000)
        page.wait_for_function("document.querySelector('.yz-physics').dataset.dicePlanner==='worker'",timeout=1500)
        page.wait_for_timeout(100)
        frame=page.locator('.yz-physics').evaluate('c=>c.toDataURL()')
        page.wait_for_timeout(180)
        assert frame!=page.locator('.yz-physics').evaluate('c=>c.toDataURL()'), 'physics canvas did not move'
        page.wait_for_function("document.querySelector('.yz-die')&&!document.querySelector('.yz-die').disabled",timeout=3000)
        page.locator('.yz-die').first.click()
        assert page.locator('.yz-held').count()==1
        heldBefore=page.locator('.yz-die').first.bounding_box()
        old=page.locator('.yz-die').first.get_attribute('aria-label')
        page.evaluate("window.yzCanvas=document.querySelector('.yz-physics')")
        page.locator('.yz-roll').click()
        assert page.locator('.yz-tray').get_attribute('data-rolling')=='true'
        page.wait_for_function("document.querySelector('.yz-die')&&!document.querySelector('.yz-die').disabled",timeout=3000)
        heldAfter=page.locator('.yz-die').first.bounding_box()
        assert abs(heldBefore['x']-heldAfter['x'])<2 and abs(heldBefore['y']-heldAfter['y'])<2,(heldBefore,heldAfter)
        assert page.locator('.yz-die').first.get_attribute('aria-label')==old
        assert page.evaluate("window.yzCanvas===document.querySelector('.yz-physics')")
        page.evaluate("window.yzStable=document.querySelector('.yz-tray')")
        page.locator('.yz-score.yz-ready').first.click()
        assert page.evaluate("window.yzStable===document.querySelector('.yz-tray')")
        assert page.locator('.yz-actions .yz-bank').is_enabled()
        assert page.locator('.yz-physics').get_attribute('data-dice-planner')=='worker'
        print('PASS normal speed, worker planning, physical rolling, held position and stable canvas',flush=True)
        context.close()
        context=browser.new_context(viewport={'width':390,'height':844})
        context.route(re.compile(r'https://fonts\\.(googleapis|gstatic)\\.com/.*'),lambda r:r.fulfill(status=200,body='',content_type='text/css'))
        page=context.new_page()
        page.goto(f'http://127.0.0.1:{PORT}/#/settings')
        page.locator('[data-st=general]').click()
        page.locator('#archiveDiceSpeed').select_option('2')
        page.wait_for_function("window.__ba.presentationPrefs.diceSpeed===2")
        page.reload()
        page.locator('#archiveDiceSpeed').wait_for()
        assert page.locator('#archiveDiceSpeed').input_value()=='2'
        page.locator('[data-tab=home]').click()
        page.locator('.gcard[data-id=yahtzee]').first.click()
        page.locator('#setup button[data-n="1"]').click()
        page.locator('#btnStart').click()
        page.locator('.yz-roll').click()
        page.wait_for_function("document.querySelector('.yz-physics').dataset.diceSpeed==='2'")
        page.wait_for_function("document.querySelector('.yz-die')&&!document.querySelector('.yz-die').disabled",timeout=2500)
        results=page.evaluate("""async()=>{
          const {DiceCanvas}=await import('./sdk/src/dice.js');
          const result=[];
          for(const engine of ['v4','legacy']) for(const speed of [.5,2]){
            const c=document.createElement('canvas');c.style.cssText='position:fixed;width:320px;height:180px;top:0;left:0';document.body.append(c);
            const d=new DiceCanvas(c,{diceSpeed:speed,visualProfile:engine,reducedMotion:false});const t=performance.now();
            const out=await d.roll([{id:0,result:4,type:'d6'}],{duration:1.55,seed:25,engine});
            result.push({engine,speed,ms:performance.now()-t,status:out.status,value:out.results[0].value});d.dispose();c.remove();
          }return result;
        }""")
        for engine in ['v4','legacy']:
            slow,fast=[x for x in results if x['engine']==engine]
            assert slow['status']==fast['status']=='settled' and slow['value']==fast['value']==4,results
            assert slow['ms']>fast['ms']*2,results
        print('PASS archive dice speed persisted and V4/legacy playback timings',results,flush=True)
        context.close()
        browser.close()
finally:
    srv.terminate();srv.wait(timeout=5)
