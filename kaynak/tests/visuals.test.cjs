const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const assert=require('node:assert/strict');

const source=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
function storage(){
  const data=new Map();
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
}
function charts(){
  const ctx={document:{body:{classList:{toggle(){}}}},localStorage:storage(),$:()=>({}),
    today:'2026-12-14',cur:'2026-12-14',dmy:()=>'',fmt:String,esc:String};
  return vm.runInNewContext(source('visuals.js').replace('Visual.init();','Visual;')
    .replace('return {layout,','return {netScale,rolling,layout,'),ctx);
}

test('Günlük hedefe kalan süre çalışılan dakikalardan hesaplanır',()=>{
  const v=charts();
  const html=v.day({plan:310,done:127,goal:300,total:2,count:1});
  assert.match(html,/Hedefe <b>173/);
  assert.match(html,/%42/);
  assert.doesNotMatch(html,/NaN|Infinity/);
  assert.match(v.day({plan:0,done:301,goal:300,total:1,count:1}),/Hedefi <b>1/);
});
test('Okyanus görev durumunu süre hedefinden bağımsız gösterir',()=>{
  const v=charts();
  const day={ocean:true,plan:60,done:60,goal:300,total:2,count:2};
  assert.match(v.day(day),/sea-count all/);
  assert.match(v.day(day),/Hedefe <b>240/);
  assert.doesNotMatch(v.day({...day,done:310,count:1}),/sea-count all/);
  assert.doesNotMatch(v.day({...day,total:0,count:0}),/sea-count/);
  assert.doesNotMatch(v.day({...day,ocean:false}),/sea-count|sail/);
  assert.match(v.taskStatus('done'),/Tamamlandı/);
  assert.match(v.taskStatus('part'),/Yarım/);
  assert.equal(v.taskStatus(''),'');
});
test('Net ekseni eksi ve sabit serileri kapsar',()=>{
  for(const values of [[-2.25,-2,-3],[-1,1],[50,50],[68,68.25],[12,0,120]]){
    const {lo,hi,step}=charts().netScale(values);
    assert.ok(step>0&&hi>lo&&(hi-lo)/step<=6);
    assert.ok(values.every(x=>x>=lo&&x<=hi));
  }
});
test('Hareketli ortalama yalnızca son beş sonucu içerir',()=>{
  const values=[0,20,30,40,50,60].map(n=>({n}));
  assert.deepEqual(Array.from(charts().rolling(values)),[null,null,null,null,28,40]);
});
test('Makonu’da çözülen, planlanan ve aynı tekrar için tamamlanan sorular yeniden beklemez',()=>{
  const tab={},ctx={Visual:{classic:false},T:{a:{mq:'a'},b:{mq:'b',done:true,mqDue:10},c:{mq:'c',done:true,mqDue:2}},
    localStorage:storage(),today:'2026-12-14',document:{querySelector:()=>tab,addEventListener(){}}};
  const api=vm.runInNewContext(source('makonu.js').replace('return {practiceEnabled:','return {set:q=>{questions=q;enabled=true},practiceEnabled:')+'\nMakonu;',ctx);
  api.set(['a','b','c','d','e'].map(id=>({id,at:10,status:id==='d'?'solved':'open',due:id==='e'?'2026-12-15':'2026-12-14'})));
  assert.equal(api.count(),1);
  delete ctx.T.a;assert.equal(api.count(),2);
});
test('Firestore sayacı önbelleği ve başarısız yazmaları atlar, boş sorguyu sayar',async()=>{
  const localStorage=storage(),cfg={projectId:'test'};
  const meter=vm.runInNewContext(source('meter.js')+'\nMeter;',{
    window:{},cfg,localStorage,document:{getElementById:()=>null}
  });
  await meter.read({size:15,metadata:{fromCache:true}});
  await meter.read({size:2});
  await meter.read({size:0});
  await meter.write(true);
  await meter.write(true,'remove');
  await assert.rejects(meter.write(Promise.reject(Error('fail'))));
  const key='mk-firestore-test',state=JSON.parse(localStorage.getItem(key));
  assert.deepEqual([state.read,state.write,state.remove],[3,1,1]);
  localStorage.setItem(key,JSON.stringify({...state,day:'2000-01-01'}));
  await meter.read({});
  assert.equal(JSON.parse(localStorage.getItem(key)).write,0);
});
test('Gün özeti .vstrip ile biter, Önceliklendir düğmesi şeridin sonuna eklenebilir',()=>{
  const v=charts();
  for(const ocean of [false,true]){
    const html=v.day({ocean,plan:60,done:0,goal:300,total:1,count:0});
    assert.match(html,/^<div class="vsky">/);
    const strip=html.lastIndexOf('<div class="vstrip">');
    assert.ok(strip>0&&!html.slice(strip).includes('vsky'));
    assert.match(html.slice(strip),/Plan <b>60<\/b>/);
    assert.match(html,/Hedefe <b>300<\/b> kaldı/);
  }
  assert.match(v.day({ocean:true,plan:60,done:0,goal:300,total:2,count:1}),/<b>1\/2<\/b><span class="vword"> tamamlandı<\/span>/);
});
test('Takvim başı ince şerit, Önceliklendir en az 44 px dokunma alanı bırakır',()=>{
  const css=source('layout.css');
  const rule=sel=>{const i=css.indexOf(sel+'{');assert.ok(i>=0,sel);return css.slice(i+sel.length+1,css.indexOf('}',i))};
  const px=(r,k)=>+new RegExp('(?:^|;)'+k+':(-?[\\d.]+)px').exec(r)[1];
  assert.match(rule('#hchips .hc>span'),/flex-direction:row/);
  const btn=rule('#sum .vstrip #coach-day'),hit=rule('#sum .vstrip #coach-day:after');
  const inset=+/inset:(-?\d+)px/.exec(hit)[1];
  assert.ok(px(btn,'min-height')-2*inset>=44);
  assert.ok(px(rule('#sum .vstrip'),'min-height')>=44);
  assert.match(rule('#sum .vstrip #coach-day .vi'),/display:block/);
  // Hafta şeridi kaydırma alanı ve klasik düzen bu dosyada küçültülmez.
  assert.doesNotMatch(css,/\.week\{[^}]*height|#days\{[^}]*height|\.classic/);
});
test('Planlama modu planı günlük hedefle karşılaştırır, Uygulama çalışılan süreyi',()=>{
  const v=charts();
  const plan=v.day({mode:'plan',plan:537,done:60,goal:480,total:14,count:2});
  assert.match(plan,/^<div class="vsky vplan">/);
  assert.match(plan,/class="vmode">Planlama/);
  assert.match(plan,/<strong>537<\/strong>/);
  assert.match(plan,/Plan hedefi <b>57<\/b> aşıyor/);
  assert.match(plan,/%100/);
  assert.match(plan,/Çalışılan <b>60<\/b>/);
  assert.doesNotMatch(plan,/Hedefe <b>/);
  assert.match(v.day({mode:'plan',plan:400,done:0,goal:480,total:3,count:0}),/Planda <b>80<\/b> eksik/);
  assert.match(v.day({mode:'plan',plan:480,done:0,goal:480,total:3,count:0}),/Plan hedefle aynı/);
  const apply=v.day({mode:'apply',plan:537,done:60,goal:480,total:14,count:2});
  assert.match(apply,/^<div class="vsky">/);
  assert.match(apply,/Hedefe <b>420<\/b> kaldı/);
  assert.match(apply,/Plan <b>537<\/b>/);
});
test('Geçmiş gün için hedef notu geçmiş zamanla yazılır',()=>{
  const ctx={document:{body:{classList:{toggle(){}}}},localStorage:storage(),$:()=>({}),
    today:'2026-12-14',cur:'2026-12-10',dmy:()=>'',nice:()=>'10 Aralık',fmt:String,esc:String};
  const v=vm.runInNewContext(source('visuals.js').replace('Visual.init();','Visual;'),ctx);
  assert.match(v.day({plan:300,done:180,goal:300,total:2,count:1}),/Hedefin <b>120<\/b> altında kaldı/);
  assert.match(v.day({plan:300,done:320,goal:300,total:2,count:2}),/Hedefi <b>20<\/b> aştın/);
});
test('Boş gün: Görev ekle yalnızca Planlama modunda, klasik düzen de moda uyar',()=>{
  const v=charts();
  assert.match(v.empty('plan'),/id="vadd"/);
  assert.doesNotMatch(v.empty('apply'),/id="vadd"/);
  assert.match(v.empty('apply'),/halkaya iki kez dokun/);
  const store=storage();store.setItem('mk-classic','1');
  const ctx={document:{body:{classList:{toggle(){}}}},localStorage:store,$:()=>({}),
    today:'2026-12-14',cur:'2026-12-14',dmy:()=>'',nice:()=>'14 Aralık',fmt:String,esc:String};
  const c=vm.runInNewContext(source('visuals.js').replace('Visual.init();','Visual;'),ctx);
  assert.match(c.empty('apply'),/halkaya iki kez dokun/);
  assert.match(c.empty('plan'),/Sağ alttaki \+/);
  const day=c.day({mode:'plan',plan:500,done:0,goal:480,total:3,count:0});
  assert.match(day,/class="pring"/);
  assert.match(day,/<small>plan<\/small>/);
  assert.match(day,/tplan">Planlama/);
  assert.match(day,/Plan hedefi <b>20<\/b> aşıyor/);
  assert.match(c.day({plan:500,done:100,goal:480,total:3,count:1}),/Hedefe <b>380<\/b> kaldı/);
});
