# Real Archive UNO pilot. Separate from the isolated card laboratory.
import os, sys, subprocess, time, shutil
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT=8194
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  chrome=os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
  br=p.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox'])
  for width,height in [(390,844),(432,936),(1280,800)]:
   page=br.new_page(viewport={'width':width,'height':height});errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(status=200,body=''))
   page.route('https://fonts.gstatic.com/**',lambda r:r.fulfill(status=200,body=''))
   page.goto(f'http://127.0.0.1:{PORT}/?fast=1')
   page.locator('#allGrid .gcard[data-id="uno"]').click()
   page.wait_for_selector('#btnStart');page.locator('#btnStart').click()
   page.wait_for_selector('.g-uno .un-hand .ba-card')
   page.wait_for_function("document.querySelector('.g-uno .un-handbox.on') && document.querySelector('.g-uno .un-ov').hidden",timeout=30000)
   result=page.evaluate("""()=>{
    const q=s=>document.querySelector('.g-uno '+s);
    const hand=q('.un-hand .ba-card-hand'),cards=[...hand.querySelectorAll('.ba-card')],count=cards.length;
    const old=new Map(cards.map(e=>[e.dataset.cardId,e]));
    const deck=q('.un-deck .ba-card-zone');
    if(!deck||Number(deck.dataset.pileThickness)<=0)throw Error('no public deck depth');
    q('[data-a=sort]').click();
    const retained=q('.un-hand .ba-card-hand')===hand&&[...hand.querySelectorAll('.ba-card')].every(e=>old.get(e.dataset.cardId)===e);
    q('[data-a=inspect-mode]').click();
    const b=hand.querySelector('[data-id]');
    const fire=(type,x)=>b.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:71,pointerType:'touch',isPrimary:true,clientX:x,clientY:20}));
    fire('pointerdown',10);fire('pointermove',60);fire('pointerup',60);
    b.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
    const suppressed=!q('dialog[open]');
    b.click();const inspect=!!q('dialog[open]');
    q('dialog[open] .ba-card-inspector-close')?.click();
    return {retained,suppressed,inspect,count,still:hand.querySelectorAll('.ba-card').length,thickness:Number(deck.dataset.pileThickness)};
   }""")
   assert result['retained'] and result['suppressed'] and result['inspect'] and result['count']==result['still'],result
   page.evaluate('__ba.goHome()');page.wait_for_selector('#allGrid')
   assert page.locator('.uno-flight-portal,.g-uno').count()==0
   assert not errors,errors
   print('UNO CARD V2',width,height,result,flush=True);page.close()
  br.close()
finally:
 srv.terminate();srv.wait(timeout=5)
