import json,sys,os
fb=sys.argv[1] if len(sys.argv)>1 else None
cal=open('cal.html').read().replace('/*DEN_TOPICS*/',open('den-topics.js').read())
cal=cal.replace('/*COACH*/',open('coach.js').read()).replace('/*COACH_CSS*/',open('coach.css').read()+'\n'+open('bugun.css').read()+'\n'+open('kitaplik.css').read())
cal=cal.replace('/*WEEKLY*/',open('weekly.js').read()).replace('/*BUGUN*/',open('bugun.js').read()+'\n'+open('kitaplik.js').read()).replace('/*MAKRONO*/',open('makrono.js').read())
past=open('agirlik/past.json').read().replace('<',r'\u003c')
lab=open('yks.js').read().replace('/*PAST_YKS*/null',past)
cal=cal.replace('/*YKS_LAB*/',lab).replace('/*YKS_CSS*/',open('yks.css').read())
cal=cal.replace('/*VISUALS*/',open('visuals.js').read()).replace('/*VISUALS_CSS*/',open('visuals.css').read())
cal=cal.replace('/*MAKONU*/',open('makonu.js').read())
cal=cal.replace('/*PHOTO*/',open('photo.js').read()+'\n'+open('vendor/sha256.min.js').read()+'\n'+open('physics.js').read()+'\n'+open('books.js').read()).replace('/*PHOTO_CSS*/',open('photo.css').read()+'\n'+open('books.css').read())
modules=['simulate.js','mastery-map.js','practice.js','week-engine.js','week-review.js','plan-insights.js','week-close.js','week-drafts.js','roadmap.js','rescue.js','topic-pool.js','mentor.js']
cal=cal.replace('/*MK_MODULES*/','\n'.join(open(m).read() for m in modules)).replace('/*MK_CSS*/',open('mentor.css').read()+'\n'+open('week-desk.css').read())
data=open('sources_all.json').read().replace('<','\\u003c')
cal=cal.replace('/*DATA*/',data).replace('<meta name="claude:viewport-fit-sides" content="cover">\n','')
i=cal.index('</style>')+len('</style>')
head,body=cal[:i],cal[i:]
head+='<style id="modern-layout">'+open('layout.css').read()+'</style>'
shim=open('shim.js').read().replace('/*METER*/',open('meter.js').read())
if fb: shim=shim.replace('/*FBCFG*/null',json.dumps(json.load(open(fb))))
base="""<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#000000"><meta name="apple-mobile-web-app-title" content="Makoç"><meta name="application-name" content="Makoç"><link rel="manifest" href="manifest.webmanifest"><script>/* Samsung Internet'in uygulama paketleyicisi Paylaş hedefli bildirimi kuramıyor: ona Paylaş'sız bildirim ver */if(/SamsungBrowser/i.test(navigator.userAgent)){var _mf=document.querySelector('link[rel=manifest]');if(_mf)_mf.href='manifest-sb.webmanifest'}</script><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="apple-touch-icon.png">
<style>:root{padding-top:env(safe-area-inset-top,0px)}body{margin:0}img{max-width:100%}</style>
"""
tail="""<script>window.SLIM_SET=l=>{SLIM=l;if(view==='den')render()};
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));</script>"""
out=base+head+'\n</head><body>\n<script>'+shim+'</script>'+body+tail+'\n</body></html>'
os.makedirs('dist',exist_ok=True)
open('dist/index.html','w').write(out)
for f in ['sw.js','manifest.webmanifest','manifest-sb.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png']:
    open('dist/'+f,'wb').write(open(f,'rb').read())
open('dist/.nojekyll','w').write('')
print(len(out))
