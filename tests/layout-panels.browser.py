"""Stage 04 standalone real-browser test; no Archive host/game imports."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
thread = Thread(target=server.serve_forever, daemon=True)
thread.start()
base = f"http://127.0.0.1:{server.server_port}"
try:
    with sync_playwright() as pw:
        chrome = os.environ.get("CHROME_PATH", "/usr/bin/google-chrome")
        opts = {"headless": True, "args": ["--no-sandbox"]}
        if Path(chrome).is_file():
            opts["executable_path"] = chrome
        browser = pw.chromium.launch(**opts)
        page = browser.new_page(viewport={"width": 844, "height": 340})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route(base + "/__layout_panel_test__", lambda r: r.fulfill(
            status=200, content_type="text/html",
            body='<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/layout-engine.css"><style>body{margin:0}#viewport{width:100vw;height:100dvh}#game{width:100%;display:block}</style><div id="viewport"><main id="game"><section id="board"><button id="keep">Board</button></section><section id="market">Market</section><section id="actions"><button>Action</button></section><section id="log"><button id="history">History</button></section></main></div>'
        ))
        page.goto(base + "/__layout_panel_test__")
        page.evaluate("""async () => {
          const {createLayout}=await import('/src/layout-engine.js');
          const root=document.querySelector('#game');
          window.keep=document.querySelector('#keep');window.events=[];
          window.layout=createLayout({root,viewportRoot:document.querySelector('#viewport'),gameId:'test',
            zones:{board:{required:true,minWidth:220,minHeight:220},market:{required:true,minWidth:140,minHeight:100},actions:{required:true,minHeight:44},log:{collapsible:true,minHeight:100,priority:5}},
            onError:e=>{throw e}});
          layout.subscribe(e=>events.push(e.type));
          for(const el of root.children)layout.registerZone(el.id,el);
        }""")
        page.wait_for_function("layout.getSnapshot()?.plan.boxes.length===4")
        assert page.evaluate("layout.getSnapshot().plan.kind") == "split"
        assert page.locator("#keep").is_visible()
        assert page.evaluate("layout.setPanelState('board','collapsed')") is False
        page.evaluate("layout.setPanelState('log','expanded')")
        page.wait_for_function("!document.querySelector('#log').hidden")
        page.locator("#history").focus()
        page.evaluate("layout.setPanelState('log','collapsed')")
        page.wait_for_function("document.querySelector('#log').hidden")
        assert page.evaluate("document.activeElement.dataset.baLayoutReopen") == "log"
        page.locator('[data-ba-layout-reopen="log"]').click()
        page.wait_for_function("!document.querySelector('#log').hidden")
        assert page.evaluate("document.activeElement.id") == "history"
        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_function("layout.getSnapshot()?.viewport.height===844")
        assert page.evaluate("layout.getSnapshot().plan.kind") == "stack"
        assert page.evaluate("keep===document.querySelector('#keep')")
        assert page.evaluate("events.every((v,i)=>v===(i%2?'after-layout':'before-layout'))")
        page.evaluate("layout.dispose();layout.dispose()")
        assert page.evaluate("!document.querySelector('#game').hasAttribute('data-ba-layout')")
        assert page.evaluate("!document.querySelector('#board').hasAttribute('data-ba-zone')")
        assert page.evaluate("document.querySelector('#game').style.display===''")
        assert not errors, errors
        browser.close()
        print("LAYOUT PANEL BROWSER PASS")
finally:
    server.shutdown()
    server.server_close()
    thread.join(timeout=2)
