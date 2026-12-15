import os
from playwright.sync_api import sync_playwright

url = os.getenv("FIT_URL", "http://localhost:4173/")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    for touch in [False, True]:
        page = browser.new_page(has_touch=touch, viewport={"width":390, "height":820})
        page.add_init_script("""
          window.fullscreenRequests = 0;
          Element.prototype.requestFullscreen = async () => { window.fullscreenRequests++ };
        """)
        page.goto(url)
        page.wait_for_selector("nav button")
        assert page.locator("header button").count() == 0
        assert page.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json()).then(m=>m.display)") == "standalone"
        for index,title in [(2,"Alimentazione"),(1,"Allenamento"),(0,None)]:
            button = page.locator("nav button").nth(index)
            button.tap() if touch else button.click()
            page.wait_for_selector("main h1:text-is('" + title + "')" if title else ".welcome")
            assert page.evaluate("window.fullscreenRequests === 0 && !document.fullscreenElement")
        for width in [320, 390, 769, 1153]:
            page.set_viewport_size({"width":width, "height":850})
            page.locator("#status").evaluate("el => el.textContent = 'Sincronizzato · PDF locali'")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        print("Touch OK" if touch else "Mouse OK")
