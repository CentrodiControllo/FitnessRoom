"""Generate example workout PDFs locally and exercise the weekly goal on mobile."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    p = browser.new_page(viewport=dict(width=320,height=700))
    generator = browser.new_page()
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(10000)
    p.goto(os.getenv('FIT_URL','http://localhost:4173/'))
    def click(label):
        p.get_by_text(label,exact=True).first.click()
        p.wait_for_timeout(150)
    assert not p.locator('.day button',has_text='Giorno').count()
    for n in (1,2,4,5,7):
        generator.set_content(''.join(f"""
        <section style="break-before:page;padding-top:45px">
          <div>Giorno {i}</div>
          <div style="display:grid;grid-template-columns:180px 130px 100px 100px;margin-top:24px;row-gap:20px">
            <span>Esercizio</span><span>Set x Rip</span><span>Rec</span><span>Note</span>
            <span>Squat</span><span>1x8</span><span>45s</span>
          </div>
        </section>""" for i in range(1,n+1)))
        if n==1:
            click("Importa scheda")
        else:
            click("Altro")
            click("Scheda allenamento")
        p.set_input_files('#file',dict(name='test.pdf',mimeType='application/pdf',buffer=generator.pdf()))
        p.wait_for_selector('#workout-summary b')
        assert p.locator('#workout-summary summary').count()==n
        p.check('#ok')
        click('Conferma e attiva')
        click('Home')
        assert p.locator('.day button').count()==n
        assert f'0 di {n}' in p.inner_text('body')
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        click(f'Giorno {n}')
        click('Serie completata')
        p.reload()
        p.wait_for_selector('.welcome')
        assert f'1 di {n}' in p.inner_text('body')
        assert ('Continua · Giorno 1' in p.inner_text('body')) == (n > 1)
    click('Gestisci allenamenti')
    assert p.locator('.historyEntry').count()==5
    assert not errors,errors
    print('PDF and history OK')
