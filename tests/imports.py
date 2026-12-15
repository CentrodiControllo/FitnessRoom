from playwright.sync_api import sync_playwright
import os

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    p = browser.new_page(viewport=dict(width=360,height=800))
    p.set_default_timeout(12000)
    p.set_content('<p>Documento di prova</p>')
    pdf = p.pdf()
    dialogs=[]
    p.on('dialog',lambda a:(dialogs.append(a.message),a.accept()))
    for label in ('Dieta','Scheda di allenamento'):
        p.goto(os.getenv('FIT_URL','http://localhost:4173/'))
        p.set_input_files('#bundle',dict(name='test.pdf',mimeType='application/pdf',buffer=pdf))
        p.get_by_text(label,exact=True).click()
        p.wait_for_selector('canvas')
        assert 'Documento di prova' in p.input_value('#draft')
        assert ('Dieta' if label=='Dieta' else 'Allenamento') in p.inner_text('main h2')
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not dialogs,dialogs
    print('OK')
