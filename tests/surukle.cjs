// Önce kaynak dizininde "python3 build.py fbconfig.json" çalıştır, sonra kökten "node tests/surukle.cjs".
// Planlama modunda gerçek dokunuşlarla sürükler: çift dokun taşır, uzun bas kopyalar.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');

async function open(browser, {width=390, classic=false, month=false}={}) {
  const page = await browser.newPage({
    viewport:{width,height:740}, isMobile:width<700, hasTouch:true, serviceWorkers:'block',
    timezoneId:'Europe/Istanbul', locale:'tr-TR'
  });
  const errors = [];
  page.on('pageerror', e=>errors.push(e.message));
  await page.route('**/*', r=>r.request().url()==='http://localhost/' ?
    r.fulfill({path:path.join(__dirname,'../kaynak/dist/index.html'),contentType:'text/html'}) : r.abort());
  await page.clock.install({time:new Date('2026-12-21T09:00:00Z')});
  await page.addInitScript(c=>{
    sessionStorage.setItem('mk-sp','1');
    if(c)localStorage.setItem('mk-classic','1');
  }, classic);
  await page.goto('http://localhost/');
  await page.evaluate(`(()=>{
    for(let i=0;i<8;i++)put({id:'t'+i,date:addD(today,1),order:i,done:false,refs:[],cat:'ser',exam:'AYT',ders:'Fizik',title:'Konu '+i,dk:20+i});
    cur=addD(today,1);view='cal';setCalMode('plan');${month?'setMonth(true);':''}render();
  })()`);
  await page.clock.runFor(1500);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y}]});
  const rect = s=>page.evaluate(s=>{
    const e=document.querySelector(s);
    if(!e)return null;
    const r=e.getBoundingClientRect();
    return {x:r.left,y:r.top,w:r.width,h:r.height,mx:r.left+r.width/2,my:r.top+r.height/2};
  }, s);
  // İki tür başlangıç: çift dokunuş (taşı) ve uzun basış (kopyala)
  async function grab(id, copy) {
    await page.evaluate(id=>document.querySelector('[data-id='+id+']').scrollIntoView({block:'center'}), id);
    await page.clock.runFor(500);
    const c = await rect('[data-id='+id+']'), x=c.mx, y=c.my;
    await touch('touchStart',x,y);
    if(copy)await page.clock.runFor(500);
    else {
      await touch('touchEnd');
      await page.clock.runFor(80);
      await touch('touchStart',x,y);
    }
    await touch('touchMove',x+3,y+4);
    await touch('touchMove',x+6,y+10);
    await page.clock.runFor(200);
    return {x:x+6,y:y+10};
  }
  const near = async p=>{
    const g = await rect('.ghost');
    assert.ok(g,'Sürüklenen kart yok');
    assert.ok(p.x>=g.x-12&&p.x<=g.x+g.w+12&&p.y>=g.y-12&&p.y<=g.y+g.h+12,
      'Kart parmağın altında değil: '+JSON.stringify({p,g}));
  };
  const task = id=>page.evaluate(id=>window.eval('T')[id]&&{...window.eval('T')[id]}, id);
  const day = n=>page.evaluate(n=>window.eval('addD(monday(today),'+n+')'), n);
  return {page,errors,touch,rect,grab,near,task,day};
}

async function move(browser, options) {
  const {page,errors,touch,rect,grab,near,task,day} = await open(browser, options);
  let p = await grab('t5');
  await near(p);
  // Listede yer değiştirirken çizgi kartın üstünde kalır, kart parmağı izler.
  await touch('touchMove',p.x,p.y+60);
  await near({x:p.x,y:p.y+60});
  assert.equal(await page.locator('.ins').count(), 1);

  // Gün şeridine gelince sayfa kaymaz, kart küçülüp hedef günü açıkta bırakır.
  const friday = await day(4), target = '#days .day[data-d="'+friday+'"]';
  let d = await rect(target);
  await touch('touchMove',d.mx,d.my);
  const y0 = await page.evaluate(()=>scrollY);
  for(let i=0;i<12;i++)await touch('touchMove',d.mx+(i%2),d.my);
  await page.clock.runFor(300);
  assert.equal(await page.evaluate(()=>scrollY), y0, 'Gün şeridinin üstünde sayfa kaydı');
  assert.equal(await page.evaluate(()=>document.querySelector('.day.drop')?.dataset.d), friday);
  d = await rect(target);
  const g = await rect('.ghost');
  assert.ok(g.y>d.my, 'Kart hedef günü kapatıyor');
  await touch('touchEnd');
  await page.clock.runFor(100);
  assert.equal((await task('t5')).date, friday);
  assert.equal(await page.locator('.ghost,.ins,.dragging,.dragmode').count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
}

async function copyAndCancel(browser) {
  const {page,errors,touch,rect,grab,near,task,day} = await open(browser);
  const wednesday = await day(2), target = '#days .day[data-d="'+wednesday+'"]';
  const count = ()=>page.evaluate(()=>Object.keys(window.eval('T')).length);
  const before = await count();

  // Sistem dokunuşu keserse görev yerinde kalır, ekranda kart veya kilit kalmaz.
  await near(await grab('t2'));
  let d = await rect(target);
  await touch('touchMove',d.mx,d.my);
  await touch('touchCancel');
  await page.clock.runFor(500);
  assert.equal((await task('t2')).date, await day(1));
  assert.equal(await page.locator('.ghost,.ins,.dragging,.dragmode').count(), 0);

  await near(await grab('t3',true));
  assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.ghost'),'::after').content), '"Kopyala"');
  d = await rect(target);
  await touch('touchMove',d.mx,d.my);
  await touch('touchEnd');
  await page.clock.runFor(100);
  assert.equal(await count(), before+1);
  assert.equal((await task('t3')).date, await day(1));
  assert.deepEqual(errors, []);
  await page.close();
}

async function month(browser) {
  const {page,errors,touch,rect,grab,near,task} = await open(browser, {month:true});
  const p = await grab('t7');
  await near(p);
  // Ay ızgarası yukarıda kaldıysa ekranın üst kenarı sayfayı yukarı kaydırmayı sürdürür.
  await page.evaluate(()=>scrollTo(0,160));
  const y0 = await page.evaluate(()=>scrollY);
  for(let i=0;i<6;i++)await touch('touchMove',p.x+(i%2),40);
  assert.ok(await page.evaluate(()=>scrollY)<y0, 'Ay görünümünde sayfa kaymadı');
  await page.evaluate(()=>scrollTo(0,0));
  const d = await rect('.mgrid .mc[data-d="2026-12-30"]');
  await touch('touchMove',d.mx,d.my);
  await touch('touchMove',d.mx+1,d.my);
  assert.equal(await page.evaluate(()=>document.querySelector('.mc.drop')?.dataset.d), '2026-12-30');
  await touch('touchEnd');
  await page.clock.runFor(100);
  assert.equal((await task('t7')).date, '2026-12-30');
  assert.deepEqual(errors, []);
  await page.close();
}

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    for(const options of [{},{width:360,classic:true},{width:1024}])await move(browser,options);
    await copyAndCancel(browser);
    await month(browser);
    console.log('Sürükleme testleri geçti.');
  } finally { await browser.close() }
})();
