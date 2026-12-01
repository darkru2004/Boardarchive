# 폭발 고양이 실제 크롬 점검(폰·PC): 홈 카드 → 4인 시작 → 사람 차례에 카드 설명·사용 → 끝까지(무효화·부탁·폭탄 넣기·미래 보기 창 처리) → 결과 → 기록, 이어하기
import re, subprocess, sys, time, os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8143; BASE = f"http://localhost:{PORT}/"
SHOTS = os.environ.get("SHOTS", "/tmp/ekshots"); os.makedirs(SHOTS, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
errors, results = [], []
def check(name, fn):
    try: fn(); results.append((name, True, ""))
    except Exception as e: results.append((name, False, str(e)[:300]))
G = ".g-exploding-kittens"
def answer(page):
    """사람이 결정할 창이 떠 있으면 처리. 처리했으면 True"""
    ov = page.locator(f"{G} .ek-ov:not([hidden])")
    if not ov.count(): return False
    if ov.locator("[data-a=finish]").count(): return False
    for sel in ["[data-m=pass]", "[data-m=peekDone]", "[data-m=insert]", "[data-give]", "[data-tg]", "[data-want]", "[data-a=close]"]:
        if ov.locator(sel).count(): ov.locator(sel).first.click(); page.wait_for_timeout(30); return True
    return False
def play_out(page, limit=900):
    for _ in range(limit):
        if page.locator(f"{G} [data-a=finish]").count(): return True
        if answer(page): continue
        if page.locator(f"{G} .ek-handbox.on").count() and page.locator(f"{G} .ek-deck:not([disabled])").count():
            page.click(f"{G} .ek-mid [data-a=draw]"); page.wait_for_timeout(30); continue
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
        page.goto(BASE + "?fast=1"); page.wait_for_selector("#nav a")
        def start():
            assert page.locator(".gcard[data-id=exploding-kittens]").count() == 1, "정식 카드가 한 장이어야 함"
            assert page.locator(".gcard[data-id=exploding-kittens-wifi]").count() == 0, "옛 Wi-Fi 패키지 카드는 없음(구형 패키지는 자리 뽑기 안의 버튼)"
            page.click(".gcard[data-id=exploding-kittens]"); page.wait_for_selector("#setup .seat"); page.click("button[data-n='4']"); page.click("#btnStart")
            page.wait_for_selector(f"{G} .ek-hand .ek-hc"); page.screenshot(path=f"{SHOTS}/{tag}-start.png")
            assert page.locator(f"{G} .ek-opp").count() == 3, "상대 3명"
            assert page.locator(f"{G} .ek-hand .ek-hc").count() == 8, "손패 8장"
            assert page.locator(f"{G} .ek-hand [data-type=defuse]").count() >= 1, "해체 카드"
        check(f"[{tag}] 홈(정식 카드 한 장) → 4인 시작 → 상대 3 · 손패 8장(해체 포함)", start)
        def detail():
            for _ in range(200):
                if answer(page): continue
                if page.locator(f"{G} .ek-handbox.on").count(): break
                page.wait_for_timeout(40)
            page.locator(f"{G} .ek-hand .ek-hc").first.click(); page.wait_for_selector(f"{G} .ek-detail")
            page.screenshot(path=f"{SHOTS}/{tag}-detail.png"); page.click(f"{G} .ek-sheet [data-a=close]")
            for a in ["rules", "log"]:
                page.click(f"{G} [data-a={a}]"); page.wait_for_selector(f"{G} .ek-sheet"); page.click(f"{G} .ek-sheet [data-a=close]")
        check(f"[{tag}] 카드 누르면 한글 설명 · 규칙 · 기록 창", detail)
        def overflow():
            w = page.evaluate("document.documentElement.scrollWidth"); assert w <= viewport["width"] + 2, f"가로 넘침 {w}"
            h = page.evaluate("document.documentElement.scrollHeight"); assert h <= viewport["height"] + 4, f"세로 넘침 {h}"
            b = page.evaluate(f"(() => {{ const r = document.querySelector('{G} .ek-handbox').getBoundingClientRect(); return r.bottom; }})()"); assert b <= viewport["height"] + 1, f"손패가 화면 밖 {b}"
        check(f"[{tag}] 화면 넘침 없음(손패까지 한 화면)", overflow)
        def resume():
            page.click(".gmenu .gm"); page.click(".gmenu .gp button:last-child"); page.click(".gmenu .gp button:last-child"); page.wait_for_selector(".gcard[data-id=exploding-kittens]")
            page.click(".gcard[data-id=exploding-kittens]"); page.wait_for_selector("#resume #btnResume", timeout=5000)
            page.click("#btnResume"); page.wait_for_selector(f"{G} .ek-hand .ek-hc", timeout=5000)
        check(f"[{tag}] 나갔다가 이어하기", resume)
        def finish():
            assert play_out(page), "끝까지 못 감"
            page.screenshot(path=f"{SHOTS}/{tag}-end.png")
            page.click(f"{G} [data-a=finish]"); page.wait_for_selector(".modal .rank-row", timeout=5000)
            assert page.locator(".modal .rank-row").count() == 4
        check(f"[{tag}] 끝까지 진행(무효화·부탁·폭탄 넣기·미래 보기 창) → 결과 → 기록 4명", finish)
        br.close()
try:
    run({"width": 390, "height": 844}, "phone")
    run({"width": 1920, "height": 1080}, "pc")
finally: srv.terminate()
ok = sum(1 for r in results if r[1])
for n, o, e in results: print(("✅ " if o else "❌ ") + n + ("" if o else f"\n    → {e}"))
if errors: print("화면 오류:", errors[:5])
print(f"폭발 고양이 브라우저: {ok}/{len(results)}"); sys.exit(0 if ok == len(results) and not errors else 1)
