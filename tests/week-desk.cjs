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
  // Ardışık işler tek görevde birleşir. Seçimlerin eksiksiz geldiğini içeriklerden say.
  const placedRefs=()=>page.evaluate(()=>Object.values(qa.T).reduce((n,t)=>n+t.refs.length,0));
  const draft=(offset=0)=>page.evaluate(n=>qa.mkDrafts(qa.addD(qa.monday(qa.today),n)).read(),offset);
  const open=()=>page.evaluate(()=>qa.mkPool());
  async function fits() {
    assert.equal(await page.evaluate(()=>document.body.scrollWidth<=innerWidth &&
      [...document.querySelectorAll('.pb')].every(x=>x.scrollWidth<=x.clientWidth+1)),true);
  }
  await page.goto('http://localhost/');

  if(process.env.FULL_WEEK==='1'&&width===375) {
    await semester(page,action,draft,placedRefs);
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
  assert.equal(await placedRefs(),proposed.picks.length);
  assert(await count()<proposed.picks.length);
  assert(await page.evaluate(()=>Object.values(qa.T).every(t=>t.refs.length===1||t.dk<=95)));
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
  if(width===375){await leftovers(browser);await carried(browser)}
}

// Dolu haftada dersler aynı oranda pay alır. Atlanan video ve geçmişten kalan test yeni haftayı kilitlemez.
async function leftovers(browser){
  const page=await browser.newPage({serviceWorkers:'block',timezoneId:'Europe/Istanbul',locale:'tr-TR',viewport:{width:375,height:812}});
  await page.route('**/*',r=>r.request().url()==='http://localhost/'?r.fulfill({body:html,contentType:'text/html'}):r.abort());
  await page.clock.setFixedTime(new Date('2026-12-27T09:00:00Z'));
  page.on('dialog',dialog=>dialog.accept());
  await page.goto('http://localhost/');
  const result=await page.evaluate(()=>{
    const {S,SRC,T,today,addD,mkPool,mkRouteCompute}=qa,week=addD(today,1);
    S.mkRoutes=Object.fromEntries([['TYT-AYT Geometri','geo-v','geo-bs-2027'],['TYT Matematik','tytmat-v','tytmat-bs'],['AYT Matematik','aytmat-v','aytmat-bs'],
      ['TYT Fizik','tytfiz-v','tytfiz-345'],['AYT Fizik','aytfiz-v','aytfiz-or27'],['AYT Kimya','aytkim-v','aytkim-aydin']].map(([g,...src])=>
      [g,{start:today,end:'2027-02-20',days:[0,1,2,3,4,5],speed:1.5,pair:true,stages:src.map(id=>({src:id}))}]));
    const old=(id,src,refs,date)=>{const s=SRC.find(x=>x.id===src);T[id]={id,cat:s.type,exam:s.exam,ders:s.ders,kaynak:s.name,title:id,dk:30,date,done:false,order:0,refs:refs.map(i=>src+'#'+i),u:1}};
    old('atlananinOnu','tytfiz-v',[5,6],addD(today,-2));old('kalanTest','tytmat-bs',[0],addD(today,-3));
    qa.saveSettings();
    const pay=Object.fromEntries(Object.entries(S.mkRoutes).map(([g,r])=>[g,mkRouteCompute(g,r,week).current]));
    mkPool(week);document.querySelector('[data-pool=whole]').click();
    const open=!document.querySelector('[data-pool=commit]').disabled,note=document.querySelector('#mp-foot').innerText;
    document.querySelector('[data-pool=commit]').click();
    const made=Object.values(T).filter(t=>t.date>=week),by={};
    for(const t of made)by[t.exam+' '+t.ders]=(by[t.exam+' '+t.ders]||0)+t.dk;
    return {open,note,rates:Object.keys(pay).map(g=>(by[g]||0)/pay[g]),refs:made.flatMap(t=>t.refs)};
  });
  assert(result.open,result.note);
  assert(Math.min(...result.rates)>.45&&Math.max(...result.rates)-Math.min(...result.rates)<.15,String(result.rates));
  assert(result.refs.includes('tytfiz-v#0')&&result.refs.includes('tytfiz-v#7'));
  console.log('Dolu hafta, atlanan video ve kalan test · geçti');
  await page.close();
}

