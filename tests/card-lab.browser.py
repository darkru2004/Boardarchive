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
   page.goto(f'http://127.0.0.1:{PORT}/labs/card/')
   page.wait_for_function('window.cardLab && window.cardLab.revision===1')
   assert page.locator('#hand .ba-card').count()==7
   page.select_option('#quantity','104')
   assert page.locator('#hand .ba-card').count()==104
   assert page.locator('#deck .ba-card').count()==1
   assert page.locator('#deck .ba-card-zone').get_attribute('data-pile-thickness')=='10'
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
   for mode in ['fan','row','overlap','grid','stack','column']:
    page.select_option('#mode',mode)
    assert page.locator('#hand .ba-card').count()==104
   page.select_option('#quantity','7')
   page.locator('#hand button.ba-card-hand-item').first.click(force=True)
   assert page.locator('#hand .ba-card-hand-selected').count()==1
   assert page.locator('#hand .ba-card-hand-content').evaluate("el=>el.style.getPropertyValue('--ba-card-select-lift')")=='8px'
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
  # Normal-motion coverage: real card visuals, no leaked identity, no stale ghosts.
  page=br.new_page(viewport={'width':390,'height':844},reduced_motion='no-preference');errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{PORT}/labs/card/')
  page.wait_for_function('window.cardLab && window.cardLab.revision===1')
  def ghost_after(action):
   return page.evaluate("""action=>{
    document.getElementById(action).click();
    const g=document.querySelector('.ba-card-fx-ghost');
    return {active:window.cardLab.kit.stats().fx.active,face:g?.querySelector('.ba-card')?.dataset.face,identity:g?.querySelector('[data-card-id]')?.dataset.cardId??null};
   }""",action)
  assert ghost_after('draw')=={'active':1,'face':'back','identity':None}
  page.evaluate("document.getElementById('cancel').click()")
  assert page.locator('.ba-card-fx-ghost').count()==0
  assert page.evaluate('window.cardLab.kit.stats().fx.active')==0
  page.locator('#hand button.ba-card-hand-item').first.click(force=True)
  assert ghost_after('play')=={'active':1,'face':'front','identity':None}
  page.wait_for_function('window.cardLab.kit.stats().fx.active===0')
  assert page.locator('.ba-card-fx-ghost').count()==0
  assert ghost_after('shuffle')=={'active':1,'face':'back','identity':None}
  page.evaluate("document.getElementById('sync').click()")
  assert page.evaluate('window.cardLab.kit.stats().fx.active')==0
  assert page.locator('.ba-card-fx-ghost').count()==0
  page.uncheck('#motion')
  assert ghost_after('draw')['active']==0
  assert not errors,errors
  # Identical projections reuse geometry and DOM through 100 revisions.
  page.evaluate("window.cardLab.reset()")
  reuse=page.evaluate("""()=>{
    const kit=window.cardLab.kit,first=document.querySelector('#hand .ba-card');
    const before=kit.stats().layout;
    document.getElementById('stress').click();
    const after=kit.stats().layout;
    return {same:first===document.querySelector('#hand .ba-card'),before,after};
  }""")
  assert reuse['same'] and reuse['before']==reuse['after'],reuse
  # Synthetic pointer events check the suppression contract; not hardware touch certification.
  touch=page.evaluate("""()=>{
    const b=document.querySelector('#hand button.ba-card-hand-item'),kit=window.cardLab.kit;
    const fire=(type,x)=>b.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:17,pointerType:'touch',isPrimary:true,clientX:x,clientY:20}));
    fire('pointerdown',10);fire('pointermove',45);fire('pointerup',45);
    b.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
    const moved=b.getAttribute('aria-pressed');
    fire('pointerdown',10);fire('pointercancel',10);
    b.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
    const cancelled=b.getAttribute('aria-pressed');
    fire('pointerdown',10);fire('pointerup',10);
    b.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
    const tapped=b.getAttribute('aria-pressed');
    b.click();
    return [moved,cancelled,tapped,b.getAttribute('aria-pressed')];
  }""")
  assert touch==['false','false','true','false'],touch
  print('CARD V2 identical 100-revision geometry reuse and synthetic touch guard passed')
  # Public count changes physical thickness without new card identities.
  counts=page.evaluate("""()=>{
    const kit=window.cardLab.kit;let revision=kit.getView().revision;
    const result=[];
    for(const count of [100,40,10,2,1,0,null]){
      if(!kit.setView({revision:++revision,zones:[{id:'deck',role:'deck',count}],fullSync:true}))throw Error('count rejected');
      const z=document.querySelector('#deck .ba-card-zone');
      result.push([Number(z.dataset.pileThickness),z.querySelectorAll('.ba-card').length]);
    }
    return result;
  }""")
  assert counts==[[10,1],[7,1],[5,1],[1,1],[0,1],[0,0],[0,0]],counts
  print('CARD V2 public pile thickness and no fake card identity passed')
  print('CARD V2 normal-motion privacy, completion, cancellation and OFF passed')
  page.close()
  br.close()
finally:
 srv.terminate();srv.wait(timeout=5)
