"""Simulate Firebase Auth locally. No credentials or requests to live Firebase."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    p = browser.new_page(service_workers='block')
    p.set_default_timeout(18000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    user = dict(localId='demo',email='demo@example.invalid',emailVerified=True)
    def intercept(route):
        url = route.request.url
        if url.startswith('http://localhost:4173/'):
            return route.continue_()
        if 'accounts:signInWithPassword' in url:
            return route.fulfill(json=dict(**user,idToken='demo',refreshToken='demo',expiresIn='3600'))
        if 'accounts:lookup' in url:
            return route.fulfill(json=dict(users=[user]))
        route.abort()
    p.route('**/*',intercept)
    p.goto('http://localhost:4173/')
    def click(label):
        p.get_by_text(label,exact=True).first.click()
        p.wait_for_timeout(200)
    click('Importa scheda')
    p.fill('#draft','1|Test|1|12 / 10 / 8|60\n2|B|1|10|30\n3|C|1|10|30')
    p.check('#ok')
    click('Conferma e attiva')
    click('Giorno 1')
    click('Serie completata')
    p.evaluate("""async () => {
      const req=indexedDB.open('keyval-store')
      const db=await new Promise(r=>req.onsuccess=()=>r(req.result))
      const tx=db.transaction('keyval','readwrite'), store=tx.objectStore('keyval')
      const q=store.get('fitness-room-local-v1')
      q.onsuccess=()=>store.put({schema:2,rev:1,data:q.result},'fitness-user-demo')
      await new Promise(r=>tx.oncomplete=r)
    }""")
    p.locator('nav button').last.click()
    click('Accedi con Firebase')
    p.fill('input[type=email]', user['email'])
    p.fill('input[type=password]', 'demo-only')
    click('Accedi')
    p.wait_for_selector('.welcome')
    assert 'Solo locale' not in p.inner_text('#status')
    delayed = []
    p.route("**/*accounts:lookup*",lambda route: delayed.append(route))
    p.reload()
    p.get_by_text("Riprova",exact=True).wait_for()
    assert delayed
    p.unroute("**/*accounts:lookup*")
    click("Riprova")
    for route in delayed:
        route.abort()
    p.wait_for_selector('.welcome')
    assert '1 di 3' in p.inner_text('body')
    assert not errors, errors
    click('Continua · Giorno 2')
    assert 'Giorno 2' in p.inner_text('.sessionHead')
    print('Account OK')
