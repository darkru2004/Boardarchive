"""Actual Archive games: V4 CLASSIC compatibility-renderer trial and data protection."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import os, json
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/?fast=1'
os.makedirs('/tmp/theme-master-v4',exist_ok=True)
cases=[
 ('nothanks','.nt2-ind [data-number-role=score-total]',3),
 ('splendor','.sp-op [data-number-role=score-total],.sp-mp [data-number-role=score-total]',2),
 ('patchwork','.pw-stats [data-number-role=score-total]',2),
 ('qwirkle','.qw-player [data-number-role=score-total]',2),
 ('skyjo','.sk-points [data-number-role=score-total]',2),
 ('lama','.lm-score [data-number-role=score-total]',2),
 ('six-nimmt','.sn-score [data-number-role=score-total]',2),
 ('sushigo','.sg-score [data-number-role=score-total]',2),
 ('azul','.az-score [data-number-role=score-total]',2),
 ('bohnanza','[data-score] [data-number-role=score-total]',2),
 ('ohanami','[data-oh-score] [data-number-role=score-total]',2),
]
keys=['uiKitPrefs','fontPrefs','presentationPrefs','themeEnginePrefs','themeMasterPrefs','themeMasterV4Prefs']
report=[];fail=[]
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
        for gid,selector,minimum in cases:
            context=browser.new_context(viewport={'width':390,'height':844})
            page=context.new_page();errors=[];warnings=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:warnings.append(e.text) if e.type in ('warning','error') else None)
            try:
                page.goto(url)
                page.wait_for_selector('#allGrid .gcard[data-id="'+gid+'"]')
                theme=page.evaluate("""async id=>{const m=await import('/sdk/core/theme-master.js');return m.RECOMMENDED[id]}""",gid)
                before=page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys)
                if gid=='bohnanza':
                    decision=page.evaluate("""async id=>{const m=await import('/sdk/src/theme-master-bridge.js');const x=await m.prepareMasterTrial({app:__ba,entry:{id},root:document.documentElement});return x?.context?.themeId??null}""",gid)
                    assert decision==theme,('Bohnanza live default decision',decision,theme,before)
                page.evaluate("""theme=>{const c=document.createElement('canvas');c.width=800;c.height=960;const x=c.getContext('2d');x.fillStyle='#ffff00';x.fillRect(0,0,800,960);__ba.portraits.set('number:'+theme+':atlas',c.toDataURL());}""",theme)
                page.click('#allGrid .gcard[data-id="'+gid+'"]');page.wait_for_selector('#btnStart')
                if gid=='nothanks' and page.locator("button[data-n='3']").count():page.locator("button[data-n='3']").click()
                page.click('#btnStart')
                if gid=='azul':page.locator('.az-setup [data-mode=classic]').click()
                page.wait_for_selector(selector,timeout=20000)
                expect(page.locator('[data-ba-theme-master="4"][data-ba-theme-id="'+theme+'"]').first).to_be_attached()
                expect(page.locator('[data-te-theme="'+theme+'"]').first).to_be_attached()
                assert page.locator('[data-v3-scope]').count()==0
                if gid=='bohnanza':
                    # An initial render can exist even when mount throws; the
                    # final mount cleanup and active exit handler must be live.
                    expect(page.locator('section main details').first).to_be_hidden()
                    assert page.evaluate('typeof __ba.activeGameCleanup==="function"')
                if gid=='skyjo':
                    # Real same-node reconciliation on pause/resume must preserve role paint.
                    pause=page.locator('.g-skyjo [data-pause]')
                    for _ in range(3):
                        pause.click()
                        expect(page.locator('.g-skyjo .sk-board[data-te-theme="'+theme+'"]')).to_have_count(page.locator('.g-skyjo .sk-board').count())
                        expect(page.locator('.g-skyjo [data-pause][data-te-theme="'+theme+'"]')).to_be_attached()
                vals=page.locator(selector).evaluate_all("""a=>a.map(e=>({mode:e.dataset.numberMode,theme:e.dataset.numberTheme,text:e.textContent,w:e.getBoundingClientRect().width}))""")
                assert len(vals)>=minimum and all(v['mode']=='text' and v['theme']==theme and v['w']>0 and v['text'] for v in vals),vals
                assert before==page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys)
                assert not errors,errors
                for w,h in [(390,844),(430,932),(1280,800)]:
                    page.set_viewport_size({'width':w,'height':h})
                    page.screenshot(path=f'/tmp/theme-master-v4/{gid}-{w}.png',full_page=True)
                report.append({'game':gid,'numbers':vals});print('PASS',gid,len(vals),flush=True)
                page.evaluate('window.__ba.activeGameCleanup?.()')
                assert page.locator('[data-ba-theme-master="4"]').count()==0
            except Exception as e:
                fail.append({'game':gid,'error':str(e),'pageerrors':errors});print('FAIL',gid,str(e),errors,'console',warnings,'theme scopes',page.locator('[data-ba-theme-master],[data-ba-theme-v2],[data-te-theme]').evaluate_all("a=>a.slice(0,12).map(e=>[e.tagName,e.dataset.baThemeMaster,e.dataset.baThemeId,e.dataset.teTheme])"),flush=True)
                page.screenshot(path=f'/tmp/theme-master-v4/{gid}-failure.png',full_page=True)
            finally:context.close()
        context=browser.new_context(viewport={'width':390,'height':844})
        page=context.new_page();page.goto(url)
        page.wait_for_selector('#allGrid .gcard[data-id=nothanks]')
        before=page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys[:-1])
        page.click('#nav a[data-tab=settings]');page.click('[data-st=deco]')
        expect(page.locator('#themeV4Save')).to_be_enabled()
        assert page.locator('[data-v4-assignment]').count()==page.evaluate('(__ba.allGames||__ba.games).length')
        page.locator('#themeV4Scope').select_option('nothanks')
        page.locator('#themeV4Choice').select_option('classic')
        page.click('#themeV4Save')
        expect(page.locator('#themeV4Status')).to_contain_text('저장 완료')
        assert before==page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys[:-1])
        saved=page.evaluate('__ba.storage.get("settings","themeMasterV4Prefs")')
        assert saved['schemaVersion']==4 and saved['games']['nothanks']=='classic',saved
        page.goto(url);page.wait_for_selector('#allGrid .gcard[data-id=nothanks]')
        page.click('#allGrid .gcard[data-id=nothanks]');page.wait_for_selector('#btnStart');page.click('#btnStart')
        expect(page.locator('[data-ba-theme-master="4"][data-ba-theme-id=classic]').first).to_be_attached()
        page.evaluate('window.__ba.activeGameCleanup?.()')
        print('PASS V4 explicit settings save / reload on default URL and legacy settings unchanged',flush=True)
        page.goto(url);page.wait_for_selector('#allGrid .gcard[data-id=nothanks]')
        page.evaluate("""async()=>{let p=await __ba.storage.get('settings','themeMasterV4Prefs');p.components.all.background='vintage';p.components.all.font='vintage';p.components.all.number='classic';await __ba.storage.put('settings','themeMasterV4Prefs',p)}""")
        page.click('#nav a[data-tab=settings]');page.click('[data-st=deco]')
        expect(page.locator('#themeV4Save')).to_be_enabled()
        for sel in ['#themeV4Trial','#presentationCard','#themeV2PilotCard']:assert page.locator(sel).count()==1
        page.locator('#themeV4Pins').locator('..').evaluate('e=>e.open=true')
        assert page.locator('[data-v4-clear-pin=font],[data-v4-clear-pin=number]').count()==0
        page.click('[data-v4-clear-pin=background]')
        expect(page.locator('#themeV4Status')).to_contain_text('해제 완료')
        prefs_after=page.evaluate('__ba.storage.get("settings","themeMasterV4Prefs")')
        assert prefs_after['components']['all']=={'font':'vintage','number':'classic'},prefs_after
        assert before==page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys[:-1])
        # All profiles render an actual preview using the same palette.
        for tid in ['classic','casino','retro','casual','mystery','modern','industrial','fantasy','nature','vintage']:
            page.locator('#themeV4Choice').select_option(tid)
            assert page.locator('#themeV4Material').evaluate("e=>getComputedStyle(e).backgroundImage")!='none'
            assert page.locator('#themeV4Material span').last.evaluate("e=>getComputedStyle(e).backgroundColor")!='rgba(0, 0, 0, 0)'
        print('PASS independent settings cards, explicit compatibility pin release and 10 previews',flush=True)
        page.goto(url);page.wait_for_selector('#allGrid .gcard[data-id=nothanks]')
        page.click('#nav a[data-tab=settings]');page.click('[data-st=deco]')
        expect(page.locator('#themeV4Save')).to_be_enabled()
        page.locator('#themeV4Scope').select_option('nothanks')
        page.locator('#themeV4Choice').select_option('off')
        page.click('#themeV4Save');expect(page.locator('#themeV4Status')).to_contain_text('저장 완료')
        page.goto(url);page.wait_for_selector('#allGrid .gcard[data-id=nothanks]')
        page.click('#allGrid .gcard[data-id=nothanks]');page.wait_for_selector('#btnStart');page.click('#btnStart')
        page.wait_for_selector('.g-nt2')
        assert page.locator('[data-ba-theme-master="4"],[data-ba-theme-v2],[data-v3-scope]').count()==0
        assert before==page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys[:-1])
        page.evaluate('window.__ba.activeGameCleanup?.()')
        print('PASS saved V4 OFF prevents automatic fallback engine',flush=True)
        context.close()
        # All ten profiles in the real game host, including procedural fallback and geometry.
        for theme in ['classic','casino','retro','casual','mystery','modern','industrial','fantasy','nature','vintage']:
            context=browser.new_context(viewport={'width':390,'height':844})
            page=context.new_page();errors=[];warnings=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:warnings.append(e.text) if e.type in ('warning','error') else None)
            try:
                page.goto(url+'&themeV4='+theme);page.wait_for_selector('#allGrid .gcard[data-id=nothanks]')
                page.click('#allGrid .gcard[data-id=nothanks]');page.wait_for_selector('#btnStart');page.click('#btnStart')
                root=page.locator('[data-ba-theme-master="4"][data-ba-theme-id="'+theme+'"]').first
                expect(root).to_be_attached()
                score=page.locator('.nt2-ind [data-number-role=score-total]').first
                expect(score).to_have_attribute('data-number-theme',theme)
                expect(score).to_have_attribute('data-number-mode','text')
                # Uninstalled role fallback, intentionally unsupported asset key is not used.
                root.evaluate("""e=>{const d=document.createElement('div');d.id='v4Probe';d.style.cssText='position:absolute;left:-10000px;top:0;width:180px;height:44px;box-sizing:border-box';d.dataset.uiRole='panel-standard';d.textContent='V4';e.append(d);}""")
                probe=page.locator('#v4Probe')
                expect(probe).to_have_attribute('data-te-theme',theme)
                finish=probe.evaluate("""e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return {theme:e.dataset.teTheme,panel:s.getPropertyValue('--tm-panel').trim(),button:s.getPropertyValue('--tm-button').trim(),radius:s.getPropertyValue('--tm-radius').trim(),paint:e.dataset.tePaint,w:r.width,h:r.height,bg:s.backgroundImage,blend:s.backgroundBlendMode,expectedBlend:s.getPropertyValue('--tm-blend').trim()}}""")
                assert finish['panel'] and finish['button'] and finish['radius'],finish
                assert abs(finish['w']-180)<1 and abs(finish['h']-44)<1,finish
                if theme!='classic':assert finish['paint']=='procedural',finish
                if finish['paint']=='procedural':
                    assert 'sdk/assets/common/backgrounds/' in finish['bg'] and finish['blend'].replace(' ','')==finish['expectedBlend'].replace(' ',''),finish
                assert not errors,errors
                for w,h in [(390,844),(430,932),(1280,800)]:
                    page.set_viewport_size({'width':w,'height':h})
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
                    page.screenshot(path=f'/tmp/theme-master-v4/profile-{theme}-{w}.png',full_page=True)
                report.append({'profile':theme,'finish':finish});print('PASS profile',theme,finish['radius'],flush=True)
                page.evaluate('window.__ba.activeGameCleanup?.()')
            except Exception as e:
                fail.append({'profile':theme,'error':str(e),'pageerrors':errors});print('FAIL profile',theme,str(e),errors,flush=True)
            finally:context.close()
        # Additional registered games: real entry, recommended theme and actual role paint.
        # Some games show a mode/case selector first; this is an entry smoke test, not a completed match.
        additional=["kingdomino","regicide-inferno","sprawlopolis","friday","maquis","exploding-kittens","uno","the-game","point-salad","thirteen-clues","sealed","flash-point","embalming-girl","onirim","qwixx","orchard","grove","forage","ticket-to-ride","machi-koro-2","railroad-ink","palm-island","food-chain-island","for-northwood","tiny-towns"]
        for gid in additional:
            context=browser.new_context(viewport={'width':390,'height':844})
            page=context.new_page();errors=[];warnings=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:warnings.append(e.text) if e.type in ('warning','error') else None)
            try:
                page.goto(url);page.wait_for_selector('#allGrid .gcard[data-id="'+gid+'"]')
                before=page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys)
                theme=page.evaluate("""async id=>{const m=await import('/sdk/core/theme-master.js');return m.RECOMMENDED[id]}""",gid)
                page.click('#allGrid .gcard[data-id="'+gid+'"]');page.wait_for_selector('#btnStart');page.click('#btnStart')
                scope=page.locator('[data-ba-theme-master="4"][data-ba-theme-id="'+theme+'"]').first
                expect(scope).to_be_attached(timeout=15000)
                roles=page.locator('[data-te-theme="'+theme+'"][data-te-role]')
                expect(roles.first).to_be_attached(timeout=10000)
                if gid=='machi-koro-2':
                    expect(page.locator('.mk-start > button.mk-primary[data-te-role=button-primary]').first).to_be_visible()
                    page.locator('.mk-start > button.mk-primary').first.click()
                    expect(page.locator('.mk-head > button[data-te-role=button-secondary]').first).to_be_visible()
                    assert page.locator('.mk-card[data-te-role]').count()==0
                    assert page.locator('.mk-seat').count()>0
                    assert page.locator('.mk-seat[data-te-role=panel-player][data-te-theme='+theme+']').count()==page.locator('.mk-seat').count()
                assert page.locator('[data-v3-scope]').count()==0
                assert before==page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys)
                assert not errors,errors
                count=roles.count()
                page.screenshot(path=f'/tmp/theme-master-v4/entry-{gid}.png',full_page=True)
                report.append({'entry':gid,'theme':theme,'roles':count});print('PASS entry',gid,theme,count,flush=True)
                page.evaluate('window.__ba.activeGameCleanup?.()')
                assert page.locator('[data-ba-theme-master="4"]').count()==0
            except Exception as e:
                fail.append({'entry':gid,'error':str(e),'pageerrors':errors});print('FAIL entry',gid,str(e),errors,flush=True)
                page.screenshot(path=f'/tmp/theme-master-v4/entry-{gid}-failure.png',full_page=True)
            finally:context.close()
        # V4 role maps: select real base mode first, then inspect live controls and unpainted components.
        specials={
            'labyrinth':('button[data-start=quick]','button.lb-rotate','.lb-cell,.lb-arrow'),
            'las-vegas':('.lv-setup > button','.lv-top > button','.lv-casino,.lv-note,.lv-box-token'),
            'suzume-jong':('.sj-panel > button.sj-primary','.sj-head > button','.ba-tile-v1__body'),
            'yahtzee':(None,'button.yz-roll','.yz-die,.yz-score'),
            'draftosaurus':('.d-setup > button','button.d-confirm','.d-slot,.d-label'),
            'cascadia':('.ca-setup-grid > button','.ca-top > button','.ca-market-tile,.ca-market-animal,.ca-card-mini,.ca-hex'),
            'cant-stop':('.cs-setup > button.cs-primary','.cs-top > button','.cs-board,.cs-dice'),
            '7-wonders-duel':(None,'.duel-status > button','.duel-card'),
            'duel-middle-earth':(None,'.duel-status > button','.duel-card'),
        }
        for gid,(start,control,protected) in specials.items():
            context=browser.new_context(viewport={'width':390,'height':844})
            page=context.new_page();errors=[];warnings=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:warnings.append(e.text) if e.type in ('warning','error') else None)
            try:
                page.goto(url);page.wait_for_selector('#allGrid .gcard[data-id="'+gid+'"]')
                before=page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys)
                theme=page.evaluate("""async id=>{const m=await import('/sdk/core/theme-master.js');return m.RECOMMENDED[id]}""",gid)
                page.click('#allGrid .gcard[data-id="'+gid+'"]');page.wait_for_selector('#btnStart');page.click('#btnStart')
                scope=page.locator('[data-ba-theme-master="4"][data-ba-theme-id="'+theme+'"]').first
                expect(scope).to_be_attached(timeout=15000)
                if start:
                    choice=page.locator(start).first
                    expect(choice).to_have_attribute('data-te-theme',theme,timeout=15000)
                    choice.click()
                live=page.locator(control).first
                expect(live).to_have_attribute('data-te-theme',theme,timeout=20000)
                assert page.locator(','.join(sel+'[data-te-role]' for sel in protected.split(','))).count()==0
                if gid=='draftosaurus':
                    assert page.locator('button.d-player').count()>0
                    assert page.locator('button.d-player[data-te-role=panel-player][data-te-theme='+theme+']').count()==page.locator('button.d-player').count()
                assert before==page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys)
                assert not errors,errors
                page.screenshot(path=f'/tmp/theme-master-v4/special-{gid}.png',full_page=True)
                report.append({'special':gid,'theme':theme});print('PASS special',gid,theme,flush=True)
                page.evaluate('window.__ba.activeGameCleanup?.()')
                assert page.locator('[data-ba-theme-master="4"]').count()==0
            except Exception as e:
                fail.append({'special':gid,'error':str(e),'pageerrors':errors});print('FAIL special',gid,str(e),errors,flush=True)
                page.screenshot(path=f'/tmp/theme-master-v4/special-{gid}-failure.png',full_page=True)
            finally:context.close()
        # Flip7 keeps its existing specialized view: V4 is the sole decision, V3 is only its renderer.
        for query,theme in [('','casino'),('themeV4=industrial','industrial'),('themeV3=casino','casino')]:
            context=browser.new_context(viewport={'width':390,'height':844})
            page=context.new_page();errors=[];warnings=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:warnings.append(e.text) if e.type in ('warning','error') else None)
            try:
                page.goto(url+'&'+query);page.wait_for_selector('#allGrid .gcard[data-id=flip7]')
                before=page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys)
                page.click('#allGrid .gcard[data-id=flip7]');page.wait_for_selector('#btnStart');page.click('#btnStart')
                page.locator('.g-flip7 [data-mode=base]').click()
                page.wait_for_selector('.f7-seat [data-v3-number-role=score-total]')
                scores=page.locator('.f7-seat [data-v3-number-role=score-total]')
                assert scores.count()>=3
                assert all(x=='text' for x in scores.evaluate_all("a=>a.map(e=>e.dataset.numberMode)"))
                assert page.locator('[data-v3-theme="'+theme+'"]').count()>0
                assert page.locator('[data-ba-theme-v2]').count()==0
                assert bool(page.locator('[data-ba-theme-master="4"][data-ba-theme-id="'+theme+'"]').count())==(not query or query.startswith('themeV4'))
                assert page.locator('.f7-card[data-v3-owner],.f7-pile[data-v3-owner]').count()==0
                assert before==page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys)
                assert not errors,errors
                print('PASS Flip7 specialized renderer',query,flush=True)
                page.evaluate('window.__ba.activeGameCleanup?.()')
                assert page.locator('[data-ba-theme-master="4"],[data-v3-scope]').count()==0
            except Exception as e:
                fail.append({'flip7':query,'error':str(e),'pageerrors':errors});print('FAIL Flip7',query,str(e),errors,flush=True)
            finally:context.close()
        browser.close()
finally:
    srv.shutdown()
    with open('/tmp/theme-master-v4/report.json','w') as f:json.dump({'pass':report,'fail':fail},f,ensure_ascii=False,indent=2)
if fail:raise SystemExit(1)
