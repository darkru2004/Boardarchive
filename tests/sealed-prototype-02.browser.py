from pathlib import Path
from playwright.sync_api import sync_playwright
url=(Path(__file__).resolve().parents[1]/"games/sealed/scenarios/2317/index.html").as_uri()
with sync_playwright() as p:
    browser=p.chromium.launch()
    for width,height in [(390,844),(1440,900)]:
        page=browser.new_page(viewport={"width":width,"height":height},is_mobile=width<500,has_touch=width<500)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("dialog",lambda d:d.accept())
        page.goto(url)
        def click(name):
            page.get_by_role("button",name=name,exact=True).click()
        def draw(n):
            page.locator("#number").fill(str(n))
            page.locator("#draw").click()
        def use(n):
            click("물건 사용")
            page.locator(f'button[data-act="item"][data-id="{n}"]').click()
        def send(n):
            click("증거 제시 및 전송")
            page.locator(f'button[data-act="sendcard"][data-id="{n}"]').click()
        def card(title):
            assert title in page.locator("#maincard").inner_text()
        click("조사 시작")
        draw(17)
        assert "30초" in page.locator("#msg").inner_text()
        draw(3);draw(7);draw(8);draw(9);draw(32);draw(33)
        click("외부 통화 수신");click("근거 요구")
        draw(1);draw(5);use(9);card("카세트가 삽입된 콘솔")
        draw(27);draw(28);click("카드 작업대")
        page.locator("#a").select_option("27")
        page.locator("#b").select_option("28")
        page.locator("#offset").fill("0")
        click("두 기록 대조");card("녹음 도용 입증 기록")
        draw(4);draw(11);draw(12);click("비상 봉인 열기");card("열린 비상 공구함")
        draw(13);draw(38);draw(14);use(13);card("복구된 중계기")
        draw(16)
        page.locator('#unlock input').fill("472")
        page.locator('#unlock button').click()
        card("지하 대피실 앞")
        draw(18);click("통화 연결");draw(20)
        draw(21);use(38);card("열린 수동 격벽")
        draw(23);draw(24);click("북쪽으로 유도");card("대피 완료 기록")
        page.reload();card("대피 완료 기록")
        draw(1);draw(6);send(25);card("구조 신고 접수증")
        draw(6);send(29);card("조사 자료 접수증")
        draw(6);click("현장 대응 종료");card("긴급 방송")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not errors,errors
        page.close()
        print(f"{width}x{height}: causal path, replacement, persistence, action-based ending")
    browser.close()
