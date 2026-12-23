# Card V2 stage 06: real native archive pages plus public-only DOM bridge.
import os, sys, subprocess, time, shutil
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT=8196
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  chrome=os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
  br=p.chromium.launch(executable_path=chrome,headless=True,args=['--no-sandbox'])
  page=br.new_page(viewport={'width':390,'height':844});errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{PORT}/tests/')
  result=page.evaluate("""async()=>{
   const {reconcileVisibleCardNodes:r}=await import('/sdk/src/card-hand.js');
   const hand=document.createElement('div');document.body.append(hand);
   const opts={key:v=>v.id,create:v=>{const b=document.createElement('button');b.textContent=v.label;return b},update:(b,v)=>b.disabled=!!v.disabled,empty:()=>document.createElement('small')};
   const a={id:'a',label:'visible A'},b={id:'b',label:'visible B'},c={id:'c',label:'visible C'};
   r(hand,[a,b],opts);const first=hand.firstChild,second=hand.lastChild;first.focus();
   r(hand,[a,b,c],opts);if(hand.firstChild!==first||hand.children[1]!==second||document.activeElement!==first)throw Error('append rebuilt existing cards');
   r(hand,[b,a],opts);if(hand.firstChild!==second||hand.lastChild!==first)throw Error('reorder lost identity');
   r(hand,[b],opts);if(first.isConnected||hand.textContent.includes('visible A'))throw Error('stale face');
   r(hand,[a],opts);if(hand.firstChild===first)throw Error('removed card was cached');
   r(hand,[],opts);const empty=hand.firstChild;r(hand,[],opts);if(hand.firstChild!==empty)throw Error('empty churn');
   let duplicate=false;try{r(hand,[a,a],opts)}catch(e){duplicate=true}if(!duplicate||hand.firstChild!==empty)throw Error('duplicate validation');
   hand.remove();return true;
  }""")
  assert result and not errors,errors
  page.close()
  for gid in ['six-nimmt','exploding-kittens','flip7']:
   page=br.new_page(viewport={'width':390,'height':844});errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(status=200,body=''))
   page.route('https://fonts.gstatic.com/**',lambda r:r.fulfill(status=200,body=''))
   page.goto(f'http://127.0.0.1:{PORT}/?fast=1')
   page.wait_for_selector('#allGrid .gcard')
   page.evaluate("()=>{let seed=7361;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}")
   page.locator(f'#allGrid .gcard[data-id="{gid}"]').click()
   page.wait_for_selector('#btnStart');page.locator('#btnStart').click()
   if gid=='six-nimmt':
    page.wait_for_selector('.sn-hand button:not([disabled])')
    result=page.evaluate("""()=>{
     const hand=document.querySelector('.sn-hand'),nodes=[...hand.children],card=nodes[0];
     card.focus();card.click();
     return {same:nodes.every((n,i)=>hand.children[i]===n),focus:document.activeElement===card,selected:card.classList.contains('sn-selected')};
    }""")
    assert all(result.values()),result
   elif gid=='exploding-kittens':
    page.wait_for_selector('.ek-hand .ek-hc')
    page.wait_for_function("document.querySelector('.ek-handbox.on') && document.querySelector('.ek-ov').hidden",timeout=30000)
    result=page.evaluate("""()=>{
     const hand=document.querySelector('.ek-hand'),nodes=[...hand.children],card=nodes[0];
     card.click();
     return {same:document.querySelector('.ek-hand')===hand&&nodes.every((n,i)=>hand.children[i]===n),selected:card.getAttribute('aria-pressed')==='true',detail:!document.querySelector('.ek-ov').hidden};
    }""")
    assert all(result.values()),result
   else:
    page.wait_for_selector('.g-flip7 [data-mode=base]');page.locator('.g-flip7 [data-mode=base]').click()
    page.wait_for_function("Array.from(document.querySelectorAll(`.f7-actions button[data-m='0']`)).some(e=>e.textContent.includes('HIT'))",timeout=30000)
    result=page.evaluate("""()=>{
      const rows=[...document.querySelectorAll('.f7-cards')];
      const snap=()=>rows.map(row=>new Map([...row.querySelectorAll('.f7-card[data-id]')].map(n=>[n.dataset.id,n])));
      let old=snap();window.__cardNative={added:0,retained:0,replaced:0};
      window.__cardNativeObserver=new MutationObserver(()=>{
       const next=snap();for(let i=0;i<next.length;i++){
        for(const [id,node] of next[i])if(old[i].has(id)){if(old[i].get(id)===node)window.__cardNative.retained++;else window.__cardNative.replaced++;}else window.__cardNative.added++;
       }old=next;
      });
      for(const row of rows)window.__cardNativeObserver.observe(row,{childList:true});
      return old.reduce((n,m)=>n+m.size,0);
    }""")
    assert result>0,result
    page.locator(".f7-actions button[data-m='0']").click()
    page.wait_for_function("window.__cardNative.added>0 && window.__cardNative.retained>0",timeout=30000)
    result=page.evaluate("()=>{window.__cardNativeObserver.disconnect();return window.__cardNative}")
    assert result['replaced']==0,result
   assert not errors,errors
   print('CARD V2 NATIVE',gid,result,flush=True)
   page.evaluate('__ba.goHome()');page.wait_for_selector('#allGrid');page.close()
  br.close()
finally:
 srv.terminate();srv.wait(timeout=5)
