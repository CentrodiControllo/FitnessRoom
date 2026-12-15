from playwright.sync_api import sync_playwright
import os

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page()
    page.set_default_timeout(10000)
    page.on('pageerror', lambda e: print(e))
    page.goto(os.getenv('FIT_URL','http://localhost:4173/'))
    page.locator('nav button').last.click()
    page.fill('#nickname','Test locale')
    page.get_by_text('Salva nome',exact=True).click()
    page.wait_for_timeout(300)
    page.get_by_text('Accedi con Firebase',exact=True).click()
    page.wait_for_selector('input[type=password]')
    page.get_by_text('Torna ai dati locali',exact=True).click()
    page.wait_for_selector('.welcome')
    assert 'Test locale' in page.inner_text('.welcome')
    print("OK")
    page.locator('.import button').first.click()
    page.wait_for_selector('input[type=password]')
    page.reload()
    page.wait_for_selector('input[type=password]')
    print("Accesso dalla Home OK")
