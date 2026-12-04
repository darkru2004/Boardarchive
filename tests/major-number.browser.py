"""Installed synthetic number atlases on actual game screens, not a DOM mock."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import json, os
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/?fast=1'
os.makedirs('/tmp/major-number-shots',exist_ok=True)
cases=[
 ('nothanks','.nt2-ind [data-number-role=score-total]',3),
 ('azul','.az-score [data-number-role=score-total]',2),
 ('splendor','.sp-op [data-number-role=score-total],.sp-mp [data-number-role=score-total]',2),
 ('skyjo','.sk-points [data-number-role=score-total]',2),
 ('lama','.lm-score [data-number-role=score-total]',2),
 ('six-nimmt','.sn-score [data-number-role=score-total]',2),
 ('sushigo','.sg-score [data-number-role=score-total]',2),
 ('patchwork','.pw-stats [data-number-role=score-total]',2),
 ('orchard','.harvest-ui #score [data-number-role=score-total]',1),
 ('grove','.harvest-ui #score [data-number-role=score-total]',1),
 ('forage','.harvest-ui #score [data-number-role=score-total]',1),
 ('bohnanza','[data-score] [data-number-role=score-total]',3),
 ('ohanami','[data-oh-score] [data-number-role=score-total]',2),
 ('qwirkle','.qw-player [data-number-role=score-total]',2),
]
report=[]
fail=[]
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
        for gid,selector,minimum in cases+[('nothanks','.nt2-ind [data-number-role=score-total]',3)]:
            text_only=len(report)+len(fail)==len(cases)
            context=browser.new_context(viewport={'width':390,'height':844})
            page=context.new_page()
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            try:
                page.goto(url)
                page.wait_for_selector('.gcard[data-id='+gid+']')
                page.evaluate("""textOnly=>{const c=document.createElement('canvas');c.width=800;c.height=960;const x=c.getContext('2d');x.font='bold 150px sans-serif';x.fillStyle='#ffd88a';'0123456789+−×÷=%:/.,'.split('').forEach((v,i)=>x.fillText(v,(i%5)*160+15,Math.floor(i/5)*240+180));const u=c.toDataURL('image/png');for(const t of ['classic','casino','retro','casual','mystery','modern','industrial','fantasy','nature','vintage'])__ba.portraits.set('number:'+t+':atlas',u);if(textOnly)__ba.presentationPrefs={...__ba.presentationPrefs,numberDefault:'text',numberGames:{}};}""",text_only)
                page.click('.gcard[data-id='+gid+']')
                page.wait_for_selector('#btnStart')
                if gid=='nothanks' and page.locator("button[data-n='3']").count():
                    page.locator("button[data-n='3']").click()
                page.click('#btnStart')
                if gid=='azul':
                    page.locator('.az-setup [data-mode=classic]').click()
                page.wait_for_selector(selector,timeout=12000)
                if gid in ('ohanami','qwirkle'):
                    selected='nature' if gid=='ohanami' else 'classic'
                    assert page.locator('[data-ba-theme-v2=auto][data-ba-theme-id='+selected+']').count()>0
                expected='text' if text_only else 'atlas'
                # Playwright's locator pierces open shadow roots; document.querySelectorAll does not.
                from playwright.sync_api import expect
                expect(page.locator(selector)).not_to_have_count(0,timeout=10000)
                expect(page.locator(selector+'[data-number-mode="'+expected+'"]' if ',' not in selector else ','.join(x+'[data-number-mode="'+expected+'"]' for x in selector.split(','))).first).to_be_attached(timeout=10000)
                count=page.locator(selector).count()
                assert count>=minimum,(gid,count,minimum)
                for i in range(count):
                    expect(page.locator(selector).nth(i)).to_have_attribute('data-number-mode',expected,timeout=10000)
                vals=page.locator(selector).evaluate_all("a=>a.map(e=>({value:e.getAttribute('aria-label')||e.textContent,mode:e.dataset.numberMode,theme:e.dataset.numberTheme,width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,font:getComputedStyle(e).fontSize}))")
                assert all(v['width']>0 and v['height']>0 and v['value'] for v in vals),vals
                assert not errors,errors
                report.append({'game':gid,'mode':expected,'numbers':vals})
                page.screenshot(path='/tmp/major-number-shots/'+gid+'-'+expected+'.png',full_page=True)
                print('PASS',gid,expected,len(vals),flush=True)
            except Exception as e:
                fail.append({'game':gid,'error':str(e),'pageerrors':errors})
                page.screenshot(path='/tmp/major-number-shots/'+gid+'-failure.png',full_page=True)
                print('FAIL',gid,str(e),errors,flush=True)
            finally: context.close()
        browser.close()
finally:
    srv.shutdown()
    with open('/tmp/major-number-shots/report.json','w') as f:json.dump({'pass':report,'fail':fail},f,ensure_ascii=False,indent=2)
if fail: raise SystemExit(1)
