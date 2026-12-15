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
 p.context.grant_permissions(['notifications'],origin='http://localhost:4173')
 p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
 p.evaluate("""()=>{
    const now=Date.now;
    window.offset=0;
    Date.now=()=>now()+offset;
    window.alerts=[];
    const show=ServiceWorkerRegistration.prototype.showNotification;
    ServiceWorkerRegistration.prototype.showNotification=function(title,options){
      alerts.push(options);
      return show.call(this,title,options);
    }
 }""")
 def advance(seconds):
  p.evaluate('seconds=>window.offset+=seconds*1000',seconds)
  p.wait_for_timeout(650)
 click('Attiva avviso recupero')
 assert 'Notifiche consentite' in p.inner_text('.restAlert')
 p.click('#restCustomize')
 p.fill('#messageEditor input','Forza, ancora una serie!')
 click('Anteprima')
 assert 'Forza, ancora una serie!' in p.inner_text('#restNotice')
 click('Salva messaggio')
 assert not p.locator('#restNotice').count()
 click('Serie completata')
 advance(10)
 click('Pausa')
 advance(65)
 assert not p.evaluate('alerts.length')
 click('+15 s')
 click('Riprendi')
 advance(55)
 assert not p.evaluate('alerts.length')
 advance(11)
 assert p.evaluate('alerts.length')==1
 assert 'Forza, ancora una serie!' in p.inner_text('#restNotice')
 assert 'Forza' not in p.evaluate('alerts[0].body')
 assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
 p.click('#restNotice button')
 assert not p.locator('#restNotice').count()
 assert p.inner_text('#timer')=='Recupero finito'
 advance(2)
 assert p.evaluate('alerts.length')==1
 click('Serie completata')
 click('Annulla ultima serie')
 advance(61)
 assert p.evaluate('alerts.length')==1
 click('Serie completata')
 nav(0)
 advance(61)
 assert p.evaluate('alerts.length')==2
 click('Riprendi allenamento')
 click('Avviso recupero attivo')
 click('+15 s')
 advance(16)
 assert p.evaluate('alerts.length')==2
 print('OK')
 click('Attiva avviso recupero')
 p.click('#restCustomize')
 assert not p.is_checked('#phoneText')
 p.check('#phoneText')
 click('Salva messaggio')
 p.click('#restCustomize')
 assert p.is_checked('#phoneText')
 click('Annulla')
 click('+15 s')
 p.evaluate("""()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});
 document.dispatchEvent(new Event('visibilitychange'));}""")
 advance(16)
 assert p.evaluate('alerts.length')==3
 assert p.evaluate('alerts[2].body')=='Forza, ancora una serie!'
 assert p.evaluate('alerts[2].renotify && !alerts[2].silent')
 assert not p.locator('#restNotice').count()
 p.evaluate("""()=>{delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'))}""")
 advance(2)
 assert p.evaluate('alerts.length')==3
 p.click('#restCustomize')
 p.uncheck('#phoneText')
 click('Salva messaggio')
 click('+15 s')
 advance(16)
 assert 'Forza' not in p.evaluate('alerts[3].body')
 print('Background OK')
