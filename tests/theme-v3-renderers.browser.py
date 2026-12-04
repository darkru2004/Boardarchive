"""Real shared renderer lab. Synthetic assets only; no actual game or user data."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import base64,os,glob,json
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet);Thread(target=srv.serve_forever,daemon=True).start()
os.makedirs('/tmp/theme-v3-renderers',exist_ok=True)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=['--no-sandbox'])
        page=b.new_page(viewport={'width':390,'height':844})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{srv.server_port}/theme-lab-v3/renderers.html')
        page.wait_for_function('window.lab?.initial')
        page.evaluate('lab.initial')
        page.evaluate("""() => {let c=document.createElement('canvas');c.width=800;c.height=960;let x=c.getContext('2d');x.fillStyle='#e6c77d';x.font='bold 100px sans-serif';['0','1','2','3','4','5','6','7','8','9','+','−','×','÷','=','%',':','/','.',','].forEach((v,i)=>x.fillText(v,i%5*160+30,Math.floor(i/5)*240+140));lab.app.portraits.set('number:casino:atlas',c.toDataURL());c.width=c.height=32;x=c.getContext('2d');x.fillStyle='#426c50';x.fillRect(0,0,32,32);lab.app.skinRecs.set('skin:all:panel-standard',{dataUrl:c.toDataURL(),d:6,slices:[20,20,20,20]});lab.app.skinRecs.set('skin:theme-classic:button-primary',{dataUrl:c.toDataURL()});lab.app.skinRecs.set('skin:flip7:bubble-speech',{dataUrl:'data:image/png;base64,AAAA'});lab.app.portraits.set('char',c.toDataURL())}""")
        fonts=glob.glob('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf') or glob.glob('/usr/share/fonts/**/*.ttf',recursive=True)
        assert fonts,'test font unavailable'
        data='data:font/ttf;base64,'+base64.b64encode(open(fonts[0],'rb').read()).decode()
        page.evaluate("""data=>{lab.app.storage.get=async(_,key)=>key==='font:samplefont'?{dataUrl:data}:undefined}""",data)
        page.evaluate("lab.start('casino',{flip7:{title:'samplefont'}})")
        page.wait_for_selector('#table[data-v3-paint=image]')
        page.wait_for_selector('#bubble[data-v3-source=decode-fallback]')
        page.wait_for_function("getComputedStyle(document.querySelector('#hit')).backgroundColor==='rgb(230, 199, 125)'")
        assert page.locator('#hit').get_attribute('data-v3-paint')=='procedural'
        assert page.locator('#delta [data-number-mode=atlas]').get_attribute('aria-label')=='+26'
        assert page.locator('[data-v3-number-role=score-total][data-number-mode=text]').count()==3
        scores=page.locator('[data-v3-number-role=score-total]').evaluate_all("xs=>xs.map(e=>[getComputedStyle(e).fontFamily,getComputedStyle(e).fontSize,getComputedStyle(e).fontWeight])")
        assert scores[0]==scores[1]==scores[2],scores
        assert 'baf-samplefont' in scores[0][0] and scores[0][1:]==['24px','800'],scores
        assert page.evaluate("document.fonts.check('24px baf-samplefont')")
        assert page.locator('[data-v3-number-role=score-target]').evaluate_all("xs=>xs.map(e=>getComputedStyle(e).fontSize)")==['14px']*3
        for role in ['score-round','score-projected']:
            assert page.locator(f'[data-v3-number-role={role}]').evaluate_all("xs=>xs.map(e=>getComputedStyle(e).fontSize)")==['16px']*3
        assert page.locator('#chip').evaluate("e=>getComputedStyle(e).backgroundColor")=='rgb(211, 78, 72)'
        assert page.locator('#chip').get_attribute('data-v3-material')=='resin'
        assert page.locator('#art').get_attribute('data-v3-media') is None
        assert page.locator('#back').get_attribute('data-v3-material')=='felt'
        assert page.locator('.ba-dice-presenter canvas').count()==1
        assert page.locator('.ba-dice-presenter').get_attribute('aria-label')=='1 · 6'
        assert page.evaluate("lab.dice.choice.material==='resin' && lab.dice.choice.surface==='felt'")
        assert page.locator('#portrait .av').evaluate("e=>e.style.backgroundImage").startswith('url(')
        page.wait_for_function("getComputedStyle(lab.shadow().querySelector('#shadowbutton')).backgroundColor==='rgb(230, 199, 125)'")
        # Original motion engine: a semantic delta popup, then flush.
        page.evaluate("lab.session.numbers.popup(document.querySelector('#hit'),26,{art:true,popupDuration:2000})")
        page.wait_for_selector('[data-v3-number-role=delta][data-number-mode=atlas]')
        assert page.evaluate("lab.session.numbers.stats().popups===1")
        page.evaluate("lab.session.numbers.flush()")
        assert page.evaluate("lab.session.numbers.stats().popups===0")
        page.screenshot(path='/tmp/theme-v3-renderers/casino-actual.png',full_page=True)
        page.evaluate("lab.start('industrial')")
        page.wait_for_function("getComputedStyle(document.querySelector('#hit')).backgroundColor==='rgb(240, 189, 102)'")
        assert page.locator('#delta [data-number-mode=text]').count()==1
        assert page.locator('#identity').inner_text()=='8'
        assert page.locator('#chip').get_attribute('data-v3-material')=='metal'
        assert page.locator('#chip').evaluate("e=>getComputedStyle(e).backgroundColor")=='rgb(211, 78, 72)'
        assert page.evaluate("lab.dice.choice.material==='metal'")
        page.screenshot(path='/tmp/theme-v3-renderers/industrial-actual.png',full_page=True)
        page.evaluate("lab.start('casino',{},null,{numberDefault:'text'})")
        assert page.locator('#delta [data-number-mode=text]').count()==1
        page.evaluate("""async()=>{const {resolveThemeContext}=await import('/core/theme-v3-engine.js');const {createV3Session}=await import('/src/theme-v3-renderers.js');const e=document.createElement('div');e.dataset.uiTheme='classic';document.body.append(e);let rejected=false;const s=createV3Session({context:resolveThemeContext({gameId:'flip7',registry:[{id:'flip7'}]})});try{s.attachScope(e)}catch{rejected=true}s.dispose();e.remove();if(!rejected)throw Error('legacy double owner accepted')}""")
        page.evaluate("lab.dispose()")
        assert page.locator('[data-v3-owner], [data-v3-scope], [data-v3-media]').count()==0
        assert page.locator('.ba-dice-presenter').count()==0
        assert page.locator('#score0').inner_text()=='original'
        assert page.evaluate("lab.session.diagnostics().images===0 && lab.session.diagnostics().scopes===0")
        assert page.evaluate("lab.shadow().querySelector('[data-v3-owner]')===null")
        # 10 actual renderer profiles, each paired with teardown.
        report=[]
        for theme in ['classic','casino','retro','casual','mystery','modern','industrial','fantasy','nature','vintage']:
            diag=page.evaluate("theme=>lab.start(theme)",theme)
            assert page.locator('#hit').get_attribute('data-v3-theme')==theme
            assert page.locator('[data-v3-number-role=score-total][data-number-mode=text]').count()==3
            assert page.evaluate("lab.dice.choice.themeId")==theme
            assert page.locator('#chip').get_attribute('data-v3-material')
            report.append({'theme':theme,'roles':diag['roles'],'dice':page.evaluate('lab.dice.choice.material'),'token':page.locator('#chip').get_attribute('data-v3-material')})
            page.evaluate("lab.dispose()")
            assert page.evaluate("lab.session.diagnostics().images===0 && lab.session.diagnostics().scopes===0")
        page.evaluate("lab.start('casino',{}, {pilot:{version:1,mode:'off'}})")
        assert page.locator('[data-v3-owner],[data-v3-scope],[data-v3-media]').count()==0
        assert page.locator('#score0').inner_text()=='original'
        page.evaluate("lab.dispose()")
        assert not errors,errors
        with open('/tmp/theme-v3-renderers/report.json','w') as f:json.dump(report,f,indent=2)
        print('V3 renderer integration: 10 profiles, real atlas decode, actual FontFace, shared dice canvas, numeric motion, role image/fallback, shadow scope, token semantic color, background preserve, OFF, owner rejection and teardown passed')
        b.close()
finally:srv.shutdown()
