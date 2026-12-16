const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=name=>readFileSync(path.resolve(__dirname,'..',name),'utf8');
const code=read('den-topics.js')+'\n'+read('yks.js').replace('/*PAST_YKS*/null',read('agirlik/past.json'));
const today='2026-12-12',g='AYT Matematik',topic='Polinomlar';
const addD=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
function setup(S={},T={},more={}){
  const ctx={EXG:{AYT:[g,'TYT-AYT Geometri','AYT Fizik','AYT Kimya','AYT Biyoloji']},S,T,today,addD,document:{addEventListener(){}},wdN:d=>(new Date(d).getUTCDay()+6)%7,
    dkey:r=>r.exam+' '+r.ders,denT:r=>r.title,ITEM:{},MUF:{[g]:[[topic],['Limit']],'TYT-AYT Geometri':[['Üçgende Açı']]},...more};
  return vm.runInNewContext(code+';YksLab',ctx);
}
test('net potansiyeli, karne tarihinden sonra biten konuyu ve belirsiz soruları ayırır',()=>{
  const lab=setup(),date=addD(today,-15);
  const a=lab.examData({id:'a',exam:'AYT',g:{[g]:{d:20,y:4,b:6,q:{[topic]:12,Limit:8},k:{[topic]:[2,1],Limit:[1,2]}}},date});
  const p=lab.potential(a,new Map([[g+'|'+topic,date],[g+'|Limit',today]]));
  assert.equal(a.net,19);
  assert.equal(p.learned[0].d,9);
  assert.equal(p.pending[0].k,'Limit');
  assert.equal(p.unknown,10);
  assert.equal(p.bad,false);
});
test('branşta optik sonuçları toplar, uyumsuz dağılımı işaretler',()=>{
  const lab=setup({}, {}, {ITEM:{a:{meta:{q:[['',topic],['',topic],['',topic]]}}}});
  const t={id:'a',exam:'AYT',ders:'Matematik',date:today,refs:['a'],karne:{d:1,y:1,b:1,qs:'dyb'}};
  const a=lab.examData(t,true);
  assert.equal(a.entries[0].y,1);
  assert.equal(a.entries[0].b,1);
  t.lab={distribution:[{g,k:topic,d:4,y:0,b:0}]};
  assert.ok(lab.potential(lab.examData(t,true),new Map()).bad);
});
test('üç bölüme ayırınca hiçbir soru kaybolmaz, yanlış toplam reddedilir',()=>{
  const lab=setup(),parts=lab.splitAnswers('ddybddybdd');
  const sample={complete:true,counts:{d:6,y:2,b:2}};
  assert.ok(lab.consistent(sample,parts));
  parts[2].y++;
  assert.ok(!lab.consistent(sample,parts));
});
test('kalıcılık hatırlatması 14. günde başlar ve gecikenler tek ölçümde birleşir',()=>{
  const S={},lab=setup(S),start=addD(today,-13),dates=new Map([[g+'|'+topic,start]]);
  assert.equal(lab.checkpoints(dates)[0].due,false);
  dates.set(g+'|'+topic,addD(today,-14));
  assert.equal(lab.checkpoints(dates)[0].due,true);
  dates.set(g+'|'+topic,addD(today,-35));S.labChecks={a:{date:today,g,k:topic}};
  assert.equal(lab.checkpoints(dates)[0].date,addD(today,25));
  S.labIntervals=[20,40,80];assert.equal(lab.checkpoints(dates)[0].date,addD(today,5));
});
test('0 bilgi konu bitince açılır, doğru sonuç tekrar kuyruğunu kapatır',()=>{
  const lab=setup(),q={g,k:topic,zero:true},dates=new Map();
  assert.equal(!!lab.ready(q,dates),false);
  dates.set(g+'|'+topic,today);assert.ok(lab.ready(q,dates));
  q.retry={date:today,mark:'y'};assert.ok(!lab.ready(q,dates));
  q.retry.date=addD(today,-1);assert.ok(lab.ready(q,dates));
  q.retry.mark='d';assert.ok(!lab.ready(q,dates));
});
test('mini sınav yanlış ve boşları seçer, doğru ve planlı soruları atlar',()=>{
  const book={id:'s',type:'sb',items:[[topic],[topic],[topic]]};
  const T={a:{res:{'s#0':{m:'AC-'}},date:today}};
  const lab=setup({},T,{SRC:[book],MK:{[g]:{[topic]:[0]}},isMine:()=>true,usedSrc:()=>new Set(),coachGroup:()=>g,
    caOf:()=> 'ABC',ITEM:{'s#0':{soru:3},'s#1':{soru:3},'s#2':{soru:3}},
    itemStatus:()=>({'s#0':{done:true},'s#1':{plan:today}})});
  const r=lab.quizPool({g,k:topic,logs:[]},false);
  assert.deepEqual(Array.from(r,x=>x.id),['s#0:2','s#0:3','s#2:1','s#2:2','s#2:3']);
});
test('prova aynı haftanın iki karnesini eşleştirir',()=>{
  const lab=setup(),rows=[{date:today,exam:'TYT'},{date:addD(today,1),exam:'AYT'},{date:addD(today,8),exam:'AYT'}];
  const out=lab.weekends(rows);
  assert.equal(out.get(today).TYT[0],rows[0]);assert.equal(out.get(today).AYT.length,1);
  assert.equal(out.get(addD(today,7)).TYT.length,0);
});
test('senaryo, takvim dakikaları ve boş günle hesaplar, girdileri değiştirmez',()=>{
  const lab=setup(),pool=[{work:90,geo:true},{work:90,geo:false}],loads={[today]:20};
  const before=JSON.stringify({pool,loads}),dates=[5,6,0].map((wd,i)=>({wd,date:addD(today,i)}));
  const res=lab.simulate(pool,loads,110,6,90,dates);
  assert.equal(res[0].date,today);assert.equal(res[1].date,addD(today,2));
  assert.equal(before,JSON.stringify({pool,loads}));
});
test('çıkmış soru tablosunda her satırın yıl dizisi tutarlı',()=>{
  const data=JSON.parse(read('agirlik/past.json'));
  assert.equal(data.years.length,9);
  for(const group of Object.values(data.topics))for(const numbers of Object.values(group)){
    assert.equal(numbers.length,data.years.length);
    assert.ok(numbers.every(n=>Number.isInteger(n)&&n>=0));
  }
});
test('açılır menüler tüm araçları başlık, sayı ve açıklamayla gösterir',()=>{
  const lab=setup();
  const tools=html=>Array.from(html.matchAll(/data-yks="(\w+)"/g),m=>m[1]);
  const study=lab.menu(false),exams=lab.menu(true);
  assert.deepEqual(tools(study).slice().sort(),['books','geo','memory','past','sim','types']);
  assert.deepEqual(tools(exams).slice().sort(),['analysis','order','pair','types']);
  assert.match(study,/<summary><span>YKS · Çalışma araçları<\/span><small>6 araç<\/small><\/summary>/);
  assert.match(exams,/<summary><span>YKS · Deneme araçları<\/span><small>4 araç<\/small><\/summary>/);
  for(const html of [study,exams]){
    assert.equal((html.match(/class="yl-top"/g)||[]).length,2);
    assert.equal((html.match(/<button type="button" data-yks/g)||[]).length,tools(html).length);
    assert.equal((html.match(/<small>[^<]{12,}<\/small><\/button>/g)||[]).length,tools(html).length);
  }
});
