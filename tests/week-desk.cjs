// Önce kaynak dizininde "python build.py" ile yerel sürümü üret.
// Playwright ve Chromium kurulu ortamda kökten "node tests/week-desk.cjs" çalıştır.
// Beş derslik uzun testi de çalıştırmak için FULL_WEEK=1 ayarla.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

const html = fs.readFileSync(path.join(__dirname,'../kaynak/dist/index.html'),'utf8')
  .replace('function render0(){mkNav();',
    'function render0(){window.qa={S,T,SRC,today,addD,monday,mkPool,mkRouteCompute,mkDrafts,mkRescue,openPlan,saveSettings};mkNav();');

async function run(browser, width) {
  const page = await browser.newPage({
    serviceWorkers:'block', timezoneId:'Europe/Istanbul', locale:'tr-TR',
    viewport:{width, height:width===320?720:812}
  });
  // Bu tarayıcı bağlamı gerçek siteye ve kullanıcı verisine erişmez.
  await page.route('**/*', r=>r.request().url()==='http://localhost/' ?
    r.fulfill({body:html,contentType:'text/html'}) : r.abort());
  await page.clock.setFixedTime(new Date('2026-12-21T09:00:00Z'));
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',dialog=>dialog.accept());
  page.setDefaultTimeout(6000);
  const click=s=>page.locator(s).first().click();
  const action=s=>click('[data-pool="'+s+'"]');
  const count=()=>page.evaluate(()=>Object.keys(qa.T).length);
  const draft=(offset=0)=>page.evaluate(n=>qa.mkDrafts(qa.addD(qa.monday(qa.today),n)).read(),offset);
  const open=()=>page.evaluate(()=>qa.mkPool());
  async function fits() {
    assert.equal(await page.evaluate(()=>document.body.scrollWidth<=innerWidth &&
      [...document.querySelectorAll('.pb')].every(x=>x.scrollWidth<=x.clientWidth+1)),true);
  }
  await page.goto('http://localhost/');

  if(process.env.FULL_WEEK==='1'&&width===375) {
    await semester(page,action,draft,count);
    assert.deepEqual(errors,[]);
    await page.evaluate(()=>localStorage.clear());
    await page.reload();
  }

  // 18 haftanın uygun günleri, mükerrer kaynak, hız ve isteğe bağlı aşama.
  const metrics=await page.evaluate(()=>{
    const {today,addD,mkRouteCompute}=qa;
    const route={start:today,end:addD(today,125),speed:1.5,days:[0,1,2,3,4,5,6],stages:[{src:'aytmat-v'}]};
    const compute=(extra={},week=today)=>mkRouteCompute('AYT Matematik',{...route,...extra},week);
    const all=Array.from({length:18},(_,i)=>compute({},addD(today,i*7)).share.map(x=>x.ref)).flat();
    const a=compute();
    return {count:a.count,fast:a.remaining,slow:compute({speed:1}).remaining,
      repeated:compute({stages:route.stages.concat(route.stages)}).count,
      optional:compute({stages:[{src:'aytmat-v',optional:true}]}).remaining,
      days:a.availableDays,partial:compute({start:addD(today,3),end:addD(today,9)}).availableDays,
      unique:new Set(all).size,total:all.length};
  });
  assert(metrics.fast>0 && metrics.fast<metrics.slow);
  assert.equal(metrics.days,108);
  assert.equal(metrics.partial,6);
  assert.equal(metrics.optional,0);
  for(const key of ['repeated','unique','total']) assert.equal(metrics[key],metrics.count);

  // İki farklı kaynak, toplu seçim, gün kilidi, taslak değişimi ve geri alma.
  await click('[data-v=week]');
  await click('#mk-tools [data-mk=pool]');
  await fits();
  await action('route');
  await page.selectOption('#mkr-g','AYT Matematik');
  await click('#mkr-april');
  await page.selectOption('#mkr-src','aytmat-v');
  await click('#mkr-add');
  const book='aytmat-or27';
  await page.selectOption('#mkr-src',book);
  await fits();
  await click('#mkr-save');
  assert.equal(await page.evaluate(()=>qa.S.mkRoutes['AYT Matematik'].end),'2027-04-30');
  // Kitaptaki fazladan Karmaşık Sayılar testleri Parabol'ü kampın sonuna ötelememeli.
  const order=await page.evaluate(()=>{
    const g='AYT Matematik';
    const {raw}=qa.mkRouteCompute(g,qa.S.mkRoutes[g],qa.today);
    const index=(type,topic)=>raw.findIndex(x=>x.it.src.type===type&&x.it.konu===topic);
    return [index('video','Parabol'),index('sb','Parabol'),index('video','Türev')];
  });
  assert(order[0]>=0 && order[0]<order[1] && order[1]<order[2]);
  await click('[data-toggle]');
  await click('[data-batch]');
  await fits();
  await click('[data-putday="2026-12-21"]');
  assert.equal((await draft()).picks.length,2);
  await click('[data-cap]');
  await action('lock');
  await action('fill');
  const saved=await draft();
  assert.equal(saved.picks.filter(([,dates])=>dates.includes('2026-12-21')).length,2);
  assert(saved.picks.every(([,dates])=>!dates.includes('2026-12-27')));
  assert.equal(await count(),0);
  await page.reload();
  await open();
  assert.deepEqual((await draft()).picks,saved.picks);
  await action('next');
  assert.equal((await draft(7)).picks.length,0);
  await action('prev');
  assert.deepEqual((await draft()).picks,saved.picks);
  await action('drafts');
  await action('clone');
  await action('switch');
  await click('[data-cap]');
  await action('lock');
  await action('whole');
  await fits();
  assert.equal(await count(),0);
  const proposed=await draft();
  assert(new Set(proposed.picks.flatMap(([,dates])=>dates)).size>=4);
  assert(await page.isEnabled('[data-pool=commit]'),await page.innerText('#mp-foot'));
  await action('commit');
  assert.equal(await count(),proposed.picks.length);
  await open();
  await action('undo');
  assert.equal(await count(),0);

  // Yazılan kurallar metne ancak seçim açıkken girer. Öneri B'de incelenir.
  await open();
  await action('tools');
  await action('ai');
  await click('#kur-only');
  await click('#kur-personal summary');
  await page.fill('#kur-rules','Geometriyi salıya koy.');
  await click('#kur-see summary');
  await page.waitForFunction(()=>document.querySelector('#kur-text')?.value.includes('Geometriyi salıya koy.'));
  await click('#kur-share-rules');
  assert(!(await page.inputValue('#kur-text')).includes('Geometriyi salıya koy.'));
  assert((await page.inputValue('#kur-text')).includes('aytmat-v#0'));
  await click('details:has(#kur-answer) > summary');
  await page.fill('#kur-answer',JSON.stringify({gunler:{'2026-12-21':['aytmat-v#0','aytmat-v#0','gecersiz#999']}}));
  await click('#kur-desk');
  assert.equal((await draft()).picks.length,1);
  assert.equal(await count(),0);
  await click('#close');

  // Bugünün yükünü azalt, geri al ve eski plan oluşturma ekranından havuza dön.
  await page.evaluate(()=>{
    const {T,today,mkRescue}=qa;
    for(let i=1;i<=3;i++) T['e'+i]={id:'e'+i,cat:'ser',ders:'Fizik',exam:'AYT',title:'Görev '+i,dk:70,date:today,done:false,order:i,refs:[]};
    mkRescue();
  });
  await page.fill('#mr-hours','2');
  await fits();
  await click('#mr-ok');
  assert.equal(await page.evaluate(()=>Object.values(qa.T).filter(t=>t.date===qa.today).length),1);
  await page.evaluate(()=>qa.mkRescue());
  await click('#mr-undo');
  assert(await page.evaluate(()=>Object.values(qa.T).every(t=>t.date===qa.today)));
  await page.evaluate(()=>{qa.S.mkRoutes={};qa.openPlan('aytmat-v')});
  await click('#mk-send');
  await click('#mkr-save');
  assert(await page.isVisible('#mkp'));
  assert.deepEqual(errors,[]);
  console.log(width+' px · '+metrics.count+' çalışma · '+proposed.picks.length+' seçim · geçti');
  await page.close();
}

