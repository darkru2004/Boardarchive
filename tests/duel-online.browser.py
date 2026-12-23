from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 browser=p.chromium.launch()
 for gid in ['7-wonders-duel','duel-middle-earth']:
  page=browser.new_page(viewport={'width':824,'height':915})
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.route('**/duel-online-fixture.html',lambda r:r.fulfill(content_type='text/html',body='<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}main{min-width:0}</style><main id="host"></main><main id="guest"></main>'))
  page.goto('http://127.0.0.1:8000/duel-online-fixture.html')
  page.evaluate("""async gid=>{
   const {default:game}=await import('./games/'+((await (await fetch('./games/index.json')).json()).games.find(e=>e.id===gid||e.file.split('/').pop()===gid+'.js').file));const {makeRng}=await import('./sdk/core/rng.js');
   const {makeNetHost,makeNetGuest,memoryLinkPair}=await import('./sdk/core/netplay.js');
   const [h,g]=memoryLinkPair();const hp=[{seat:0,human:true,name:'Host'},{seat:1,remote:true,name:'Guest'}],gp=[{seat:0,remote:true,name:'Host'},{seat:1,human:true,name:'Guest'}];
   const host=makeNetHost({guests:[{seat:1,link:h}],players:hp,viewFor:game.viewFor,compat:null}),guest=makeNetGuest({link:g,compat:null});
   window.host=host;window.guest=guest;window.instances=[];
   window.instances.push(game.mount(document.querySelector('#host'),{players:hp,net:host,rng:makeRng(17),fast:true,delay:()=>20,finish:r=>{window.hr=r;host.end(r)}}));
   for(let i=0;i<20;i++)await Promise.resolve();
   window.instances.push(game.mount(document.querySelector('#guest'),{players:gp,net:guest,fast:true,delay:()=>20,finish:r=>window.gr=r}));
  }""",gid)
  for step in range(160):
   page.wait_for_function('window.guest.view!=null')
   if page.evaluate('!!window.guest.view.result'):
    page.wait_for_function('window.guest.result!=null')
    page.locator('#guest').get_by_role('button',name='최종 결과').click()
    page.locator('#host').get_by_role('button',name='최종 결과').click()
    break
   actor=page.evaluate('window.guest.view.actor');panel=page.locator('#host' if actor==0 else '#guest');rev=page.evaluate('window.guest.view.revision')
   if panel.locator('.duel-actions button').count():panel.locator('.duel-actions button').first.click()
   else:
    panel.locator('.duel-card:enabled').first.click()
    panel.locator('.duel-actions button').first.click()
   page.wait_for_function('rev=>window.guest.view.revision>rev',arg=rev)
  else:raise AssertionError('online match unfinished')
  assert page.evaluate('JSON.stringify(window.hr)===JSON.stringify(window.gr)')
  assert not errors,errors
  page.evaluate('window.instances.forEach(x=>x.destroy());window.host.close();window.guest.close()')
  page.close();print('PASS full two-seat Duel UI',gid,flush=True)
 browser.close()
