import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    p = browser.new_page(viewport=dict(width=360,height=740))
    p.set_default_timeout(7000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.goto(os.getenv('FIT_URL','http://localhost:4173/'))
    def click(label):
        p.get_by_text(label,exact=True).first.click()
        p.wait_for_timeout(150)
    click('Importa scheda')
    p.fill('#draft','1|Test|1|12 / 10 / 8|60\n2|B|1|10|30\n3|C|1|10|30')
    p.check('#ok')
    click('Conferma e attiva')
    click('Giorno 1')
    click('Serie completata')
    p.reload()
    p.wait_for_timeout(500)
    assert not errors, errors
    click('Continua · Giorno 2')
    assert 'Giorno 2' in p.inner_text('.sessionHead')
    print('OK')
