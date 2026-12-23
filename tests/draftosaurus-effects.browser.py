from playwright.sync_api import sync_playwright, expect
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(viewport={'width':412,'height':915})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/draft-test-host.html',lambda r:r.fulfill(content_type='text/html',body='<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="sdk/src/token-engine.css"><link rel="stylesheet" href="sdk/src/board-interaction.css"><style>body{margin:0}</style><main id="host"></main>'))
    page.goto('http://127.0.0.1:8000/draft-test-host.html')
    page.evaluate("""async()=>{
      const {default:game}=await import('./games/draftosaurus/draftosaurus.js');
      const {default:core}=await import('./games/draftosaurus/draftosaurus-rules.js');
      const {makeFx}=await import('./sdk/src/fx.js');
      const fx=makeFx({game:'draftosaurus'});
      window.realFx=fx;window.calls=[];
      const wrap=(api)=>new Proxy(api,{get(t,k){const v=t[k];if(k==='scope')return el=>wrap(v(el));return typeof v==='function'?(...a)=>{if(['ring','float','sfx','burst','glow','play'].includes(k))window.calls.push([k,...a.filter(x=>typeof x==='string')]);return v(...a)}:v}});
      const players=Array.from({length:3},(_,seat)=>({seat,human:seat===0,name:seat?'AI':'나',traits:{}}));
      window.instance=game.mount(document.querySelector('#host'),{players,rng:{next:()=>.25},resumeState:core.newGame({count:3,seed:17}),delay:()=>25,fx:wrap(fx),autosave:x=>window.saved=x,say:()=>null,finish:x=>window.finished=x});
    }""")
    page.locator('.d-hand [data-token-id]').first.click()
    page.locator('.d-river .d-label').click()
    page.locator('.d-confirm').click()
    page.wait_for_function('window.saved?.turn===1')
    assert page.evaluate("window.calls.some(x=>x[0]==='ring')"),page.evaluate('window.calls')
    assert page.evaluate("window.calls.some(x=>x[0]==='float'&&x.includes('+1'))")
    calls=page.evaluate('window.calls.length')
    page.locator('.d-player').nth(1).click()
    page.locator('.d-player').first.click()
    assert page.evaluate('window.calls.length')==calls
    page.evaluate('window.instance.destroy();window.realFx.dispose()')
    expect(page.locator('.fx-layer')).to_have_count(0)
    assert not errors,errors
    browser.close()
print('PASS actual shared FX placement, score, non-replay and cleanup')
