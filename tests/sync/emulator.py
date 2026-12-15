import uuid, time
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:4217'
url=base+'/FitnessRoom/'
uid='sim'+uuid.uuid4().hex
key='fitness-user-'+uid
def status(p):
 return p.locator('#status').text_content()
def read(p):
 return p.evaluate("""async key=>{
 const req=indexedDB.open('keyval-store');const db=await new Promise(r=>req.onsuccess=()=>r(req.result));const v=db.transaction('keyval').objectStore('keyval').get(key);return new Promise(r=>v.onsuccess=()=>r(v.result))}""",key)
def wait(p,test):
 end=time.time()+16
 while time.time()<end:
  data=read(p)
  if data and test(data.get('data') or {}):return
  time.sleep(0.15)
 raise Exception((status(p),str(data)[:800]))
def sync(p):
 p.locator('#status:has-text("Sincronizzato")').wait_for()
 assert not read(p).get('pending')
def click(p,label):
 p.get_by_text(label,exact=True).first.click()
 time.sleep(.14)
def nav(p,i):
 p.locator("nav button").nth(i).click()
 time.sleep(.15)
def create(p):
 click(p,'Importa scheda')
 p.fill('#draft','1|Test|4|10|60\n2|B|1|10|30\n3|C|1|10|30')
 p.check('#ok')
 click(p,'Conferma e attiva')
 click(p,'Giorno 1')
def push(p,kg):
 p.fill('#kg',str(kg))
 p.fill('#rep','10')
 click(p,'Serie completata')
