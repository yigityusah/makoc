const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const test=require('node:test');
const assert=require('node:assert/strict');
const source=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const html=source('cal.html');
const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const today='2026-12-14',tomorrow='2026-12-15',later='2026-12-18';
const g='AYT Biyoloji',k='Sinir Sistemi',alias='Sinir sistemi – Test';
function setup(){
  const SRC=[
    {id:'v',type:'video',items:[[k,'Ders 1','a'],[k,'Ders 2','a'],[k,'Kısa video','k']]},
    {id:'b',type:'sb',items:[[alias,'Test 1'],[k,'Test 2'],['Duyu Organları','Test 3']]}
  ].map(s=>({...s,exam:'AYT',ders:'Biyoloji',name:s.id}));
  const T={
    v:{cat:'video',id:'v',exam:'AYT',ders:'Biyoloji',date:today,finishedOn:today,done:true,dk:25,actual:25,refs:['v#0','v#1']},
    b:{cat:'sb',id:'b',exam:'AYT',ders:'Biyoloji',kaynak:'b',date:later,order:5,dk:30,refs:['b#0']}
  };
  const S={target:1,off:6};
  const ui={sum:{insertAdjacentHTML(_,s){this.content=s}}};
  const c=vm.createContext({
    S,T,SRC,today,cur:today,MK:{[g]:{[k]:[0],[alias]:[0]}},MUF:{[g]:[[k]]},
    addD:(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10),
    wdN:d=>(new Date(d).getUTCDay()+6)%7,nice:String,fmt:String,esc:String,
    usedSrc:()=>new Set(),isMine:()=>true,km:()=>({}),pinOf:t=>t.pinned,
    $:id=>ui[id]??={},render(){},toast:(msg,undo)=>{ui.undo=undo;ui.msg=msg},
    clone:structuredClone,put:t=>{t.u=(t.u||0)+1;T[t.id]=t},nextOrder:()=>10
  });
  vm.runInContext(part('const ITEM={};','/* Public append-only')+
    part('const trN=','const srcHay=')+part('function dkey(t)','\n')+part('const spent=t=>','\n')+
    part('function itemStatus(','function toast(')+part('/* Paralel planda takvim yükü','function parPlan(')+
    part('const parUntouched=','function parUndo(')+part('function sameTaskSeries(','function inferSeriesDays(')+
    part('const SPLITS={};','/* taşımadan önce sor')+source('coach.js'),c);
  return {T,S,c,ui,offer:()=>c.warmTest(T.v),draw:()=>{c.rememberWarmVideo(T.v);c.renderWarmTests()}};
}
test('Konu sıcakken yalnız tamamlanan dersin ilk planlı testini önerir',()=>{
  const {T,offer}=setup();
  assert.deepEqual([...offer().choices],[today,tomorrow]);
  T.v.done=false;assert.equal(offer(),null);
  T.v.done=true;T.v.refs.pop();assert.equal(offer(),null);
  T.v.refs.push('v#1');T.b.exam='TYT';assert.equal(offer(),null);
  T.b.exam='AYT';T.b.refs.push('b#2');assert.equal(offer(),null);
  T.b.refs.pop();T.next={...T.b,id:'next',refs:['b#1']};
  for(const d of [today,tomorrow]){T.b.date=d;assert.equal(offer(),null)}
  delete T.next;delete T.b;assert.equal(offer(),null);
});
test('Konu sıcakken rutinleri, telafi gününü, konu aralığını ve önceki testleri gözetir',()=>{
  const {S,T,offer}=setup();
  S.rut={r:{id:'r',days:[0],from:today,dk:10}};
  assert.deepEqual([...offer().choices],[tomorrow]);
  S.off=1;assert.equal(offer().choices.length,0);
  S.rut={};S.off=6;T.v.pp='p';S.plans={p:{p:{lag:1}}};
  assert.deepEqual([...offer().choices],[tomorrow]);
  T.prev={...T.b,id:'prev',date:'2026-12-17',refs:['b#0'],pinned:true};
  T.b.refs=['b#1'];
  assert.equal(offer().id,'prev');
  assert.equal(offer().choices.length,0);
});
test('Çift kayıt ve başka konunun önündeki testin atlanması engellenir',()=>{
  const {T,offer,c}=setup();
  T.other={...T.b,id:'other'};
  assert.equal(offer(),null);
  // İlk test farklı bir konuda. İkinci test onun önüne taşınmamalı.
  c.SRC[1].items[0][0]='Duyu Organları';
  vm.runInContext("ITEM['b#0'].konu='Duyu Organları'",c);
  T.b.refs=['b#1'];T.other.date='2026-12-17';
  assert.equal(offer().choices.length,0);
});
test('Konu sıcakken sabit, rutin, seri, canlı plan ve başlanmış testleri taşımaz',()=>{
  for(const attrs of [{pinned:true},{rid:'r'},{pp:'p'},{seriesDays:[1]},{pact:5}]){
    const {T,offer}=setup();Object.assign(T.b,attrs);
    assert.equal(offer().choices.length,0);
  }
});
test('Yalnız açık seçimle taşı, aynı kaydı kullan ve geri al',()=>{
  const {T,c,ui,draw}=setup();
  c.renderWarmTests();assert.equal(ui.sum.content,undefined);
  draw();assert.match(ui.sum.content,/Konu sıcakken/);assert.equal(T.b.date,later);
  ui['warm-1'].onclick();
  assert.equal(T.b.date,tomorrow);assert.equal(T.b.originalDate,later);
  assert.equal(Object.keys(T).length,2);
  ui.undo();assert.equal(T.b.date,later);assert.equal(T.b.order,5);
  assert.equal(T.b.shifts,undefined);
});
test('Öneriyi atlayınca veya takvim sonradan değişince taşıma yapılmaz',()=>{
  const {T,ui,draw}=setup();
  draw();ui['warm-keep'].onclick();assert.equal(T.b.date,later);
  draw();T.b.pinned=true;ui['warm-0'].onclick();assert.equal(T.b.date,later);
  assert.match(ui.msg,/Takvim değişti/);
});
