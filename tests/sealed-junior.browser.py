from pathlib import Path
import http.server, threading
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**k): super().__init__(*a,directory=str(root),**k)
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/games/sealed/junior/"
try:
    with sync_playwright() as p:
        browser=p.chromium.launch()
        for width,height in [(384,832),(390,700),(800,1280),(1440,900)]:
            page=browser.new_page(viewport={"width":width,"height":height},is_mobile=width<500,has_touch=width<500)
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.on("dialog",lambda d:d.accept())
            page.goto(url)
            def click(n): page.get_by_role("button",name=n,exact=True).click()
            def draw(n):
                page.locator("#number").fill(str(n))
                page.locator("#drawform button").click()
            def card(n): assert n in page.locator("#maincard h2").inner_text()
            def choose(act,n): page.locator(f'button[data-act="{act}"][data-id="{n}"]').click()
            def use(n): click("물건 사용하기");choose("useitem",n)
            def show(n): click("찾은 단서 보여 주기");choose("showcard",n)
            def code(symbols):
                click("모양 버튼 누르기")
                for x in symbols: click(x)
                click("열어 보기")
            def fit():
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                assert page.evaluate("document.documentElement.scrollHeight <= innerHeight+1")
            click("조사 시작");fit()
            draw(6);assert "단서가 없어" in page.locator("#message").inner_text()
            draw(7);draw(8);draw(10);draw(11);draw(3);draw(12)
            code(["별","네모","세모"]);card("깃발 순서가 달라!")
            click("보관함 다시 열기");code(["세모","동그라미","별"]);card("열린 준비실 보관함")
            draw(14);draw(15);draw(1);draw(31);show(15);card("보리의 오해가 풀렸어")
            draw(4);draw(16);draw(17);draw(18);draw(1);draw(5);draw(19);use(14);card("고친 수레")
            draw(21);use(18);card("수리한 별등");fit()
            draw(23);draw(25);draw(24);code(["나무","꽃","별"]);card("탑으로 이어지지 않는 길")
            click("탑 문 다시 열기");code(["나무","연못","별"]);card("별빛 탑")
            draw(28);click("종 울리기");assert "아직 별등" in page.locator("#message").inner_text()
            draw(26);use(22);card("켜진 별등");draw(28);click("종 울리기");card("울려 퍼진 종소리")
            page.reload();card("울려 퍼진 종소리")
            draw(1);draw(31);show(29);card("축제 출발 준비 완료")
            click("축제 시작!");assert "모두 함께 별빛 축제!" in page.locator("#maincard h1").inner_text()
            fit();assert not errors,errors
            page.close()
            print(f"{width}x{height}: full investigation and ending")
        browser.close()
finally: server.shutdown()
