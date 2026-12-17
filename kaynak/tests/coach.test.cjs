const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const assert=require('node:assert/strict');

const source=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const html=source('cal.html');
const fragment=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
const today='2026-12-14';
const addD=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
const wdN=day=>(new Date(day).getUTCDay()+6)%7;
function setup(){
  const S={target:5,speed:1,yks:addD(today,7),rut:{r:{id:'r',days:[0,1,2,3,4,5],dk:60,from:today}}};
  const XP={start:today,days:new Set(S.rut.r.days),alt:new Set(),sel:new Set(['sb','video']),buf:0,hrs:5};
  const SRC=['sb','video'].map(type=>({id:type,name:type,type,exam:'AYT',ders:'Matematik',items:Array.from({length:27},()=>['Polinomlar'])}));
  const ITEM={};
  for(const src of SRC)src.items.forEach(([konu],i)=>{
    const k=src.id+'#'+i;
    ITEM[k]={src,k,konu,min:60};
  });
  const T={},D={},g='AYT Matematik',k='Polinomlar';
  const ctx=vm.createContext({S,T,D,SRC,ITEM,today,XP,addD,wdN,g,k,
    fmt:String,nice:String,usedSrc:()=>new Set(),isMine:()=>true,km:()=>({}),
    soloItems:s=>s.items.map((_,i)=>ITEM[s.id+'#'+i]),plansOn:()=>[],itemMinS:it=>it.min,
    fixAnchor:()=>{},remDk:t=>t.dk,spent:()=>0,MK:{[g]:{[k]:[0]}},MUF:{[g]:[[k]]}});
  vm.runInContext(fragment('const EXG=', '/*DEN_TOPICS*/')+source('den-topics.js')+fragment('function itemStatus(','function toast(')+
    fragment('/* Paralel planda takvim yükü','function parPlan(')+
    fragment('const DEF_ARA=','function setRev(')+source('coach.js'),ctx);
  return ctx;
}
test('TYT ve AYT aynı günlük süreyi kullanır, rutin iki kez sayılmaz',()=>{
  const c=setup();
  c.T['rrd'+today]={id:'rrd'+today,date:today,dk:60};
  const r=c.examCalc([{s:c.SRC[0]}]);
  assert.equal(r.avail,24*60);
  assert.equal(r.need,27*60);
  assert.equal(r.ok,false);
  c.SRC[0].items.length=10;c.SRC[1].items.length=14;
  c.SRC[0].exam='TYT';
  const both=c.examCalc(c.SRC.map(s=>({s})));
  assert.equal(both.ok,true);
  assert.equal(both.sel.length,2);
  assert.ok(Object.values(both.loads).every(m=>m===300));
});
test('paralel planın görevlerini yeniden oluşturmaz',()=>{
  const c=setup();
  c.plansOn=()=>[{kind:'par',id:'existing'}];
  c.T.task={pp:'existing',dk:90,date:today};
  const r=c.examCalc([{s:c.SRC[0]}]);
  assert.equal(r.sel.length,0);
  assert.equal(r.avail,24*60-90);
  assert.equal(c.T.task.pp,'existing');
});
test('AI planı satır seçimi, sıra, video ve günlük süreyi yeniden denetler',()=>{
  const c=setup(),row=ref=>({ref,date:today,minutes:60});
  const [v,a,b]=['video#0','sb#0','sb#1'].map(row);
  const check=arr=>c.checkCoachPlan(arr).problems.join(' ');
  assert.equal(check([v,a,b]),'');
  assert.match(check([v,b,a]),/sırası/);
  assert.match(check([v,b]),/sırası/);
  assert.match(check([a,v]),/videosunu/);
  assert.match(check([a]),/videosunu/);
  assert.match(check([v,a,{...b,minutes:121}]),/Günlük hedef/);
});
test('tekrar sonrası hata aralığı kısaltır, geçmiş hata kısaltmaz',()=>{
  const c=setup(),{g,k}=c;
  c.S.rev={[g]:{[k]:{s:1,d:today,gap:15}}};
  c.D.exam={date:addD(today,-1),g:{[g]:{k:{[k]:[1,0]}}}};
  assert.equal(c.revState(g,k,today).due,addD(today,15));
  c.D.exam.date=addD(today,2);
  assert.equal(c.revState(g,k,today).due,addD(today,3));
});
test('ilk plan tarihi kalır, öne alma erteleme sayılmaz',()=>{
  const c=setup(),t={};
  c.trackShift(t,today,addD(today,3));c.trackShift(t,addD(today,3),addD(today,1));
  assert.equal(t.originalDate,today);
  assert.equal(vm.runInContext('postponed',c)(t),1);
});
const polinom=(c,id,date,k)=>{c.D[id]={date,exam:'AYT',g:{'AYT Matematik':{k}}};};
test('tek denemede iki alt konu hatası deneme sayısını ikiye çıkarmaz',()=>{
  const c=setup();
  polinom(c,'d1',today,{'Kalan Teoremi':[1,0],'Çarpan Teoremi':[0,2]});
  const m=c.coachIndex().misses.get('AYT Matematik|Polinomlar');
  assert.equal(m.n,3);
  assert.equal(m.dates.length,1);
  assert.equal(m.last,today);
});
test('aynı gün ayrı deneme sayılır, sıfır hatalı alt konu sayılmaz, en son tarih korunur',()=>{
  const c=setup(),past=addD(today,-3);
  polinom(c,'d1',today,{'Kalan Teoremi':[1,0],'Çarpan Teoremi':[0,2]});
  polinom(c,'d2',today,{'Kalan Teoremi':[0,1],'Polinomlarda Bölme':[0,0]});
  polinom(c,'d3',past,{'Çarpan Teoremi':[1,1]});
  const m=c.coachIndex().misses.get('AYT Matematik|Polinomlar');
  assert.equal(m.n,6);
  assert.equal(m.dates.length,3);
  assert.equal(m.last,today);
});
test('Önceliklendir: korunan, tekrar, ertelenen, zayıf konu, sonra kendi sıran',()=>{
  const c=setup();
  c.pinOf=()=>false;c.parUntouched=()=>true;c.accLow=a=>!!a&&a.low;c.dkey=t=>t.exam+' '+t.ders;
  const base={cat:'sb',exam:'AYT',ders:'Matematik',konu:'Polinomlar',dk:30};
  const p=(t,acc={},miss={})=>{const r=c.coachPriority({...base,...t},acc,miss);return [r.tier,r.why]};
  assert.deepEqual(p({rid:'r'}),[0,'rutin, sabit, seri ya da başlanmış']);
  assert.deepEqual(p({rev:{g:'x'}}),[1,'tekrar zamanı geldi']);
  assert.deepEqual(p({shifts:[{from:'2026-12-10',to:'2026-12-12'},{from:'2026-12-12',to:'2026-12-14'}]}),[2,'2 kez ertelendi']);
  assert.deepEqual(p({},{},{'AYT Matematik|Polinomlar':3}),[3,'denemelerde 3 yanlış/boş']);
  assert.deepEqual(p({},{'AYT Matematik|0':{low:true}}),[3,'testlerde doğruluk düşük']);
  assert.deepEqual(p({cat:'video'}),[4,'konu anlatımı']);
  assert.deepEqual(p({}),[4,'senin sıran']);
});
