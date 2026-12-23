"""Stage 5: real Archive host and real Flip7 game, not a static mock."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet);Thread(target=srv.serve_forever,daemon=True).start()
os.makedirs('/tmp/theme-v3-flip7',exist_ok=True)
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
        page=browser.new_page(viewport={'width':390,'height':844})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        url=f'http://127.0.0.1:{srv.server_port}/?fast=1'
        def open_game(theme,mode='base',pilot=True,default=False):
            page.goto(url+('' if default else '&themeV3='+theme if pilot else '&themeV3=off'))
            page.wait_for_selector('.gcard[data-id=flip7]')
            page.evaluate("""() => {let seed=7361;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}""")
            page.click('.gcard[data-id=flip7]')
            page.wait_for_selector('#btnStart');page.click('#btnStart')
            page.wait_for_selector('.g-flip7 [data-mode='+mode+']')
            if pilot:page.wait_for_selector('.g-flip7[data-f7-v3]')
            page.click('.g-flip7 [data-mode='+mode+']')
            page.wait_for_selector('.f7-seat')
            page.wait_for_selector('.f7-actionwrap button[data-m]:not([disabled])',timeout=30000)
        def leave():
            page.evaluate("window.__ba.activeGameCleanup?.()")
            assert page.locator('[data-v3-scope]').count()==0
        def inspect(theme,w):
            result=page.evaluate("""() => {const r=document.querySelector('.g-flip7'),q=s=>[...r.querySelectorAll(s)],cs=e=>getComputedStyle(e),v=q('[data-v3-number-role=score-total]'),stats=q('[data-v3-number-role=score-round]');return {seats:q('.f7-seat').length,total:v.map(e=>[e.textContent,cs(e).fontSize,cs(e).fontWeight,cs(e).fontFamily,e.dataset.numberMode]),round:stats.map(e=>cs(e).fontSize),target:q('.f7-round [data-v3-number-role=objective]').map(e=>[e.textContent,cs(e).fontSize,e.dataset.numberMode]),deck:q('[data-v3-number-role=deck-remaining]').map(e=>e.textContent),projected:q('[data-v3-number-role=score-projected]').map(e=>cs(e).fontSize),over:r.scrollWidth>r.clientWidth+2,clipped:q('.f7-total,.f7-v3-stat,.f7-actionwrap button').filter(e=>e.getClientRects().length&&e.scrollWidth>e.clientWidth+2).map(e=>e.textContent),buttons:q('.f7-actionwrap button').filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect().height),theme:q('[data-v3-owner=v3]').map(e=>e.dataset.v3Theme),cardTheme:q('.f7-card[data-v3-owner],.f7-pile[data-v3-owner]').length,legacy:!!r.closest('[data-ui-theme],[data-ba-theme-v2],[data-skins]'),panel:cs(r.querySelector('.f7-seat')).backgroundColor}}""")
            assert result['seats']>=3,result
            assert len(result['total'])==result['seats'],result
            assert all(x[1:]==result['total'][0][1:] for x in result['total']),result
            assert result['total'][0][1:3]==['24px','800'] and result['total'][0][4]=='text',result
            assert result['round']==['16px']*result['seats'],result
            assert result['target']==[['200','14px','text']],result
            assert len(result['deck'])==1 and result['deck'][0].isdigit(),result
            assert result['projected']==['16px']*result['seats'],result
            assert not result['over'] and not result['clipped'],(theme,w,result)
            assert all(h>=44 for h in result['buttons']),result
            assert result['theme'] and set(result['theme'])=={theme},result
            assert result['cardTheme']==0 and not result['legacy'],result
            return result
        def speech_geometry():
            data=page.evaluate("""() => {
                const r=document.querySelector('.g-flip7'), b=r.querySelector('.f7-floating-speech');
                const old={hidden:b.hidden,name:b.querySelector('b').textContent,line:b.querySelector('span').textContent};
                const rect=e=>{const q=e.getBoundingClientRect();return [q.x,q.y,q.width,q.height]};
                const snap=()=>[...r.querySelectorAll('.f7-seat,.f7-head,.f7-cards,.f7-total,.f7-middle,.f7-pile,.f7-last,.f7-actionwrap,.f7-actionwrap button,.f7-log')].map(rect);
                b.hidden=true;const before=snap();
                b.querySelector('b').textContent='긴 캐릭터 이름';
                b.querySelector('span').textContent='대사가 아무리 길어져도 카드와 점수와 버튼의 위치가 절대로 움직이면 안 됩니다. '.repeat(12);
                b.hidden=false;const during=snap(), br=b.getBoundingClientRect(), mr=(matchMedia('(max-width:700px) and (orientation:portrait)').matches?r.querySelector('.f7-middle'):b.parentElement).getBoundingClientRect();
                const decision=r.querySelector('.f7-decision').getBoundingClientRect();
                const overlap=br.bottom>decision.top+1;
                b.hidden=true;const after=snap();
                b.querySelector('b').textContent=old.name;b.querySelector('span').textContent=old.line;b.hidden=old.hidden;
                return {before,during,after,overlap,contained:br.left>=mr.left-1&&br.right<=mr.right+1&&br.top>=mr.top-1&&br.bottom<=mr.bottom+1,seatBubbles:r.querySelectorAll('.f7-seat .f7-speech').length};
            }""")
            drift=max(abs(a-b) for x,y,z in zip(data['before'],data['during'],data['after']) for a,b in list(zip(x,y))+list(zip(x,z)))
            assert drift<.5 and data['contained'] and not data['overlap'] and not data['seatBubbles'],data
            return drift
        report=[]
        for theme in ['casino','industrial']:
            page.set_viewport_size({'width':390,'height':844})
            open_game(theme)
            before=page.evaluate("Promise.all(['uiKitPrefs','fontPrefs','presentationPrefs','themeEnginePrefs','themeMasterPrefs'].map(k=>__ba.storage.get('settings',k)))")
            page.wait_for_selector('.f7-seat [data-v3-number-role=score-total]')
            for w,h in [(360,800),(390,844),(430,932),(1280,800),(1920,1080)]:
                page.set_viewport_size({'width':w,'height':h})
                report.append({'theme':theme,'width':w,'speechDrift':speech_geometry(),**inspect(theme,w)})
                if w in (390,1280,1920):page.screenshot(path=f'/tmp/theme-v3-flip7/{theme}-{w}.png',full_page=True)
            # Play actual legal choices through DOM until at least one settlement.
            settled=False
            for i in range(60):
                page.wait_for_selector('.f7-actionwrap button[data-m]:not([disabled]),.f7-actionwrap button[data-first]:not([disabled]),.f7-actionwrap .f7-banner',timeout=30000)
                if page.locator('.f7-actionwrap .f7-endtable').count():
                    settled=True;break
                choices=page.locator('.f7-actionwrap button[data-m]:not([disabled]),.f7-actionwrap button[data-first]:not([disabled])')
                if choices.count():choices.first.click()
                page.wait_for_timeout(120)
            assert settled,'no settlement reached'
            assert page.locator('[data-v3-number-role=score-total]').count()>=3
            page.screenshot(path=f'/tmp/theme-v3-flip7/{theme}-settlement.png',full_page=True)
            after=page.evaluate("Promise.all(['uiKitPrefs','fontPrefs','presentationPrefs','themeEnginePrefs','themeMasterPrefs'].map(k=>__ba.storage.get('settings',k)))")
            assert before==after,(before,after)
            leave()
        # Install a synthetic valid atlas in the real application's asset map,
        # then launch the offline V3 pilot. Compare every seat, not just human.
        page.set_viewport_size({'width':390,'height':844})
        page.goto(url+'&themeV3=casino')
        page.wait_for_selector('.gcard[data-id=flip7]')
        page.evaluate("""() => {const c=document.createElement('canvas');c.width=800;c.height=960;const x=c.getContext('2d');x.font='bold 150px sans-serif';x.fillStyle='#ffe0a0';'0123456789+−×÷=%:/.,'.split('').forEach((v,i)=>x.fillText(v,(i%5)*160+15,Math.floor(i/5)*240+180));__ba.portraits.set('number:casino:atlas',c.toDataURL('image/png'));}""")
        page.click('.gcard[data-id=flip7]');page.wait_for_selector('#btnStart');page.click('#btnStart')
        page.wait_for_selector('.g-flip7 [data-mode=base]');page.click('.g-flip7 [data-mode=base]')
        page.wait_for_selector('[data-v3-number-role=score-total][data-number-mode=text]')
        total=page.locator('[data-v3-number-role=score-total]');rnd=page.locator('[data-v3-number-role=score-round]')
        assert total.count()>=3
        assert total.count()==page.locator('[data-v3-number-role=score-total][data-number-mode=text]').count()
        assert rnd.count()==page.locator('[data-v3-number-role=score-round][data-number-mode=text]').count()
        assert page.locator('[data-v3-number-role=objective][data-number-mode=atlas],[data-v3-number-role=deck-remaining][data-number-mode=atlas]').count()==0
        assert all(v.strip().lstrip('-').isdigit() for v in total.all_text_contents()),total.all_text_contents()
        page.screenshot(path='/tmp/theme-v3-flip7/installed-atlas.png',full_page=True)
        leave()
        # Both expansion modes run real game path.
        for mode in ['vengeance','brutal']:
            page.set_viewport_size({'width':390,'height':844})
            open_game('casino',mode)
            report.append({'mode':mode,**inspect('casino',390)})
            page.screenshot(path=f'/tmp/theme-v3-flip7/{mode}.png',full_page=True)
            leave()
        # Normal URL defaults to the V3 Flip7 pilot. Explicit URL OFF preserves old path.
        open_game('casino',default=True)
        report.append({'mode':'default-auto',**inspect('casino',390)})
        leave()
        open_game('casino',pilot=False)
        assert page.locator('[data-v3-scope],[data-f7-v3]').count()==0
        assert page.locator('[data-ui-theme]').count()>0
        report.append({'mode':'legacy-speech','speechDrift':speech_geometry()})
        leave()
        # Actual speech timers on the real game mount, independent of bot moves.
        page.goto(f'http://127.0.0.1:{srv.server_port}/precache.json')
        page.set_content('<meta name="viewport" content="width=device-width, initial-scale=1"><main id="fixture"></main>')
        page.evaluate("""async () => {
            const {default:game}=await import('/games/flip7/flip7.js');
            const {makeRng}=await import('/sdk/core/rng.js');
            const players=Array.from({length:4},(_,seat)=>({seat,human:seat===0,characterId:'test-'+seat,name:seat?'캐릭터 '+seat:'나',initial:'A',color:'#547267'}));
            window.fixture=game.mount(document.querySelector('#fixture'),{players,rng:makeRng(1),art:()=>[],say:()=> '긴 인사말입니다. '.repeat(20),readMs:()=>1600,delay:()=>60000,autosave:()=>{}});
        }""")
        page.click('.g-flip7 [data-mode=base]')
        page.wait_for_selector('.f7-floating-speech:not([hidden])')
        snap="""() => [...document.querySelectorAll('.f7-seat,.f7-middle,.f7-pile,.f7-last,.f7-actionwrap,.f7-log')].map(e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height]})"""
        before=page.evaluate(snap)
        page.wait_for_selector('.f7-floating-speech',state='hidden',timeout=5000)
        after=page.evaluate(snap)
        assert before==after,(before,after)
        details=page.locator('details.f7-dialogue-log')
        if details.count() and not details.evaluate('e=>e.open'):
            details.locator('summary').click()
        assert '긴 인사말입니다.' in page.locator('.f7-history').text_content()
        page.evaluate('window.fixture.destroy()')
        report.append({'mode':'actual-speech-expiry','speechDrift':0})
        assert not errors,errors
        with open('/tmp/theme-v3-flip7/report.json','w') as f:json.dump(report,f,ensure_ascii=False,indent=2)
        print('V3 actual Flip7: 2 themes x 5 viewports, 2 expansion modes, live legal moves and settlements, old host fallback, settings unchanged passed')
        browser.close()
finally:srv.shutdown()