def openapp(c=None,path=url):
 if not c:
  c=b.new_context()
  c.add_init_script("localStorage.setItem('test-uid','"+uid+"');localStorage.setItem('fitness-account-mode','on')")
 p=c.new_page()
 p.set_default_timeout(16000)
 p.on('dialog',lambda a:(print(a.message),a.accept()))
 p.on('pageerror',lambda e:print('PAGE ERROR',e))

 p.goto(path)
 if path==url:p.wait_for_selector('.welcome')
 return p
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 a=openapp()
 sync(a)
 create(a)
 for i in range(12):
  a.fill('#kg',str(i))
 push(a,20)
 sync(a)
 print('rapid writes OK')
 c=openapp()
 sync(c)
 click(c,'Riprendi allenamento')
 assert '1/4' in c.inner_text('main')
 a.context.set_offline(True)
 a.wait_for_timeout(300)
 push(a,25)
 a.wait_for_selector('#status:has-text("Offline")')
 a.reload()
 click(a,'Riprendi allenamento')
 assert '2/4' in a.inner_text('main')
 nav(c,2)
 click(c,'Inserisci dieta')
 click(c,'Esempio fittizio')
 c.check('#ok')
 click(c,'Conferma e attiva')
 click(c,'Settimana')
 c.fill('#planName','Settimana test')
 click(c,'Genera settimana')
 nav(c,3)
 c.fill('[name="Peso (kg)"]','70')
 click(c,'Salva check')
 sync(c)
 a.context.set_offline(False)
 wait(a,lambda d:len(d['checks'])==1)
 sync(a)
 assert read(a)['data']['menuName']=='Settimana test'
 assert len(read(a)['data']['menu'])>0
 wait(c,lambda d:len(d['session']['log'])==2)
 print('offline/reload/2 devices OK')
 nav(c,1)
 a.context.set_offline(True)
 a.wait_for_timeout(300)
 push(a,30)
 push(c,30)
 sync(c)
 a.context.set_offline(False)
 sync(a)
 assert len(read(a)['data']['session']['log'])==3
 assert 'conflict' not in read(a)
 print('dedup OK')
 hub=openapp(a.context,base+'/ControlRoom/')
 hub.locator('.app-tab--fitness').first.click()
 hub.wait_for_selector('iframe')
 f=hub.locator('iframe').element_handle().content_frame()
 click(f,'Riprendi allenamento')
 assert '3/4' in f.inner_text('main')
 a.fill('#memo','note locali')
 nav(f,4)
 f.fill('#nickname','Demo')
 click(f,'Salva nome')
 wait(a,lambda d:d.get('nickname')=='Demo' and d['session']['items'][0]['memo']=='note locali')
 assert a.input_value('#memo')=='note locali'
 sync(f)
 push(a,35)
 sync(a)
 wait(c,lambda d:len(d['history'])==1)
 assert [x['kg'] for x in read(c)['data']['history'][0]['log']]==[20,25,30,35]
 print('ControlRoom + app OK')
 nav(a,1)
 click(a,'Giorno 1')
 sync(a)
 wait(c,lambda d:'session'in d)
 nav(c,1)
 a.context.set_offline(True)
 a.wait_for_timeout(300)
 push(a,15)
 push(c,40)
 sync(c)
 a.context.set_offline(False)
 a.wait_for_selector('#status:has-text("Conflitto")')
 assert read(a)['data']['session']['log'][0]['kg']==15
 assert read(c)['data']['session']['log'][0]['kg']==40
 print('unsafe conflict protected')
 nav(a,4)
 click(a,'Carica versione del server')
 a.wait_for_selector('.welcome')
 assert read(a)['data']['session']['log'][0]['kg']==40
 print('manual recovery OK')
 # New account, two browser contexts. Round trip a PDF-backed plan.
 uid='pdf'+uuid.uuid4().hex
 key='fitness-user-'+uid
 l=openapp()
 page=b.new_page()
 page.set_content('<p>1|Test|2|10|60</p><p>2|B|1|10|30</p><p>3|C|1|10|30</p>')
 pdf=page.pdf()
 click(l,'Importa scheda')
 l.set_input_files('#file',dict(name='test.pdf',mimeType='application/pdf',buffer=pdf))
 l.wait_for_selector('canvas')
 l.check('#ok')
 click(l,'Conferma e attiva')
 sync(l)
 assert read(l)['data']['plans'][0][0]['pdf'].startswith('data:application/pdf')
 r=openapp()
 sync(r)
 assert not read(r)['data']['plans'][0][0]['pdf']
 nav(r,4)
 r.fill('#nickname','Secondo')
 click(r,'Salva nome')
 sync(r)
 wait(l,lambda d:d.get('nickname')=='Secondo')
 assert read(l)['data']['plans'][0][0]['pdf'].startswith('data:application/pdf')
 print('PDF local only OK')
 # Simulate the record shape used by the old client.
 l.evaluate('''async key=>{
   const req=indexedDB.open("keyval-store");
   const db=await new Promise(r=>req.onsuccess=()=>r(req.result));
   const tx=db.transaction("keyval","readwrite");
   const store=tx.objectStore("keyval"), req2=store.get(key);
   req2.onsuccess=()=>{const v=req2.result; delete v.schema;store.put(v,key)};
   await new Promise(r=>tx.oncomplete=r);
 }''',key)
 l.reload()
 l.wait_for_selector('.welcome')
 key+='-before-sync-v2'
 assert read(l)['data']['nickname']=='Secondo'
 print('prior backup OK')
 # Competing editors on one device must retain both copies offline.
 uid='tabs'+uuid.uuid4().hex
 key='fitness-user-'+uid
 one=openapp()
 create(one)
 sync(one)
 two=openapp(one.context)
 click(two,'Riprendi allenamento')
 one.context.set_offline(True)
 one.focus('#kg')
 two.focus('#kg')
 one.fill('#kg','17')
 two.fill('#kg','18')
 two.wait_for_selector('#status:has-text("Conflitto")')
 saved=read(two)
 assert saved['alternatives'][0]['session']['items'][0]['kg']==17
 assert saved['data']['session']['items'][0]['kg']==18
 nav(two,4)
 click(two,'Mantieni copia locale')
 one.context.set_offline(False)
 sync(two)
 third=openapp()
 assert read(third)['data']['session']['items'][0]['kg']==18
 print('two offline tabs protected OK')
