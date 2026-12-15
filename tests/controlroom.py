from playwright.sync_api import sync_playwright

url = "https://centrodicontrollo.github.io/ControlRoom/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    page = browser.new_page()
    page.set_default_timeout(4000)
    page.route(url, lambda route: route.fulfill(body="ControlRoom", content_type="text/html"))
    page.goto("http://localhost:4173/")
    page.wait_for_selector("nav button")
    link = page.get_by_role("link", name="ControlRoom", exact=True)
    assert link.locator("svg rect").count() == 4
    for width in [320, 360, 390, 768, 1280]:
        page.set_viewport_size({"width":width, "height":820})
        brand = page.locator("header strong").bounding_box()
        button = link.bounding_box()
        assert button["height"] >= 44 and button["x"] + button["width"] <= width
        assert brand["x"] + brand["width"] <= button["x"], (width, brand, button)
        assert abs(brand["y"] - button["y"]) < 20
    link.focus()
    page.keyboard.press("Enter")
    page.wait_for_url(url)
    assert len(page.context.pages) == 1
    print("OK")