// Takvim birikerek ilerler. Kitaptaki "Elektrik" gibi birleşik başlıklarda
// ilgili alt konuların videolarını beklemeyen dağıtım, onay kontrolüne takılır.
async function semester(page,action,draft,count){
  const expected=await page.evaluate(()=>{
    const {S,today,mkPool,mkRouteCompute}=qa;
    S.mkRoutes={};
    let total=0;
    for(const [g,video,sb] of [
      ['AYT Matematik','aytmat-v','aytmat-or27'],
      ['TYT-AYT Geometri','geo-v','geo-bs-2027'],
      ['AYT Fizik','aytfiz-v','aytfiz-or27'],
      ['AYT Kimya','aytkim-v','aytkim-aydin'],
      ['AYT Biyoloji','aytbio-v','aytbio-3d']
    ]){
      const plan={start:today,end:'2027-04-30',days:g==='AYT Matematik'?[0,1,2,3,4]:[0,1,2,3,4,5],
        stages:[{src:video},{src:sb}],speed:1.5,pair:true};
      S.mkRoutes[g]=plan;
      total+=mkRouteCompute(g,plan,today).count;
    }
    qa.saveSettings();
    mkPool();
    return total;
  });
  let placed=0;
  for(let i=0;i<19;i++){
    if(i)await page.evaluate(n=>qa.mkPool(qa.addD(qa.today,n)),7*i);
    await action('whole');
    const state=await draft(7*i);
    assert(await page.isEnabled('[data-pool=commit]'),await page.innerText('#mp-foot'));
    await action('commit');
    placed+=state.picks.length;
    assert.equal(await count(),placed);
  }
  const check=await page.evaluate(()=>{
    const tasks=Object.values(qa.T);
    const refs=new Set(tasks.flatMap(t=>t.refs));
    const daily={};
    for(const t of tasks)daily[t.date]=(daily[t.date]||0)+t.dk;
    return {unique:refs.size,days:Object.keys(daily),max:Math.max(...Object.values(daily))};
  });
  assert.equal(placed,expected);
  assert.equal(check.unique,expected);
  assert(check.days.every(d=>d>='2026-12-21'&&d<='2027-04-30'&&new Date(d).getUTCDay()!==0));
  assert(check.max<=480);
  console.log('5 ders · 19 hafta · '+expected+' farklı çalışma · en yoğun gün '+check.max+' dk');
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    for(const width of [320,375,1024]) await run(browser,width);
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
