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
]
keys=['uiKitPrefs','fontPrefs','presentationPrefs','themeEnginePrefs','themeMasterPrefs','themeMasterV4Prefs']
report=[];fail=[]
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
        for gid,selector,minimum in cases:
            context=browser.new_context(viewport={'width':390,'height':844})
            page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            try:
                page.goto(url+'&themeV4=classic')
                page.wait_for_selector('.gcard[data-id='+gid+']')
                before=page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys)
                page.evaluate("""()=>{const c=document.createElement('canvas');c.width=800;c.height=960;const x=c.getContext('2d');x.fillStyle='#ffff00';x.fillRect(0,0,800,960);__ba.portraits.set('number:classic:atlas',c.toDataURL());}""")
                page.click('.gcard[data-id='+gid+']');page.wait_for_selector('#btnStart')
                if gid=='nothanks' and page.locator("button[data-n='3']").count():page.locator("button[data-n='3']").click()
                page.click('#btnStart')
                page.wait_for_selector(selector,timeout=20000)
                expect(page.locator('[data-ba-theme-master="4"][data-ba-theme-id="classic"]').first).to_be_attached()
                expect(page.locator('[data-te-theme=classic]').first).to_be_attached()
                assert page.locator('[data-v3-scope]').count()==0
                if gid=='skyjo':
                    # Real same-node reconciliation on pause/resume must preserve role paint.
                    pause=page.locator('.g-skyjo [data-pause]')
                    for _ in range(3):
                        pause.click()
                        expect(page.locator('.g-skyjo .sk-board[data-te-theme=classic]')).to_have_count(page.locator('.g-skyjo .sk-board').count())
                        expect(page.locator('.g-skyjo [data-pause][data-te-theme=classic]')).to_be_attached()
                vals=page.locator(selector).evaluate_all("""a=>a.map(e=>({mode:e.dataset.numberMode,theme:e.dataset.numberTheme,text:e.textContent,w:e.getBoundingClientRect().width}))""")
                assert len(vals)>=minimum and all(v['mode']=='text' and v['theme']=='classic' and v['w']>0 and v['text'] for v in vals),vals
                assert before==page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys)
                assert not errors,errors
                for w,h in [(390,844),(430,932),(1280,800)]:
                    page.set_viewport_size({'width':w,'height':h})
                    page.screenshot(path=f'/tmp/theme-master-v4/{gid}-{w}.png',full_page=True)
                report.append({'game':gid,'numbers':vals});print('PASS',gid,len(vals),flush=True)
                page.evaluate('window.__ba.activeGameCleanup?.()')
                assert page.locator('[data-ba-theme-master="4"]').count()==0
            except Exception as e:
                fail.append({'game':gid,'error':str(e),'pageerrors':errors});print('FAIL',gid,str(e),errors,flush=True)
                page.screenshot(path=f'/tmp/theme-master-v4/{gid}-failure.png',full_page=True)
            finally:context.close()
        context=browser.new_context(viewport={'width':390,'height':844})
        page=context.new_page();page.goto(url)
        page.wait_for_selector('.gcard[data-id=nothanks]')
        before=page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys[:-1])
        page.click('#nav a[data-tab=settings]');page.click('[data-st=deco]')
        expect(page.locator('#themeV4Save')).to_be_enabled()
        page.locator('#themeV4Scope').select_option('nothanks')
        page.locator('#themeV4Choice').select_option('classic')
        page.click('#themeV4Save')
        expect(page.locator('#themeV4Status')).to_contain_text('저장 완료')
        assert before==page.evaluate('keys=>Promise.all(keys.map(k=>__ba.storage.get("settings",k)))',keys[:-1])
        saved=page.evaluate('__ba.storage.get("settings","themeMasterV4Prefs")')
        assert saved['schemaVersion']==4 and saved['games']['nothanks']=='classic',saved
        page.goto(url+'&themeV4=saved');page.wait_for_selector('.gcard[data-id=nothanks]')
        page.click('.gcard[data-id=nothanks]');page.wait_for_selector('#btnStart');page.click('#btnStart')
        expect(page.locator('[data-ba-theme-master="4"][data-ba-theme-id=classic]').first).to_be_attached()
        page.evaluate('window.__ba.activeGameCleanup?.()')
        print('PASS V4 explicit settings save / reload and legacy settings unchanged',flush=True)
        context.close()
        browser.close()
finally:
    srv.shutdown()
    with open('/tmp/theme-master-v4/report.json','w') as f:json.dump({'pass':report,'fail':fail},f,ensure_ascii=False,indent=2)
if fail:raise SystemExit(1)
