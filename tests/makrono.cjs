// Önce kaynak dizininde "python build.py" ile yerel sürümü üret.
// Playwright ve Chromium kurulu ortamda kökten "node tests/makrono.cjs" çalıştır.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const {chromium} = require('playwright');

const html = fs.readFileSync(path.join(__dirname,'../kaynak/dist/index.html'),'utf8')
  .replace('function render0(){mkNav();','function render0(){window.qa={T,SRC,today,addD,put,render,openVid};mkNav();');
const day = n=>new Date(Date.UTC(2026,11,23+n)).toISOString().slice(0,10);
const read = href=>{
  const q=new URL(href.replace('makrono://program','http://x/')).searchParams;
  const [head,...rows]=zlib.inflateSync(Buffer.from(q.get('z'),'base64url')).toString('utf8').split('\n');
  return {head:head.split('\t'),odak:q.get('odak'),rows:rows.map(r=>r.split('\t'))};
};

async function run(browser, width, classic) {
  const page = await browser.newPage({
    serviceWorkers:'block', timezoneId:'Europe/Istanbul', locale:'tr-TR',
    viewport:{width, height:width===320?720:812}
  });
  // Bu tarayıcı bağlamı gerçek siteye ve kullanıcı verisine erişmez.
  await page.route('**/*', r=>r.request().url()==='http://localhost/' ?
    r.fulfill({body:html,contentType:'text/html'}) : r.abort());
  await page.clock.install({time:new Date('2026-12-23T09:00:00Z')});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(6000);
  const T={
    dun:{id:'dun',date:day(-1),order:0,cat:'ser',title:'Dün bitti',dk:30,done:true,actual:35},
    yarim:{id:'yarim',date:day(0),order:0,cat:'ser',title:'Yarım kaldı',dk:60,pact:20,done:false},
    sonra:{id:'sonra',date:day(9),order:0,cat:'gd',exam:'TYT',title:'TYT Genel Deneme',soru:120,dk:165,refs:[],done:false},
    uzak:{id:'uzak',date:day(40),order:0,cat:'ser',title:'Programın dışında',dk:30,done:false}
  };
  await page.addInitScript(([T,classic])=>{
    if(localStorage.getItem('calisma-takvimi-v1'))return;
    sessionStorage.setItem('mk-sp','1');
    if(classic)localStorage.setItem('mk-classic','1');
    localStorage.setItem('calisma-takvimi-v1',JSON.stringify({S:{target:8},T}));
  },[T,classic]);
  const visit = async hash=>{
    await page.evaluate(h=>{location.hash=h},hash);
    await page.waitForFunction(()=>!location.hash);
  };
  const ready = id=>page.waitForFunction(id=>/^makrono:\/\/program/.test(document.getElementById(id)?.href||''),id);
  const link = async id=>{await ready(id);return read(await page.locator('#'+id).getAttribute('href'))};
  const fits = async()=>assert.equal(await page.evaluate(()=>document.body.scrollWidth<=innerWidth &&
    [...document.querySelectorAll('.pb')].every(x=>x.scrollWidth<=x.clientWidth+1)),true);

  // Makrono henüz tanınmıyorken eski bağlantı kalır.
  await page.goto('http://localhost/#gorev=');
  await page.locator('[data-id="yarim"] [data-act="open"]').first().click();
  await page.clock.runFor(400);
  assert.equal(await page.locator('#mk-focus').getAttribute('href'),'makrono://focus');
  await page.locator('#close').click();
  await page.clock.runFor(300);

  // Yenile: sayfa açılır, bağlantı programı taşır.
  await visit('#program');
  const sent=await link('mk-send');
  assert.deepEqual(sent.head.slice(0,2),[day(-7),day(27)]);
  assert.deepEqual(sent.rows.map(r=>r[0]),['dun','yarim','sonra']);
  assert.deepEqual(sent.rows[1],['yarim','7','ser','0','60','20','','Yarım kaldı','']);
  assert.match(await page.locator('#mk-program').innerText(),/Bugün 1 görev, önündeki 4 haftada 2 görev/);
  await fits();

  // Sayfa açıkken takvim değişirse yeni hâli gider.
  await page.evaluate(()=>{qa.put({id:'yeni',date:qa.addD(qa.today,1),order:0,cat:'ser',title:'Yeni gelen “görev” – ığüşöç 🎯',dk:15,done:false});qa.render()});
  await page.waitForFunction(()=>/haftada 3 görev/.test(document.getElementById('mk-program').innerText));
  await page.waitForTimeout(100);
  assert.equal((await link('mk-send')).rows.find(r=>r[0]==='yeni')[7],'Yeni gelen “görev” – ığüşöç 🎯');

  // Makrono kurulu değilse dokununca bir şey açılmaz: bir kez açıklanır, sayfa kalır.
  for(let i=0;i<2;i++){await page.locator('#mk-send').click();await page.clock.runFor(2600)}
  assert.equal(await page.locator('#mk-program .ppwarn').count(),1);
  await page.locator('#close').click();
  await page.clock.runFor(300);

  // Görev Makrono'dan açılır. Süre yalnızca önerilir, kaydetmeden takvim değişmez.
  await visit('#gorev=sonra');
  assert.match(await page.locator('.day.cur').getAttribute('data-d'),new RegExp(day(9)));
  assert.equal((await link('mk-focus')).odak,'sonra');
  await fits();
  await visit('#gorev=yarim&bitti=55');
  assert.equal(await page.locator('#dact').inputValue(),'35');
  assert.deepEqual(await page.evaluate(()=>[qa.T.yarim.done,qa.T.yarim.pact]),[false,20]);
  await page.locator('#dsave').click();
  await page.clock.runFor(300);
  assert.deepEqual(await page.evaluate(()=>[qa.T.yarim.done,qa.T.yarim.actual]),[true,55]);
  await page.clock.runFor(6000);
  await visit('#gorev=bilinmeyen');
  assert.match(await page.locator('#panel').innerText(),/Görev bulunamadı/);
  await page.locator('#close').click();
  await page.clock.runFor(300);

  // Video görevinin kendi sayfası da odak bağlantısını taşır, izlenenler işaretlenince yenilenir.
  await page.evaluate(()=>{
    const s=qa.SRC.find(s=>s.id==='aytmat-v'),t={id:'video',date:qa.today,order:5,cat:'video',exam:s.exam,ders:s.ders,kaynak:s.name,title:'Polinomlar',refs:[0,2,4].map(i=>s.id+'#'+i),speed:1.5,dk:60,done:false};
    qa.put(t);qa.render();
  });
  await visit('#gorev=video');
  assert.match((await link('mk-video-focus')).rows.find(r=>r[0]==='video')[8],/Ders 1–3 · 1,5x$/);
  await page.locator('.vrow').first().click();
  await page.waitForTimeout(100);
  assert.match((await link('mk-video-focus')).rows.find(r=>r[0]==='video')[8],/Ders 2–3 · 1\/3 izlendi · 1,5x$/);
  await page.locator('#close').click();
  await page.clock.runFor(300);

  // Ayarlardaki kutu aynı programı gönderir.
  await page.locator('#setbtn').click();
  await page.locator('[data-sec="mak"] summary').click();
  assert.equal((await link('mk-set-send')).rows.length,5);
  await page.locator('#mk-set-send').scrollIntoViewIfNeeded();
  assert.equal(await page.locator('#mk-set-send').isVisible(),true);
  await fits();
  assert.deepEqual(errors,[]);
  await page.close();
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    await Promise.all([[320,false],[393,false],[393,true],[1024,false]].map(([width,classic])=>run(browser,width,classic)));
    console.log('Makrono bağlantısı testleri geçti.');
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
