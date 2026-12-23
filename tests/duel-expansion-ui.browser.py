import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 browser=p.chromium.launch()
 for mode,gid in [('pantheon','7-wonders-duel'),('agora','7-wonders-duel'),('combined','7-wonders-duel'),('allies','duel-middle-earth')]:
  for width,height in [(390,844),(1440,900)]:
   page=browser.new_page(viewport={'width':width,'height':height})
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.route('**/duel-expansion-fixture.html',lambda r:r.fulfill(content_type='text/html',body='<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}main{min-width:0}</style><main></main>'))
   page.goto('http://127.0.0.1:8000/duel-expansion-fixture.html')
   page.evaluate("""async ({mode,gid})=>{
    const {default:game}=await import('./games/'+((await (await fetch('./games/index.json')).json()).games.find(e=>e.id===gid||e.file.split('/').pop()===gid+'.js').file));const {makeRng}=await import('./sdk/core/rng.js');
    const players=[{seat:0,human:true,name:'Human'},{seat:1,human:false,name:'Bot',characterId:'rapi',traits:{skill:5}}];
    window.latest=null;window.instance=game.mount(document.querySelector('main'),{players,options:{mode},rng:makeRng(17),fast:true,delay:()=>1,autosave:s=>window.latest=s,finish:r=>window.finished=r});
   }""",{'mode':mode,'gid':gid})
   page.locator('.g-duel[data-duel-mode="'+mode+'"]').wait_for()
   assert page.locator('.duel-expansions').count()==1
   assert page.locator('.duel-exp-cell').count()==(12 if mode=='combined' else 3 if mode=='allies' else 6)
   page.locator('.duel-exp-header button').first.click()
   page.locator('dialog[open]').wait_for()
   page.locator('dialog[open]').get_by_role('button',name='닫기',exact=True).click()
   count=0;stack_checked=False
   for i in range(280):
    page.wait_for_function("()=>window.latest?.duel.result||document.querySelector('.duel-actions button')||document.querySelector('.duel-card:enabled')||document.querySelector('.duel-exp-cell[data-ready=true]')",timeout=15000)
    if page.get_by_role('button',name='최종 결과').count():
     page.get_by_role('button',name='최종 결과').click();break
    rev=page.evaluate('window.latest.duel.revision')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
    if gid=='7-wonders-duel' and width<701:
     geometry=page.evaluate("""()=>{
       const root=document.querySelector('.g-7-wonders-duel'),draft=root.querySelector('.duel-draft'),d=draft.getBoundingClientRect();
       const cards=[...draft.querySelectorAll('.duel-card')].map(n=>n.getBoundingClientRect());
       return {mode:root.dataset.duelMode,phase:window.latest?.duel.game.phase,revision:window.latest?.duel.revision,children:[...root.querySelector('.duel-body').children].map(n=>[n.className,n.getBoundingClientRect().height]),height:root.getBoundingClientRect().height,scroll:document.documentElement.scrollHeight,contained:cards.every(c=>c.left>=d.left-1&&c.right<=d.right+1&&c.top>=d.top-1&&c.bottom<=d.bottom+1)};
     }""")
     assert geometry['height']>=height-25 and geometry['scroll']<=height+2 and geometry['contained'],geometry
    if gid=='7-wonders-duel':
     counts=page.evaluate("""()=>{
      const players=window.latest.duel.game.players;
      return players.every((p,i)=>{const panel=document.querySelector('[data-duel-seat="'+i+'"]');return [...panel.querySelectorAll('.seven-stack')].reduce((n,s)=>n+Number(s.dataset.count),0)===p.cards.length;});
     }""")
     assert counts,'owned cards missing from color piles'
     if not stack_checked and page.locator('.seven-stack').count():
      stack=page.locator('.seven-stack').first
      count_cards=int(stack.get_attribute('data-count'))
      assert stack.locator('.seven-stack-card').count()==min(3,count_cards)
      stack.click()
      assert page.locator('dialog[open] .duel-exp-dialog-card').count()==count_cards
      page.locator('dialog[open]').get_by_role('button',name='닫기',exact=True).click()
      stack_checked=True
    # Prefer expansion actions so all visible paths are exercised.
    ready=page.locator('.duel-exp-cell[data-ready=true]').first
    if ready.count() and page.evaluate('!window.latest.duel.flow'):
     ready.click()
     if page.locator('dialog[open]').count():
      opts=page.locator('dialog[open] button').filter(has_not_text='닫기')
      if opts.count():opts.first.click()
      else:page.locator('dialog[open]').get_by_role('button',name='닫기',exact=True).click()
     count+=1
    elif page.locator('.duel-actions button').count():
     page.locator('.duel-actions button').first.click()
    elif page.locator('.duel-card:enabled').count():
     page.locator('.duel-card:enabled').first.click()
     if gid=='7-wonders-duel' and width<701:
      assert page.evaluate('document.documentElement.scrollHeight<=innerHeight+2'), 'selected card caused page overflow: '+mode
     page.locator('.duel-actions button').first.click()
    else:
     page.wait_for_timeout(50);continue
    if page.locator('dialog[open]').count():
     opts=page.locator('dialog[open] button').filter(has_not_text='닫기')
     if opts.count():opts.first.click()
    page.wait_for_function('rev=>window.latest.duel.revision>rev||window.latest.duel.result',arg=rev,timeout=15000)
   else:raise AssertionError('unfinished '+mode)
   assert page.evaluate('!!window.finished')
   if gid=='7-wonders-duel':assert stack_checked,'no owned card pile exercised'
   assert not errors,errors
   print('PASS expansion UI',mode,width,height,'expansion panel actions',count,flush=True)
   page.evaluate('window.instance.destroy()');page.close()
 browser.close()
