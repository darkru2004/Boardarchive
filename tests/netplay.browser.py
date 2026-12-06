# 정식 게임 Wi-Fi 대전 실제 크롬 점검: 아카이브 두 개(방장 PC 크기 · 손님 폰 크기)를 가짜 중계 + 실제 WebRTC로 잇는다.
# 우노 3인(방장 + 손님 + 봇 1) 방 만들기 → 번호로 참가 → 손님 화면은 자기 손패만 → 서로 번갈아 끝까지 → 결과 · 방장 기록(net) → 규칙 버전 다르면 막힘 · 손님이 나가면 봇이 이어감
import re, subprocess, sys, time, os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = 8151; RELAY_PORT = 8199; BASE = f"http://localhost:{PORT}/"
SHOTS = os.environ.get("SHOTS", "/tmp/netshots"); os.makedirs(SHOTS, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
relay = subprocess.Popen(["node", os.path.join(ROOT, "tests/fixtures/fake-ntfy.mjs")], env={**os.environ, "PORT": str(RELAY_PORT)}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.2)
errors, results = [], []
def check(name, fn):
    try: fn(); results.append((name, True, ""))
    except Exception as e: results.append((name, False, str(e)[:400]))
G = ".g-uno"
RELAY_JS = f"window.__BA_RELAY='http://127.0.0.1:{RELAY_PORT}';"

def answer(page):
    ov = page.locator(f"{G} .un-ov:not([hidden])")
    if not ov.count(): return False
    if ov.locator("[data-a=finish]").count(): return False
    for sel in ["[data-m=accept]", "[data-color]", "[data-a=close]"]:
        if ov.locator(sel).count(): ov.locator(sel).first.click(); page.wait_for_timeout(30); return True
    return False
def act(page):
    """내 차례면 한 수 둔다. 뒀으면 True"""
    if answer(page): return True
    if not page.locator(f"{G} .un-handbox.on").count(): return False
    if page.locator(f"{G} [data-a=uno]:not([disabled])").count() and "on" not in (page.get_attribute(f"{G} [data-a=uno]", "class") or ""): page.click(f"{G} [data-a=uno]")
    ok = page.locator(f"{G} .un-hand button.ok")
    if ok.count(): ok.first.click(); page.wait_for_timeout(40); return True
    if page.locator(f"{G} [data-a=pass]:not([disabled])").count(): page.click(f"{G} [data-a=pass]"); return True
    if page.locator(f"{G} .un-deck:not([disabled])").count(): page.click(f"{G} .un-deck"); page.wait_for_timeout(40); return True
    return False
def open_pair(br):
    pages = []
    for vp, tag in [({"width": 1280, "height": 800}, "host"), ({"width": 390, "height": 844}, "guest")]:
        ctx = br.new_context(viewport=vp)
        ctx.route(re.compile(r"https://fonts\.(googleapis|gstatic)\.com/.*"), lambda r: r.fulfill(status=200, body="", content_type="text/css"))
        ctx.add_init_script(RELAY_JS)
        p = ctx.new_page()
        p.on("pageerror", lambda e, t=tag: errors.append(f"[{t}] pageerror: " + str(e)))
        p.on("console", lambda m, t=tag: errors.append(f"[{t}] console.error: " + m.text) if m.type == "error" and "ntfy" not in m.text and "ERR_" not in m.text else None)
        p.goto(BASE + "?fast=1"); p.wait_for_selector("#nav a")
        p.evaluate("""async()=>{const a=__ba,c=document.createElement(\'canvas\');c.width=c.height=16;c.getContext(\'2d\').fillRect(0,0,16,16);const dataUrl=c.toDataURL();for(const key of [\'art:uno:fixture:01\',\'art:splendor:fixture:01\'])await a.storage.put(\'portraits\',key,{dataUrl});await a.loadPortraits()}""")
        pages.append(p)
    return pages
def make_room(host, n=3):
    if not host.locator("#allGrid").count() or host.locator("#setup").count(): host.goto(BASE + "?fast=1"); host.wait_for_selector("#allGrid")
    host.click("#allGrid [data-id=uno]"); host.wait_for_selector("#setup .seat"); host.click(f"button[data-n='{n}']")
    host.click("#btnHostNet"); host.click("#btnHostLocal")
    if host.locator("#localGuests1").count(): host.click("#localGuests1")
    host.wait_for_selector("#netRoom", timeout=20000)
    return host.inner_text("#netRoom").strip()
def join(guest, room):
    guest.click("#btnJoin"); guest.click("#btnJoinLocal"); guest.fill("#netRoomInput", room); guest.click("#netJoinGo")

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox", "--allow-loopback-in-peer-connection", "--disable-features=WebRtcHideLocalIpsWithMdns"])
    host, guest = open_pair(br)
    state = {}
    def t_buttons():
        assert host.locator("#btnJoin").count() == 1, "홈에 Wi-Fi 참가"
        host.click("#allGrid [data-id=uno]"); host.wait_for_selector("#setup .seat")
        assert host.locator("#btnHostNet").count() == 1, "우노 자리 뽑기에 Wi-Fi 방 만들기"
        host.goto(BASE + "?fast=1"); host.wait_for_selector("#allGrid")
        idx = json.load(open(os.path.join(ROOT, "games/index.json"))); idx = idx if isinstance(idx, list) else idx["games"]
        ids = host.eval_on_selector_all("#allGrid .gcard", "els => els.map(e => e.dataset.id)")
        plain = [g["id"] for g in idx if not g.get("net") and g["id"] in ids and g.get("mode") != "coop" and g["players"]["max"] > 1]
        if plain:   # 다른 방들이 게임마다 Wi-Fi를 붙이는 중 → 아직 없는 게임 아무거나 하나
            host.click(f"#allGrid [data-id={plain[0]}]"); host.wait_for_selector("#setup .seat")
            assert host.locator("#btnHostNet").count() == 0, f"아직 Wi-Fi가 없는 게임({plain[0]})엔 버튼 없음"
        host.goto(BASE + "?fast=1"); host.wait_for_selector("#nav a")
    check("홈 'Wi-Fi 참가' · 우노엔 'Wi-Fi 방 만들기', 아직 Wi-Fi가 없는 게임엔 없음", t_buttons)
    def t_connect():
        room = make_room(host); assert re.fullmatch(r"\d{6}", room), room
        host.screenshot(path=f"{SHOTS}/host-room.png")
        join(guest, room)
        host.wait_for_selector(f"{G} .un-hand [data-id]:visible", timeout=30000); guest.wait_for_selector(f"{G} .un-hand [data-id]:visible", timeout=30000)
        for page in [host,guest]:
            assert page.evaluate("__ba.artResidency().resident") == 1
            assert page.evaluate("typeof __ba.portraits.get('art:uno:fixture:01')==='string'")
            assert page.evaluate("typeof __ba.portraits.get('art:splendor:fixture:01')!=='string'")
        guest.screenshot(path=f"{SHOTS}/guest-start.png"); host.screenshot(path=f"{SHOTS}/host-start.png")
        assert host.locator(f"{G} .un-opp").count() == 2 and guest.locator(f"{G} .un-opp").count() == 2, "3인: 상대 2"
        names = guest.inner_text(f"{G} .un-opps")
        assert "방장" in names, "손님 화면에 방장 이름: " + names
        assert "손님" in host.inner_text(f"{G} .un-opps"), "방장 화면에 손님 이름"
        assert "로컬 참가자" in guest.inner_text(".gamebar") or guest.locator(".gmenu").count(), "손님 표시"
    check("방 만들기 → 6자리 번호 → 손님이 번호로 참가 → 두 화면 모두 시작", t_connect)
    def t_hidden():
        hand_ids = guest.eval_on_selector_all(f"{G} .un-hand [data-id]", "els => els.map(e => +e.dataset.id)")
        assert hand_ids and all(i >= 0 for i in hand_ids), "손님 손패는 진짜 카드"
        opp_cards = guest.locator(f"{G} .un-opp [data-id]").count()
        assert opp_cards == 0, "상대 손패 카드 내용은 화면에 없음"
    check("손님 화면: 내 손패만 진짜 카드, 상대는 장수만", t_hidden)
    def t_play():
        moves = {"host": 0, "guest": 0}
        for _ in range(4000):
            if host.locator(f"{G} [data-a=finish]").count() and guest.locator(f"{G} [data-a=finish]").count(): break
            if act(host): moves["host"] += 1
            if act(guest): moves["guest"] += 1
            host.wait_for_timeout(15)
        else: raise AssertionError(f"끝나지 않음 {moves}")
        assert moves["guest"] > 0 and moves["host"] > 0, f"양쪽 모두 둠 {moves}"
        hp = host.inner_text(f"{G} .un-ov"); gp = guest.inner_text(f"{G} .un-ov")
        host.screenshot(path=f"{SHOTS}/host-end.png"); guest.screenshot(path=f"{SHOTS}/guest-end.png")
        assert "위" in gp or "WIN" in gp, "손님 결과 창: " + gp[:100]
        state["moves"] = moves
    check("방장·손님이 번갈아 끝까지 → 두 화면 모두 결과", t_play)
    def t_records():
        guest.click(f"{G} [data-a=finish]"); guest.wait_for_selector("#btnGuestHome", timeout=5000)
        host.click(f"{G} [data-a=finish]"); host.wait_for_selector(".modal .rank-row", timeout=5000)
        txt = host.inner_text(".modal"); assert "(참가자)" in txt, "방장 결과에 Wi-Fi 손님: " + txt[:200]
        recs = host.evaluate("""() => new Promise(res => { const r = indexedDB.open('boardarchive'); r.onsuccess = () => { try { const t = r.result.transaction('records'); const q = t.objectStore('records').getAll(); q.onsuccess = () => res(q.result.map(x => x.value || x)); } catch (e) { res(String(e)); } }; r.onerror = () => res('err'); })""")
        net = [x for x in recs if isinstance(x, dict) and x.get("net")] if isinstance(recs, list) else []
        assert len(net) == 1, f"방장 기록 1개(net): {str(recs)[:200]}"
        assert any(p.get("remote") for p in net[0]["players"]), "손님 자리 기록"
        # Both clients consent, cancellation does not close the room; then replay in-place.
        guest.wait_for_selector("#btnRematch:not([disabled])"); host.wait_for_selector("#btnRematch:not([disabled])")
        guest.click("#btnRematch"); guest.wait_for_function("document.querySelector('#btnRematch')?.textContent==='준비 취소'")
        guest.click("#btnRematch"); guest.wait_for_function("document.querySelector('#btnRematch')?.textContent==='한 판 더'")
        host.click("#btnRematch"); guest.click("#btnRematch")
        for page in [host,guest]:
            page.wait_for_selector("#btnRematch", state="detached", timeout=30000)
            page.wait_for_selector(f"{G} .un-hand [data-id]:visible", timeout=30000)
            assert page.locator(f"{G} .un-opp").count() == 2
            assert not page.locator("#netRoom").count()
        t_play()
        guest.click(f"{G} [data-a=finish]"); guest.wait_for_selector("#btnGuestHome", timeout=5000)
        host.click(f"{G} [data-a=finish]"); host.wait_for_selector(".modal .rank-row", timeout=5000)
        recs2=host.evaluate("""() => new Promise(res => { const r=indexedDB.open('boardarchive'); r.onsuccess=()=>{const q=r.result.transaction('records').objectStore('records').getAll(); q.onsuccess=()=>res(q.result.map(x=>x.value||x));}; })""")
        assert len([x for x in recs2 if x.get("net")]) == 2, "재대결 독립 기록 2개"
        guest.click("#btnGuestHome"); guest.wait_for_selector("#btnJoin")
        g2 = guest.evaluate("""() => new Promise(res => { const r = indexedDB.open('boardarchive'); r.onsuccess = () => { try { const q = r.result.transaction('records').objectStore('records').getAll(); q.onsuccess = () => res(q.result.length); } catch (e) { res(0); } }; r.onerror = () => res(0); })""")
        assert g2 == 0, "손님은 기록을 남기지 않음"
        assert guest.evaluate("__ba.artResidency().resident")==0
        host.locator(".modal button", has_text="홈으로").click(); host.wait_for_selector("#btnJoin")
    check("방장 기록 · 준비 취소 · 같은 방 재대결 · 독립 기록 · 홈 복귀", t_records)
    def t_leave():
        room = make_room(host, 2); join(guest, room)
        host.wait_for_selector(f"{G} .un-hand [data-id]:visible", timeout=30000); guest.wait_for_selector(f"{G} .un-hand [data-id]:visible", timeout=30000)
        guest.evaluate("document.querySelector('.gmenu .gp button:last-child') ? (document.querySelector('.gmenu .gp button:last-child').click(), document.querySelector('.gmenu .gp button:last-child').click()) : null")
        for _ in range(100):
            if guest.locator("#btnJoin").count(): break
            guest.wait_for_timeout(50)
        assert guest.locator("#btnJoin").count(), "손님 나가기 → 홈"
        for _ in range(3000):
            if host.locator(f"{G} [data-a=finish]").count(): break
            act(host); host.wait_for_timeout(15)
        else: raise AssertionError("손님이 나간 뒤 판이 멈춤")
        host.screenshot(path=f"{SHOTS}/host-after-leave.png")
        host.click(f"{G} [data-a=finish]"); host.wait_for_selector(".modal .rank-row"); host.locator(".modal button", has_text="홈으로").click(); host.wait_for_selector("#btnJoin")
    check("손님이 나가면 방장 판은 봇이 이어서 끝까지", t_leave)
    def t_compat():
        # 손님 앱의 우노 규칙 버전을 2로 바꿔서 참가 → 막혀야 함
        room = make_room(host, 2)
        guest.evaluate("""async () => {
          const m = await import('./src/netroom.js');
          const games = await (await fetch('games/index.json')).json();
          const list = (Array.isArray(games) ? games : games.games).map(g => g.id === 'uno' ? { ...g, compatVersion: g.compatVersion+1 } : g);
          try { await m.joinRoom({ win: window, room: '%s', games: list }); window.__joinErr = 'joined'; } catch (e) { window.__joinErr = e.message; }
        }""" % room)
        err = guest.evaluate("window.__joinErr")
        assert "규칙 버전" in (err or ""), err
        for _ in range(200):
            m = host.locator("#netSheet").inner_text() if host.locator("#netSheet").count() else ""
            if "업데이트" in m: break
            host.wait_for_timeout(50)
        assert "업데이트" in m, "방장에게도 이유: " + m
        host.screenshot(path=f"{SHOTS}/host-compat.png")
        host.click("#netCancel")
    check("규칙 버전이 다르면 연결 전에 막힘(양쪽에 이유)", t_compat)
    def t_missing():
        room = make_room(host, 2)
        guest.evaluate("""async () => {
          const m = await import('./src/netroom.js');
          const games = await (await fetch('games/index.json')).json();
          try { await m.joinRoom({ win: window, room: '%s', games: Array.isArray(games) ? games : games.games, app: 'ribbon', has: g => g.id !== 'uno' }); window.__joinErr = 'joined'; } catch (e) { window.__joinErr = e.message; }
        }""" % room)
        err = guest.evaluate("window.__joinErr"); assert "아직 할 수 없는" in (err or ""), err
        m = ""
        for _ in range(200):
            m = host.inner_text("#netMsg") if host.locator("#netMsg").count() else ""
            if "업데이트" in m: break
            host.wait_for_timeout(50)
        assert "업데이트" in m, "방장에게도 이유: " + m
        host.click("#netCancel")
    check("손님 앱에 그 게임이 없으면 막힘(옛 버전 앱) — 양쪽에 업데이트 안내", t_missing)
    br.close()
srv.terminate(); relay.terminate()
fails = [r for r in results if not r[1]]
for n, ok, msg in results: print(("  ✅ " if ok else "  ❌ ") + n + ("" if ok else "  → " + msg))
real = [e for e in errors if "favicon" not in e]
if real: print("\n콘솔 오류:\n" + "\n".join(real[:15]))
print(f"\n합계: {len(results) - len(fails)}/{len(results)} 통과" + (f" · 콘솔 오류 {len(real)}" if real else ""))
sys.exit(1 if fails or real else 0)
