from playwright.sync_api import sync_playwright
from pathlib import Path
import base64
import shutil

# İki uygulamayı yan yana klonlayıp Playwright ile çalıştır. Gerçek hesap veya ağ kullanmaz.
root=Path(__file__).resolve().parents[2]
makonu=root.parent/'makonu'
assert (makonu/'index.html').exists(), 'Makonu aynı üst dizinde bulunmalı.'
def route(r):
 u=r.request.url.split('?')[0]
 if u.endswith('/kamera.js'):return r.abort() # Bu akış telefonun kendi kamerasını dener.
 if u.startswith('https://local.test/makoc/') or u.startswith('https://local.test/makonu/'):
  app,file=u.split('/',4)[3:]; file=file or 'index.html'
  dest=(root if app=='makoc' else makonu)/file
  if dest.is_file():return r.fulfill(path=dest)
 return r.abort()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
 ctx=browser.new_context(viewport={'width':390,'height':875},service_workers='block',reduced_motion='reduce')
 ctx.route('**/*',route)
 page=ctx.new_page();errors=[]
 page.on('pageerror',lambda e:(print('ERR',e.stack),errors.append(str(e))))
 page.set_default_timeout(6000)
 ev=page.evaluate
 def click(s):page.locator(s).click()
 try:
  page.goto('https://local.test/makoc/')
  ev("()=>{S.tema='oky';S.mod='l';S.anim='off';applyTheme();render()}")
  page.set_viewport_size({'width':360,'height':830})
  def task(ref):
   ev("""r=>{closeSheet();const it=ITEM[r];const t={id:'t'+r,date:today,cat:it.src.type,refs:[r],title:it.ad,kaynak:it.src.name,ders:it.src.ders,exam:it.src.exam,dk:44,done:false,soru:it.soru};put(t);openDone(t)}""",ref)
  def upload(selector):
   with page.expect_file_chooser() as fc:click(selector)
   fc.value.set_files(root/'icon-512.png')
   page.locator('#qp-preview .cropper-container').wait_for()
  def save():
   click('#qp-save')
   page.wait_for_function("!document.getElementById('qp')||document.querySelector('#qp-error').textContent")
   assert ev("!$('qp')"),ev("$('qp-error').textContent")
  large=base64.b64decode(ev("()=>{const c=document.createElement('canvas');c.width=4032;c.height=3024;return c.toDataURL('image/jpeg').split(',')[1]}"))
  task('tytmat-den-eyb12#0')
  click('#qgrid [data-q="0"]')
  click('#qgrid [data-q="1"]');click('#qgrid [data-q="1"]')
  upload('#qinfo [data-shot="0"]')
  page.select_option('#qp-key','A')
  save()
  def qs():return page.frames[-1].evaluate('db.questions.toArray()')
  assert len(qs())==1
  with page.expect_file_chooser() as fc:click('#qinfo [data-shot="1"]')
  ev("""()=>{window.dispatchEvent(new PopStateEvent('popstate'));$('qp').dispatchEvent(new Event('cancel',{cancelable:true}));}""")
  page.keyboard.press('Enter')
  assert ev("$('qp').open")
  fc.value.set_files({'name':'kamera.jpg','mimeType':'image/jpeg','buffer':large})
  page.locator('#qp-preview .cropper-container').wait_for()
  page.keyboard.press('Escape')
  assert ev("$('qp').open && !$('qp-key').disabled && $('qp-mark').value==='b'")
  page.select_option('#qp-key','E')
  ev("""()=>{window.dispatchEvent(new PopStateEvent('popstate'));document.dispatchEvent(new Event('visibilitychange'))}""")
  assert ev("$('qp').open&&$('qp-key').value==='E'")
  click('#qp-x');click('#qp-keep')
  page.wait_for_function("""async()=>!!(await idbDo('readonly',s=>s.get(JSON.parse(sessionStorage.getItem('mk-question-photo')).token)))""")
  assert ev("document.querySelector('#qp-preview img').naturalWidth<=2200")
  print('camera return pass')
  page.reload()
  page.locator('#qp-preview .cropper-container').wait_for()
  assert ev("$('qp-key').value==='E'&&$('qp-num').value==='2'&&$('qp-mark').value==='b'")
  assert page.locator('#qinfo [data-shot]').count()==2
  save()
  assert len(qs())==2
  assert any(q['answer']=='E' and q['questionNo']==2 and q['tags'][0]=='Boş' for q in qs())
  assert not ev("sessionStorage.getItem('mk-question-photo')")
  print('restore pass')
  assert not errors,errors

  page.wait_for_function("""async()=>!(await idbDo('readonly',s=>s.getAllKeys())).some(k=>k.startsWith('qp-'))""")
  print('PASS')
 finally:browser.close()
