"""Standalone real-browser checks. Run from the repo: python3 tests/layout-viewport.browser.py."""
import os
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
thread = Thread(target=server.serve_forever, daemon=True)
thread.start()
base = f"http://127.0.0.1:{server.server_port}"
try:
    with sync_playwright() as pw:
        chrome = os.environ.get("CHROME_PATH", "/usr/bin/google-chrome")
        args = {"headless": True, "args": ["--no-sandbox"]}
        if Path(chrome).is_file():
            args["executable_path"] = chrome
        browser = pw.chromium.launch(**args)
        page = browser.new_page(viewport={"width": 844, "height": 390})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route(base + "/__layout_test__", lambda route: route.fulfill(
            status=200, content_type="text/html",
            body='<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}#game{box-sizing:border-box;width:100%;height:1800px}</style><div id="game"><button id="keep">KEEP</button></div>'
        ))
        page.goto(base + "/__layout_test__")
        page.evaluate("""async () => {
          const {createViewport}=await import('/src/layout-viewport.js');
          const root=document.querySelector('#game');
          window.keep=root.firstElementChild;window.events=0;
          window.vp=createViewport({root,getSafeArea:()=>({left:20,right:10})});
          vp.subscribe(()=>window.events++);
        }""")
        def snap():
            return page.evaluate("vp.getSnapshot()")
        assert snap()["width"] == 814
        assert snap()["height"] == 390
        assert snap()["mode"] == "compact-landscape"
        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_function("vp.getSnapshot().height===844")
        assert snap()["width"] == 360
        assert snap()["mode"] == "compact-portrait"
        assert page.evaluate("keep===document.querySelector('#keep')")
        rev = snap()["revision"]
        page.evaluate("vp.refresh();vp.refresh()")
        page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        assert snap()["revision"] == rev
        page.evaluate("document.querySelector('#game').style.display='none'")
        page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        assert snap()["revision"] == rev
        page.evaluate("document.querySelector('#game').style.display='block'")
        page.set_viewport_size({"width": 1280, "height": 800})
        page.wait_for_function("vp.getSnapshot().height===800")
        assert snap()["width"] == 1250
        page.evaluate("vp.dispose();vp.dispose()")
        last = snap()
        page.set_viewport_size({"width": 640, "height": 360})
        page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        assert snap() == last
        assert not errors, errors
        browser.close()
        print("LAYOUT VIEWPORT BROWSER PASS")
finally:
    server.shutdown()
    server.server_close()
    thread.join(timeout=2)
