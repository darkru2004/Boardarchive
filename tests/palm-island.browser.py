# Palm Island asset-free UI: archive start, actual card SDK, payment actions and completion.
from pathlib import Path
import subprocess,sys,time,re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
PORT=8194
server=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True,args=['--no-sandbox'])
  for width,height in [(390,844),(360,740),(1280,900)]:
   page=b.new_page(viewport={'width':width,'height':height})
   page.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.fulfill(status=200,body='',content_type='text/css'))
   errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'Palm Island card SDK' in m.text else None)
   page.goto(f'http://127.0.0.1:{PORT}/?fast=1')
   page.locator('.gcard[data-id=palm-island]').click(timeout=20000)
   page.locator('#btnStart').click(timeout=20000)
   page.get_by_role('button',name='게임 시작',exact=True).click()
   page.wait_for_selector('.g-palm-island .pi-card-host .ba-card-hand-item')
   assert page.locator('.g-palm-island .pi-card-host .ba-card-hand-item').count()==2
   assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
   root=page.locator('.g-palm-island')
   assert root.locator('.ba-card-hand-item').first.bounding_box()['width']>=44
   # Find a free store from either of the first two cards.
   for _ in range(18):
    stored=False
    for i in range(root.locator('.pi-card-host button.ba-card-hand-item').count()):
     root.locator('.pi-card-host button.ba-card-hand-item').nth(i).click()
     store=root.get_by_role('button',name='저장 90°',exact=True)
     if store.is_enabled():
      store.click()
      confirm=root.get_by_role('button',name='행동 확정',exact=True)
      if confirm.is_enabled():
       confirm.click()
       assert root.locator('[data-stored]').count()>=1
       stored=True
       break
    if stored:break
    root.get_by_role('button',name='맨 앞 카드 패스',exact=True).click()
   assert stored,'could not store a resource'
   # Complete one full game through real controls; other viewports exercise layout and resource selection.
   if width==390:
    for _ in range(140):
     if root.get_by_role('button',name='결과 기록',exact=True).count():break
     root.get_by_role('button',name='맨 앞 카드 패스',exact=True).dispatch_event('click')
    root.get_by_role('button',name='결과 기록',exact=True).click()
   assert not errors,errors
   page.close()
  b.close()
 print('Palm Island card SDK and asset-free UI smoke passed')
finally:
 server.terminate();server.wait(timeout=10)
