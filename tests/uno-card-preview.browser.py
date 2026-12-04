import pathlib
from playwright.sync_api import sync_playwright
path=pathlib.Path(__file__).resolve().parents[1]/'card-lab/uno-card-engine-preview.html'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox'])
 for w,h in [(390,844),(844,390),(1280,800)]:
  page=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce')
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  page.add_init_script('window.__unoSeed=182; Object.defineProperty(navigator,"vibrate",{value:()=>false,configurable:true});')
  page.goto(path.as_uri());page.wait_for_selector('.un-hand .ba-card')
  page.uncheck('#effects');page.check('#fast')
  assert page.locator('.un-hand .ba-card').count()>=7
  for mode in ['fan','row','overlap','grid','column']:
   page.select_option('#layout',mode)
   assert page.locator('.un-hand .ba-card').count()>0
  page.select_option('#layout','overlap')
  page.click('[data-a=inspect-mode]')
  page.locator('.un-hand [data-id]').first.click(force=True)
  assert page.locator('dialog[open]').count()==1
  page.keyboard.press('Escape');page.click('[data-a=inspect-mode]')
  for i in range(900):
   if page.locator('[data-a=finish]').count():break
   if page.locator('[data-color]').count():page.locator('[data-color]').first.click(force=True)
   elif page.locator('[data-m=accept]').count():page.locator('[data-m=accept]').click(force=True)
   elif page.locator('.un-hand button.ok').count():page.locator('.un-hand button.ok').first.click(force=True)
   elif page.locator('.uno-draw-button:enabled').count():page.locator('.uno-draw-button').click(force=True)
   elif page.locator('[data-a=pass]:enabled').count():page.locator('[data-a=pass]').click(force=True)
   else:page.wait_for_timeout(50)
   if errors:raise AssertionError(errors)
  assert page.locator('[data-a=finish]').count(), 'round not completed'
  assert not errors,errors
  print(w,h,'UNO complete round passed')
  page.close()
 b.close()
