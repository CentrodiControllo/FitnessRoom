from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 769, "height": 853})
    page.set_default_timeout(5000)
    page.goto("http://localhost:4173/")
    assert page.locator("header button").count() == 0
    page.locator("nav button").first.click()
    page.wait_for_function("document.fullscreenElement === document.documentElement")
    page.evaluate("document.exitFullscreen()")
    page.wait_for_function("document.fullscreenElement === null")
    for width in [320, 390, 769, 1153]:
        page.set_viewport_size({"width":width, "height":850})
        page.locator("#status").evaluate("el => el.textContent = 'Sincronizzato · PDF locali'")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.emulate_media(media="screen")
    assert page.request.get("http://localhost:4173/app.webmanifest").json()["display"] == "fullscreen"
    print("OK")
    page.locator("nav button").nth(1).click()
    assert page.evaluate("document.fullscreenElement === null")
    mobile = browser.new_page(has_touch=True, viewport={"width":390, "height":820})
    mobile.set_default_timeout(5000)
    mobile.goto("http://localhost:4173/")
    mobile.locator("nav button").nth(1).tap()
    mobile.wait_for_function("document.fullscreenElement === document.documentElement")
    assert mobile.inner_text("main h1") == "Allenamento"
    mobile.evaluate("document.exitFullscreen()")
    mobile.wait_for_function("document.fullscreenElement === null")
    mobile.locator("nav button").first.tap()
    mobile.wait_for_timeout(250)
    assert mobile.evaluate("document.fullscreenElement === null")
    print("Touch OK")
