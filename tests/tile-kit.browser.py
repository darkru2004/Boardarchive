from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading
from functools import partial
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  browser=p.chromium.launch()
  page=browser.new_page(viewport={'width':390,'height':844})
  page.goto(f'http://127.0.0.1:{server.server_port}/')
  result=page.evaluate("""async () => {
   const {createTileKit}=await import('/sdk/src/tile-kit.js');
   const root=document.createElement('div');root.style.cssText='position:fixed;inset:0;z-index:99999;background:#154b35';document.body.append(root);
   const a=document.createElement('div'),b=document.createElement('div');root.append(a,b);
   const anchors={hand:a,discard:b}, intents=[],impacts=[];
   const kit=createTileKit(root,{definitions:[{id:'one',label:'1 bamboo',glyph:'一'}],onIntent:e=>intents.push(e),onImpact:e=>impacts.push(e)});
   const v={id:'a',face:'front',definitionId:'one',selectable:true},masked={id:'opaque',face:'back',pose:'standing'};
   const view=(revision,hand,discard)=>({revision,zones:[{id:'hand',tiles:hand},{id:'discard',tiles:discard}]});
   kit.setView(view(0,[v,masked],[]),{anchors});const original=a.firstElementChild;
   if(!original||original.getBoundingClientRect().width<40||!a.lastElementChild.disabled||a.lastElementChild.textContent.trim())throw Error('fallback or masked rendering');
   original.click();if(intents.length!==1||intents[0].tileId!=='a')throw Error('intent');
   const opts={anchors,event:{id:'discard-1',kind:'discard',tileId:'a'}};
   kit.setView(view(1,[masked],[v]),opts);kit.setView(view(1,[masked],[v]),opts);
   if(b.firstElementChild!==original||impacts.length!==1)throw Error('node reuse or duplicate event');
   if(kit.setView(view(0,[v],[]),{anchors})!==false)throw Error('stale view');
   kit.setMotion(false);if(kit.stats().animations!==0)throw Error('motion cleanup');
   kit.destroy();if(root.querySelector('.ba-tile-v1')||kit.stats().tiles!==0)throw Error('destroy');
   root.remove();return 'PASS';
  }""")
  assert result=='PASS',result
  browser.close()
finally:
 server.shutdown()
print('Tile kit mobile browser smoke PASS')
