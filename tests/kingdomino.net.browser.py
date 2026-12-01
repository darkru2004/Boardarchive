# 킹도미노 정식 Wi-Fi 브라우저 검증 (가짜 중계 + 실제 WebRTC, 아카이브 두 화면).
# 실행: python3 tests/kingdomino.net.browser.py
import os, sys, time, re, subprocess
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT, RELAY = 8152, 8200
BASE = f"http://localhost:{PORT}/?fast=1"
G = ".g-kd"
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
relay = subprocess.Popen(["node", os.path.join(ROOT, "tests/fixtures/fake-ntfy.mjs")], env={**os.environ, "PORT": str(RELAY)}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
errors = []

def make_page(br, viewport):
    ctx = br.new_context(viewport=viewport)
    ctx.route(re.compile(r"https://fonts\.(googleapis|gstatic)\.com/.*"), lambda r: r.fulfill(status=200, body="", content_type="text/css"))
    ctx.add_init_script(f"window.__BA_RELAY='http://127.0.0.1:{RELAY}';")
    p = ctx.new_page()
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.goto(BASE)
    p.wait_for_selector("#nav a")
    return p

def act(p):
    if not p.locator(f"{G} .kd-dock.mine").count():
        return False
    for action in ("discard", "place", "pick"):
        b = p.locator(f"{G} .kd-dock [data-a={action}]:not([disabled])")
        if b.count():
            b.first.click(timeout=2000)
            return True
    tile = p.locator(f"{G} .kd-next .kd-tile.free")
    if p.locator(f"{G} .kd-next.can").count() and tile.count():
        tile.first.click(timeout=2000)
        return True
    cell = p.locator(f"{G} .kd-board .kd-hl").first
    if cell.count():
        cell.scroll_into_view_if_needed()
        box = cell.bounding_box()
        if box:
            p.mouse.click(box["x"] + box["width"]/2, box["y"] + box["height"]/2)
            return True
    return False

def play(br, n, duel, drop=False):
    h = make_page(br, {"width": 1280, "height": 800})
    g = make_page(br, {"width": 390, "height": 844})
    try:
        h.click(".gcard[data-id=kingdomino]")
        h.wait_for_selector("#setup .seat")
        h.click(f"button[data-n='{n}']")
        h.click("#btnHostNet")
        h.wait_for_selector("#netRoom", timeout=20000)
        room = h.inner_text("#netRoom").strip()
        assert re.fullmatch(r"\d{6}", room)
        g.click("#btnJoin"); g.fill("#netRoomInput", room); g.click("#netJoinGo")
        h.wait_for_selector(f"{G} .kd-start", timeout=30000)
        g.wait_for_selector(f"{G} .kd-setup", timeout=30000)
        assert "방장이 게임 규칙을 고르는 중" in g.inner_text(f"{G} .kd-setup")
        if n == 2:
            h.click(f"{G} [data-d='{int(duel)}']")
        h.click(f"{G} [data-o=mk]")
        h.click(f"{G} [data-o=harmony]")
        h.click(f"{G} .kd-start")
        g.wait_for_selector(f"{G} .kd-game:not([hidden])", timeout=10000)
        assert g.locator(f"{G} .kd-opp").count() == n - 1
        assert h.locator(f"{G} .kd-opp").count() == n - 1
        assert h.inner_text(f"{G} .kd-sz") == g.inner_text(f"{G} .kd-sz")
        actions = [0, 0]
        if drop:
            g.close()
        for _ in range(5000):
            if h.locator(f"{G} [data-a=finish]").count() and (drop or g.locator(f"{G} [data-a=finish]").count()):
                break
            if act(h): actions[0] += 1
            if not drop and act(g): actions[1] += 1
            h.wait_for_timeout(20)
        else:
            raise AssertionError(f"게임이 끝나지 않음: {actions}")
        assert actions[0] and (drop or actions[1]), actions
        if not drop:
            hp = h.locator(f"{G} .kd-fr .kd-kt").all_inner_texts()
            gp = g.locator(f"{G} .kd-fr .kd-kt").all_inner_texts()
            assert hp == gp, (hp, gp)
            g.click(f"{G} [data-a=finish]")
            g.wait_for_selector("#btnGuestHome")
        h.click(f"{G} [data-a=finish]")
        h.wait_for_selector(".modal .rank-row")
        print(f"OK: {n}인 duel={duel} drop={drop}, {actions}")
    finally:
        h.context.close()
        if not g.is_closed(): g.context.close()

try:
    time.sleep(1.2)
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), headless=True, args=["--no-sandbox", "--allow-loopback-in-peer-connection", "--disable-features=WebRtcHideLocalIpsWithMdns"])
        for n, duel, drop in [(2, False, False), (2, True, False), (3, False, False), (4, False, False), (3, False, True)]:
            play(br, n, duel, drop)
        br.close()
    assert not errors, errors
finally:
    srv.terminate()
    relay.terminate()
