"""Stage 2: fixed reference scene. No production game assertions."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=srv.serve_forever,daemon=True).start()
os.makedirs('/tmp/theme-v3-reference',exist_ok=True)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=['--no-sandbox'])
        page=b.new_page(viewport={'width':390,'height':844})
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{srv.server_port}/labs/theme-v3/')
        page.wait_for_selector('.scene')
        ids=page.locator('#theme option').evaluate_all('(els)=>els.map(e=>e.value)')
        assert len(ids)==10
        reports=[]
        for w,h in [(360,800),(390,844),(430,932),(1280,800),(1920,1080)]:
            page.set_viewport_size({'width':w,'height':h})
            for theme in ids:
                page.locator('#theme').select_option(theme)
                page.wait_for_selector(f'.scene[data-theme={theme}]')
                result=page.evaluate("""() => {const s=document.querySelector('.scene'),q=x=>[...s.querySelectorAll(x)],cs=e=>getComputedStyle(e);const totals=q('[data-number-role=score-total]');return {theme:s.dataset.theme,overflow:document.documentElement.scrollWidth>innerWidth,clipped:q('[data-number-role],.btn,.seat-name').filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.dataset.numberRole||e.className,e.textContent,e.scrollWidth,e.clientWidth]),totals:totals.map(e=>[e.textContent,cs(e).fontFamily,cs(e).fontSize,cs(e).fontWeight,e.dataset.numberMode]),round:q('[data-number-role=score-round]').map(e=>cs(e).fontSize),projected:q('[data-number-role=score-projected]').map(e=>cs(e).fontSize),buttons:q('.btn').map(e=>[e.getBoundingClientRect().width,e.getBoundingClientRect().height]),identity:q('[data-identity=card-face]').map(e=>[e.textContent,cs(e).backgroundColor,cs(e).color]),paint:cs(s).backgroundColor,panel:cs(s.querySelector('.panel')).backgroundColor,primary:cs(s.querySelector('.primary')).backgroundColor}}""")
                assert not result['overflow'],(w,theme,result)
                assert not result['clipped'],(w,theme,result['clipped'])
                assert len(result['totals'])==3 and all(x==result['totals'][0] for x in result['totals']),result['totals']
                assert result['totals'][0][2:] == ['24px','800','text'],result
                assert result['round']==result['projected']==['16px']*3,result
                assert all(a>=44 and b>=44 for a,b in result['buttons']),result
                reports.append({'width':w,**result})
                if w==390 or (theme=='casino' and w in (1280,1920)):
                    page.screenshot(path=f'/tmp/theme-v3-reference/{theme}-{w}.png',full_page=True)
            group=[r for r in reports if r['width']==w]
            assert len({r['paint'] for r in group})==10
            assert len({r['panel'] for r in group})==10
            assert all(r['identity']==group[0]['identity'] for r in group)
        assert not errors,errors
        with open('/tmp/theme-v3-reference/report.json','w') as f:json.dump(reports,f,ensure_ascii=False,indent=2)
        print('V3 reference: 10 themes x 5 viewport sizes =',len(reports),'passed; shared numeric roles, critical overflow, 44px targets, distinct paint and unchanged card identity')
        b.close()
finally:
    srv.shutdown()
