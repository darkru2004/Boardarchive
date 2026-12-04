# Independent engines: mount and initial interaction in actual browser, without adapting game rules.
import json, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE="http://127.0.0.1:8129/"
srv=subprocess.Popen([sys.executable,"-m","http.server","8129","--bind","127.0.0.1"],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
fail=[]
try:
    time.sleep(1)
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox"])
        for gid in ("orchard","grove","forage","mint-delivery","bohnanza"):
            ctx=br.new_context(viewport={"width":390,"height":844})
            ctx.route(re.compile(r"https://fonts\.(googleapis|gstatic)\.com/.*"),lambda r:r.fulfill(status=200,body="",content_type="text/css"))
            page=ctx.new_page(); errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            try:
                page.goto(BASE+"?fast=1")
                page.locator(f".gcard[data-id={gid}]").click()
                page.locator("#btnStart").click()
                if gid=="mint-delivery":
                    frame=page.frame_locator('iframe[title="민트 딜리버리"]')
                    frame.locator("#menu").wait_for()
                    frame.locator("#mode:disabled").wait_for()
                    frame.locator("#menu button[onclick='start()']").click()
                    frame.locator("#board svg").wait_for()
                    assert "ROUND" in frame.locator("#status").inner_text()
                elif gid=="bohnanza":
                    page.locator('#mine .panel[data-seat="0"]').wait_for()
                    assert page.locator("#bots .panel[data-seat]").count()>=2
                    first=page.locator("#mine .hand .bean").count()
                    page.locator("#mine button[data-click^=plant]:enabled").first.click()
                    assert page.locator("#mine .hand .bean").count()==first-1
                    assert "턴" in page.locator("#status").inner_text()
                else:
                    page.locator(".harvest-ui #progress").wait_for()
                    assert "1/9" in page.locator(".harvest-ui #progress").inner_text()
                    assert page.locator(".harvest-ui .hand").count()==2
                    target=page.locator(".harvest-ui svg [data-i]").first
                    if target.count():
                        target.click()
                        option=page.locator(".harvest-ui [data-v]").first
                        if option.count(): option.click()
                        page.wait_for_function("document.querySelector('body').innerText.length>0")
                        assert "2/9" in page.locator(".harvest-ui #progress").inner_text()
                assert not errors,errors
                page.goto(BASE+"?fast=1#/")
                page.locator("#allGrid").wait_for()
                print("PASS",gid,flush=True)
            except Exception as e:
                fail.append(gid)
                print("FAIL",gid,str(e),errors,flush=True)
            finally: ctx.close()
        br.close()
finally: srv.terminate()
if fail: sys.exit(1)
