from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 769, "height": 853})
    page.set_default_timeout(5000)
    page.goto("http://localhost:4173/")
    page.get_by_role("button", name="Schermo intero").click()
    page.wait_for_function("document.fullscreenElement === document.documentElement")
    page.get_by_role("button", name="Riduci").click()
    page.wait_for_function("document.fullscreenElement === null")
    for width in [320, 390, 769, 1153]:
        page.set_viewport_size({"width":width, "height":850})
        page.locator("#status").evaluate("el => el.textContent = 'Sincronizzato · PDF locali'")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.emulate_media(media="screen")
    assert page.request.get("http://localhost:4173/app.webmanifest").json()["display"] == "fullscreen"
    print("OK")
