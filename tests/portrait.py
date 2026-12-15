from playwright.sync_api import sync_playwright
import os

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    p = browser.new_page(viewport=dict(width=360,height=740))
    p.set_default_timeout(6000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('dialog',lambda a:a.accept())
    p.goto(os.getenv('FIT_URL','http://localhost:4173/'))
    def click(label):
        p.get_by_text(label,exact=True).first.click()
        p.wait_for_timeout(150)
    def photo():
        click('Cambia immagine')
        p.set_input_files('#portraitEditor input[type=file]', 'public/weights-512.png')
        p.locator('#portraitEditor canvas').wait_for()
        p.locator('#portraitEditor input[type=range]').first.fill('210')
    click('Altro')
    photo()
    click('Annulla')
    assert not p.locator('body.customPortrait').count()
    photo()
    click('Salva foto')
    p.reload()
    p.wait_for_selector('body.customPortrait')
    click('Altro')
    click('Ripristina immagine originale')
    p.reload()
    p.wait_for_selector('.welcome')
    assert not p.locator('body.customPortrait').count()
    assert not errors,errors
    print('Portrait OK')
