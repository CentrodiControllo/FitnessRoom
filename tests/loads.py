from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=320,height=700))
 p.set_default_timeout(3000)
 p.on('pageerror',lambda e: print(e))
 p.on('dialog',lambda a:(print(a.message),a.accept()))
 p.goto('http://localhost:4173')
 def click(s):
  p.get_by_text(s,exact=True).first.click()
  p.wait_for_timeout(120)
 def nav(i):
  p.locator('nav button').nth(i).click()
  p.wait_for_timeout(100)
 def plan(s):
  p.fill('#draft',s)
  p.check('#ok')
  click('Conferma e attiva')
 click('Importa scheda')
 plan('1|Panca|3|10|60\n2|Panca|1|8|30\n3|C|1|10|30')
 click('Giorno 1')
 for value in ['40','42.5','45']:
  p.fill('#kg',value)
  p.fill('#rep','10')
  click('Serie completata')
 assert p.is_visible('.workoutRecap')
 click('Giorno 2')
 assert p.input_value('#kg')=='0'
 p.fill('#kg','70')
 click('Serie completata')
 click('Giorno 1')
 assert p.input_value('#kg')=='40'
 click('+')
 assert p.inner_text('#draftDelta')=='+2,5'
 click('Serie completata')
 assert p.input_value('#kg')=='42.5'
 p.fill('#kg','40')
 assert p.inner_text('#draftDelta')=='-2,5'
 click('Serie completata')
 assert p.input_value('#kg')=='45'
 click('Annulla ultima serie')
 assert p.input_value('#kg')=='40'
 click('Serie completata')
 p.reload()
 click('Riprendi allenamento')
 assert p.input_value('#kg')=='45'
 assert p.evaluate('document.documentElement.scrollWidth')<=320
 p.locator('.loads').evaluate("el=>el.scrollIntoView({block:'start'})")
 click('Andamento · carico massimo')
 assert p.locator('.loadChart progress').count()==1
 click('Serie completata')
 assert 'aumentato in 1 serie, invariato in 1, ridotto in 1' in p.inner_text('.workoutRecap')
 nav(1)
 click('Vedi esercizi e carichi')
 assert '+2,5' in p.locator('.historyEntry .loads').first.inner_text()
 print('OK')
