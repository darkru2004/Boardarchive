"""Stage 6A real Archive launches and repeated user actions; not full design approval."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet);Thread(target=srv.serve_forever,daemon=True).start()
os.makedirs('/tmp/theme-v3-games',exist_ok=True)
cases=[
 ('nothanks','casino','.g-nt2',None,'score-total','[data-a=take]:not([disabled])'),
 ('skyjo','retro','.g-skyjo',None,'score-total','.sk-me button[data-i]:not([disabled])'),
 ('lama','casual','.g-lama',None,'score-total','.lm-actions button:not([disabled])'),
 ('azul','modern','.g-azul','[data-mode=classic]','score-total','[data-src]:not([disabled])'),
 ('qwixx','modern','.g-qwixx','.qx-mode-grid button:first-child','score-total','.qx-actions button:not([disabled])'),
 ('flash-point','industrial','.g-flash-point','.fp-setup .fp-end','progress','.fp-buttons button:not([disabled])')
]
try:
 with sync_playwright() as p:
    b=p.chromium.launch(headless=True,args=['--no-sandbox'])
    report=[]
    for game,theme,root,setup,role,action in cases:
      page=b.new_page(viewport={'width':390,'height':844})
      errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
      page.goto(f'http://127.0.0.1:{srv.server_port}/?fast=1&themeV3={theme}')
      page.wait_for_selector('.gcard[data-id='+game+']')
      page.click('.gcard[data-id='+game+']');page.wait_for_selector('#btnStart');page.click('#btnStart')
      page.wait_for_selector(root)
      if setup:page.locator(root+' '+setup).first.click()
      page.wait_for_selector(root+' [data-v3-number-role='+role+']',state='attached')
      page.wait_for_selector('[data-v3-game='+game+'] [data-v3-owner=v3]',state='attached')
      def inspect(w):
        data=page.evaluate("""({root,role})=>{const r=document.querySelector(root),q=s=>[...r.querySelectorAll(s)],cs=e=>getComputedStyle(e);return {count:q('[data-v3-number-role='+role+']').length,nums:q('[data-v3-number-role='+role+']').map(e=>[e.textContent,cs(e).fontSize,cs(e).fontFamily,cs(e).fontWeight,e.dataset.numberMode]),owner:[...new Set(q('[data-v3-owner=v3]').map(e=>e.dataset.v3Theme))],legacy:!!r.closest('[data-ui-theme],[data-ba-theme-v2],[data-skins]'),roles:q('[data-v3-owner=v3]').length,types:q('[data-v3-type-owned=true]').length,overflow:r.scrollWidth>r.clientWidth+3,dice:q('[data-v3-dice-theme]').map(e=>[e.dataset.v3DiceTheme,e.dataset.v3DiceMaterial,e.getAttribute('aria-label')])}}""",{'root':root,'role':role})
        assert data['count']>=2,(game,data)
        assert all(n[1:]==data['nums'][0][1:] for n in data['nums']),(game,data)
        assert data['nums'][0][1]==('14px' if role=='progress' else '24px') and data['nums'][0][-1]=='text',(game,data)
        assert data['owner']==[theme] and not data['legacy'] and data['types']>0,(game,data)
        return {'game':game,'width':w,**data}
      for w,h in [(390,844),(1280,800)]:
        page.set_viewport_size({'width':w,'height':h})
        report.append(inspect(w))
        page.screenshot(path=f'/tmp/theme-v3-games/{game}-{w}.png',full_page=True)
      moves=0
      for i in range(3):
        loc=page.locator(root+' '+action).first
        try:
          loc.wait_for(state='visible',timeout=3500)
          if loc.is_enabled():loc.click(timeout=2500);moves+=1;page.wait_for_timeout(150)
        except Exception:break
      # Semantic values remain after rerender, without mixed numeric style.
      report.append({'moves':moves,**inspect(1280)})
      assert not errors,(game,errors)
      page.evaluate("window.__ba.activeGameCleanup?.()")
      assert page.locator('[data-v3-scope],[data-v3-game]').count()==0
      page.close()
    with open('/tmp/theme-v3-games/report.json','w') as f:json.dump(report,f,ensure_ascii=False,indent=2)
    print('Stage 6A: six real games, 12 viewport checks, semantic values after input, exclusive V3 ownership and cleanup passed; moves:',[(x['game'],x['moves']) for x in report if 'moves' in x])
    b.close()
finally:srv.shutdown()
