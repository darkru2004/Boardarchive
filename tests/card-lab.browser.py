# Independent CARD LAB real Chromium smoke + regression. Run at repo root.
import os,sys,time,subprocess,shutil
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT=8142
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  chrome=os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
  br=p.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox'])
  for w,h in [(320,720),(390,844),(844,390),(1280,800),(1920,1080),(3840,2160)]:
   page=br.new_page(viewport={'width':w,'height':h},reduced_motion='reduce');errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(f'http://127.0.0.1:{PORT}/card-lab/')
   page.wait_for_function('window.cardLab && window.cardLab.revision===1')
   assert page.locator('#hand .ba-card').count()==7
   page.select_option('#quantity','104')
   assert page.locator('#hand .ba-card').count()==104
   assert page.locator('#deck .ba-card').count()==1
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
   for mode in ['fan','row','overlap','grid','stack','column']:
    page.select_option('#mode',mode)
    assert page.locator('#hand .ba-card').count()==104
   page.select_option('#quantity','7')
   page.locator('#hand button.ba-card-hand-item').first.click(force=True)
   page.click('#inspect')
   assert page.locator('dialog[open]').count()==1
   page.keyboard.press('Escape')
   assert page.locator('dialog[open]').count()==0
   page.click('#play')
   assert page.locator('#discard .ba-card').count()==1
   page.click('#draw')
   assert page.locator('#hand .ba-card').count()==7
   page.click('#invalid')
   assert '비정상 상태 거부 정상' in page.locator('#log').inner_text()
   page.click('#sync')
   assert page.evaluate('window.cardLab.kit.getView().animate') is False
   page.check('#locked');page.click('#sort')
   assert '정렬 잠금' in page.locator('#log').inner_text()
   page.click('#cancel')
   assert page.evaluate('window.cardLab.kit.stats().fx.active')==0
   assert not errors,errors
   print(w,h,'CARD LAB passed');page.close()
  br.close()
finally:
 srv.terminate();srv.wait(timeout=5)
