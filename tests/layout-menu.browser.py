"""Standalone menu browser test. Run from repo root with Playwright/Chromium."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(root)))
thread = Thread(target=server.serve_forever, daemon=True)
thread.start()
base = f"http://127.0.0.1:{server.server_port}"
try:
    with sync_playwright() as pw:
        opts = {"headless": True, "args": ["--no-sandbox"]}
        chrome = os.environ.get("CHROME_PATH", "/usr/bin/google-chrome")
        if Path(chrome).is_file():
            opts["executable_path"] = chrome
        browser = pw.chromium.launch(**opts)
        page = browser.new_page(viewport={"width": 844, "height": 390})
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.route(base + "/__layout_menu_test__", lambda r: r.fulfill(
            status=200, content_type="text/html",
            body='<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/layout-engine.css"><style>body{margin:0}#viewport{width:100vw;height:100dvh}#game{width:100%}</style><div id="menu"></div><div id="viewport"><main id="game"><section id="board"><button>Board</button></section><section id="log"><button id="keep">Log</button></section></main></div>'
        ))
        page.goto(base + "/__layout_menu_test__")
        page.evaluate("""async () => {
          const {createLayout}=await import('/src/layout-engine.js');
          const {createLayoutMenu,createLayoutPreferences}=await import('/src/layout-panels.js');
          const root=document.querySelector('#game');
          window.store=createLayoutPreferences({storage:localStorage,gameId:'menu-test'});
          window.layout=createLayout({root,viewportRoot:document.querySelector('#viewport'),zones:{board:{required:true},log:{collapsible:true,label:'Log'}},preferences:store.get(),onPreferenceChange:(_,delta)=>store.setGame(delta)});
          layout.registerZone('board',root.children[0]);layout.registerZone('log',root.children[1]);
          window.keep=document.querySelector('#keep');
          window.menu=createLayoutMenu({layout,mount:document.querySelector('#menu'),fullscreenTarget:document.documentElement});
        }""")
        page.wait_for_function("layout.getSnapshot()?.plan.boxes.length===2")
        page.get_by_role("button", name="화면 설정", exact=True).click()
        select = page.get_by_label("Log 패널 설정")
        select.select_option("collapsed")
        page.wait_for_function("document.querySelector('#log').hidden")
        assert page.locator("#board").is_visible()
        select.select_option("expanded")
        page.wait_for_function("!document.querySelector('#log').hidden")
        assert page.evaluate("keep===document.querySelector('#keep')")
        assert page.evaluate("store.get().panels.log==='expanded'")
        select.press("Escape")
        assert page.get_by_role("button", name="화면 설정", exact=True).get_attribute("aria-expanded") == "false"
        assert page.evaluate("document.activeElement.textContent==='화면 설정'")
        page.evaluate("menu.dispose();menu.dispose();layout.dispose();layout.dispose()")
        assert page.locator("[data-ba-layout-menu]").count() == 0
        assert not errors, errors
        browser.close()
        print("LAYOUT MENU BROWSER PASS")
finally:
    server.shutdown()
    server.server_close()
    thread.join(timeout=2)
