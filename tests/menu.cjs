// node tests/menu.cjs — yalnız derlenmiş yerel sayfayla, geçici bir tarayıcı profilinde.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');

async function check(browser,width){
  const page=await browser.newPage({
    viewport:{width,height:width===320?680:844},hasTouch:true,isMobile:width<700,
    locale:'tr-TR',timezoneId:'Europe/Istanbul',serviceWorkers:'block',
    reducedMotion:width===390?'no-preference':'reduce'
  });
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(4000);
  await page.route('**/*',r=>r.request().url()==='http://localhost/'?
    r.fulfill({path:path.join(__dirname,'../index.html'),contentType:'text/html'}):r.abort());
  await page.addInitScript(()=>{if(window===top)sessionStorage.setItem('mk-sp','1')});
  await page.clock.setFixedTime(new Date('2026-12-23T11:00:00Z'));
  await page.goto('http://localhost/');
  const click=q=>page.locator(q).tap();
  const tab=v=>click('#tbin [data-v="'+v+'"]');
  const visible=q=>page.locator(q).waitFor({state:'visible'});
  const closed=()=>page.locator('#sheetwrap').waitFor({state:'hidden'});
  const close=async()=>{await click('#close');await closed()};
  const picked=()=>page.locator('#kur-sheet [data-pick][aria-pressed=true]').evaluateAll(a=>a.map(b=>b.dataset.pick));
  const find=async s=>{await click('#mk-find');await page.fill('#mk-lookup',s)};
  const fits=async()=>{
    const overflow=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('#mk-tools,#mk-home,.listh,.mk-library,.mk-search,.pb,#mentorview,#ptab')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.id||el.className||el.tagName));
    assert.deepEqual(overflow,[]);
  };
  try{
    await page.evaluate((dark)=>{S.tema=dark?'mono':'oky';S.mod=dark?'d':'l';applyTheme();render()},width===320);
    assert.deepEqual(await page.locator('#tbin .tb:visible span').allTextContents(),['Bugün','Plan','Kaynaklar','Deneme','Koçum']);
    await fits();
    await click('#days [data-d="2026-12-25"]');
    await click('#tasks [data-mk=plan]');
    assert.deepEqual(await picked(),['2026-12-25']);
    await close();
    await click('#tasks [data-mk=add]');
    assert.equal(await page.inputValue('#fdate'),'2026-12-25');
    await click('#cats [data-c=ser]');
    await page.fill('#ftitle','Geometri tekrarı');
    await page.fill('#fdk','25');
    await click('#saveb');await closed();
    await visible('#tasks .card');
    await click('#mk-home [data-mk=finish]');
    await click('#mk-home [data-mk=manual]');await fits();
    await click('#mk-home [data-mk=tools]');
    await click('#panel [data-mk=ai]');
    assert.deepEqual(await picked(),['2026-12-25']);
    await visible('#kur-copy');await page.fill('#kur-note','Testi videodan sonra koy');await close();
    await click('#mk-home [data-mk=finish]');
    await click('#tasks [data-act=open]');await visible('#dact');
    await page.fill('#dact','23');await click('#dsave');await closed();
    await visible('#tasks .card.done');
    await click('#tasks [data-act=more]');await click('[data-q=manage]');
    await visible('[data-q=edit]');await close();await click('#mk-home [data-mk=finish]');
    await tab('cal');
    await tab('week');await fits();
    await click('#wnext');await click('#mk-tools [data-mk=plan]');
    const next=['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02'];
    assert.deepEqual(await picked(),next);
    await click('#kur-options summary');await click('#kur-pair');
    await visible('#kur-options[open]');await fits();
    await click('#kur-resume');assert.deepEqual(await picked(),['2026-12-25']);
    assert.equal(await page.inputValue('#kur-note'),'Testi videodan sonra koy');await close();
    await click('#mk-tools [data-mk=tools]');
    await click('#panel [data-mk=ai]');
    assert.deepEqual(await picked(),next);await close();
    await click('#fab');assert.equal(await page.inputValue('#fdate'),next[0]);await close();
    await click('#mk-home [data-mk=finish]');
    await tab('prog');await visible('#kt-add');await fits();
    assert.equal(await page.isDisabled('#fab'),true);
    await click('#kt-add');await visible('#kt-list');await close();
    await click('.mk-library [data-mk=books]');await visible('#sec-pdf');await close();
    await click('#ptab [data-t=kay]');await click('#ptab [data-t=konu]');await tab('prog');await visible('#kt-add');
    await tab('den');await visible('#dup');await fits();
    assert.equal(await page.locator('.dkpi:visible').count(),0);
    await click('#dman');await page.fill('#dad','TYT Prova');
    await page.locator('#panel .dg summary').first().tap();
    await page.locator('#panel .dyb [data-f=d]').first().fill('27');
    await click('#dsave');await closed();await visible('.dkpi');
    await click('#dkind [data-v=b]');await visible('#dbadd');
    await find('deneme sonucu gir');await click('#mk-results [data-mk=examAdd]');
    await visible('#dad');await close();
    await tab('mentor');await fits();
    await click('#mentorview [data-mk=goals]');await visible('#wh-new');
    await click('#wh-new');await close();
    await tab('cal');await click('#sum [role=button]');
    await click('#panel [data-mk=goals]');await visible('#wh-new');await closed();
    await find('GEOMETRİ');await click('#mk-results [data-mk=yks-geo]');await visible('#yl-challenge');await close();
    await find('yedek');await page.press('#mk-lookup','Enter');await visible('#sec-hes');await close();
    await find('xyz123');await visible('#mk-results [role=status]');
    await page.fill('#mk-lookup','HAKIMIYET');await visible('#mk-results [data-mk=mastery]');
    await page.fill('#mk-lookup','havuzu konu');await click('#mk-results [data-mk=pool]');await visible('#mkp');await close();
    await find('özelleştir');await click('#mk-results [data-mk=options]');
    await click('[data-mk-setting=home]');assert.equal(await page.locator('#mk-find').isVisible(),false);
    await click('[data-mk-setting=home]');await click('[data-mk-setting=pool]');await close();
    assert.equal(await page.locator('#mk-tools [data-mk=pool]').count(),0);
    await find('konu havuzu');await visible('#mk-results [role=status]');await close();
    await tab('mentor');await click('#mentorview [data-mk=makonu]');
    await visible('#makonuview');assert.equal(await page.getAttribute('#fab','aria-label'),'Soru ekle');
    assert.deepEqual(await page.evaluate(()=>[Object.keys(T).length,Object.values(T)[0].actual,Object.keys(D).length]),[1,23,1]);
    assert.deepEqual(errors,[]);
    console.log(width+' px · menüler, görev, plan ve deneme geçti');
  }finally{
    if(errors.length)console.error(errors);
    await page.close();
  }
}
async function checkRestDay(browser){
  const page=await browser.newPage({timezoneId:'Europe/Istanbul',serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  await page.route('**/*',r=>r.request().url()==='http://localhost/'?
    r.fulfill({path:path.join(__dirname,'../index.html'),contentType:'text/html'}):r.abort());
  await page.clock.setFixedTime(new Date('2026-12-27T11:00:00Z'));
  await page.goto('http://localhost/');
  await page.click('#tbin [data-v=week]');await page.click('#mk-tools [data-mk=plan]');
  assert.match(await page.innerText('#kur-sheet'),/yalnızca telafi günü/);
  assert.equal(await page.locator('#kur-sheet [data-pick][aria-pressed=true]').count(),0);
  await page.click('#kur-sheet [data-quick]:has-text("Gelecek hafta")');
  assert.equal(await page.locator('#kur-sheet [data-pick][aria-pressed=true]').count(),6);
  assert.equal(await page.evaluate(()=>Object.keys(T).length),0);
  await page.close();
  console.log('Pazar telafisi ve gelecek hafta seçimi geçti');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{await checkRestDay(browser);for(const width of [320,390,1024])await check(browser,width)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
