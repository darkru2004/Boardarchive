from pathlib import Path
import subprocess,sys,time
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
PORT=8187
server=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True,args=['--no-sandbox'])
  page=b.new_page(viewport={'width':390,'height':844})
  page.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(status=200,body=''))
  page.route('https://fonts.gstatic.com/**',lambda r:r.fulfill(status=200,body=''))
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{PORT}/?fast=1')
  page.wait_for_selector('#allGrid .gcard',timeout=20000)
  assert page.locator('#nav a').count()==4
  ids=page.eval_on_selector_all('#allGrid .gcard','els => els.map(e=>e.dataset.id)')
  expected=page.evaluate("window.__ba.games.filter(g=>g.variantOf!=='uno').map(g=>g.id)")
  # UNO family now has five registered variants, all hidden behind its single archive card.
  variants=page.evaluate("window.__ba.games.filter(g=>g.variantOf==='uno').map(g=>g.id)")
  assert sorted(variants)==sorted(['uno-expansion','uno-all-wild','uno-no-mercy','uno-spin','uno-golf']),variants
  assert len(ids)==len(set(ids)) and sorted(ids)==sorted(expected),(ids,expected)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  assert not errors,errors
  b.close()
  print('Essential archive boot passed')
finally:
 server.terminate();server.wait(timeout=10)
