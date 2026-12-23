# 폭발 고양이 구형 패키지(정식 Wi-Fi 이식 전까지): 자리 뽑기의 "Wi-Fi 방 만들기"/"Wi-Fi 방 참가" → 패널 → 가져오기 → 실행(역할 주입·sandbox)
# → 나가기 → 새로고침 뒤에도 설치 유지 → 아카이브 두 대가 방장·참가로 방 번호 연결(리본을 뗀 뒤 손님도 아카이브)
# 실제 패키지 JSON은 비공개라서, 시험용 가짜 패키지를 만들고 임시 복사본의 고정 해시만 그 해시로 바꿔 돌린다.
import subprocess, sys, time, re, os, json, hashlib, shutil, tempfile
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tmp = tempfile.mkdtemp(); repo = os.path.join(tmp, "repo")
shutil.copytree(ROOT, repo, ignore=shutil.ignore_patterns(".git", "node_modules"))
html = '<!doctype html><html lang="ko"><head lang="ko"><title>EK</title></head><body><div id="r"></div><script>document.getElementById("r").textContent="role:"+window.EK_PLATFORM_ROLE+" rtc:"+(typeof RTCPeerConnection)</script></body></html>'
digest = hashlib.sha256(html.encode()).hexdigest()
fake = os.path.join(tmp, "pack.json"); json.dump({"schema": "boardarchive-ek-package-v1", "version": "0.8", "gameId": "exploding-kittens", "html": html}, open(fake, "w"))
f = os.path.join(repo, "games/exploding-kittens/ek-package.js"); s = open(f).read(); s = re.sub(r'EXPECTED_HASH="[0-9a-f]{64}"', f'EXPECTED_HASH="{digest}"', s); open(f, "w").write(s)
bad = os.path.join(tmp, "bad.json"); json.dump({"schema": "boardarchive-ek-package-v1", "version": "0.8", "gameId": "exploding-kittens", "html": html + "<!--x-->"}, open(bad, "w"))
PORT = 8181
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=repo, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
res = []; errs = []
def check(name, fn):
    try: fn(); res.append(True); print("✅", name)
    except Exception as e: res.append(False); print("❌", name, "—", repr(e)[:300])
