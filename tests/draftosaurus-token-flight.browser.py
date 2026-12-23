from playwright.sync_api import sync_playwright,expect
with sync_playwright() as p:
 browser=p.chromium.launch()
 for w,h in [(390,844),(915,412)]:
  page=browser.new_page(viewport={'width':w,'height':h})
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.route('**/draft-test-host.html',lambda r:r.fulfill(content_type='text/html',body='<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="sdk/src/token-engine.css"><link rel="stylesheet" href="sdk/src/board-interaction.css"><style>body{margin:0}</style><main id="host"></main>'))
  page.goto('http://127.0.0.1:8000/draft-test-host.html')
  page.evaluate("""async()=>{
   const {default:game}=await import('./games/draftosaurus/draftosaurus.js');
   const {default:core}=await import('./games/draftosaurus/draftosaurus-rules.js');
   const {makeFx}=await import('./sdk/src/fx.js');
   const {mountTokenEngine}=await import('./sdk/src/token-engine.js');
   const png=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#e34130';x.fillRect(6,10,50,40);return c.toDataURL()})();
   const fx=makeFx({game:'draftosaurus'});window.realFx=fx;window.flights=[];
   const wrap=api=>new Proxy(api,{get(t,k){const v=t[k];if(k==='scope')return el=>wrap(v(el));if(k==='fly')return o=>{window.flights.push({art:o.node.getAttribute('data-flight-art'),from:o.from,to:o.to,trail:o.trail});return v(o)};return typeof v==='function'?v.bind(t):v}});
   const players=Array.from({length:3},(_,seat)=>({seat,human:seat===0,name:seat?'AI':'나',traits:{}}));
   window.instance=game.mount(document.querySelector('#host'),{players,rng:{next:()=>.25},resumeState:core.newGame({count:3,seed:17}),delay:()=>700,fx:wrap(fx),tokens:{mount:(el,o)=>window.token=mountTokenEngine(el,o)},art:id=>core.types.includes(id)?[png]:[],autosave:x=>window.saved=x,finish:x=>window.finished=x,say:()=>null});
  }""")
  hand=page.locator('.d-hand [data-token-id]').first
  id=hand.get_attribute('data-token-id')
  hand.click();page.locator('.d-river .d-label').click();page.locator('.d-confirm').click()
  page.wait_for_function('window.saved?.turn===1')
  assert page.evaluate("window.flights.length===1 && window.flights[0].art==='true'"),page.evaluate('window.flights')
  dest=page.locator('.d-river [data-token-id="'+id+'"]')
  expect(dest).to_have_css('visibility','hidden')
  expect(page.locator('.ba-token-flight[data-flight-art=true]')).to_have_count(1)
  expect(dest).to_have_css('visibility','visible',timeout=3000)
  expect(page.locator('.ba-token-flight')).to_have_count(0)
  assert page.evaluate("window.flights[0].to.w>0 && window.flights[0].from.w>0")
  page.locator('.d-player').nth(1).click();page.locator('.d-player').first.click()
  assert page.evaluate('window.flights.length===1')
  page.evaluate("window.token.setPreferences({motion:false})")
  page.locator('.d-hand [data-token-id]').first.click();page.locator('.d-river .d-label').click();page.locator('.d-confirm').click()
  page.wait_for_function('window.saved?.turn===2')
  assert page.evaluate('window.flights.length===1')
  page.evaluate('window.instance.destroy();window.realFx.dispose()')
  expect(page.locator('.ba-token-flight,.ba-token-fx-host')).to_have_count(0)
  assert not errors,errors
  page.close()
 browser.close()
print('PASS real art token flight / exact destination / motion off / no replay')
