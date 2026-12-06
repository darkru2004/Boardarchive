import os
from playwright.sync_api import sync_playwright
base=os.environ.get("CARCASSONNE_LAB_URL","http://127.0.0.1:8765/prototypes/carcassonne/index.html").rsplit("/",1)[0]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":390,"height":844})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(base+"/native-lab.html?count=2")
    page.get_by_role("button",name="게임 시작").wait_for()
    page.locator("#over").get_by_label("수도원장 확장").check()
    page.get_by_role("button",name="게임 시작").click()
    page.get_by_role("button",name="배치 가능 방향").click()
    page.locator(".target").first.click()
    page.get_by_role("button",name="미플 생략").click()
    page.get_by_role("button",name="배치 가능 방향").wait_for()
    saved=page.evaluate("ccLab.saved()")
    assert saved["abbot"] and saved["turn"]>=2
    page.evaluate("ccLab.start(2,true)")
    assert page.evaluate("ccLab.saved()")==saved
    assert page.locator(".cell").count()==len(saved["board"])
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight")
    assert page.locator(".stage").bounding_box()["height"]>300
    page.goto(base+"/native-lab.html?count=1")
    page.get_by_role("button",name="배치 가능 방향").wait_for()
    for _ in range(400):
        s=page.evaluate("ccLab.saved()")
        if s["phase"]=="over":break
        if s["phase"]=="place":
            page.get_by_role("button",name="배치 가능 방향").click()
            page.locator(".target").first.click()
        else:
            page.locator("#actions button").first.click()
    else:raise AssertionError("solo failed to end")
    page.get_by_role("button",name="결과 보기").click()
    result=page.evaluate("ccLab.final()")
    assert result["ranking"][0]["score"]==min(s["scores"])
    assert result["detail"]["mode"]=="solo"
    assert not errors,errors
    page.screenshot(path="carcassonne-native-solo.png")
    print("PASS native module: setup, abbot option, placement, autosave/resume, solo full completion and result")
    page.goto(base+"/native-lab.html?count=2")
    page.get_by_label("전령 확장").check()
    assert page.get_by_text("대형 미플만 (확장 1 일부)",exact=True).count()==0
    page.get_by_role("button",name="게임 시작").click()
    state=page.evaluate("ccLab.saved()")
    assert len(state['messages']['stack'])==8 and 'largeMeeples' not in state
    assert page.locator('.seat').count()==2
    assert not errors,errors
    print('PASS Messages setup and excluded partial expansion')
    browser.close()
