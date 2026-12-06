from pathlib import Path
from playwright.sync_api import sync_playwright
url=(Path(__file__).resolve().parents[1]/"sealed-preview-02/index.html").as_uri()
with sync_playwright() as p:
    browser=p.chromium.launch()
    for width,height in [(390,844),(1440,900)]:
        page=browser.new_page(viewport={"width":width,"height":height},is_mobile=width<500,has_touch=width<500)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("dialog",lambda d:d.accept())
        page.goto(url)
        page.get_by_role("button",name="조사 시작").click()
        def draw(n):
            page.locator("#number").fill(str(n))
            page.locator("#draw").click()
        def click(name):
            page.get_by_role("button",name=name,exact=True).click()
        def back():
            page.locator("#dock button").filter(has_text="장소").click()
            page.locator('button[data-act="view"][data-id="1"]').click()
        def use(n):
            click("물건 사용")
            page.locator(f'button[data-act="item"][data-id="{n}"]').click()
        draw(68)
        assert "30초" in page.locator("#msg").inner_text()
        draw(17);draw(29);draw(35);draw(56);back()
        draw(11);use(29);draw(73);draw(58)
        click("외부 통화 수신");click("근거 요구")
        click("현재 장소");draw(87)
        click("카드 작업대")
        page.locator("#a").select_option("73")
        page.locator("#b").select_option("58")
        page.locator("#offset").fill("0")
        click("두 기록 대조")
        assert "일치" in page.locator("#compareMsg").inner_text()
        click("닫기")
        draw(42);draw(52);draw(39);use(52);draw(68)
        draw(26);draw(64);click("통화 연결");draw(81);draw(46)
        page.locator('#unlock input').fill("233")
        page.locator('#unlock button').click()
        click("현재 장소");draw(92);draw(46);click("대피 인원 유도")
        click("현재 장소");draw(94)
        page.reload()
        assert "대피 인원 확인" in page.locator("#maincard").inner_text()
        back();draw(97);click("최종 보고서 작성")
        for name,value in [("people","occupied"),("cause","forged"),("route","north")]:
            page.locator(f'select[name="{name}"]').select_option(value)
        for n in [56,58,73,81,92]:
            page.locator(f'input[name="ev"][value="{n}"]').check()
        click("긴급 보고 송출")
        assert "긴급 방송" in page.locator("#maincard").inner_text()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not errors,errors
        page.close()
        print(f"{width}x{height}: complete ending, persistence, UI, no JS errors")
    browser.close()
