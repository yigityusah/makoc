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
  # Soru kutuları PDF yüklenmemiş cihazlarda da çalışır.
  refs=['aytmat-or27#0','aytmat-or27#1']
  ev("""refs=>{const it=ITEM[refs[0]];const t={id:'grid',date:today,cat:'sb',refs,title:'İki test',ders:it.src.ders,exam:it.src.exam,dk:30,done:false,soru:27};put(t);openDone(t)}""",refs)
  cells=page.locator('#dybox .qn')
  assert cells.count()==13 and cells.first.is_visible()
  one='#dybox [data-n="0"]'
  click(one);assert page.locator('#sy').input_value()=='1'
  click(one);assert page.locator('#sy').input_value()=='0'
  click(one);assert page.locator('#sd').input_value()=='13'
  click(one);click('#dybox [data-n="1"]');click('#dybox [data-n="1"]')
  assert page.locator('#sd').input_value()=='11'
  click('#dynext')
  assert cells.count()==14
  click('.bk-full')
  click('#dsave')
  assert ev("T.grid.dy")=={'d':25,'y':1,'b':1}
  ev("openDone(T.grid)")
  assert page.locator('#dybox .qn.y').count()==1 and page.locator('#dybox .qn.b').count()==1
  click('#dym [data-m="top"]')
  assert cells.count()==27
  assert page.locator('#sd').input_value()=='25'
  click('#dybox .qgrid:last-child [data-n="1"] >> nth=0')
  click('#dym [data-m="tek"]')
  assert page.locator('#sd').input_value()=='12'
  ev("closeSheet();localStorage.removeItem('mk-dym')")
  # Sadece test için yapay kitap. Gerçek kitap ve hesap bilgileri kullanılmaz.
  import json, hashlib
  image=(root/'icon-192.png').read_bytes()
  info=dict(id='tytmat-den-mert-prob',hash=hashlib.sha256(image).hexdigest(),
            layout=[0,110,80,910,500,45,955,0],lengths=[len(image)],
            cuts={'0':[[1,0,0,500,500],[1,500,0,1000,500]]})
  header=json.dumps(info).encode()
  data=b'MKBOOK01'+('%08d'%len(header)).encode()+header+image
  # Drive erişimini yapay bir Google yanıtıyla dene. Kitap indirme yarıda kalırsa
  # tamamlanan paketin yeniden indirilmemesi gerekir.
  page.goto("https://local.test/makoc/?kitaplik=1")
  page.locator('#bk-drive').wait_for()
  assert 'henüz kitap yok' in page.locator('#bk-summary').inner_text()
  ev("""payload=>{
   window.FB=async()=>({auth:{},user:{providerData:[{providerId:'google.com'}]},A:{
     GoogleAuthProvider:class{addScope(){}static credentialFromResult(){return {accessToken:'test'}}},
     reauthenticateWithPopup:async()=>({})
   }});
   const real=window.fetch;window.calls=0;
   window.fetch=async(url,...rest)=>{
     if(!String(url).startsWith('https://www.googleapis.com/drive/v3/files'))return real(url,...rest);
     const u=new URL(url);
     if(u.searchParams.has('q'))return Response.json({files:u.searchParams.get('q').includes('in parents')?
       [{name:'Makoc-01.mkb',id:'data',version:2,size:payload.length},{name:'other.pdf',id:'skip'}]:[{id:'folder'}]});
     if(!u.pathname.endsWith('/data'))throw Error('Beklenmeyen dosya');
     calls++;return new Response(new Uint8Array(payload));
   }
  }""",list(data))
  for count in (1,0):
   click('#bk-drive')
   page.wait_for_function("!document.querySelector('#bk-pick').disabled")
   assert page.locator('#bk-list .bk-entry').count()==1
   assert page.locator('#bk-state').inner_text().startswith(str(count)),page.locator('#bk-state').inner_text()
   assert ev("calls")==1
  page.set_input_files('#bk-file',dict(name='test.mkb',mimeType='application/octet-stream',buffer=data))
  page.wait_for_function("!document.querySelector('#bk-pick').disabled")
  assert page.locator('#bk-state').inner_text().startswith('0')
  task('tytmat-den-mert-prob#0')
  click('[data-q="0"]');click('[data-q="1"]');click('[data-q="1"]');click('#dsave')
  page.wait_for_function('document.querySelectorAll(".bk-img canvas").length===2')
  assert ev("document.querySelector('.bk-img canvas').width")==96
  click('.bk-main>button')
  page.wait_for_function('!document.querySelector(".bk-modal")',timeout=18000)
  frame=page.frames[-1]
  questions=frame.evaluate('db.questions.toArray()')
  assert len(questions)==2
  q=next(x for x in questions if x['questionNo']==1)
  assert q['origin']['total']==12 and q['origin']['test']=='Deneme 1'
  assert frame.evaluate("q=>{delete q.origin;return sourceFacts(q).total}",q)==12
  ev("id=>Makonu.open('/tekrar',id)",q['id'])
  summary=frame.locator('.review .loc summary').first
  summary.wait_for()
  assert not frame.locator('.loc-body').is_visible()
  summary.click()
  frame.locator('.loc dl').wait_for()
  panel=frame.locator('.loc-body').inner_text()
  assert 'Deneme 1' in panel and 'Toplam 12' in panel and '1. soru' in panel
  assert frame.evaluate("document.body.scrollWidth<=window.innerWidth")
  frame.get_by_text('Bilmiyorum, çözümü gör',exact=True).click()
  frame.locator('.verdict.bad').wait_for()
  assert 'Doğru cevap B' in frame.locator('.verdict').inner_text()
  frame.get_by_text('Sonucu gör',exact=True).click()
  frame.locator('.done-hero').wait_for()
  assert not errors
  print('Kitaplık, mükerrer koruması ve iki soru aktarımı tamam.')
 finally:browser.close()