try:
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
        ctx = br.new_context(viewport={"width": 390, "height": 844})
        ctx.route(re.compile(r"https://fonts\..*"), lambda r: r.fulfill(status=200, body="", content_type="text/css"))
        p = ctx.new_page(); p.on("pageerror", lambda e: errs.append(str(e))); p.goto(f"http://localhost:{PORT}/?fast=1"); p.wait_for_selector("#allGrid")
        K = "#allGrid [data-id=exploding-kittens]"
        def open_pkg(page, btn="#btnLegacyEk"):
            page.click(K); page.wait_for_selector(btn); page.click(btn); page.wait_for_selector("#setupHolder section input[type=file]", state="attached")
        idx = json.load(open(os.path.join(ROOT, "games/index.json"))); idx = idx if isinstance(idx, list) else idx["games"]
        if any(g["id"] == "exploding-kittens" and g.get("net") for g in idx):
            # 정식 폭발 고양이가 Wi-Fi를 갖춘 뒤(1.1.0)에는 구형 패키지 버튼이 숨는다 → 숨었는지만 본다
            def hidden():
                p.click(K); p.wait_for_selector("#setup .seat")
                assert p.locator("#btnLegacyEk").count() == 0 and p.locator("#btnLegacyEkJoin").count() == 0, "정식 Wi-Fi가 있으면 구형 패키지 버튼은 숨김"
                assert p.locator("#btnHostNet").count() == 1, "대신 정식 'Wi-Fi 방 만들기'"
            check("정식 폭발 고양이 Wi-Fi가 있으면 구형 패키지 버튼은 숨고 정식 'Wi-Fi 방 만들기'만 보인다", hidden)
            check("화면 오류 없음", lambda: (_ for _ in ()).throw(AssertionError(errs[:3])) if errs else None)
            br.close(); raise SystemExit
        def a():
            assert p.locator("#allGrid [data-id=exploding-kittens-wifi]").count() == 0, "옛 패키지 카드는 없음"
            p.click(K); p.wait_for_selector("#setup .seat")
            assert p.locator("#btnLegacyEk").count() == 1 and p.locator("#btnLegacyEkJoin").count() == 1, "자리 뽑기에 구형 패키지 방 만들기·참가"
        check("폭발 고양이 자리 뽑기 안에 구형 패키지 'Wi-Fi 방 만들기'·'Wi-Fi 방 참가'가 있다", a)
        def b():
            p.click("#btnLegacyEk"); p.wait_for_selector("#setupHolder section input[type=file]", state="attached")
            p.set_input_files("#setupHolder input[type=file]", bad); p.wait_for_function("document.querySelector('#setupHolder small').textContent.includes('다릅니다')", timeout=5000)
            assert p.is_disabled("#setupHolder button:has-text('게임 실행')")
        check("카드를 누르면 패널이 열리고, 내용이 다른 JSON은 거부된다", b)
        def c():
            p.set_input_files("#setupHolder input[type=file]", fake); p.wait_for_function("document.querySelector('#setupHolder small').textContent.includes('저장 완료')", timeout=8000)
        check("정상 패키지는 가져와서 이 기기에 저장된다", c)
        def d():
            p.get_by_text("게임 실행 · 방 만들기").click(); p.wait_for_selector("#ekOverlay iframe")
            fr = [x for x in p.frames if x != p.main_frame][0]; fr.wait_for_selector("#r")
            assert fr.inner_text("#r") == "role:host rtc:function", fr.inner_text("#r")
            assert p.get_attribute("#ekOverlay iframe", "sandbox") == "allow-scripts"
            assert "camera" not in p.get_attribute("#ekOverlay iframe", "allow")   # 카메라·공유는 앱(부모)이 대신 처리
        check("실행하면 sandbox iframe에 방장 역할이 들어가고 WebRTC를 쓸 수 있다(<head lang> 형태도)", d)
        def e():
            p.on("dialog", lambda dlg: dlg.accept()); p.get_by_text("게임 나가기").click(); p.wait_for_timeout(300)
            assert p.locator("#ekOverlay").count() == 0
        check("게임 나가기로 닫힌다", e)
        def g():
            p.reload(); p.wait_for_selector("#allGrid"); open_pkg(p); p.wait_for_function("document.querySelector('#setupHolder small').textContent.includes('저장 완료')", timeout=8000)
        check("새로고침해도 설치가 유지된다", g)
        def h():
            q = ctx.new_page(); q.on("pageerror", lambda e: errs.append(str(e))); q.goto(f"http://localhost:{PORT}/?fast=1"); q.wait_for_selector("#allGrid")
            open_pkg(q, "#btnLegacyEkJoin")
            assert q.get_by_text("게임 실행 · 방 참가").count() == 1, "참가 패널"
            q.set_input_files("#setupHolder input[type=file]", fake); q.wait_for_function("document.querySelector('#setupHolder small').textContent.includes('저장 완료')", timeout=8000)
            q.get_by_text("게임 실행 · 방 참가").click(); q.wait_for_selector("#ekOverlay iframe")
            fr = [x for x in q.frames if x != q.main_frame][0]; fr.wait_for_selector("#r")
            assert fr.inner_text("#r") == "role:guest rtc:function", fr.inner_text("#r")
            assert "참가" in q.inner_text("#ekOverlay"), "막대에 참가 표시"
            q.on("dialog", lambda dlg: dlg.accept()); q.get_by_text("게임 나가기").click(); q.wait_for_timeout(300); q.close()
        check("다른 아카이브는 'Wi-Fi 방 참가'로 같은 패키지를 손님 역할로 연다(리본 대신)", h)
        check("화면 오류 없음", lambda: (_ for _ in ()).throw(AssertionError(errs[:3])) if errs else None)
        br.close()
except SystemExit:
    pass
finally:
    srv.terminate(); shutil.rmtree(tmp, ignore_errors=True)
print(f"폭발 고양이 패키지: {sum(res)}/{len(res)}"); sys.exit(0 if all(res) else 1)