// Önceki haftadan aktarılan işler "Haftayı öner"den sonra da taslakta kalır, takvimde yeni haftaya taşınır.
async function carried(browser){
  const page=await browser.newPage({serviceWorkers:'block',timezoneId:'Europe/Istanbul',locale:'tr-TR',viewport:{width:375,height:812}});
  await page.route('**/*',r=>r.request().url()==='http://localhost/'?r.fulfill({body:html,contentType:'text/html'}):r.abort());
  await page.clock.setFixedTime(new Date('2026-12-27T09:00:00Z'));
  const asked=[];page.on('dialog',dialog=>{asked.push(dialog.message());dialog.accept()});
  await page.goto('http://localhost/');
  const result=await page.evaluate(()=>{
    const {S,SRC,T,today,addD,mkPool}=qa,week=addD(today,1);
    S.mkRoutes=Object.fromEntries([['TYT Matematik','tytmat-v','tytmat-bs'],['TYT Fizik','tytfiz-v','tytfiz-345']].map(([g,...src])=>
      [g,{start:addD(today,-20),end:'2027-05-15',days:[0,1,2,3,4,5],speed:1.5,pair:true,stages:src.map(id=>({src:id}))}]));
    const old=(id,src,refs,date)=>{const s=SRC.find(x=>x.id===src);T[id]={id,cat:s.type,exam:s.exam,ders:s.ders,kaynak:s.name,title:id,konu:s.items[refs[0]][0],dk:40,date,done:false,order:0,refs:refs.map(i=>src+'#'+i),u:1}};
    old('video','tytfiz-v',[0,1],addD(today,-4));old('test','tytfiz-345',[0],addD(today,-3));old('eskiTest','tytmat-bs',[0,1],addD(today,-12));
    qa.saveSettings();mkPool(week);
    const q=s=>document.querySelector('#mkp '+s);
    const sorular=[q('[data-pool=left][data-old="0"]').innerText,q('[data-pool=left][data-old="1"]').innerText];
    q('[data-pool=left][data-old="0"]').click();q('[data-pool=left][data-old="1"]').click();
    const kaldi=!!q('[data-pool=left]');
    q('[data-pool=whole]').click();
    const commit=document.querySelector('[data-pool=commit]'),open=!commit.disabled,note=document.querySelector('#mp-foot').innerText;
    commit.click();
    const day=Object.fromEntries(['video','test','eskiTest'].map(i=>[i,T[i].date])),first={};
    for(const t of Object.values(T))for(const r of t.refs)if(!t.done&&(!first[r]||t.date<first[r]))first[r]=t.date;
    const refs=Object.values(T).flatMap(t=>t.refs);
    const sira=['tytfiz-v','tytfiz-345','tytmat-bs'].every(id=>{let last='';return SRC.find(s=>s.id===id).items.every((_,i)=>{const d=first[id+'#'+i];if(!d)return true;const ok=d>=last;last=d;return ok})});
    mkPool(week);document.querySelector('[data-pool=undo]').click();
    return {sorular,kaldi,open,note,day,week,sira,tek:refs.length===new Set(refs).size,yeni:refs.length>10,geri:[T.video.date,T.test.date,T.eskiTest.date],today:qa.today};
  });
  assert.deepEqual(result.sorular,['Bu haftadan 2 işi al','Daha eski 1 işi al']);
  assert(!result.kaldi&&result.open,result.note);
  assert(Object.values(result.day).every(d=>d>=result.week),JSON.stringify(result.day));
  assert(result.day.video<=result.day.test,JSON.stringify(result.day));
  assert(result.sira&&result.tek&&result.yeni,JSON.stringify(result));
  assert.deepEqual(result.geri,['2026-12-23','2026-12-24','2026-12-15']);
  // Yalnız aktarılan işler seçiliyken silinecek bir şey yoktur, öneri soru sormadan hazırlanır.
  assert(!asked.some(m=>m.includes('yeni öneri hazırlansın mı')),asked.join(' | '));
  // Aynı kaynaktan kalan işler ters günlerde de olsa kaynak sırasıyla yerleşir, onay açık kalır.
  const order=await page.evaluate(()=>{
    const {S,SRC,T,today,addD,mkPool}=qa,week=addD(today,1),q=s=>document.querySelector('#mkp '+s);
    for(const id in T)delete T[id];
    for(const [i,refs,ago] of [['geç',[0,1],1],['erken',[5,6],4]])T[i]={id:i,cat:'video',exam:'TYT',ders:'Fizik',kaynak:'x',title:i,dk:40,date:addD(today,-ago),done:false,order:0,refs:refs.map(n=>'tytfiz-v#'+n),u:1};
    qa.saveSettings();mkPool(week);q('[data-pool=left]').click();q('[data-pool=whole]').click();
    const commit=document.querySelector('[data-pool=commit]'),note=document.querySelector('#mp-foot').innerText,open=!commit.disabled;commit.click();
    return {open,note,ok:T['geç'].date<T.erken.date||T['geç'].date===T.erken.date&&T['geç'].order<T.erken.order};
  });
  assert(order.open&&order.ok,order.note);
  // Gelecek hafta yalnız pazar günü değil, haftanın her günü kurulabilir.
  await page.evaluate(()=>localStorage.clear());
  await page.clock.setFixedTime(new Date('2026-12-23T09:00:00Z'));
  await page.reload();
  const midweek=await page.evaluate(()=>{
    const {S,T,today,addD,monday,mkPool}=qa,week=addD(monday(today),7);
    S.mkRoutes={'TYT Fizik':{start:today,end:'2027-04-30',days:[0,1,2,3,4,5],speed:1.5,pair:true,stages:[{src:'tytfiz-v'},{src:'tytfiz-345'}]}};
    qa.saveSettings();mkPool(week);document.querySelector('#mkp [data-pool=whole]').click();
    const commit=document.querySelector('[data-pool=commit]'),open=!commit.disabled,note=document.querySelector('#mp-foot').innerText;commit.click();
    return {open,note,first:T&&Object.values(T).some(t=>t.refs.includes('tytfiz-v#0'))};
  });
  assert(midweek.open&&midweek.first,midweek.note);
  console.log('Önceki haftadan aktarılan işler · geçti');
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
