# 우노 실제 크롬 점검(폰·PC): 홈 카드 → 4인 시작 → 손패 7장·낼 수 있는 카드 표시 → 카드 내기/뽑기/와일드 색·+4 대응 → 끝까지 → 결과 → 기록, 이어하기
import re, subprocess, sys, time, os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8145; BASE = f"http://localhost:{PORT}/"
SHOTS = os.environ.get("SHOTS", "/tmp/unoshots"); os.makedirs(SHOTS, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
errors, results = [], []
def check(name, fn):
    try: fn(); results.append((name, True, ""))
    except Exception as e: results.append((name, False, str(e)[:300]))
G = ".g-uno"
def answer(page):
    """사람이 결정할 창이 떠 있으면 처리. 처리했으면 True"""
    ov = page.locator(f"{G} .un-ov:not([hidden])")
    if not ov.count(): return False
    if ov.locator("[data-a=finish]").count(): return False
    for sel in ["[data-m=challenge]", "[data-color]", "[data-a=close]"]:
        if ov.locator(sel).count(): ov.locator(sel).first.click(); page.wait_for_timeout(30); return True
    return False
def play_out(page, limit=1500):
    for _ in range(limit):
        if page.locator(f"{G} [data-a=finish]").count(): return True
        if answer(page): continue
        if page.locator(f"{G} .un-handbox.on").count():
            if page.locator(f"{G} [data-a=uno]:not([disabled])").count() and "on" not in (page.get_attribute(f"{G} [data-a=uno]", "class") or ""): page.click(f"{G} [data-a=uno]")
            ok = page.locator(f"{G} .un-hand button.ok")
            if ok.count(): ok.first.click(); page.wait_for_timeout(30); continue
            if page.locator(f"{G} [data-a=pass]:not([disabled])").count(): page.click(f"{G} [data-a=pass]"); continue
            if page.locator(f"{G} .un-deck:not([disabled])").count(): page.click(f"{G} .un-deck"); page.wait_for_timeout(30); continue
        page.wait_for_timeout(40)
    return False
def run(viewport, tag):
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
        ctx = br.new_context(viewport=viewport)
        ctx.route(re.compile(r"https://fonts\.(googleapis|gstatic)\.com/.*"), lambda r: r.fulfill(status=200, body="", content_type="text/css"))
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(f"[{tag}] pageerror: " + str(e)))
        page.on("console", lambda m: errors.append(f"[{tag}] console.error: " + m.text) if m.type == "error" else None)
        page.add_init_script('Object.defineProperty(navigator,"vibrate",{value:()=>false,configurable:true});'); page.goto(BASE + "?fast=1"); page.wait_for_selector("#nav a")
        def start():
            assert page.locator(".gcard[data-id=uno]").count() == 1, "정식 카드가 한 장이어야 함"
            assert page.locator(".gcard[data-id=uno-wifi]").count() == 0, "옛 우노 Wi-Fi 패키지 카드는 없음(정식 우노가 Wi-Fi 지원)"
            page.click(".gcard[data-id=uno]"); page.wait_for_selector("#setup .seat"); page.click("button[data-n='4']"); page.click("#btnStart")
            page.wait_for_selector(f"{G} .un-hand .ba-card-hand-item"); page.screenshot(path=f"{SHOTS}/{tag}-start.png")
            assert page.locator(f"{G} .un-opp").count() == 3, "상대 3명"
            assert page.locator(f"{G} .un-hand .ba-card-hand-item").count() in (7, 9), "손패 7장"
        check(f"[{tag}] 홈(정식·Wi-Fi 카드 구분) → 4인 시작 → 상대 3 · 손패 7장", start)
        def turn():
            for _ in range(300):
                if answer(page): continue
                if page.locator(f"{G} .un-handbox.on").count(): break
                page.wait_for_timeout(40)
            page.screenshot(path=f"{SHOTS}/{tag}-turn.png")
            n0 = page.locator(f"{G} .un-hand .ba-card-hand-item").count()
            ok = page.locator(f"{G} .un-hand button.ok")
            if ok.count():
                ok.first.click(); answer(page)
            else: page.click(f"{G} .un-deck")
            page.wait_for_timeout(400)
            assert page.locator(f"{G} .un-hand .ba-card-hand-item").count() != n0 or page.locator(f"{G} .un-handbox.on").count() == 0, "아무 일도 안 일어남"
            for a in ["rules", "log"]:
                page.click(f"{G} [data-a={a}]"); page.wait_for_selector(f"{G} .un-sheet"); page.click(f"{G} .un-sheet [data-a=close]")
        check(f"[{tag}] 내 차례: 빛나는 카드 내기(와일드면 색)·없으면 뽑기 · 규칙·기록 창", turn)
        def overflow():
            w = page.evaluate("document.documentElement.scrollWidth"); assert w <= viewport["width"] + 2, f"가로 넘침 {w}"
            h = page.evaluate("document.documentElement.scrollHeight"); assert h <= viewport["height"] + 4, f"세로 넘침 {h}"
            b = page.evaluate(f"(() => {{ const r = document.querySelector('{G} .un-handbox').getBoundingClientRect(); return r.bottom; }})()"); assert b <= viewport["height"] + 1, f"손패가 화면 밖 {b}"
        check(f"[{tag}] 화면 넘침 없음(손패까지 한 화면)", overflow)
        def resume():
            page.click(".gmenu .gm"); page.click(".gmenu .gp button:last-child"); page.click(".gmenu .gp button:last-child"); page.wait_for_selector(".gcard[data-id=uno]")
            page.click(".gcard[data-id=uno]"); page.wait_for_selector("#resume #btnResume", timeout=5000)
            page.click("#btnResume"); page.wait_for_selector(f"{G} .un-hand .ba-card-hand-item", timeout=5000)
        check(f"[{tag}] 나갔다가 이어하기", resume)
        def finish():
            assert play_out(page), "끝까지 못 감"
            page.screenshot(path=f"{SHOTS}/{tag}-end.png")
            page.click(f"{G} [data-a=finish]"); page.wait_for_selector(".modal .rank-row", timeout=5000)
            assert page.locator(".modal .rank-row").count() == 4
        check(f"[{tag}] 끝까지 진행(UNO 외치기·+4 이의 제기·와일드 색) → 결과 → 기록 4명", finish)
        br.close()
try:
    run({"width": 390, "height": 844}, "phone")
    run({"width": 1920, "height": 1080}, "pc")
finally: srv.terminate()
ok = sum(1 for r in results if r[1])
for n, o, e in results: print(("✅ " if o else "❌ ") + n + ("" if o else f"\n    → {e}"))
if errors: print("화면 오류:", errors[:5])
print(f"우노 브라우저: {ok}/{len(results)}"); sys.exit(0 if ok == len(results) and not errors else 1)
