// Proje kökünde Playwright ve Chromium ile çalıştır: node tests/tabbar.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');

async function check(browser, classic, reduced) {
  const page = await browser.newPage({
    viewport:{width:classic ? 360 : 390,height:740}, isMobile:true, hasTouch:true,
    reducedMotion:reduced ? 'reduce' : 'no-preference', serviceWorkers:'block'
  });
  const errors = [];
  page.on('pageerror', e=>errors.push(e.message));
  await page.route('**/*', r=>r.request().url()==='http://localhost/' ?
    r.fulfill({path:path.join(__dirname,'../index.html'),contentType:'text/html'}) : r.abort());
  await page.addInitScript(c=>{
    sessionStorage.setItem('mk-sp','1');
    if(c)localStorage.setItem('mk-classic','1');
  },classic);
  await page.goto('http://localhost/');
  await page.evaluate(()=>{document.body.style.minHeight='2000px'});
  const tab = key=>page.locator('#tbin [data-v="'+key+'"]');
  const aligned = (key,mini=false)=>page.waitForFunction(([key,mini])=>{
    const bar=document.querySelector('#tbin'), selected=bar.querySelector('[aria-selected=true]');
    const box=el=>el.getBoundingClientRect();
    const a=box(selected), b=box(mini?bar:bar.querySelector('.tbi'));
    return selected.dataset.v===key && bar.parentElement.classList.contains('mini')===mini &&
      Math.abs(a.x+a.width/2-b.x-b.width/2)<1 && Math.abs(b.width-(mini?60:a.width))<1;
  },[key,mini],{timeout:3000});

  await aligned('cal');
  // + düğmesi genişlemeyi bitirmeden gösterge de hareket etmeli.
  const started=await page.evaluate(()=>{
    const lens=document.querySelector('#tbin .tbi');
    const start=lens.getBoundingClientRect().x;
    document.querySelector('#tbin [data-v=week]').click();
    return lens.getBoundingClientRect().x>start ||
      lens.getAnimations().some(a=>a.transitionProperty==='translate' && !a.effect.getTiming().delay);
  });
  assert.ok(started,'Program seçimi + düğmesini bekledi');
  await aligned('week');
  await page.evaluate(()=>scrollTo(0,180));
  await aligned('week',true);
  await tab('week').tap();
  await aligned('week');
  await page.evaluate(()=>scrollTo(0,280));
  await aligned('week',true);
  await page.evaluate(()=>scrollTo(0,210));
  await aligned('week');
  await page.evaluate(()=>{
    for(const key of ['den','cal','week','cal','prog'])
      document.querySelector('#tbin [data-v='+key+']').click();
  });
  await aligned('prog');
  await page.setViewportSize({width:740,height:360});
  await aligned('prog');
  assert.deepEqual(errors,[]);
  await page.close();
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    for(const classic of [false,true]) for(const reduced of [false,true])
      await check(browser,classic,reduced);
    console.log('Alt çubuk testleri geçti.');
  } finally { await browser.close() }
})();
