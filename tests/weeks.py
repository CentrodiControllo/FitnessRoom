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
 plan('1|Test|3|12 / 10 / 8|60\n2|B|1|10|30\n3|C|3|11 / 9 / 7|60')
 p.check('#trial')
 p.click('.weekPicker summary')
 start=p.evaluate("""()=>{const t=new Date(); t.setDate(t.getDate()-21); return t.toLocaleDateString('sv-SE')}""")
 p.fill('#trainingStart',start)
 assert p.input_value('#trainingWeek')=='4'
 p.select_option('#trainingWeek','8')
 assert not p.is_checked('#autoWeek')
 assert p.is_checked('#trial')
 click('Giorno 1')
 assert p.get_attribute('#rep','placeholder')=='8'
 p.locator('.progression button').first.click()
 p.fill('#rep','12')
 click('Serie completata')
 p.locator('.progression button').nth(1).click()
 p.wait_for_timeout(200)
 p.reload()
 click('Riprendi allenamento')
 assert p.get_attribute('#rep','placeholder')=='10'
 assert 'obiettivo 12' in p.inner_text('main')
 assert p.evaluate('document.documentElement.scrollWidth')<=320
 click('Interrompi')
 assert p.input_value('#trainingWeek')=='8'
 p.click('.weekPicker summary')
 p.check('#autoWeek')
 assert p.input_value('#trainingWeek')=='4'
 click('Giorno 3')
 assert p.get_attribute('#rep','placeholder')=='9'
 print('OK')
