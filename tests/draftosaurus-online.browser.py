from playwright.sync_api import sync_playwright,expect
with sync_playwright() as p:
 browser=p.chromium.launch()
 page=browser.new_page(viewport={'width':824,'height':915})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.route('**/draft-test-host.html',lambda r:r.fulfill(content_type='text/html',body='<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="sdk/src/token-engine.css"><link rel="stylesheet" href="sdk/src/board-interaction.css"><style>body{margin:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}main{min-width:0}</style><main id="host"></main><main id="guest"></main>'))
 page.goto('http://127.0.0.1:8000/draft-test-host.html')
 page.evaluate("""async()=>{
 const {default:game}=await import('./games/draftosaurus/draftosaurus.js');
 const {default:core}=await import('./games/draftosaurus/draftosaurus-rules.js');
 const {makeNetHost,makeNetGuest,memoryLinkPair}=await import('./sdk/core/netplay.js');
 const [h,g]=memoryLinkPair();const hp=[{seat:0,human:true,name:'Host'},{seat:1,remote:true,name:'Guest'}],gp=[{seat:0,remote:true,name:'Host'},{seat:1,human:true,name:'Guest'}];
 const host=makeNetHost({guests:[{seat:1,link:h}],players:hp,viewFor:game.viewFor,compat:null}),guest=makeNetGuest({link:g,compat:null});
 window.host=host;window.guest=guest;window.instances=[];
 window.instances.push(game.mount(document.querySelector('#host'),{players:hp,net:host,rng:{next:()=>.25},resumeState:core.newGame({count:2,seed:17}),fast:true,delay:()=>20,finish:r=>{window.hr=r;host.end(r)}}));
 for(let i=0;i<15;i++)await Promise.resolve();
 window.instances.push(game.mount(document.querySelector('#guest'),{players:gp,net:guest,fast:true,delay:()=>20,finish:r=>window.gr=r}));
 }""")
 for turn in range(12):
  for panel in ['#host','#guest']:
   root=page.locator(panel)
   root.locator('.d-hand [data-token-id]').first.click()
   root.locator('.d-river .d-label').click()
   if root.locator('.d-actions select').is_enabled():root.locator('.d-actions select').select_option(index=1)
   expect(root.locator('.d-confirm')).to_be_enabled()
   root.locator('.d-confirm').click()
  page.wait_for_function('window.guest.view?.turn==='+str(turn+1))
 page.wait_for_function('window.hr&&window.gr')
 assert page.evaluate('JSON.stringify(window.hr)===JSON.stringify(window.gr)')
 assert not errors,errors
 page.evaluate('window.instances.forEach(x=>x.destroy());window.host.close();window.guest.close()')
 browser.close()
print('PASS Draftosaurus host / guest actual UI complete simultaneous game')
